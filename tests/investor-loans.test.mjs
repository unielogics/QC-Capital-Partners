import assert from "node:assert/strict";
import test from "node:test";
import { canReadInvestorLoans, loanDocumentPath, loanKey, loanMoney, loanDate, statusLabel, accessDenied, loanReportDateError, loanReportPath, loanReportFilename } from "../src/lib/investorLoans.ts";

const auth = { role: "capital_partner" };
const member = { role: "capital_partner", preview: false, member_id: "member-1", status: "approved", gate: { cleared: true, suspended: false } };

test("assigned loans require an approved real investor member, never operator preview", () => {
  assert.equal(canReadInvestorLoans(auth, member), true);
  for (const override of [{ preview: true }, { role: "super_admin" }, { member_id: null }, { status: "waiting" }, { gate: { cleared: false } }, { gate: { cleared: true, suspended: true } }]) {
    assert.equal(canReadInvestorLoans(auth, { ...member, ...override }), false);
  }
  assert.equal(canReadInvestorLoans({ role: "super_admin" }, member), false);
  assert.equal(canReadInvestorLoans(null, member), false);
  assert.equal(canReadInvestorLoans(auth, null), false);
});

test("loan cache keys isolate viewer sessions and exact loans", () => {
  assert.notDeepEqual(loanKey("investor-a:session-1", "loan:one"), loanKey("investor-b:session-1", "loan:one"));
  assert.notDeepEqual(loanKey("investor-a:session-1", "loan:one"), loanKey("investor-a:session-2", "loan:one"));
  assert.notDeepEqual(loanKey("investor-a:session-1", "loan:one"), loanKey("investor-a:session-1", "loan:two"));
});

test("documents can only use the exact loan's capital document endpoints", () => {
  assert.equal(loanDocumentPath("one", "/capital/loans/one/documents/receipt:123/content", true), "/capital/loans/one/documents/receipt:123/content?download=true");
  assert.equal(loanDocumentPath("one", "/capital/loans/one/documents/bucket:123/url?download=true", false), "/capital/loans/one/documents/bucket:123/url?download=false");
  for (const path of ["https://evil.test/capital/loans/one/documents/x", "//evil.test/file", "/capital/loans/two/documents/file/url", "/capital/loans/one/documents/../../two/documents/x", "/capital/loans/one/documents/%2e%2e/%2e%2e/file", "/capital/loans/one/documents/x%2fy/url", "/application-profiles/one/evidence", "/capital/loans/one/documents/x/url#fragment"]) {
    assert.throws(() => loanDocumentPath("one", path, false));
  }
});

test("unknown loan values remain unknown and zero balances stay visible", () => {
  assert.equal(loanMoney(null), "Not established");
  assert.equal(loanMoney(Number.NaN), "Not established");
  assert.equal(loanMoney(0), "$0.00");
  assert.equal(loanMoney(-1250), "-$12.50");
  assert.equal(loanDate("2026-12-01"), "Dec 1, 2026");
  assert.equal(loanDate("invalid"), "—");
  assert.equal(statusLabel(null), "Not established");
});

test("denied resources clear access while service errors remain retryable", () => {
  for (const status of [401, 403, 404]) assert.equal(accessDenied({ status }), true);
  assert.equal(accessDenied({ status: 503 }), false);
  assert.equal(accessDenied(null), false);
});

test("loan reports default to all activity and support independent inclusive date bounds", () => {
  const today = "2026-12-02";
  assert.equal(loanReportPath("one", "", "", today), "/capital/loans/one/report.pdf");
  assert.equal(loanReportPath("one", "2026-10-01", "", today), "/capital/loans/one/report.pdf?from_date=2026-10-01");
  assert.equal(loanReportPath("one", "", "2026-11-01", today), "/capital/loans/one/report.pdf?to_date=2026-11-01");
  assert.equal(loanReportPath("one", today, today, today), "/capital/loans/one/report.pdf?from_date=2026-12-02&to_date=2026-12-02");
  assert.equal(loanReportDateError("2024-02-29", "", today), "");
});

test("invalid, reversed and future report dates cannot produce requests", () => {
  const today = "2026-12-02";
  for (const [from, to] of [["2026-02-30", ""], ["", "2026-13-01"], ["0000-01-01", ""], ["12/01/2026", ""], ["2026-12-02", "2026-12-01"], ["2026-12-03", ""], ["", "2026-12-03"]]) {
    assert.notEqual(loanReportDateError(from, to, today), "");
    assert.throws(() => loanReportPath("one", from, to, today));
  }
});

test("report filenames preserve useful references without filesystem separators", () => {
  assert.equal(loanReportFilename("QC-123", "", "", "2026-12-02"), "loan-summary-QC-123-start-to-2026-12-02.pdf");
  assert.equal(loanReportFilename("Loan/name: bad", "2026-01-01", "2026-02-01", "2026-12-02"), "loan-summary-Loan_name__bad-2026-01-01-to-2026-02-01.pdf");
});
