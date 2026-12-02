import type { InvestorLedger, InvestorLoanDetail, InvestorLoanList } from "./investorLoans";

const asOf = "2026-12-02";
const sampleLoans: InvestorLoanDetail[] = [
  { id: "demo-loan-1", business_name: "Ridgeway Manufacturing LLC", borrower_name: "Jordan Rivers", closed_on: "2026-09-01", maturity_date: "2027-09-01", original_principal_cents: 25000000, outstanding_principal_cents: 21000000, rate_pct: 11.25, status: "overdue", next_due_on: "2026-12-01", next_due_cents: 2250000, past_due_cents: 2250000, days_past_due: 1, due_this_month_cents: 2250000, closing_reference: "QC-DEMO-1001", creditor_name: "Qualified Commercial", refinanced_by_id: null, refinanced_on: null, as_of: asOf, currency: "USD" },
  { id: "demo-loan-2", business_name: "Northfield Holdings LLC", borrower_name: "Avery Lee", closed_on: "2026-11-01", maturity_date: "2027-11-01", original_principal_cents: 10000000, outstanding_principal_cents: null, rate_pct: 10, status: "current", next_due_on: "2026-12-15", next_due_cents: 900000, past_due_cents: 0, days_past_due: 0, due_this_month_cents: 900000, closing_reference: "QC-DEMO-1002", creditor_name: "Qualified Commercial", refinanced_by_id: null, refinanced_on: null, as_of: asOf, currency: "USD" },
  { id: "demo-loan-3", business_name: "Cedar Property Group", borrower_name: "Morgan Ellis", closed_on: "2025-12-01", maturity_date: "2026-12-01", original_principal_cents: 15000000, outstanding_principal_cents: 0, rate_pct: 11, status: "paid_in_full", next_due_on: null, next_due_cents: null, past_due_cents: 0, days_past_due: 0, due_this_month_cents: 0, closing_reference: "QC-DEMO-1003", creditor_name: "Qualified Commercial", refinanced_by_id: null, refinanced_on: null, as_of: asOf, currency: "USD" },
];

/** Invented records used only by the existing explicit API mock mode. */
export function investorLoansMock(path: string): unknown | undefined {
  const url = new URL(path, "https://mock.invalid");
  if (!url.pathname.startsWith("/capital/loans")) return undefined;
  if (url.pathname === "/capital/loans") {
    const q = (url.searchParams.get("q") || "").toLowerCase(), status = url.searchParams.get("status") || "all";
    const all = sampleLoans.filter(loan => (status === "all" || loan.status === status) && `${loan.business_name} ${loan.borrower_name}`.toLowerCase().includes(q));
    const offset = Number(url.searchParams.get("offset") || 0), limit = Number(url.searchParams.get("limit") || 40);
    const result: InvestorLoanList = { as_of: asOf, items: all.slice(offset, offset + limit), total: all.length,
      summary: { loan_count: all.length, active_loan_count: all.filter(loan => loan.status !== "paid_in_full").length,
        outstanding_principal_cents: all.some(loan => loan.outstanding_principal_cents == null) ? null : all.reduce((sum, loan) => sum + (loan.outstanding_principal_cents || 0), 0),
        known_outstanding_principal_cents: all.reduce((sum, loan) => sum + (loan.outstanding_principal_cents || 0), 0), unallocated_principal_count: all.filter(loan => loan.outstanding_principal_cents == null).length,
        due_this_month_cents: all.reduce((sum, loan) => sum + loan.due_this_month_cents, 0), past_due_cents: all.reduce((sum, loan) => sum + loan.past_due_cents, 0), overdue_count: all.filter(loan => loan.status === "overdue").length } };
    return result;
  }
  const match = url.pathname.match(/^\/capital\/loans\/([^/]+)(?:\/(.*))?$/);
  const loan = sampleLoans.find(item => item.id === match?.[1]);
  if (!match || !loan) throw Object.assign(new Error("Loan unavailable"), { status: 404 });
  if (!match[2]) return loan;
  if (match[2] === "report.pdf") return "%PDF-1.4\n% Mock investor loan summary\n%%EOF";
  if (match[2] === "payments") {
    const paid = loan.status === "paid_in_full";
    const ledger: InvestorLedger = { as_of: asOf, summary: { scheduled_cents: 27000000, paid_cents: paid ? 27000000 : 4500000, remaining_scheduled_cents: paid ? 0 : 22500000 }, cash_received_cents: paid ? 27000000 : 4400000, noncash_credits_cents: paid ? 0 : 100000,
      installments: Array.from({ length: 12 }, (_, index) => ({ id: `${loan.id}-i-${index + 1}`, sequence: index + 1, due_date: new Date(Date.UTC(2026, 9 + index, 1)).toISOString().slice(0, 10), amount_cents: 2250000, principal_cents: 2083333, paid_cents: paid || index < 2 ? 2250000 : 0, remaining_cents: paid || index < 2 ? 0 : 2250000, refinanced_cents: 0, status: paid || index < 2 ? "paid" : index === 2 ? "overdue" : "scheduled", days_past_due: !paid && index === 2 ? 1 : 0 })),
      history: [{ id: `${loan.id}-receipt`, installment_id: `${loan.id}-i-1`, method: "manual", status: "received", date: "2026-10-01", amount_cents: 2250000, credited_cents: 2250000, reference: "Wire receipt" }, { id: `${loan.id}-ach`, installment_id: `${loan.id}-i-2`, method: "plaid_ach", status: "settled", date: "2026-11-01", amount_cents: 2150000, credited_cents: 2150000 }, { id: `${loan.id}-credit`, installment_id: `${loan.id}-i-2`, method: "client_credit", status: "applied", date: "2026-11-01", amount_cents: 100000, credited_cents: 100000, reference: "Client credit" }],
      charges: [{ id: "origination", label: "Origination fee", method: "percent", value: 2, timing: "closing", payer: "borrower", recipient_role: "platform", basis: "loan_amount" }], late_fees: [{ id: "late-fee-1", installment_id: `${loan.id}-i-3`, amount_cents: 5000, assessed_on: "2026-12-02", status: "assessed", waived_at: null, waiver_reason: null }] };
    return ledger;
  }
  if (match[2] === "documents") return { items: [{ id: "accepted_terms:demo", kind: "accepted_terms", title: "Accepted loan terms", file_name: "Accepted loan terms.pdf", content_type: "application/pdf", size_bytes: 125000, created_at: loan.closed_on, download_kind: "pdf", download_path: `/capital/loans/${loan.id}/documents/accepted_terms:demo/content` }, { id: "receipt:demo", kind: "receipt", title: "October payment receipt", file_name: "October receipt.pdf", content_type: "application/pdf", size_bytes: 12000, created_at: "2026-10-01", download_kind: "pdf", download_path: `/capital/loans/${loan.id}/documents/receipt:demo/content` }] };
  if (match[2].startsWith("documents/") && match[2].endsWith("/content")) return "%PDF-1.4\n% Mock loan document\n%%EOF";
  throw Object.assign(new Error("Loan resource unavailable"), { status: 404 });
}
