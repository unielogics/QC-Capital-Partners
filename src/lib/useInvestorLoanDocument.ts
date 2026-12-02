"use client";

import { useEffect, useRef, useState } from "react";
import { api, apiBlob } from "./api";
import { accessDenied, loanDocumentPath, type InvestorLoanDocument } from "./investorLoans";
import { useToken } from "./useMe";

export function useInvestorLoanDocument(scope: string, loanId: string, onDenied: () => void) {
  const token = useToken();
  const [pending, setPending] = useState(false), [error, setError] = useState("");
  const active = useRef(scope); active.current = scope;
  const request = useRef<{ controller: AbortController; popup: Window | null } | null>(null);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const activeUrls = urls.current;
    setPending(false); setError("");
    return () => {
      request.current?.controller.abort(); request.current?.popup?.close(); request.current = null;
      activeUrls.forEach(url => URL.revokeObjectURL(url)); activeUrls.clear();
    };
  }, [scope]);
  const open = async (document: InvestorLoanDocument, download: boolean) => {
    if (request.current || !scope) return;
    let current: { controller: AbortController; popup: Window | null } | null = null;
    try {
      const path = loanDocumentPath(loanId, document.download_path, download);
      const popup = !download || document.download_kind === "signed_url" ? window.open("about:blank", "_blank") : null;
      if ((!download || document.download_kind === "signed_url") && !popup) throw new Error("Allow a new tab for this document, then try again.");
      if (popup) { popup.opener = null; popup.document.title = "Opening loan document"; popup.document.body.textContent = "Preparing document…"; }
      current = { controller: new AbortController(), popup }; request.current = current; setPending(true); setError("");
      const authToken = await token();
      if (current.controller.signal.aborted || active.current !== scope) return;
      if (document.download_kind === "signed_url") {
        const result = await api<{ url: string; expires_in_seconds: number }>(path, { method: "POST", authToken, signal: current.controller.signal });
        if (current.controller.signal.aborted || active.current !== scope) return;
        const url = new URL(result.url);
        if (url.protocol !== "https:" || result.expires_in_seconds > 60 || result.expires_in_seconds <= 0) throw new Error("A secure document link could not be prepared.");
        if (popup?.closed) throw new Error("The document tab was closed. Select the document again.");
        popup?.location.replace(url.href);
      } else {
        const blob = await apiBlob(path, { authToken, signal: current.controller.signal });
        if (current.controller.signal.aborted || active.current !== scope) return;
        if (blob.type !== "application/pdf") throw new Error("The document service did not return a PDF.");
        const url = URL.createObjectURL(blob); urls.current.add(url);
        window.setTimeout(() => { URL.revokeObjectURL(url); urls.current.delete(url); }, 60_000);
        if (download) {
          const anchor = window.document.createElement("a"); anchor.href = url;
          anchor.download = document.file_name.replace(/[\\/:*?"<>|]/g, "_") || "Loan document.pdf";
          window.document.body.appendChild(anchor); anchor.click(); anchor.remove();
        } else if (popup?.closed) throw new Error("The document tab was closed. Select the document again.");
        else popup?.location.replace(url);
      }
    } catch (reason) {
      current?.popup?.close();
      if (active.current === scope && !current?.controller.signal.aborted) {
        if (accessDenied(reason)) onDenied();
        setError(reason instanceof Error ? reason.message : "The document could not be opened.");
      }
    } finally {
      if (current && request.current === current) { request.current = null; if (active.current === scope) setPending(false); }
    }
  };
  return { open, pending, error };
}
