"use client";

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import styles from "./UtilityAction.module.css";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "title" | "aria-label"> & {
  icon: "view" | "download" | "refresh";
  label: string;
  title?: string;
  busy?: boolean;
};

/** A native utility button; callers retain their own authorization and request handling. */
export function UtilityAction({ icon, label, title, busy, disabled, className = "", type = "button", ...props }: Props) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const blocked = Boolean(disabled || busy);
  const hint = title || label;
  const open = position !== null;
  useEffect(() => {
    if (!open) return;
    const close = () => setPosition(null);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => { window.removeEventListener("scroll", close, true); window.removeEventListener("resize", close); };
  }, [open]);
  const hide = () => setPosition(null);
  function show() {
    const rect = anchor.current?.getBoundingClientRect();
    if (rect) setPosition({ left: Math.max(12, Math.min(window.innerWidth - 292, rect.left)), top: rect.bottom > window.innerHeight - 100 ? Math.max(12, rect.top - 64) : rect.bottom + 8 });
  }
  function escape(event: React.KeyboardEvent) {
    if (event.key === "Escape" && position) {
      event.preventDefault();
      event.stopPropagation();
      hide();
    }
  }
  return <span ref={anchor} className={styles.wrap} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onKeyDown={escape}
    role={blocked ? "group" : undefined} tabIndex={blocked ? 0 : undefined} aria-label={blocked ? label : undefined} aria-describedby={blocked && open ? id : undefined}>
    <button {...props} type={type} className={`btn btn-secondary btn-icon ${styles.action} ${className}`} disabled={blocked} aria-label={label} aria-busy={busy || undefined} aria-describedby={[props["aria-describedby"], !blocked && open ? id : ""].filter(Boolean).join(" ") || undefined}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={busy ? styles.busy : undefined}>
        {busy ? <path d="M20 12a8 8 0 1 1-5.5-7.6" /> : icon === "download" ? <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M5 16v4h14v-4" /></> : icon === "refresh" ? <><path d="M20 7v5h-5" /><path d="M19 12a7 7 0 1 0-2 5" /></> : <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>}
      </svg>
    </button>
    {position && createPortal(<span id={id} role="tooltip" className={styles.tooltip} style={{ left: position.left, top: position.top }}>{hint}</span>, document.body)}
  </span>;
}
