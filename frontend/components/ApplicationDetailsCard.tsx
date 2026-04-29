"use client";

import type { ApplicationResult } from "@/lib/types";

type Props = {
  result: ApplicationResult;
  onChange: (result: ApplicationResult) => void;
};

export function ApplicationDetailsCard({ result, onChange }: Props) {
  function updateField(key: keyof ApplicationResult["application"], value: string) {
    onChange({
      ...result,
      application: {
        ...result.application,
        [key]: value || null,
      },
    });
  }

  function updateRent(value: string) {
    onChange({
      ...result,
      application: {
        ...result.application,
        rent: {
          ...result.application.rent,
          amount: value === "" ? null : Number(value),
        },
      },
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Application Details</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Field label="Property Address" value={result.application.property_address} onChange={(value) => updateField("property_address", value)} />
        <Field label="Rent" type="number" value={result.application.rent.amount?.toString() ?? ""} onChange={updateRent} />
        <Field label="Inspected" value={result.application.inspected} onChange={(value) => updateField("inspected", value)} />
        <Field label="Lease Term" value={result.application.lease_term} onChange={(value) => updateField("lease_term", value)} />
        <Field label="Lease Start Date" value={result.application.lease_start_date} onChange={(value) => updateField("lease_start_date", value)} />
        <Field label="Relationship" value={result.application.relationship} onChange={(value) => updateField("relationship", value)} />
        <Field label="Adult Occupants" value={result.application.other_adult_occupants} onChange={(value) => updateField("other_adult_occupants", value)} />
        <Field label="Child Occupants" value={result.application.child_occupants} onChange={(value) => updateField("child_occupants", value)} />
        <Field label="Pets" value={result.application.pets} onChange={(value) => updateField("pets", value)} />
        <Field label="TICA Status" value={result.application.tica_status} onChange={(value) => updateField("tica_status", value)} />
        <Field label="Tenancy Reference Status" value={result.application.rental_reference_status ?? null} onChange={(value) => updateField("rental_reference_status", value)} />
        <div className="md:col-span-2">
          <Field label="Most Recent Rental History" value={result.application.rental_history ?? null} onChange={(value) => updateField("rental_history", value)} />
        </div>
        <div className="md:col-span-2">
          <Field label="Biography" value={result.application.biography ?? null} onChange={(value) => updateField("biography", value)} />
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  type = "text",
  onChange,
}: {
  label: string;
  value: string | null;
  type?: "text" | "number";
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-600">{label}</span>
      <input
        type={type}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
      />
    </label>
  );
}
