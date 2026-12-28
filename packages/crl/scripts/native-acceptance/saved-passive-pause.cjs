// REFACTOR:grounded. Run the real saved-case adapter on a passive input reached
// later as an ordinary question. No mocked apply results or QR rewriting.
// node scripts/native-acceptance/saved-passive-pause.cjs <engine.jar> [installed CRL root]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const sources = path.resolve(__dirname, '../..');
const root = path.resolve(process.argv[3] || sources);
const results = name => require(path.join(root, 'dist/results', name));
const { driverArgs, driverDir } = results('driver');
const { dtrSourceProfiles } = results('dtrSources');
const { parseDriverStdout, hasDtrCaseEcho } = results('repoBundle');
const { dtrDecision } = results('runProducer');
const engine = path.resolve(process.argv[2]);
const dtr = process.env.CRL_DTR_JAR || path.join(path.dirname(engine), 'cdr-prior-auth-dtr-2026.11.R01.jar');
const file = path.join(sources, 'test/acceptance/passive-retention/progressive/src/crl/synthetic-interview.crl');
const { emitCrlBundle } = require(path.join(root, 'dist/index.js'));
const original = emitCrlBundle(file, { localReview: true });
assert(original.success, JSON.stringify(original.diagnostics));
const subject = { reference: 'Patient/synthetic' };
const coding = (system, code) => ({ coding: [{ system, code }] });
const answer = (id, value) => ({
  resourceType: 'Observation', id, status: 'final', subject,
  code: coding('https://example.org/interview/CodeSystem/synthetic-interview-local', id),
  ...(value == null ? {} : { valueCodeableConcept: coding('urn:synthetic:four-answers', value) })
});
const temp = fs.realpathSync(require('node:os').tmpdir());
const scratch = fs.mkdtempSync(path.join(temp, 'crl-saved-pause-'));
const repoPath = path.join(scratch, 'repository.json');

function run(label, extra, corrupt = false, emitted = original) {
  const data = [
    { resourceType: 'Patient', id: 'synthetic' },
    { resourceType: 'ServiceRequest', id: 'request', status: 'active', intent: 'order', subject,
      code: coding('urn:synthetic:request', 'included') },
    answer('g', 'true'), ...extra
  ];
  const owners = data.map(r => r.meta?.profile ? [] : dtrSourceProfiles(emitted.dtrSources, r));
  // Fault injection: falsely retire the independent order with G. Losing
  // the prerequisite changes the actual decision and must still fail.
  if (corrupt) owners[1] = owners[2];
  const bundle = structuredClone(emitted.bundle);
  const split = bundle.entry.length;
  bundle.entry.push(...data.map(resource => ({ resource })));
  fs.writeFileSync(repoPath, JSON.stringify(bundle));
  fs.writeFileSync(repoPath + '.sources', JSON.stringify(owners));
  const args = driverArgs({
    engineJarPath: engine, dtrJar: dtr, loaderPath: driverDir(), repoPath,
    planDefinitionId: 'synthetic-interview', subjectReference: subject.reference,
    dtrCaseSplit: split, jvmFlags: ['-Xmx512m', '-Djava.io.tmpdir=' + scratch]
  });
  const result = spawnSync('java', args, { windowsHide: true, encoding: 'utf8', maxBuffer: 8 << 20, timeout: 180000 });
  assert.ifError(result.error);
  if (corrupt) {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /CRL DTR: Submission changed the saved case route/);
    console.log(label, 'route change rejected');
    return;
  }
  assert.equal(result.status, 0, label + ': ' + result.stderr.slice(-1500));
  const params = parseDriverStdout(result.stdout);
  assert(hasDtrCaseEcho(params));
  const all = params.parameter.find(p => p.name === 'return').resource.entry.map(e => e.resource);
  const one = type => {
    const items = all.filter(r => r.resourceType === type);
    assert.equal(items.length, 1, type);
    return items[0];
  };
  const q = one('Questionnaire'), qr = one('QuestionnaireResponse');
  const group = all.find(r => r.resourceType === 'RequestGroup' && r.id === 'synthetic-interview');
  assert(group);
  const byId = new Map(qr.item.map(i => [i.linkId, i]));
  assert.equal(byId.size, qr.item.length);
  const names = q.item.map(i => i.text);
  const codes = q.item.map(i => {
    const response = byId.get(i.linkId);
    assert(response && response.definition === i.definition);
    byId.delete(i.linkId);
    return response.answer?.[0]?.valueCoding?.code ?? null;
  });
  assert.equal(byId.size, 0);
  const tasks = all.filter(r => r.resourceType === 'Task').length;
  console.log(label, names, codes, qr.status, tasks);
  const child = all.find(r => r.resourceType === 'RequestGroup' &&
    r.instantiatesCanonical?.[0]?.endsWith('/synthetic-interview-child|0.0.0'));
  return { names, codes, tasks, status: qr.status, group, child, decision: dtrDecision(params, group.id, emitted.localReview) };
}

