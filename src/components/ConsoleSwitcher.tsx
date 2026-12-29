"use client";

// The console switcher the operator consoles share: Funding · Field Desk ·
// Audit · Capital Partners, rendered from the list the server says this
// login may enter (/auth/me.consoles). A member's only console is this one,
// so a member sees nothing here; an operator in preview gets the way back.
import type { ConsoleLink } from "@/lib/types";
import { ConsoleMenu } from "@/components/ConsoleMenu";

export function ConsoleSwitcher({ consoles, current, className }: { consoles: ReadonlyArray<ConsoleLink>; current: ConsoleLink["key"]; className?: string }) {
  return <ConsoleMenu consoles={consoles} current={current} className={className} />;
}
