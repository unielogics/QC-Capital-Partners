"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { capitalDestinations, searchDestinations, type NavigationDestination } from "@/lib/navigation";
import styles from "./Shell.module.css";

export function NavigationSearch({ cleared, preview }: { cleared: boolean; preview: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const items = searchDestinations(capitalDestinations({ cleared, preview }), value);
  const selected = Math.min(active, Math.max(0, items.length - 1));

  useEffect(() => { setOpen(false); setValue(""); }, [pathname, cleared, preview]);
  useEffect(() => {
    const closeOutside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const resized = () => { if (window.matchMedia("(min-width: 901px)").matches) setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    window.addEventListener("resize", resized);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      window.removeEventListener("resize", resized);
    };
  }, []);

  function choose(item: NavigationDestination) {
    setOpen(false);
    setValue("");
    input.current?.blur();
    router.push(item.href);
  }

  return (
    <div ref={root} className={`${styles.search}${open ? ` ${styles.searchOpen}` : ""}`}>
      <div className={styles.searchBox}>
        <label className={styles.searchLabel}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          <input ref={input} value={value} placeholder="Search" aria-label="Search Capital Partners pages" role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open && items[selected] ? `${listId}-${selected}` : undefined} autoComplete="off"
            onFocus={() => setOpen(true)} onChange={event => { setValue(event.target.value); setActive(0); setOpen(true); }}
            onKeyDown={event => {
              if (event.key === "Escape") { event.preventDefault(); setOpen(false); input.current?.blur(); }
              else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault(); setOpen(true);
                if (items.length) setActive((selected + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
              } else if (event.key === "Enter" && open && items[selected]) { event.preventDefault(); choose(items[selected]); }
            }} />
        </label>
        {open && <button type="button" className={styles.searchClear} aria-label={value ? "Clear search" : "Close search"} onClick={() => {
          if (value) { setValue(""); setActive(0); input.current?.focus(); }
          else { setOpen(false); input.current?.blur(); }
        }}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>}
      </div>
      {open && <div className={styles.searchResults}>
        <div className={styles.searchHeading}>Capital Partners pages</div>
        <div id={listId} role="listbox" aria-label="Capital Partners search results">
          {items.map((item, index) => <button key={item.href} id={`${listId}-${index}`} type="button" role="option" aria-selected={index === selected} className={styles.searchResult} onPointerMove={() => setActive(index)} onClick={() => choose(item)}>{item.label}<span aria-hidden="true">→</span></button>)}
        </div>
        {!items.length && <p className={styles.searchEmpty} role="status">No pages match “{value.trim()}”.</p>}
      </div>}
    </div>
  );
}
