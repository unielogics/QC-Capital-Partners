"use client";

import { useId, useState, type FormEvent } from "react";
import { UtilityAction } from "@/components/UtilityAction";
import { loanReportDateError } from "@/lib/investorLoans";
import { useInvestorLoanReport } from "@/lib/useInvestorLoanReport";

export function LoanReportDownload({ scope, loanId, reference, asOf, onDenied }: {
  scope: string; loanId: string; reference: string; asOf: string; onDenied: () => void;
}) {
  const [from, setFrom] = useState(""), [to, setTo] = useState("");
  const helpId = useId(), rangeId = useId();
  const today = asOf.slice(0, 10);
  const error = loanReportDateError(from, to, today);
  const report = useInvestorLoanReport(`${scope}:report:${from}:${to}`, loanId, onDenied);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!error) void report.download(reference, from, to, today);
  }
  return <section className="card gap-3 min-w-0" aria-label="Financial report">
    <form className="grid gap-3" onSubmit={submit}>
      <div className="flex gap-4 justify-between items-center flex-wrap">
        <div className="min-w-0"><h2 className="text-lg m-0">Financial report</h2><p className="text-sm text-mutedFg mt-1 mb-0" id={helpId}>Download a PDF of this loan’s balances, payment activity, credits and charges.</p></div>
        <div className="flex gap-2 flex-wrap"><UtilityAction type="submit" icon="download" label={report.pending ? "Preparing report…" : "Download report"} busy={report.pending} disabled={Boolean(error)} aria-describedby={helpId} />{report.pending && <button type="button" className="btn btn-secondary" onClick={report.cancel}>Cancel download</button>}</div>
      </div>
      <details>
        <summary className="text-sm cursor-pointer w-fit">Activity dates (optional)</summary>
        <div className="flex gap-3 items-end flex-wrap mt-3">
          <label className="grid gap-1 text-sm">Activity from<input className="input" type="date" value={from} max={to || today} disabled={report.pending} aria-describedby={rangeId} onChange={event => setFrom(event.target.value)} /></label>
          <label className="grid gap-1 text-sm">Activity to<input className="input" type="date" value={to} min={from || undefined} max={today} disabled={report.pending} aria-describedby={rangeId} onChange={event => setTo(event.target.value)} /></label>
          {(from || to) && <button type="button" className="btn btn-secondary btn-sm" disabled={report.pending} onClick={() => { setFrom(""); setTo(""); }}>Clear dates</button>}
        </div>
      </details>
      <p className="text-xs text-mutedFg m-0" id={rangeId}>Balances reflect the report generation date. Dates filter payment, credit and late fee activity only; leave both blank for all activity.</p>
      {error && <p className="text-sm text-danger m-0" role="alert">{error}</p>}
      {report.pending && <p className="text-sm text-mutedFg m-0" role="status">Preparing your loan report…</p>}
      {report.error && <p className="text-sm text-danger m-0" role="alert">{report.error}</p>}
    </form>
  </section>;
}
