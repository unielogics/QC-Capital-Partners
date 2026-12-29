"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedIn, UserButton } from "@clerk/nextjs";
import { MOCK } from "@/lib/api";
import { initials } from "@/lib/format";
import { MEMBER_TABS } from "@/lib/navigation";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./Shell.module.css";

type Props = { cleared: boolean; preview: boolean; who: string; role: string; statusTag: string; statusLabel: string };

export function MobileHeaderMenu({ cleared, preview, who, role, statusTag, statusLabel }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => { setOpen(false); }, [pathname, cleared, preview]);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    };
    const resized = () => { if (window.matchMedia("(min-width: 901px)").matches) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", resized);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", resized);
    };
  }, [open]);

  return <div ref={root} className={styles.mobileMenu}>
    <button ref={trigger} type="button" className={styles.menuTrigger} aria-label="Open Capital Partners menu" title="Capital Partners menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
    </button>
    <div ref={panel} id={id} hidden={!open} className={styles.menuPanel} aria-label="Capital Partners menu">
      <div className={styles.memberSummary}><span className={styles.memberInitials}>{initials(who)}</span><div><strong>{who || "Capital partner"}</strong><span>{role}</span></div><span className={statusTag}>{statusLabel}</span></div>
      <nav aria-label="Member portal">
        {[{ href: "/", label: "Home" }, ...MEMBER_TABS.filter(item => item.href !== "/loans" || !preview)].map(item => {
          const allowed = item.href === "/" || cleared;
          const current = pathname === item.href || (item.href !== "/" && pathname?.startsWith(`${item.href}/`));
          return <Link key={item.href} href={allowed ? item.href : "/"} aria-current={current ? "page" : undefined} aria-disabled={!allowed} title={allowed ? undefined : "Available once your membership is approved"} onClick={() => setOpen(false)}>{item.label}{!allowed && <span className={styles.lockedLabel}>Approval required</span>}</Link>;
        })}
      </nav>
      <div className={styles.menuAccount}><Link href="/account" onClick={() => setOpen(false)}>Account and security</Link><ThemeToggle />{!MOCK && <SignedIn><UserButton afterSignOutUrl="/sign-in" /></SignedIn>}</div>
    </div>
  </div>;
}
