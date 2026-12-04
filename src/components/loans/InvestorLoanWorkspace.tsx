"use client";

import Link from "next/link";
import { UtilityAction } from "@/components/UtilityAction";
import { useState } from "react";
import { LoanAccessMessage, LoanError, LoanMetric, LoanPager, LoanStatus } from "./LoanShared";
import { LoanReportDownload } from "./LoanReportDownload";
import { loanDate, loanMoney, loanPath, loanTitle, statusLabel, type InvestorLedger, type InvestorLoanDetail, type InvestorLoanDocument } from "@/lib/investorLoans";
import { useInvestorLoanQuery } from "@/lib/useInvestorLoans";
import { useInvestorLoanDocument } from "@/lib/useInvestorLoanDocument";

const views = ["Overview", "Schedule", "Payment history", "Credits & charges", "Documents"] as const;
type View = typeof views[number];
type Records = { loan: InvestorLoanDetail; ledger: InvestorLedger; documents: InvestorLoanDocument[] };

export function InvestorLoanWorkspace({ id }: { id: string }) {
  const query = useInvestorLoanQuery<Records>(`loan:${id}`, async read => {
    const [loan, ledger, documents] = await Promise.all([
      read<InvestorLoanDetail>(loanPath(id)), read<InvestorLedger>(loanPath(id) + "/payments"),
      read<{ items: InvestorLoanDocument[] }>(loanPath(id) + "/documents"),
    ]);
    return { loan, ledger, documents: documents.items };
  });
  const { member, allowed, data } = query;
  if (member.isResolving) return <p role="status" className="text-mutedFg">Loading your account…</p>;
  if (!allowed) return <LoanAccessMessage preview={member.preview} waiting={Boolean(member.me) && !member.error} />;
  return <section className="grid gap-5 min-w-0">
    <Link href="/loans" className="text-sm w-fit">← My loans</Link>
    {query.denied || query.isError ? <LoanError denied={query.denied} retry={query.retry} /> : !data ? <p role="status" className="text-mutedFg">Loading loan records…</p>
      : <LoanRecords key={`${member.viewerKey}:${id}`} data={data} scope={`${member.viewerKey}:${id}`} onDenied={query.deny} />}
  </section>;
}

function LoanRecords({ data, scope, onDenied }: { data: Records; scope: string; onDenied: () => void }) {
  const [view, setView] = useState<View>("Overview");
  const { loan, ledger } = data;
  const money = (cents: number | null | undefined) => loanMoney(cents, loan.currency);
  return <>
    <header className="flex justify-between gap-4 items-start flex-wrap"><div className="min-w-0"><span className="kicker">Loan servicing</span><h1 className="text-h1 m-0 break-words">{loanTitle(loan)}</h1><p className="text-mutedFg mt-2 mb-0">{[loan.closing_reference, loan.borrower_name !== loan.business_name && loan.borrower_name].filter(Boolean).join(" · ")}</p></div><div className="flex gap-2 flex-wrap"><LoanStatus value={loan.status} /><span className="tag tag-neutral">View only</span></div></header>
    <p className="text-sm text-mutedFg m-0">Whole-loan servicing records · as of {loanDate(loan.as_of)}. Your participation and returns are shown in Portfolio.</p>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><LoanMetric label="Outstanding principal" value={loan.outstanding_principal_cents == null ? "Awaiting allocation" : money(loan.outstanding_principal_cents)} detail={`Original ${money(loan.original_principal_cents)}`} /><LoanMetric label="Next payment" value={loan.next_due_cents == null ? "—" : money(loan.next_due_cents)} detail={loan.next_due_on ? `Due ${loanDate(loan.next_due_on)}` : "No open installment"} /><LoanMetric label="Past due" value={money(loan.past_due_cents)} detail={loan.days_past_due ? `${loan.days_past_due} days overdue` : undefined} /><LoanMetric label="Maturity" value={loanDate(loan.maturity_date)} detail={loan.rate_pct == null ? undefined : `${loan.rate_pct}% interest rate`} /></div>
    <LoanReportDownload scope={scope} loanId={loan.id} reference={loan.closing_reference || loan.id} asOf={loan.as_of} onDenied={onDenied} />
    <nav className="flex flex-wrap gap-2 border-b border-divider pb-3" aria-label="Loan sections">{views.map(label => <button type="button" key={label} className={`btn btn-sm ${view === label ? "btn-primary" : "btn-secondary"}`} aria-pressed={view === label} onClick={() => setView(label)}>{label}</button>)}</nav>
    {view === "Overview" && <div className="grid gap-5 lg:grid-cols-2"><section className="card gap-4"><h2 className="text-lg m-0">Loan details</h2><dl className="grid grid-cols-2 gap-3 text-sm"><dt className="text-mutedFg">Borrower</dt><dd className="m-0">{loan.borrower_name || "—"}</dd><dt className="text-mutedFg">Creditor</dt><dd className="m-0">{loan.creditor_name || "—"}</dd><dt className="text-mutedFg">Closed</dt><dd className="m-0">{loanDate(loan.closed_on)}</dd><dt className="text-mutedFg">Original principal</dt><dd className="m-0 num">{money(loan.original_principal_cents)}</dd>{loan.refinanced_on && <><dt className="text-mutedFg">Refinanced</dt><dd className="m-0">{loanDate(loan.refinanced_on)}</dd></>}</dl></section><section className="card gap-4"><h2 className="text-lg m-0">Payment summary</h2><dl className="grid grid-cols-2 gap-3 text-sm"><dt className="text-mutedFg">Scheduled total</dt><dd className="m-0 num">{money(ledger.summary.scheduled_cents)}</dd><dt className="text-mutedFg">Payments & credits applied</dt><dd className="m-0 num">{money(ledger.summary.paid_cents)}</dd><dt className="text-mutedFg">Cash received</dt><dd className="m-0 num">{money(ledger.cash_received_cents)}</dd><dt className="text-mutedFg">Noncash credits</dt><dd className="m-0 num">{money(ledger.noncash_credits_cents)}</dd><dt className="text-mutedFg">Scheduled payments remaining</dt><dd className="m-0 num">{money(ledger.summary.remaining_scheduled_cents)}</dd></dl></section></div>}
    {view === "Schedule" && <Schedule ledger={ledger} currency={loan.currency} />}
    {view === "Payment history" && <History entries={ledger.history} currency={loan.currency} />}
    {view === "Credits & charges" && <Charges ledger={ledger} currency={loan.currency} />}
    {view === "Documents" && <LoanDocuments key={scope} documents={data.documents} scope={scope} loanId={loan.id} onDenied={onDenied} />}
  </>;
}

