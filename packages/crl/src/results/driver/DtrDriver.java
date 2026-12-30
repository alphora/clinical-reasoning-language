// REFACTOR:grounded. Local Smile DTR services own the returned form and status.
// Capture their own evaluation for the MV tree. Never replay a decision to infer completion.
import ca.cdr.dtr.module.adaptive.NextQuestionService;
import ca.cdr.dtr.module.config.DtrProperties;
import ca.cdr.dtr.module.questionnairepackage.QuestionnairePackageRequest;
import ca.cdr.dtr.module.questionnairepackage.QuestionnairePackageService;
import ca.uhn.fhir.context.FhirContext;
import java.util.*;
import org.hl7.fhir.instance.model.api.IBaseResource;
import org.hl7.fhir.r4.model.*;
import org.opencds.cqf.fhir.cr.CrSettings;
import org.opencds.cqf.fhir.utility.repository.InMemoryFhirRepository;

final class DtrDriver {
    private final FhirContext ctx;
    private final CrSettings settings;
    private final DtrProperties props = new DtrProperties();
    private final Bundle definitions, data;
    private final String subject, formUrl;
    private final PlanDefinition plan;
    private Bundle decision;

    DtrDriver(FhirContext ctx, CrSettings settings, Bundle repository, Bundle request, String id, String subject) {
        this.ctx = ctx;
        this.settings = settings;
        this.definitions = repository;
        this.data = request;
        this.subject = subject;
        Patient patient = single(data, Patient.class);
        require(subject.equals("Patient/" + patient.getIdElement().getIdPart()), "Patient mismatch");
        var plans = resources(repository, PlanDefinition.class).stream()
            .filter(p -> id.equals(p.getIdElement().getIdPart())).toList();
        require(plans.size() == 1 && plans.get(0).hasUrl(), "Missing or ambiguous PlanDefinition");
        plan = plans.get(0);
        formUrl = plan.getUrl().replace("/PlanDefinition/", "/Questionnaire/");
        props.setEnableQuestionnairePackage(true);
        props.setEnablePackageCache(false);
        props.setUseServerData(true);
        props.setApplyUrls("");
    }

    private static void require(boolean valid, String reason) {
        if (!valid) throw new IllegalArgumentException("CRL DTR: " + reason);
    }

    private static <T extends Resource> List<T> resources(Bundle b, Class<T> type) {
        return b.getEntry().stream().map(e -> e.getResource()).filter(type::isInstance).map(type::cast).toList();
    }

    private static <T extends Resource> T single(Bundle b, Class<T> type) {
        var list = resources(b, type);
        require(list.size() == 1, "Expected one " + type.getSimpleName());
        return list.get(0);
    }

    private void checkOutcomes(Resource result) {
        for (var outcome : ctx.newTerser().getAllPopulatedChildElementsOfType(result, OperationOutcome.class)) {
            for (var issue : outcome.getIssue()) if (issue.getSeverity() == OperationOutcome.IssueSeverity.ERROR ||
                issue.getSeverity() == OperationOutcome.IssueSeverity.FATAL)
                throw new IllegalStateException("CRL DTR evaluation failed: " + issue.getDiagnostics());
        }
    }

    private Bundle observe(Bundle result) {
        require(decision == null, "Multiple evaluations for one operation");
        checkOutcomes(result);
        // The evaluator can leave null action placeholders. Snapshot its actual
        // FHIR output before the service mutates it (HAPI deep-copy dereferences those gaps).
        var parser = ctx.newJsonParser();
        decision = parser.parseResource(Bundle.class, parser.encodeResourceToString(result));
        if (resources(result, Questionnaire.class).isEmpty() && resources(result, QuestionnaireResponse.class).isEmpty()) {
            // A projected canonical handoff has a RequestGroup but no Task. The
            // caller validates that exact action against the local projection.
            require(!resources(result, Task.class).isEmpty() || !resources(result, RequestGroup.class).isEmpty(),
                "No form or decision evidence");
            throw new NoForm();
        }
        single(result, Questionnaire.class);
        single(result, QuestionnaireResponse.class);
        return result;
    }

    private static final class NoForm extends RuntimeException {}

    private final class PackageService extends QuestionnairePackageService {
        PackageService(InMemoryFhirRepository repo) { super(repo, DtrDriver.this.props, DtrDriver.this.settings); }
        @Override protected String getPatientId(QuestionnairePackageRequest request) {
            // A local case supplies a Patient directly. Do not invent clinical Coverage.
            return subject.substring("Patient/".length());
        }
        @Override protected Bundle getApplyResult(Bundle input, PlanDefinition selected, Resource patient) {
            require(plan.getUrl().equals(selected.getUrl()), "Unexpected package plan");
            return observe(super.getApplyResult(input, selected, patient));
        }
    }

