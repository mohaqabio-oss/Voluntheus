"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckSquare, Clock, Calendar, Send, ArrowRight, Award, CheckCircle2 } from "lucide-react";
import { getTasks } from "@/lib/actions/tasks";
import { getWorkspaceContext } from "@/lib/actions/teams";
import { SubmitWorkModal } from "@/components/tasks/submit-work-modal";
import { TaskStatus, TaskPriority } from "@prisma/client";

export default function MyTasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [volunteerId, setVolunteerId] = useState<string | null>(null);
  const [selectedTaskForSubmit, setSelectedTaskForSubmit] = useState<any | null>(null);

  const loadData = async () => {
    setLoading(true);
    const contextRes = await getWorkspaceContext();
    const user = contextRes.success ? contextRes.data?.user : null;
    if (user) {
      setVolunteerId(user.id);
      const res = await getTasks({ assignedToId: user.id });
      if (res.success && res.data) {
        setTasks(res.data);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-dark">
            My Assigned Tasks
          </h1>
          <p className="text-sm text-brand-muted mt-0.5">
            Deliver on assigned volunteer work, submit external proof artifacts, and lock verified hours into your portfolio.
          </p>
        </div>

        <Link
          href="/dashboard/me"
          prefetch={false}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] transition-colors"
        >
          <Award className="h-4 w-4 text-white" />
          <span>سجلّي وإعداداتي</span>
        </Link>
      </div>

      {loading && (
        <div className="py-16 text-center text-sm font-mono text-brand-muted animate-pulse">
          Querying assigned tasks...
        </div>
      )}

      {/* Empty State */}
      {!loading && tasks.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <CheckSquare className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-brand-dark">No tasks assigned yet</h3>
          <p className="text-xs text-brand-muted mt-1 max-w-sm mx-auto">
            You currently have no tasks assigned. Check back once your team administrator assigns upcoming relief items.
          </p>
        </div>
      )}

      {/* Task Cards List */}
      {!loading && tasks.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      task.priority === TaskPriority.URGENT
                        ? "bg-red-100 text-red-800"
                        : task.priority === TaskPriority.HIGH
                        ? "bg-orange-100 text-brand-orange"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {task.priority}
                  </span>

                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      task.status === TaskStatus.COMPLETED
                        ? "bg-emerald-100 text-emerald-800"
                        : task.status === TaskStatus.ASSIGNED
                        ? "bg-indigo-100 text-indigo-800"
                        : task.status === TaskStatus.IN_PROGRESS
                        ? "bg-amber-100 text-amber-800"
                        : task.status === TaskStatus.IN_REVIEW
                        ? "bg-sky-100 text-sky-800"
                        : task.status === TaskStatus.REJECTED
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {task.status.replace("_", " ")}
                  </span>

                  <span className="text-xs text-brand-muted">
                    {task.initiative || task.parentInitiative?.title || "General"}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-brand-navy truncate">{task.title}</h3>
                <p className="text-xs text-slate-600 line-clamp-1">{task.description}</p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-brand-muted">
                  <span className="flex items-center gap-1 font-mono font-medium text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-brand-orange" />
                    <span>{task.estimatedHours} hrs estimated</span>
                  </span>

                  {task.deadline && (
                    <span className="flex items-center gap-1 font-mono text-amber-800">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Due {new Date(task.deadline).toLocaleDateString()}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {task.status === TaskStatus.ASSIGNED && (
                  <Link
                    href={`/dashboard/tasks/${task.id}`}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-sm flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Accept / Review</span>
                  </Link>
                )}

                {task.status === TaskStatus.IN_PROGRESS && (
                  <button
                    onClick={() => setSelectedTaskForSubmit(task)}
                    className="px-4 py-2 rounded-lg bg-brand-orange text-white text-xs font-semibold hover:bg-brand-orange-hover transition-colors shadow-sm flex items-center gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Submit Work</span>
                  </button>
                )}

                {task.status === TaskStatus.IN_REVIEW && (
                  <span className="px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs font-semibold">
                    Under Review
                  </span>
                )}

                <Link
                  href={`/dashboard/tasks/${task.id}`}
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-brand-navy hover:bg-slate-50 transition-colors flex items-center gap-1"
                >
                  <span>Details & Thread</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Submit Work Modal */}
      {selectedTaskForSubmit && volunteerId && (
        <SubmitWorkModal
          isOpen={!!selectedTaskForSubmit}
          onClose={() => setSelectedTaskForSubmit(null)}
          task={{
            id: selectedTaskForSubmit.id,
            title: selectedTaskForSubmit.title,
            estimatedHours: selectedTaskForSubmit.estimatedHours,
          }}
          volunteerId={volunteerId}
          onSuccess={() => {
            setSelectedTaskForSubmit(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}
