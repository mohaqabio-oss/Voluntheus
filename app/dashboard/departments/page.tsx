"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Layers,
  Plus,
  Trash2,
  Users,
  Building2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Search,
  Sparkles,
  ArrowRight,
  X,
} from "lucide-react";
import {
  getTeamDepartments,
  createTeamDepartment,
  deleteTeamDepartment,
  DepartmentItem,
} from "@/lib/actions/departments";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { useDebounce } from "@/hooks/use-debounce";

export default function DepartmentsPage() {
  const { data: session } = useSession();
  const [team, setTeam] = useState<{ id: string; name: string } | null>(null);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDeptName, setNewDeptName] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const loadData = async () => {
    setLoading(true);
    try {
      const ctxRes = await getWorkspaceContext(session?.user?.activeTeamId ?? undefined);
      const currentTeamId = ctxRes.success ? ctxRes.data?.team?.id : undefined;
      const currentTeamName = ctxRes.success ? ctxRes.data?.team?.name || "" : "";

      if (currentTeamId) {
        setTeam({
          id: currentTeamId,
          name: currentTeamName || "Active Organization",
        });

        const res = await getTeamDepartments(currentTeamId);
        if (res && res.success && Array.isArray(res.data)) {
          setDepartments(res.data);
        } else if (res && !res.success && res.error) {
          setError(res.error);
        }
      }
    } catch (err: any) {
      console.error("Failed to load departments:", err);
      setError("Failed to load departments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [session]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!team?.id) {
      setError("No active organization context found. Please ensure your team is selected.");
      return;
    }

    const trimmed = newDeptName.trim();
    if (!trimmed) {
      setError("Please enter a department name.");
      return;
    }

    setActionLoading(true);
    try {
      const res = await createTeamDepartment(team.id, trimmed);
      if (!res || !res.success) {
        const errorMsg = typeof res?.error === "string" ? res.error : "Failed to create department.";
        setError(errorMsg);
      } else {
        setSuccess(`Department "${trimmed}" created successfully.`);
        setNewDeptName("");
        const refreshed = await getTeamDepartments(team.id);
        if (refreshed && refreshed.success && Array.isArray(refreshed.data)) {
          setDepartments(refreshed.data);
        }
      }
    } catch (err: any) {
      console.error("Department creation error:", err);
      setError(typeof err === "string" ? err : err?.message || "An unexpected error occurred.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (deptId: string, deptName: string) => {
    if (!confirm(`Are you sure you want to delete the department "${deptName}"?`)) {
      return;
    }

    setError(null);
    setSuccess(null);
    setActionLoading(true);
    try {
      const res = await deleteTeamDepartment(deptId);
      if (!res || !res.success) {
        const errorMsg = typeof res?.error === "string" ? res.error : "Failed to delete department.";
        setError(errorMsg);
      } else {
        setSuccess(`Department "${deptName}" removed.`);
        if (team?.id) {
          const refreshed = await getTeamDepartments(team.id);
          if (refreshed && refreshed.success && Array.isArray(refreshed.data)) {
            setDepartments(refreshed.data);
          }
        }
      }
    } catch (err: any) {
      console.error("Department deletion error:", err);
      setError(typeof err === "string" ? err : err?.message || "An unexpected error occurred.");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredDepts = departments.filter((d) =>
    d.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-brand-dark">
              Team Departments
            </h1>
            <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-orange-50 text-brand-orange border border-orange-200">
              Organizational Hierarchy
            </span>
          </div>
          <p className="text-sm text-brand-muted mt-0.5">
            Configure custom operational units (e.g. Media, Logistics, Field Operations) for {team?.name || "your team"}.
          </p>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-2.5 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-500 hover:text-red-800 p-1 rounded-md transition-colors"
            title="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center justify-between gap-2.5 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess(null)}
            className="text-emerald-500 hover:text-emerald-800 p-1 rounded-md transition-colors"
            title="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Creation & Search Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Department Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-brand-navy">
            <Layers className="h-5 w-5 text-brand-orange" />
            <h2 className="text-base font-bold">Add New Department</h2>
          </div>
          <p className="text-xs text-slate-500">
            Define a custom division or functional squad to structure team rosters and task assignments.
          </p>

          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Department Name
              </label>
              <input
                type="text"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder="e.g. Field Operations, Media & Press"
                className="block w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={actionLoading || !newDeptName.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-brand-orange hover:bg-brand-orange-hover shadow-sm transition-all disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>Create Department</span>
            </button>
          </form>

          {/* Quick suggestions */}
          <div className="pt-3 border-t border-slate-100">
            <span className="text-[11px] font-semibold text-slate-400 block mb-2">
              Common Recommendations:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {["Field Operations", "Media & Press", "Emergency Relief", "Community Outreach", "Logistics"].map((sugg) => (
                <button
                  key={sugg}
                  type="button"
                  onClick={() => setNewDeptName(sugg)}
                  className="text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md transition-colors"
                >
                  + {sugg}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Existing Departments List */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-brand-navy" />
              <h2 className="text-base font-bold text-brand-dark">Active Departments</h2>
              <span className="text-xs bg-slate-100 text-slate-600 font-mono px-2 py-0.5 rounded-full font-bold">
                {departments.length}
              </span>
            </div>

            <div className="relative w-full sm:w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="h-3.5 w-3.5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter departments..."
                className="block w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400 font-mono">
              Loading department roster...
            </div>
          ) : filteredDepts.length === 0 ? (
            <div className="py-12 text-center space-y-2 border-2 border-dashed border-slate-200 rounded-xl">
              <Layers className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-600">No departments found</p>
              <p className="text-xs text-slate-400">
                Create your first department using the form on the left.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {filteredDepts.map((dept) => {
                const memberCount = dept._count?.members ?? 0;
                return (
                  <div
                    key={dept.id}
                    className="p-4 rounded-xl border border-slate-200 hover:border-brand-navy/30 bg-slate-50/50 flex flex-col justify-between space-y-3 transition-all group"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="font-bold text-sm text-brand-dark block group-hover:text-brand-navy transition-colors">
                          {dept.name}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            <strong>{memberCount}</strong> {memberCount === 1 ? "member" : "members"} assigned
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDelete(dept.id, dept.name)}
                        disabled={actionLoading}
                        title="Delete department"
                        className="text-slate-400 hover:text-red-600 p-1 rounded-md hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono">ID: {dept.id.substring(0, 8)}...</span>
                      <span className="text-emerald-600 font-medium">Operational</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