    private final class NextService extends NextQuestionService {
        private final InMemoryFhirRepository repository;
        NextService(InMemoryFhirRepository repo) {
            super(repo, DtrDriver.this.settings, DtrDriver.this.props);
            repository = repo;
        }
        @Override protected Bundle getApplyResult(CanonicalType canonical, String member, QuestionnaireResponse qr) {
            require(plan.getUrl().equals(canonical.getValue()) && subject.equals(member), "Unexpected continuation plan or subject");
            Patient patient = single(data, Patient.class).copy();
            // Smile ordinarily builds an id-only Patient. When the case supplies more fields,
            // use the sibling service's data-aware hook for that one inner evaluation. Adding
            // a second Patient as server data would make singleton Patient retrieval ambiguous.
            if (!patient.equalsDeep(new Patient().setId(patient.getId()))) {
                Bundle input = new Bundle().setType(Bundle.BundleType.COLLECTION);
                input.addEntry().setResource(patient);
                input.addEntry().setResource(qr);
                return new PackageService(repository).getApplyResult(input, plan.copy(), patient);
            }
            return observe(super.getApplyResult(canonical, member, qr));
        }
    }

    private static boolean isOrder(Resource r) {
        return r instanceof ServiceRequest || r instanceof MedicationRequest || r instanceof NutritionOrder ||
               r instanceof CommunicationRequest || r instanceof Task;
    }

    private QuestionnaireResponse start() {
        List<IBaseResource> orders = new ArrayList<>(), referenced = new ArrayList<>();
        List<Coverage> coverage = new ArrayList<>();
        for (Resource r : resources(data.copy(), Resource.class)) {
            if (r instanceof Coverage c) {
                require(subject.equals(c.getBeneficiary().getReference()), "Coverage beneficiary mismatch");
                coverage.add(c);
            } else if (isOrder(r)) orders.add(r);
            else referenced.add(r);
        }
        var request = new QuestionnairePackageRequest(coverage, orders, referenced,
            new CanonicalType(plan.getUrl()), List.of(), null, null, false, false);
        Parameters result = new PackageService(new InMemoryFhirRepository(ctx, definitions.copy())).questionnairePackage(request);
        checkOutcomes(result);
        var packages = result.getParameter().stream().map(p -> p.getResource()).filter(Bundle.class::isInstance).toList();
        require(packages.size() == 1, "Expected one questionnaire package");
        Bundle pkg = (Bundle) packages.get(0);
        return contained(single(pkg, Questionnaire.class), single(pkg, QuestionnaireResponse.class));
    }

    private QuestionnaireResponse contained(Questionnaire original, QuestionnaireResponse response) {
        require(subject.equals(response.getSubject().getReference()) && !response.hasContained(), "Unexpected response subject or contained resource");
        String ref = response.getQuestionnaire();
        require(original.hasUrl() && original.hasId() && (original.getUrl().equals(ref) ||
            original.hasVersion() && (original.getUrl() + "|" + original.getVersion()).equals(ref)), "Unbound questionnaire response");
        // Saved pairs have a per-compartment canonical. Only restore the current plan's exact pair.
        String savedUrl = formUrl + "-" + subject.substring("Patient/".length());
        require(formUrl.equals(original.getUrl()) || savedUrl.equals(original.getUrl()), "Questionnaire does not belong to this plan");
        Questionnaire q = original.copy();
        q.setUrl(formUrl);
        q.setId(plan.getIdElement().getIdPart());
        QuestionnaireResponse qr = response.copy();
        qr.setQuestionnaire("#" + q.getIdElement().getIdPart());
        qr.addContained(q);
        return qr;
    }

    private static void presented(List<Questionnaire.QuestionnaireItemComponent> items, Set<String> profiles) {
        for (var item : items) {
            if (item.hasDefinition()) profiles.add(item.getDefinition().split("[|#]", 2)[0]);
            presented(item.getItem(), profiles);
        }
    }

    // REFACTOR:grounded. A test can seed answers on several branches. The
    // retained response owns those answers, including omissions and clears.
    // A handoff fact with no question stays part of the original request.
    private static void questionProfiles(List<PlanDefinition.PlanDefinitionActionComponent> actions, Set<String> profiles) {
        for (var action : actions) {
            for (var input : action.getInput()) {
                for (var profile : input.getProfile()) profiles.add(profile.getValue().split("[|]", 2)[0]);
                for (var group : input.getExtensionsByUrl("http://clinicalreasoninglanguage.org/fhir/StructureDefinition/presentation-choice-group"))
                    for (var member : group.getExtensionsByUrl("member"))
                        for (var profile : member.getExtensionsByUrl("profile"))
                            if (profile.getValue() instanceof CanonicalType canonical && canonical.hasValue())
                                profiles.add(canonical.getValue().split("[|]", 2)[0]);
            }
            questionProfiles(action.getAction(), profiles);
        }
    }

