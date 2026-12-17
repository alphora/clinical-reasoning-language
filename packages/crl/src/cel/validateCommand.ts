// REFACTOR:grounded: explicit CLI/MCP validation shares suite checks and advisory CRE warnings.
// Automatic editor diagnostics continue to use the standalone validator.
import { resolve } from "node:path";
import { validateCEL, validateCELFile, type CELValidationResult } from "./validator";
import { celSuiteRole, inspectCelSuite, type CelSuiteFile } from "./suite";
import { canonicalizeFsPath } from "../imports/paths";
import { mvOffPathWarnings } from "./offPathWarnings";
import { projectCaseList } from "./caseLists";

export function validateCelCommand(filePath: string, options: { soft?: boolean } = {}) {
  const p = resolve(filePath);
  const classified = celSuiteRole(p);
  const physical: { file: CelSuiteFile; checked: CELValidationResult }[] = [];
  const selection = classified ? inspectCelSuite(p, classified, {
    ...options, collect: (file, checked) => physical.push({ file, checked }),
  }) : undefined;
  if (physical.length) {
    const anchor = canonicalizeFsPath(p);
    const graph = physical.find(({ file }) => file.path === anchor)?.file.graph ?? validateCELFile(p, options).graph;
    const errors = physical.flatMap(({ file, checked }) => checked.errors.map(d => ({ ...d, filePath: d.filePath ?? file.path })));
    const warnings = physical.flatMap(({ file, checked }) => checked.warnings.map(d => ({ ...d, filePath: d.filePath ?? file.path })));
    const extra = selection && !selection.ok ? selection.diagnostics.filter(d => d.code !== "invalid-cel" || !errors.length) : [];
    const advice = selection?.ok ? mvOffPathWarnings(projectCaseList(selection.suite)) : [];
    return { graph, errors: [...errors, ...extra], warnings: [...warnings, ...advice] };
  }
  const result = validateCELFile(p, options);
  const suiteErrors = selection && !selection.ok ? selection.diagnostics : [];
  const results = selection?.ok
    ? selection.suite.files.map(file => {
      const checked = validateCEL(file.graph, options);
      return {
        errors: checked.errors.map(d => ({ ...d, filePath: d.filePath ?? file.path })),
        warnings: checked.warnings.map(d => ({ ...d, filePath: d.filePath ?? file.path })),
      };
    }) : [result];
  const advice = selection?.ok && classified === "mv" ? mvOffPathWarnings(selection.suite) : [];
  return { ...result, errors: [...results.flatMap(r => r.errors), ...suiteErrors], warnings: [...results.flatMap(r => r.warnings), ...advice] };
}
