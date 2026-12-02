"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LoanAccessMessage, LoanError, LoanMetric, LoanPager, LoanStatus } from "@/components/loans/LoanShared";
import { loanDate, loanHref, loanMoney, loanPath, loanTitle, type InvestorLoanList } from "@/lib/investorLoans";
import { useInvestorLoanQuery } from "@/lib/useInvestorLoans";

const pageSize = 40;
export default function MyLoansPage() {
  const [search, setSearch] = useState(""), [q, setQuery] = useState(""), [status, setStatus] = useState("all"), [page, setPage] = useState(0);
  const params = new URLSearchParams({ q, status, offset: String(page * pageSize), limit: String(pageSize) });
  const query = useInvestorLoanQuery<InvestorLoanList>(`list:${params}`, read => read(loanPath() + "?" + params));
  const { member, allowed, data } = query;
  function submit(event: FormEvent) { event.preventDefault(); setQuery(search.trim()); setPage(0); }
  if (member.isResolving) return <p role="status" className="text-mutedFg">Loading your account…</p>;
  if (!allowed) return <LoanAccessMessage preview={member.preview} waiting={Boolean(member.me) && !member.error} />;
  return <section className="grid gap-6 min-w-0" aria-label="Assigned loans">
    <header className="flex justify-between gap-4 flex-wrap items-end"><div><span className="kicker">Loan servicing</span><h1 className="text-h1 m-0">My loans</h1><p className="text-mutedFg mt-2 mb-0">View the loans assigned to your investor account.</p></div><span className="tag tag-neutral">View only</span></header>
    {data && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <LoanMetric label="Assigned loans" value={data.summary.loan_count} detail={`${data.summary.active_loan_count} active`} />
      <LoanMetric label="Outstanding principal" value={loanMoney(data.summary.outstanding_principal_cents)} detail={data.summary.unallocated_principal_count ? `Known subtotal ${loanMoney(data.summary.known_outstanding_principal_cents)} · ${data.summary.unallocated_principal_count} awaiting allocation` : undefined} />
      <LoanMetric label="Due this month" value={loanMoney(data.summary.due_this_month_cents)} detail={`As of ${loanDate(data.as_of)}`} />
      <LoanMetric label="Past due" value={loanMoney(data.summary.past_due_cents)} detail={`${data.summary.overdue_count} overdue loans`} />
    </div>}
    <div className="card min-w-0 gap-4">
      <form className="flex gap-3 items-end flex-wrap" onSubmit={submit}>
        <label className="grid gap-1 text-sm flex-1 min-w-0">Search loans<input className="input w-full" maxLength={180} value={search} onChange={event => setSearch(event.target.value)} placeholder="Business or borrower" /></label>
        <label className="grid gap-1 text-sm">Loan status<select className="input" value={status} onChange={event => { setStatus(event.target.value); setPage(0); }}>{["all", "current", "overdue", "paid_in_full", "refinanced", "needs_schedule"].map(value => <option key={value} value={value}>{value === "all" ? "All statuses" : value.replaceAll("_", " ").replace(/^./, first => first.toUpperCase())}</option>)}</select></label>
        <button className="btn btn-primary" type="submit">Search</button>
      </form>
      {query.denied || query.isError ? <LoanError denied={query.denied} retry={query.retry} /> : !data ? <p role="status" className="text-mutedFg m-0">Loading assigned loans…</p> : data.items.length === 0 ? <div className="py-8 text-center"><h2 className="text-lg">{q || status !== "all" ? "No matching loans" : "No loans assigned yet"}</h2><p className="text-mutedFg m-0">{q || status !== "all" ? "Try another search or status." : "Loans will appear here when the desk grants access."}</p></div> : <>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Assigned loan table"><table className="table min-w-[780px]"><caption className="sr-only">Your assigned loans</caption><thead><tr><th>Loan</th><th className="align-end">Outstanding principal</th><th>Next payment</th><th className="align-end">Past due</th><th>Maturity</th><th>Status</th></tr></thead><tbody>{data.items.map(loan => <tr key={loan.id}>
          <td><Link href={loanHref(loan.id)} className="font-semibold">{loanTitle(loan)}</Link><small className="block text-mutedFg">{loan.closing_reference || loan.id.slice(0, 8)}</small></td>
          <td className="align-end num">{loan.outstanding_principal_cents == null ? "Awaiting allocation" : loanMoney(loan.outstanding_principal_cents)}<small className="block text-mutedFg">Original {loanMoney(loan.original_principal_cents)}</small></td>
          <td>{loanDate(loan.next_due_on)}<small className="block text-mutedFg num">{loan.next_due_cents == null ? "—" : loanMoney(loan.next_due_cents)}</small></td><td className="align-end num">{loanMoney(loan.past_due_cents)}</td><td>{loanDate(loan.maturity_date)}</td><td><LoanStatus value={loan.status} /></td>
        </tr>)}</tbody></table></div><LoanPager page={page} size={pageSize} total={data.total} change={setPage} />
      </>}
    </div><p className="fineprint m-0">Balances and payment activity describe each whole loan. Your participation and returns are available in Portfolio.</p>
  </section>;
}