    // REFACTOR:grounded. Only compiler-generated passive transport slots can
    // acquire a spurious "Current answer" action from an untouched blank.
    private static boolean retention(PlanDefinition.PlanDefinitionActionComponent action, String kind) {
        if (action.getCondition().size() != 1) return false;
        var expression = action.getConditionFirstRep().getExpression();
        return "text/cql-identifier".equals(expression.getLanguage()) && expression.hasExpression()
            && expression.getExpression().matches("CRL retention " + kind + " [0-9a-f]{64}");
    }

    private Set<String> passiveProfiles(Bundle first) {
        Set<String> profiles = new HashSet<>();
        var plans = resources(definitions, PlanDefinition.class);
        for (var group : resources(first, RequestGroup.class)) {
            if (group.getInstantiatesCanonical().size() != 1 || !subject.equals(group.getSubject().getReference())) continue;
            String canonical = group.getInstantiatesCanonical().get(0).getValue();
            var matches = plans.stream().filter(p -> p.hasUrl() &&
                (p.getUrl() + (p.hasVersion() ? "|" + p.getVersion() : "")).equals(canonical)).toList();
            if (matches.size() != 1) continue;
            // A called decision has its own retention siblings. Only its evaluated
            // reach predicates with no current answer can gain a presence child.
            Set<String> reached = new HashSet<>();
            for (var action : group.getAction()) {
                if (action.hasAction() || action.getCondition().size() != 1) continue;
                var condition = action.getConditionFirstRep();
                var values = condition.getExtensionsByUrl("http://hl7.org/fhir/uv/cpg/StructureDefinition/cpg-action-condition-result");
                if (values.size() == 1 && values.get(0).getValue() instanceof BooleanType value
                    && Boolean.TRUE.equals(value.getValue()) && condition.hasExpression())
                    reached.add(condition.getExpression().getExpression());
            }
            collectPassiveProfiles(matches.get(0), reached, profiles);
        }
        return profiles;
    }

    private static void collectPassiveProfiles(PlanDefinition definition, Set<String> reached, Set<String> profiles) {
        for (var reach : definition.getAction()) {
            if (!retention(reach, "reach") || reach.getAction().size() != 1) continue;
            if (!reached.contains(reach.getConditionFirstRep().getExpression().getExpression())) continue;
            var presence = reach.getActionFirstRep();
            if (!retention(presence, "presence") || presence.getAction().size() != 1) continue;
            var inputs = presence.getActionFirstRep().getInput();
            if (inputs.size() == 1 && inputs.get(0).getProfile().size() == 1)
                profiles.add(inputs.get(0).getProfile().get(0).getValue().split("[|]", 2)[0]);
        }
    }

    // The automatic submission has no edits. A blank with no retired source
    // must not assert a new valueless Observation. Keep the full Questionnaire
    // so the service can ask the question again. Never infer a user clear here.
    private static void omitUntouched(Questionnaire form, QuestionnaireResponse qr, Set<String> candidates) {
        String extract = "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-definitionExtract";
        if (candidates.isEmpty() || form.hasExtension(extract)) return;
        Map<String, Questionnaire.QuestionnaireItemComponent> questions = new HashMap<>();
        Set<String> profiles = new HashSet<>(), links = new HashSet<>();
        for (var q : form.getItem()) {
            if (q.getRepeats() || q.hasItem() || !q.hasLinkId() || questions.put(q.getLinkId(), q) != null) return;
            if (q.hasDefinition() && !profiles.add(q.getDefinition().split("[|#]", 2)[0])) return;
        }
        for (var item : qr.getItem()) {
            if (!links.add(item.getLinkId()) || item.hasItem() || item.getAnswer().stream().anyMatch(a -> a.hasItem())) return;
        }
        qr.getItem().removeIf(item -> {
            var q = questions.get(item.getLinkId());
            if (q == null || q.getType() != Questionnaire.QuestionnaireItemType.CHOICE || q.hasInitial()
                || item.hasExtension() || item.hasModifierExtension() || !item.getAnswer().isEmpty()
                || !q.hasDefinition() || !q.getDefinition().equals(item.getDefinition())
                || !q.getDefinition().endsWith("#Observation.value[x]")) return false;
            var bindings = q.getExtensionsByUrl(extract);
            if (bindings.size() != 1 || !(bindings.get(0).getValue() instanceof CanonicalType binding)) return false;
            return binding.hasValue() && (binding.getValue() + "#Observation.value[x]").equals(q.getDefinition())
                && candidates.contains(binding.getValue().split("[|]", 2)[0]);
        });
    }

