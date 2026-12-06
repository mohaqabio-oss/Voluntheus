"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import { submitVolunteerApplication } from "@/lib/actions/teams";

interface ApplicationFormProps {
  teamId: string;
  teamName: string;
}

export function VolunteerApplicationForm({ teamId, teamName }: ApplicationFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError("Please provide your name and email address.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await submitVolunteerApplication({
      teamId,
      name: name.trim(),
      email: email.trim(),
      note: note.trim(),
    });

    setLoading(false);

    if (res.success) {
      setSubmitted(true);
    } else {
      setError(res.error || "Failed to submit application");
    }
  };

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl border border-emerald-200 p-6 shadow-sm text-center space-y-3">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h3 className="font-bold text-brand-dark text-base">Application Received</h3>
        <p className="text-xs text-brand-muted leading-relaxed">
          Thank you for offering to support {teamName}. A community coordinator will reach out to you at {email}.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      <div className="border-b border-slate-100 pb-3">
        <h3 className="font-bold text-brand-navy text-base">Apply to Volunteer</h3>
        <p className="text-xs text-brand-muted mt-0.5">
          Join {teamName} and contribute to active relief initiatives.
        </p>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-700 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Sarah Jenkins"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-700 mb-1">
            Email Address *
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="sarah@example.com"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-700 mb-1">
            Experience / Availability Note
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Tell us about your background, skills, and weekly hours..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-brand-orange text-white text-xs font-semibold hover:bg-brand-orange-hover transition-colors shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{loading ? "Submitting..." : "Send Application"}</span>
        </button>
      </form>
    </div>
  );
}
