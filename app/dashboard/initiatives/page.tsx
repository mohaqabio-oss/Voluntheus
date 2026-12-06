"use client";

import React, { useEffect, useState } from "react";
import { Plus, Calendar, CheckSquare, Clock, AlertCircle, Building2, ChevronRight, X } from "lucide-react";
import { getInitiatives, createInitiative } from "@/lib/actions/initiatives";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { InitiativeStatus } from "@prisma/client";

export default function InitiativesPage() {
  const [initiatives, setInitiatives] = useState<any[]>([]);
  const [activeTeamId, setActiveTeamId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    const contextRes = await getWorkspaceContext();
    if (contextRes.success && contextRes.data?.team) {
      setActiveTeamId(contextRes.data.team.id);
      const res = await getInitiatives(contextRes.data.team.id);
      if (res.success && res.data) {
        setInitiatives(res.data);
      }
    } else {
      setInitiatives([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeamId || !title.trim()) {
      setError("Please specify a title for the initiative.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const res = await createInitiative({
      teamId: activeTeamId,
      title: title.trim(),
      description: description.trim(),
    });

    setSubmitting(false);

    if (res.success) {
      setTitle("");
      setDescription("");
      setShowModal(false);
      loadData();
    } else {
      setError(res.error || "Failed to create initiative");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-dark">
            Initiatives & Events
          </h1>
          <p className="text-sm text-brand-muted mt-0.5">
            Organize campaigns, assign tasks, and orchestrate volunteer relief workflows.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-orange-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>New Initiative</span>
        </button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="py-12 text-center text-sm text-brand-muted font-mono animate-pulse">
          Loading active initiatives...
        </div>
      )}

      {/* Empty State */}
      {!loading && initiatives.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Calendar className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-brand-dark">No initiatives yet</h3>
          <p className="text-xs text-brand-muted mt-1 max-w-sm mx-auto">
            Create your first initiative or event to begin breaking down deliverables into volunteer tasks.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white hover:bg-brand-navy-light transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Create First Initiative</span>
          </button>
        </div>
      )}

      {/* Initiatives Grid */}
      {!loading && initiatives.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {initiatives.map((init) => (
            <div
              key={init.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      init.status === InitiativeStatus.ACTIVE
                        ? "bg-emerald-100 text-emerald-800"
                        : init.status === InitiativeStatus.COMPLETED
                        ? "bg-blue-100 text-blue-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {init.status}
                  </span>
                  <span className="text-xs text-brand-muted font-mono flex items-center gap-1">
                    <CheckSquare className="h-3.5 w-3.5 text-slate-400" />
                    <span>{init._count.tasks} Tasks</span>
                  </span>
                </div>

                <h3 className="font-bold text-brand-navy text-base line-clamp-1">{init.title}</h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                  {init.description || "No specific guidelines specified."}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs">
                <span className="text-brand-muted font-mono">
                  {init.startDate ? new Date(init.startDate).toLocaleDateString() : "Ongoing"}
                </span>
                <a
                  href={`/dashboard/tasks?initiativeId=${init.id}`}
                  className="font-semibold text-brand-orange hover:text-brand-orange-hover flex items-center gap-1"
                >
                  <span>View Tasks</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Initiative Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-brand-dark">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-brand-navy">Create New Initiative</h3>
              <button
                onClick={() => setShowModal(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Initiative Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Helwan Emergency Aid Program"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Description & Target Objectives
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Explain the scope of this campaign..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-brand-orange text-white text-xs font-semibold hover:bg-brand-orange-hover disabled:opacity-50"
                >
                  {submitting ? "Creating..." : "Create Initiative"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
