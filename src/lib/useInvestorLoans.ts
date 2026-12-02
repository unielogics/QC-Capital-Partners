"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { accessDenied, canReadInvestorLoans, loanKey } from "./investorLoans";
import { useMe, useToken } from "./useMe";

export function useInvestorLoanQuery<T>(scope: string, load: (read: <R>(path: string) => Promise<R>) => Promise<T>) {
  const member = useMe();
  const token = useToken();
  const cache = useQueryClient();
  const allowed = canReadInvestorLoans(member.auth, member.me);
  const identity = `${member.viewerKey ?? ""}:${scope}`;
  const [blocked, setBlocked] = useState<string | null>(null);
  const previous = useRef(member.viewerKey);
  const query = useQuery({
    queryKey: loanKey(member.viewerKey, scope), enabled: allowed && Boolean(member.viewerKey) && blocked !== identity,
    queryFn: async ({ signal }) => {
      const authToken = await token();
      return load(<R,>(path: string) => api<R>(path, { authToken, signal }));
    },
    staleTime: 0, gcTime: 0, retry: false, refetchInterval: 30_000, refetchIntervalInBackground: false,
  });
  useEffect(() => {
    if (previous.current && previous.current !== member.viewerKey) {
      const key = ["investor-loans", previous.current];
      void cache.cancelQueries({ queryKey: key });
      cache.removeQueries({ queryKey: key });
    }
    previous.current = member.viewerKey;
    if (!allowed && member.viewerKey) {
      const key = ["investor-loans", member.viewerKey];
      void cache.cancelQueries({ queryKey: key });
      cache.removeQueries({ queryKey: key });
    }
  }, [allowed, member.viewerKey, cache]);
  useEffect(() => { if (accessDenied(query.error)) setBlocked(identity); }, [query.error, identity]);
  useEffect(() => {
    if (blocked === identity) {
      void cache.cancelQueries({ queryKey: loanKey(member.viewerKey, scope) });
      cache.removeQueries({ queryKey: loanKey(member.viewerKey, scope) });
    }
  }, [blocked, identity, member.viewerKey, scope, cache]);
  return { ...query, member, allowed, denied: blocked === identity || accessDenied(query.error),
    data: allowed && blocked !== identity && !query.isError ? query.data : undefined,
    deny: () => setBlocked(identity), retry: () => { setBlocked(null); void query.refetch(); } };
}
