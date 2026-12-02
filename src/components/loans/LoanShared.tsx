"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { statusClass, statusLabel } from "@/lib/investorLoans";

export function LoanStatus({ value }: { value: string }) { return <span className={statusClass(value)}>{statusLabel(value)}</span>; }
export function LoanMetric({ label, value, detail }: { label: string; value: ReactNode; detail?: ReactNode }) {
  return <div className="card min-w-0 gap-1 p-5"><span className="text-xs text-mutedFg">{label}</span><strong className="text-2xl num break-words">{value}</strong>{detail && <small className="text-mutedFg">{detail}</small>}</div>;
}
export function LoanAccessMessage({ preview, waiting }: { preview?: boolean; waiting?: boolean }) {
  return <section className="card gap-3"><h1 className="text-h2 m-0">My loans</h1><p className="m-0 text-mutedFg">{preview ? "Assigned loans are available only to the investor account receiving access. Operator preview does not open investor loan records." : waiting ? "Your approved marketplace membership is required before you can view assigned loans." : "Your account could not be verified. Refresh your account access and try again."}</p><Link href="/" className="btn btn-secondary w-fit">Member home</Link></section>;
}
export function LoanError({ denied, retry }: { denied?: boolean; retry: () => void }) {
  return <div className="notice" role="alert"><div><strong>{denied ? "Loan access unavailable" : "Loan records could not be loaded"}</strong><p className="m-0">{denied ? "This loan is not available to your account. Contact the desk if you need access." : "Try loading the latest records again."}</p><button type="button" className="btn btn-secondary btn-sm mt-3" onClick={retry}>Try again</button></div></div>;
}
export function LoanPager({ page, total, size, change }: { page: number; total: number; size: number; change: (page: number) => void }) {
  if (total <= size) return null;
  return <div className="flex gap-3 justify-between items-center flex-wrap p-3 text-sm"><span className="text-mutedFg">Page {page + 1} of {Math.ceil(total / size)}</span><div className="flex gap-2"><button type="button" className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => change(page - 1)}>Previous</button><button type="button" className="btn btn-secondary btn-sm" disabled={(page + 1) * size >= total} onClick={() => change(page + 1)}>Next</button></div></div>;
}
