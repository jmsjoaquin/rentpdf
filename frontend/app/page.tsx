"use client";

import { useRouter } from "next/navigation";
import { ShieldCheck, Table2, Wand2 } from "lucide-react";
import { useState } from "react";

import { UploadDropzone } from "@/components/UploadDropzone";
import { saveResult } from "@/lib/storage";
import type { ApplicationResult } from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  function handleFileChange(nextFile: File | null) {
    setError(null);
    if (!nextFile) {
      setFile(null);
      return;
    }
    if (nextFile.type !== "application/pdf" && !nextFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Invalid file type. Only PDF is allowed.");
      setFile(null);
      return;
    }
    if (nextFile.size > 10 * 1024 * 1024) {
      setError("PDF exceeds the 10 MB file size limit.");
      setFile(null);
      return;
    }
    setFile(nextFile);
  }

  async function processPdf() {
    if (!file) {
      setError("Upload a PDF before processing.");
      return;
    }

    setIsProcessing(true);
    setError(null);

    const body = new FormData();
    body.append("file", file);

    try {
      const response = await fetch(`${API_BASE_URL}/api/process-pdf`, {
        method: "POST",
        body,
      });
      const data = await response.json();
      if (!response.ok) {
        const message = data?.detail?.error || data?.error || "Upload failure";
        throw new Error(message);
      }
      saveResult(data as ApplicationResult);
      router.push("/review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backend error");
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-sky-700">PDF Processor</p>
          <h1 className="mt-3 text-4xl font-semibold text-slate-900">Rental Application Processor</h1>
        </header>

        <section className="mx-auto mt-8 max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <UploadDropzone file={file} error={error} onFileChange={handleFileChange} />
          <button
            type="button"
            onClick={processPdf}
            disabled={isProcessing}
            className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isProcessing ? "Processing PDF..." : "Process PDF"}
          </button>
          <p className="mt-4 text-center text-sm text-slate-500">PDF files are sent to the FastAPI backend for temporary processing only.</p>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          <FeatureCard icon={<Wand2 className="h-5 w-5" />} title="Extract" text="Application, applicant, payslip, rental, and TICA fields." />
          <FeatureCard icon={<Table2 className="h-5 w-5" />} title="Review" text="Structured table, income breakdown, warnings, and affordability." />
          <FeatureCard icon={<ShieldCheck className="h-5 w-5" />} title="Persist" text="Processed results are stored in localStorage, not the PDF." />
        </section>
      </div>
    </main>
  );
}

function FeatureCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="text-sky-700">{icon}</div>
      <h2 className="mt-4 text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
    </div>
  );
}
