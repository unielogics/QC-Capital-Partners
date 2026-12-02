"use client";

import { useParams } from "next/navigation";
import { InvestorLoanWorkspace } from "@/components/loans/InvestorLoanWorkspace";

export default function MyLoanPage() {
  const params = useParams<{ id: string }>();
  return <InvestorLoanWorkspace key={params.id} id={params.id} />;
}
