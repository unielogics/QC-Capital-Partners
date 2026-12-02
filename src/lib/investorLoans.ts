import type { AuthMe, Me } from "./types";

export type InvestorLoan = {
  id: string; business_name: string | null; borrower_name: string | null;
  closed_on: string; maturity_date: string | null; original_principal_cents: number;
  outstanding_principal_cents: number | null; rate_pct: number | null; status: string;
  next_due_on: string | null; next_due_cents: number | null; past_due_cents: number;
  days_past_due: number; due_this_month_cents: number; closing_reference: string | null;
  creditor_name: string | null; refinanced_by_id: string | null; refinanced_on: string | null;
};
export type InvestorLoanList = {
  as_of: string; items: InvestorLoan[]; total: number;
  summary: { loan_count: number; active_loan_count: number; outstanding_principal_cents: number | null;
    known_outstanding_principal_cents: number; unallocated_principal_count: number;
    due_this_month_cents: number; past_due_cents: number; overdue_count: number };
};
export type InvestorLoanDetail = InvestorLoan & { as_of: string; currency: string };
export type InvestorInstallment = {
  id: string; sequence: number; due_date: string; amount_cents: number; principal_cents: number | null;
  paid_cents: number; remaining_cents: number; refinanced_cents: number; status: string; days_past_due: number;
};
export type InvestorPayment = {
  id: string; installment_id: string; method: "manual" | "plaid_ach" | "client_credit"; status: string;
  date: string; amount_cents: number; credited_cents: number; refunded_cents?: number; reference?: string | null;
};
export type InvestorCharge = {
  id: string; label: string | null; method: string | null; value: number | string | null; timing: string | null; payer: string | null;
  recipient_role: string | null; basis: string | null; total_amount?: number | string | null;
};
export type InvestorLedger = {
  as_of: string; summary: { scheduled_cents: number; paid_cents: number; remaining_scheduled_cents: number };
  installments: InvestorInstallment[]; history: InvestorPayment[];
  cash_received_cents: number; noncash_credits_cents: number; charges: InvestorCharge[];
  late_fees: { id: string; installment_id: string; amount_cents: number; assessed_on: string;
    status: string; waived_at: string | null; waiver_reason: string | null }[];
};
export type InvestorLoanDocument = {
  id: string; kind: string; title: string; file_name: string; content_type: string | null;
  size_bytes: number | null; created_at: string | null; download_kind: "signed_url" | "pdf"; download_path: string;
};

export function canReadInvestorLoans(auth: AuthMe | null, me: Me | null) {
  return auth?.role === "capital_partner" && me?.role === "capital_partner" && !me.preview
    && Boolean(me.member_id) && me.status === "approved" && me.gate?.cleared === true && !me.gate.suspended;
}
export const loanKey = (viewer: string | null, scope: string) => ["investor-loans", viewer, scope] as const;
export const loanPath = (id?: string) => "/capital/loans" + (id ? "/" + encodeURIComponent(id) : "");
const validReportDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith("0000-")
  && !Number.isNaN(new Date(value + "T12:00:00Z").getTime())
  && new Date(value + "T12:00:00Z").toISOString().slice(0, 10) === value;
export function loanReportDateError(from: string, to: string, today: string) {
  if ((from && !validReportDate(from)) || (to && !validReportDate(to))) return "Enter valid activity dates.";
  if ((from && from > today) || (to && to > today)) return "Activity dates cannot be in the future.";
  if (from && to && from > to) return "The activity from date must be on or before the to date.";
  return "";
}
export function loanReportPath(id: string, from = "", to = "", today: string) {
  const error = loanReportDateError(from, to, today);
  if (error) throw new Error(error);
  const query = new URLSearchParams();
  if (from) query.set("from_date", from);
  if (to) query.set("to_date", to);
  return loanPath(id) + "/report.pdf" + (query.size ? "?" + query : "");
}
export function loanReportFilename(reference: string, from: string, to: string, today: string) {
  const safeReference = reference.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 80) || "loan";
  return `loan-summary-${safeReference}-${from || "start"}-to-${to || today}.pdf`;
}
export const loanHref = (id: string) => "/loans/" + encodeURIComponent(id);
export const loanTitle = (loan: InvestorLoan) => loan.business_name || loan.borrower_name || "Serviced loan";
export const statusLabel = (value: string | null | undefined) => value ? value.replaceAll("_", " ").replace(/^./, (first) => first.toUpperCase()) : "Not established";
export const statusClass = (value: string) => ["overdue", "past_due", "returned", "failed"].includes(value) ? "tag tag-danger"
  : ["current", "paid", "paid_in_full", "settled", "received", "funds_available"].includes(value) ? "tag tag-success"
    : ["pending", "processing", "partial", "needs_schedule", "due_today"].includes(value) ? "tag tag-warning" : "tag tag-neutral";
export function loanMoney(cents: number | null | undefined, currency = "USD") {
  if (cents == null || !Number.isFinite(cents)) return "Not established";
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2 }).format(cents / 100);
}
export function loanDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? value + "T12:00:00Z" : value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
}
/** Only endpoints for this exact loan may be used to retrieve a document. */
export function loanDocumentPath(loanId: string, path: string, download: boolean) {
  const prefix = loanPath(loanId) + "/documents/";
  const url = new URL(path, "https://loan.invalid");
  if (!path.startsWith(prefix) || url.origin !== "https://loan.invalid" || url.hash
    || !url.pathname.startsWith(prefix) || /(?:%2f|%5c|\\)/i.test(path)) throw new Error("This document is unavailable for this loan.");
  if (download) url.searchParams.set("download", "true");
  else url.searchParams.set("download", "false");
  return url.pathname + url.search;
}
export function accessDenied(error: unknown) {
  return Boolean(error && typeof error === "object" && "status" in error && [401, 403, 404].includes(Number(error.status)));
}
