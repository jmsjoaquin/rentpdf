"use client";

import { FileText, UploadCloud } from "lucide-react";
import { useRef } from "react";

type UploadDropzoneProps = {
  file: File | null;
  error: string | null;
  onFileChange: (file: File | null) => void;
};

export function UploadDropzone({ file, error, onFileChange }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFile(nextFile: File | undefined) {
    if (!nextFile) {
      onFileChange(null);
      return;
    }
    onFileChange(nextFile);
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          handleFile(event.dataTransfer.files[0]);
        }}
        className="flex min-h-56 w-full flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-sky-400 hover:bg-sky-50"
      >
        <span className="rounded-full bg-white p-3 text-sky-600 shadow-sm">
          <UploadCloud className="h-7 w-7" aria-hidden="true" />
        </span>
        <span className="space-y-1">
          <span className="block text-base font-semibold text-slate-900">Upload rental application PDF</span>
          <span className="block text-sm text-slate-500">Choose a PDF up to 10 MB</span>
        </span>
        {file ? (
          <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-white px-3 py-2 text-sm text-slate-700 shadow-sm">
            <FileText className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span className="truncate">{file.name}</span>
          </span>
        ) : null}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
