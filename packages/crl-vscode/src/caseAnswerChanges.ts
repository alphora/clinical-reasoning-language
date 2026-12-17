import type { Fhir, InteractiveResult } from "./interactiveQuestionnaire";

// REFACTOR:grounded: compare the saved answers the reviewer has actually seen.
// A generated form can renumber questions and change its URL when the branch changes.
export interface CaseChange {
  linkId: string;
  previous?: string;
  manual?: 'different' | 'cleared' | 'added' | 'absent';
}
interface Answer { linkId: string; value: string; label: string; defined: boolean; answered: boolean }
interface Snapshot { form: string; items: Map<string, Answer | undefined>; allDefined: boolean }

// Injected in the webview as well as used by the extension. Keep its helpers local.
export function caseAnswerSnapshot(q: Fhir, qr: Fhir): Snapshot {
  function answerValue(answer: Fhir, question: Fhir) {
    const type = Object.keys(answer).find(key => /^value[A-Z]/.test(key));
    if (!type) return;
    const value = answer[type];
    if (value == null) return;
    if (type === "valueCoding") {
      const { system, version, code, display } = value;
      if (!code) return;
      const option = question.answerOption?.find((o: Fhir) =>
        o.valueCoding?.code === code && o.valueCoding.system === system);
      return { key: [type,system,version,code], label: display || option?.valueCoding.display || code };
    }
    if (type === "valueQuantity") {
      const { value: number, comparator, system, code, unit } = value;
      if (number == null) return;
      return { key: [type,comparator,number,system,code || unit],
        label: (comparator || "") + number + (unit || code ? " " + (unit || code) : "") };
    }
    if (!["boolean","number","string"].includes(typeof value)) return;
    return { key: [type,value], label: typeof value === "boolean" ? (value ? "Yes" : "No") : String(value) };
  }
  const result: Snapshot["items"] = new Map();
  const responses = new Map<string,Fhir | undefined>();
  const collect = (items: Fhir[] = []) => {
    for (const item of items) {
      responses.set(item.linkId, responses.has(item.linkId) ? undefined : item);
      collect(item.item);
      for (const answer of item.answer ?? []) collect(answer.item);
    }
  };
  collect(qr.item);
  const questions: Fhir[] = [], repeated = new Set<string>(), seen = new Set<string>();
  function visit(items: Fhir[] = [], repeats = false) {
    for (const item of items) {
      if (repeats || item.repeats || seen.has(item.linkId)) repeated.add(item.linkId);
      seen.add(item.linkId);
      if (item.type !== "group" && item.type !== "display") questions.push(item);
      visit(item.item, repeats || !!item.repeats);
    }
  }
  visit(q.item);
  for (const item of questions) {
    const linkId = item.linkId;
    const key = JSON.stringify(item.definition ? ["definition",item.definition]
      : ["local",q.url,q.version,linkId,item.text]);
    const response = responses.get(linkId);
    // An ambiguous occurrence is neither new nor safe to compare.
    if (result.has(key) || repeated.has(linkId) || (responses.has(linkId) && !response)
      || (response?.definition && response.definition !== item.definition)) {
      result.set(key,undefined);
      continue;
    }
    const values = [];
    for (const answer of response?.answer ?? []) {
      const value = answerValue(answer,item);
      if (value) values.push(value);
    }
    if (values.length !== (response?.answer?.length ?? 0)) { result.set(key,undefined); continue; }
    result.set(key,{linkId, defined:!!item.definition, answered:values.length>0, value:JSON.stringify(values.map(v => v.key)),
      label: values.map(v => v.label).join(", ") || "No answer"});
  }
  return {form:JSON.stringify([q.url,q.version]),items:result,allDefined:questions.every(item=>!!item.definition)};
}

/** Both arguments must come from the same representation (saved or rendered). */
export function compareCaseAnswers(against: Snapshot | undefined, answers: Snapshot, edited = false): CaseChange[] {
  const changes:CaseChange[]=[];
  if (against) for (const [key,current] of answers.items) {
    if (!current) continue;
    const old=against.items.get(key);
    const {linkId}=current;
    if (!against.items.has(key)) {
      // An adaptive branch can reuse a question number for a different concept.
      if (edited) {
        if (current.defined && against.allDefined) changes.push({linkId,manual:current.answered?'added':'absent'});
      } else if (current.defined || answers.form===against.form) changes.push({linkId});
    } else if (old && old.value!==current.value) {
      if (!edited) changes.push({linkId,previous:old.label});
      else if (old.answered) changes.push({linkId,previous:old.label,manual:current.answered?'different':'cleared'});
      else changes.push({linkId,manual:'added'});
    }
  }
  return changes;
}

/** Panel-local. Never promote a superseded or failed mount to the next comparison. */
export function caseAnswerComparison() {
  let last: { id:string; answers:Snapshot } | undefined, previous: Snapshot | undefined;
  let pending: { id:string; answers:Snapshot; against?:Snapshot; evaluation:string } | undefined;
  return {
    reset() { previous=last=pending=undefined; },
    discardPending() { pending=undefined; },
    prepare(id:string, evaluation:string, result:InteractiveResult): CaseChange[] {
      pending=undefined;
      if (!result.questionnaire || !result.response) return [];
      const answers=caseAnswerSnapshot(result.questionnaire,result.response);
      const against=last?.id===id ? previous : last?.answers;
      pending={id,evaluation,answers,against};
      return compareCaseAnswers(against,answers);
    },
    mounted(evaluation:string) {
      if (pending?.evaluation!==evaluation) return;
      previous=pending.against;
      last={id:pending.id,answers:pending.answers};
      pending=undefined;
    }
  };
}