function Schedule({ ledger, currency }: { ledger: InvestorLedger; currency: string }) {
  const [page, setPage] = useState(0), size = 12;
  const safePage = Math.min(page, Math.max(0, Math.ceil(ledger.installments.length / size) - 1));
  return <section className="card min-w-0 gap-3"><h2 className="text-lg m-0">Repayment schedule</h2>{!ledger.installments.length ? <p className="text-mutedFg m-0">No payment schedule has been recorded.</p> : <><div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Repayment schedule"><table className="table min-w-[680px]"><caption className="sr-only">Loan installments</caption><thead><tr><th>Due</th><th className="align-end">Scheduled</th><th className="align-end">Applied</th><th className="align-end">Remaining</th><th>Status</th></tr></thead><tbody>{ledger.installments.slice(safePage * size, (safePage + 1) * size).map(item => <tr key={item.id}><td>{loanDate(item.due_date)}<small className="block text-mutedFg">Installment {item.sequence}</small></td><td className="align-end num">{loanMoney(item.amount_cents, currency)}{item.principal_cents != null && <small className="block text-mutedFg">{loanMoney(item.principal_cents, currency)} principal</small>}</td><td className="align-end num">{loanMoney(item.paid_cents, currency)}</td><td className="align-end num">{loanMoney(item.remaining_cents, currency)}{item.refinanced_cents > 0 && <small className="block text-mutedFg">{loanMoney(item.refinanced_cents, currency)} refinanced</small>}</td><td><LoanStatus value={item.status} />{item.days_past_due > 0 && <small className="block text-mutedFg">{item.days_past_due} days late</small>}</td></tr>)}</tbody></table></div><LoanPager page={safePage} total={ledger.installments.length} size={size} change={setPage} /></>}</section>;
}

function History({ entries, currency, title = "Payment history" }: { entries: InvestorLedger["history"]; currency: string; title?: string }) {
  const [page, setPage] = useState(0), size = 15;
  const safePage = Math.min(page, Math.max(0, Math.ceil(entries.length / size) - 1));
  return <section className="card min-w-0 gap-3"><h2 className="text-lg m-0">{title}</h2>{!entries.length ? <p className="text-mutedFg m-0">No activity recorded.</p> : <><div className="overflow-x-auto" tabIndex={0} role="region" aria-label={title}><table className="table min-w-[680px]"><caption className="sr-only">{title}</caption><thead><tr><th>Date</th><th>Method</th><th className="align-end">Amount</th><th className="align-end">Applied</th><th>Status</th></tr></thead><tbody>{entries.slice(safePage * size, (safePage + 1) * size).map(item => <tr key={item.id}><td>{loanDate(item.date)}</td><td>{item.method === "client_credit" ? "Client credit · noncash" : item.method === "manual" ? "Manual receipt" : "ACH"}{item.reference && <small className="block text-mutedFg">{item.reference}</small>}</td><td className="align-end num">{loanMoney(item.amount_cents, currency)}{Boolean(item.refunded_cents) && <small className="block text-mutedFg">{loanMoney(item.refunded_cents, currency)} refunded</small>}</td><td className="align-end num">{loanMoney(item.credited_cents, currency)}</td><td><LoanStatus value={item.status} /></td></tr>)}</tbody></table></div><LoanPager page={safePage} total={entries.length} size={size} change={setPage} /></>}</section>;
}

function Charges({ ledger, currency }: { ledger: InvestorLedger; currency: string }) {
  return <div className="grid gap-5 min-w-0"><History title="Noncash credits" entries={ledger.history.filter(item => item.method === "client_credit")} currency={currency} /><section className="card min-w-0 gap-3"><h2 className="text-lg m-0">Recorded loan charges</h2>{!ledger.charges.length ? <p className="text-mutedFg m-0">No closing charges are recorded.</p> : <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Recorded loan charges"><table className="table min-w-[620px]"><caption className="sr-only">Recorded loan charges</caption><thead><tr><th>Charge</th><th>Paid by</th><th>Timing</th><th className="align-end">Recorded terms</th></tr></thead><tbody>{ledger.charges.map(item => <tr key={item.id}><td>{item.label || "Loan charge"}</td><td>{statusLabel(item.payer)}</td><td>{statusLabel(item.timing)}</td><td className="align-end num">{item.value == null ? "Not established" : item.method === "percent" ? `${item.value}%${item.basis ? ` of ${statusLabel(item.basis).toLowerCase()}` : ""}` : loanMoney(Number(item.value) * 100, currency)}</td></tr>)}</tbody></table></div>}<p className="text-xs text-mutedFg m-0">Recorded charges describe the loan terms and do not establish that a fee has been paid.</p></section><section className="card min-w-0 gap-3"><h2 className="text-lg m-0">Late fee activity</h2>{!ledger.late_fees.length ? <p className="text-mutedFg m-0">No late fees assessed.</p> : <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Late fee activity"><table className="table min-w-[560px]"><caption className="sr-only">Late fee activity</caption><thead><tr><th>Assessed</th><th className="align-end">Amount</th><th>Status</th><th>Waived</th></tr></thead><tbody>{ledger.late_fees.map(item => <tr key={item.id}><td>{loanDate(item.assessed_on)}</td><td className="align-end num">{loanMoney(item.amount_cents, currency)}</td><td><LoanStatus value={item.status} /></td><td>{loanDate(item.waived_at)}{item.waiver_reason && <small className="block text-mutedFg">{item.waiver_reason}</small>}</td></tr>)}</tbody></table></div>}</section></div>;
}

function LoanDocuments({ documents, scope, loanId, onDenied }: { documents: InvestorLoanDocument[]; scope: string; loanId: string; onDenied: () => void }) {
  const links = useInvestorLoanDocument(scope, loanId, onDenied);
  return <section className="card min-w-0 gap-4"><div><h2 className="text-lg m-0">Loan documents</h2><p className="text-sm text-mutedFg mt-1 mb-0">Files linked to this loan, including retained agreements and payment receipts.</p></div>{documents.length ? documents.map(document => <div key={document.id} className="flex justify-between items-center flex-wrap gap-3 border-t border-divider pt-3"><div className="min-w-0 flex-1"><strong className="block text-sm break-words">{document.title || document.file_name}</strong><small className="text-mutedFg break-words">{[document.file_name, loanDate(document.created_at)].filter(Boolean).join(" · ")}</small></div><div className="flex gap-2">{[false, true].map(download => <UtilityAction key={String(download)} icon={download ? "download" : "view"} label={`${download ? "Download" : "View"} ${document.title || document.file_name}`} disabled={links.pending} onClick={() => void links.open(document, download)} />)}</div></div>) : <p className="text-mutedFg m-0">No documents are linked to this loan yet.</p>}{links.pending && <p role="status" className="text-sm m-0 text-mutedFg">Preparing document…</p>}{links.error && <p role="alert" className="text-sm m-0 text-danger">{links.error}</p>}</section>;
}