// Reuse the same questions with the passive check in a called decision.
function checkChild() {
  const source = path.join(scratch, 'src/crl/synthetic-interview.crl');
  fs.mkdirSync(path.dirname(source), { recursive: true });
  fs.copyFileSync(path.resolve(path.dirname(file), '../../package.json'), path.join(scratch, 'package.json'));
  const target = 'https://example.org/interview/PlanDefinition/parent';
  fs.writeFileSync(source, fs.readFileSync(file, 'utf8').split('decision "Assess":')[0] + `decision "Assess":
first:
- when "G" then use decision "Child".
- otherwise then recommend activity "Unmet".
decision "Child":
first:
- when "Current Uncertainty" then recommend activity "Unmet".
- when ( "A" or "B" ) then use decision canonical \`${target}\`.
- otherwise then recommend activity "Unmet".
`);
  const emitted = emitCrlBundle(source, { localReview: true });
  assert(emitted.success, JSON.stringify(emitted.diagnostics));
  for (const value of ['false', 'true']) {
    const row = run('child B=' + value, [answer('b', value)], false, emitted);
    assert.deepEqual(row.codes, ['true', null, value]);
    assert.equal(row.child.action.find(a => a.title === 'Retain available A').action, undefined);
    assert.equal(row.status, 'in-progress');
    assert.equal(row.tasks, 0);
    assert.equal(row.decision.terminal, value === 'true');
    if (value === 'true') {
      const steps = emitted.localReview.actions;
      assert.deepEqual(row.decision.canonicalHandoff, { target, path: ['local-decision','canonical-terminal']
        .map(kind => steps.find(step => step.kind === kind).actionId) });
    }
  }
}

try {
  checkChild();
  run('changed prerequisite', [answer('a', 'true')], true);
  run('changed prerequisite at pause', [], true);
  const a = run('missing A', []);
  assert.deepEqual(a.names, ['Synthetic G?', 'Synthetic A?']);
  assert.deepEqual(a.codes, ['true', null]);
  const b = run('missing B', [answer('a', 'false')]);
  assert.deepEqual(b.names, [...a.names, 'Synthetic B?']);
  assert.deepEqual(b.codes, ['true', 'false', null]);
  const interior = run('missing A with B', [answer('b', 'false')]);
  assert.deepEqual(interior.names, b.names);
  assert.deepEqual(interior.codes, ['true', null, 'false']);
  const supplied = run('supplied valueless A', [answer('a', null)]);
  assert.deepEqual(supplied.codes, a.codes);
  const retainedA = row => row.group.action.find(action => action.title === 'Retain available A');
  assert.equal(retainedA(a).action, undefined);
  assert.equal(retainedA(supplied).action[0].title, 'Current answer A');
  const profiled = answer('a', null);
  const [profile] = dtrSourceProfiles(original.dtrSources, profiled);
  profiled.meta = { profile: [profile + '|0.0.0'] };
  const versioned = run('profile-only valueless A', [profiled]);
  assert.deepEqual(versioned.codes, a.codes);
  assert.equal(retainedA(versioned).action[0].title, 'Current answer A');
  for (const pause of [a, b, interior, supplied, versioned]) {
    assert.equal(pause.decision.terminal, false);
    assert.equal(pause.status, 'in-progress');
    assert.equal(pause.tasks, 0);
    assert.match(JSON.stringify(pause.group.action[0]), /asked-unknown/);
  }
  const done = run('uncertain B', [answer('b', 'unknown-true')]);
  assert.deepEqual(done.codes, ['true', 'unknown-true']);
  assert.equal(done.tasks, 1);
  assert.equal(done.decision.actualDisposition, 'Unmet');
  assert.equal(done.status, 'completed');
} finally {
  assert.equal(fs.realpathSync(scratch), scratch);
  assert.equal(path.dirname(scratch), temp);
  fs.rmSync(scratch, { recursive: true, force: true });
}
