export type NavigationDestination = {
  href: string;
  label: string;
  keywords?: string;
};

export const MEMBER_TABS: ReadonlyArray<NavigationDestination> = [
  { href: "/marketplace", label: "Marketplace", keywords: "offerings investments" },
  { href: "/sold", label: "Sold and repaid", keywords: "completed offerings" },
  { href: "/secondary", label: "Secondary", keywords: "resale" },
  { href: "/portfolio", label: "Portfolio", keywords: "investments subscriptions" },
  { href: "/loans", label: "My loans", keywords: "payments schedule statements" },
];

// Search is navigation only. It follows the same membership and preview gates
// as the visible tabs and never queries offering or borrower records.
export function capitalDestinations({ cleared, preview }: { cleared: boolean; preview: boolean }): NavigationDestination[] {
  return [
    { href: "/", label: "Home", keywords: "membership status" },
    ...(cleared ? MEMBER_TABS.filter(item => item.href !== "/loans" || !preview) : []),
    { href: "/account", label: "Account", keywords: "profile security sign in" },
  ];
}

export function searchDestinations(items: ReadonlyArray<NavigationDestination>, value: string): NavigationDestination[] {
  const terms = value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(item => {
    const text = `${item.label} ${item.keywords ?? ""}`.toLocaleLowerCase();
    return terms.every(term => text.includes(term));
  });
}
