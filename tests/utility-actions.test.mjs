import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const cache = new Map();
let pending = false, granted = true;
const mocks = {
  "@/lib/useInvestorLoanReport": { useInvestorLoanReport: () => ({ pending, error: "", download() {}, cancel() {} }) },
  "@/lib/hooks": { useApiQuery: () => ({ data: { access: { state: granted ? "granted" : "locked" }, groups: [], originals: [{ file_id: "source-1", file_name: "Business tax return.pdf", year: 2025, version: 2 }], summaries: { bank_activity: [], tax_years: [] } }, isFetching: pending, refetch() {} }) },
  "@/lib/useDocumentLink": { useDocumentLink: () => ({ pending, open: async () => {} }) },
};

// Transpile the actual TSX with the repository's existing TypeScript dependency.
// Only network hooks and CSS are replaced; native elements and React hooks are real.
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} }; cache.set(file, module);
  const code = ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2022 } }).outputText;
  const scopedRequire = name => {
    if (name in mocks) return mocks[name];
    if (name.endsWith(".css")) return new Proxy({}, { get: (_, key) => key === "__esModule" ? false : String(key) });
    if (name.startsWith("@/") || name.startsWith(".")) {
      const base = name.startsWith("@/") ? path.join(root, "src", name.slice(2)) : path.resolve(path.dirname(file), name);
      const target = [base, `${base}.tsx`, `${base}.ts`].find(candidate => existsSync(candidate));
      if (!target) throw new Error(`Unresolved actual component import ${name}`);
      return load(target);
    }
    return require(name);
  };
  vm.runInThisContext(`(function(require,module,exports){${code}\n})`, { filename: file })(scopedRequire, module, module.exports);
  return module.exports;
}
const { UtilityAction } = load(path.join(root, "src/components/UtilityAction.tsx"));
const { LoanReportDownload } = load(path.join(root, "src/components/loans/LoanReportDownload.tsx"));
const { OfferingFileCockpit } = load(path.join(root, "src/components/OfferingFileCockpit.tsx"));
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));

test("utility icons preserve native button attributes and contextual accessible names", () => {
  const html = render(UtilityAction, { icon: "view", label: "View payment receipt.pdf", id: "receipt", "aria-describedby": "receipt-help", "data-testid": "file-view" });
  assert.match(html, /type="button"/); assert.match(html, /aria-label="View payment receipt.pdf"/);
  assert.match(html, /aria-describedby="receipt-help"/); assert.match(html, /data-testid="file-view"/);
  assert.match(html, /aria-hidden="true"/); assert.match(html, /focusable="false"/);
  assert.doesNotMatch(html, />View payment receipt\.pdf</);
});

test("busy actions remain native disabled buttons with a focusable explanation", () => {
  const html = render(UtilityAction, { icon: "download", label: "Preparing report…", busy: true, type: "submit" });
  assert.match(html, /role="group" tabindex="0" aria-label="Preparing report…"/);
  assert.match(html, /type="submit"/); assert.match(html, /disabled=""/); assert.match(html, /aria-busy="true"/);
});

test("report download keeps its native submit, date fields and activity explanation", () => {
  pending = false;
  const html = render(LoanReportDownload, { scope: "investor:loan-1", loanId: "loan-1", reference: "QC-101", asOf: "2026-12-04", onDenied() {} });
  assert.match(html, /type="submit"[^>]+aria-label="Download report"/);
  assert.match(html, /Activity from/); assert.match(html, /Activity to/); assert.match(html, /max="2026-12-04"/);
  assert.match(html, /Balances reflect the report generation date/);
  assert.doesNotMatch(html, />Download report</);
});

test("pending report still exposes cancellation and preparing status", () => {
  pending = true;
  const html = render(LoanReportDownload, { scope: "investor:loan-1", loanId: "loan-1", reference: "QC-101", asOf: "2026-12-04", onDenied() {} });
  assert.match(html, /type="submit"[^>]+disabled=""[^>]+aria-label="Preparing report…"/);
  assert.match(html, />Cancel download<\/button>/); assert.match(html, /role="status"/);
  pending = false;
});

test("approved originals retain per-file View and Download names and refresh action", () => {
  granted = true;
  const html = render(OfferingFileCockpit, { listingRef: "offering-1", viewerId: "investor-1", enabled: true });
  for (const label of ["View Business tax return.pdf", "Download Business tax return.pdf", "Refresh document access"]) assert.ok(html.includes(`aria-label="${label}"`));
  assert.doesNotMatch(html, />Download<\/button>|>View<\/button>/);
});

test("locked or disabled access does not expose original-document actions", () => {
  granted = false;
  for (const enabled of [true, false]) {
    const html = render(OfferingFileCockpit, { listingRef: "offering-1", viewerId: "investor-1", enabled });
    assert.doesNotMatch(html, /aria-label="(?:View|Download) Business tax return.pdf"/);
  }
  granted = true;
});
