"use client";

import { useEffect, useRef, useState } from "react";
import { apiBlob } from "./api";
import { accessDenied, loanReportFilename, loanReportPath } from "./investorLoans";
import { useToken } from "./useMe";

export function useInvestorLoanReport(scope: string, loanId: string, onDenied: () => void) {
  const token = useToken();
  const [pending, setPending] = useState(false), [error, setError] = useState("");
  const active = useRef(scope); active.current = scope;
  const request = useRef<AbortController | null>(null);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const activeUrls = urls.current;
    setPending(false); setError("");
    return () => {
      request.current?.abort(); request.current = null;
      activeUrls.forEach(url => URL.revokeObjectURL(url)); activeUrls.clear();
    };
  }, [scope]);
  const cancel = () => { request.current?.abort(); request.current = null; setPending(false); setError(""); };
  const download = async (reference: string, from: string, to: string, today: string) => {
    if (request.current || !scope) return;
    const controller = new AbortController();
    request.current = controller; setPending(true); setError("");
    try {
      const path = loanReportPath(loanId, from, to, today);
      const authToken = await token();
      if (controller.signal.aborted || active.current !== scope) return;
      const blob = await apiBlob(path, { authToken, signal: controller.signal });
      if (controller.signal.aborted || active.current !== scope || request.current !== controller) return;
      if (blob.type !== "application/pdf") throw new Error("The report service did not return a PDF. Try again.");
      const url = URL.createObjectURL(blob); urls.current.add(url);
      const anchor = document.createElement("a"); anchor.href = url;
      anchor.download = loanReportFilename(reference, from, to, today);
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => { URL.revokeObjectURL(url); urls.current.delete(url); }, 60_000);
    } catch (reason) {
      if (!controller.signal.aborted && active.current === scope && request.current === controller) {
        if (accessDenied(reason)) onDenied();
        setError(reason instanceof Error ? reason.message : "The report could not be downloaded. Try again.");
      }
    } finally {
      if (request.current === controller) { request.current = null; if (active.current === scope) setPending(false); }
    }
  };
  return { download, cancel, pending, error };
}