    private QuestionnaireResponse next(QuestionnaireResponse qr, String[][] owners) {
        // Keep the patient and request context available to the local service.
        // Only the response containing the current form is submitted to Smile.
        Bundle repo = definitions.copy();
        repo.getEntry().removeIf(e -> e.getResource() instanceof Questionnaire);
        Set<String> profiles = new HashSet<>();
        Questionnaire form = (Questionnaire) qr.getContained().get(0);
        presented(form.getItem(), profiles);
        Set<String> questions = new HashSet<>(profiles);
        if (owners != null) for (var definition : resources(definitions, PlanDefinition.class))
            questionProfiles(definition.getAction(), questions);
        Set<String> untouched = owners == null ? null : passiveProfiles(decision);
        decision = null;
        if (owners != null) require(owners.length == data.getEntry().size(), "Source inventory mismatch");
        for (int i = 0; i < data.getEntry().size(); i++) {
            var entry = data.getEntry().get(i);
            Resource r = entry.getResource();
            if (r instanceof Patient || r instanceof QuestionnaireResponse) continue;
            boolean projected = r.getMeta().getProfile().stream()
                .anyMatch(p -> questions.contains(p.getValue().split("[|]", 2)[0]));
            if (r instanceof Observation && (projected || (owners != null && Arrays.stream(owners[i]).anyMatch(profiles::contains)))) {
                if (owners != null) {
                    untouched.removeAll(Arrays.asList(owners[i]));
                    for (var profile : r.getMeta().getProfile()) untouched.remove(profile.getValue().split("[|]", 2)[0]);
                }
                continue;
            }
            repo.addEntry(entry.copy());
        }
        if (owners != null) omitUntouched(form, qr, untouched);
        qr.setStatus(QuestionnaireResponse.QuestionnaireResponseStatus.INPROGRESS);
        if (!qr.hasAuthored()) qr.setAuthored(new Date());
        // Crossing the FHIR wire resolves contained references just as in the real client.
        var parser = ctx.newJsonParser();
        var input = parser.parseResource(QuestionnaireResponse.class, parser.encodeResourceToString(qr));
        return new NextService(new InMemoryFhirRepository(ctx, repo)).nextQuestion(input);
    }

    private void checkRoute(Bundle first) {
        var before = resources(first, RequestGroup.class);
        var after = resources(decision, RequestGroup.class);
        require(before.size() == after.size(), "Submission changed the saved case route");
        for (int i = 0; i < before.size(); i++) {
            var a = before.get(i);
            var b = after.get(i);
            require(Objects.equals(a.getId(), b.getId()) && Base.compareDeep(a.getAction(), b.getAction(), true),
                "Submission changed the saved case route");
        }
    }

    Parameters run(String operation, String repoFile) throws java.io.IOException {
        QuestionnaireResponse response = null;
        Bundle first = null;
        try {
            if (operation.equals("--next-question")) {
                var qr = single(data, QuestionnaireResponse.class);
                var forms = resources(definitions, Questionnaire.class).stream()
                    .filter(q -> q.hasUrl() && q.getUrl().equals(qr.getQuestionnaire().split("[|]", 2)[0])).toList();
                require(forms.size() == 1, "Missing or ambiguous submitted form");
                response = next(contained(forms.get(0), qr), null);
            } else {
                require(resources(data, QuestionnaireResponse.class).isEmpty(), "Package cannot include a submitted response");
                response = start();
                if (operation.equals("--dtr-case")) {
                    first = decision;
                    require(first != null, "No package evaluation");
                    var owners = new com.fasterxml.jackson.databind.ObjectMapper()
                        .readValue(new java.io.File(repoFile + ".sources"), String[][].class);
                    response = next(response, owners);
                }
            }
        } catch (NoForm terminal) {
            response = null;
        }
        require(decision != null, "No local evaluation");
        if (first != null) checkRoute(first);
        if (response != null) {
            require(response.getContained().size() == 1 && response.getContained().get(0) instanceof Questionnaire &&
                subject.equals(response.getSubject().getReference()), "Unexpected returned questionnaire response");
            var form = (Questionnaire) response.getContained().get(0);
            require(formUrl.equals(form.getUrl()) && ("#" + form.getIdElement().getIdPart()).equals(response.getQuestionnaire()),
                "Unexpected returned form identity");
            // Detach the service pair. Keep the decision's RequestGroups, Tasks and diagnostics.
            response = response.copy();
            response.getContained().clear();
            response.setQuestionnaire(formUrl + (form.hasVersion() ? "|" + form.getVersion() : ""));
            form = form.copy();
            form.setId(plan.getIdElement().getIdPart());
            for (var e : decision.getEntry()) {
                if (e.getResource() instanceof Questionnaire) e.setResource(form);
                else if (e.getResource() instanceof QuestionnaireResponse) e.setResource(response);
            }
        }
        var result = new Parameters();
        result.addParameter().setName("return").setResource(decision);
        result.addParameter().setName("dtr-operation").setValue(new CodeType(operation.substring(2)));
        return result;
    }
}
