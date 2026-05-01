"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AffordabilityCard } from "@/components/AffordabilityCard";
import { ApplicantTable } from "@/components/ApplicantTable";
import { ApplicationDetailsCard } from "@/components/ApplicationDetailsCard";
import { EmailReportPanel } from "@/components/EmailReportPanel";
import { IncomeBreakdown } from "@/components/IncomeBreakdown";
import { OtherIncomeTable } from "@/components/OtherIncomeTable";
import { ReportPanel } from "@/components/ReportPanel";
import { ReviewHeader } from "@/components/ReviewHeader";
import { SummaryPanel } from "@/components/SummaryPanel";
import { WarningsList } from "@/components/WarningsList";
import { recalculateResult } from "@/lib/calculations";
import { clearResult, loadResult, saveResult } from "@/lib/storage";
import { regenerateSummary } from "@/lib/summary";
import type { ApplicationResult } from "@/lib/types";

export default function ReviewPage() {
  const router = useRouter();
  const [result, setResult] = useState<ApplicationResult | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setResult(loadResult());
    setLoaded(true);
  }, []);

  function updateResult(nextResult: ApplicationResult) {
    const recalculatedResult = recalculateResult(nextResult);
    setResult(recalculatedResult);
    saveResult(recalculatedResult);
  }

  function handleRegenerateSummary() {
    if (!result) return;
    updateResult({ ...result, summary: regenerateSummary(result) });
  }

  function handleClear() {
    clearResult();
    router.push("/");
  }

  if (!loaded) {
    return <main className="min-h-screen bg-slate-50" />;
  }

  if (!result) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">No processed application found.</h1>
          <p className="mt-2 text-sm text-slate-500">Upload a PDF first.</p>
          <Link href="/" className="mt-5 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">
            Go to Upload
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <ReviewHeader result={result} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-6">
            <ApplicationDetailsCard result={result} onChange={updateResult} />
            <ApplicantTable result={result} onChange={updateResult} />
            <IncomeBreakdown result={result} onChange={updateResult} />
            <OtherIncomeTable result={result} onChange={updateResult} />
            <AffordabilityCard result={result} />
            <EmailReportPanel result={result} />
            <ReportPanel result={result} />
            <WarningsList warnings={result.warnings} />
          </div>
          <SummaryPanel summary={result.summary} onRegenerate={handleRegenerateSummary} onClear={handleClear} />
        </div>
      </div>
    </main>
  );
}
