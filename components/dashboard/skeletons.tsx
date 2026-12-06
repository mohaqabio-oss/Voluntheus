import React from "react";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" dir="rtl">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <div className="h-6 w-56 rounded-lg bg-slate-200 mb-2" />
        <div className="h-4 w-80 max-w-full rounded bg-slate-100" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-xl bg-slate-100" />
            </div>
            <div className="h-8 w-16 rounded bg-slate-200" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div className="h-5 w-44 rounded bg-slate-200" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-slate-100" />
          ))}
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div className="h-5 w-36 rounded bg-slate-200" />
          {[0, 1].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function WorkspaceTableSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" dir="rtl">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-6 w-48 rounded-lg bg-slate-200" />
          <div className="h-4 w-72 max-w-full rounded bg-slate-100" />
        </div>
        <div className="h-10 w-36 rounded-xl bg-slate-200" />
      </div>

      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-10 w-28 rounded-xl bg-white border border-[#E2E8F0]" />
        ))}
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-14 rounded-xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
