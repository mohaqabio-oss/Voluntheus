"use client";

import React, { useState, useEffect } from "react";
import { X, Calendar, Clock, AlertCircle, CheckCircle2, ShieldAlert, Sparkles, Moon } from "lucide-react";
import { updateUserBusyStatus, clearUserBusyStatus } from "@/lib/actions/user-status";

interface BusyStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  initialBusyUntil?: string | Date | null;
  initialBusyReason?: string | null;
  onStatusChanged?: (data: { isBusy: boolean; busyUntil: Date | null; busyReason: string | null }) => void;
}

export function BusyStatusModal({
  isOpen,
  onClose,
  userId,
  initialBusyUntil,
  initialBusyReason,
  onStatusChanged,
}: BusyStatusModalProps) {
  const [busyUntil, setBusyUntil] = useState<string>("");
  const [busyReason, setBusyReason] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialBusyUntil) {
      const dateObj = new Date(initialBusyUntil);
      if (!isNaN(dateObj.getTime())) {
        setBusyUntil(dateObj.toISOString().slice(0, 10));
      }
    } else {
      // Default to 3 days ahead
      const next3Days = new Date();
      next3Days.setDate(next3Days.getDate() + 3);
      setBusyUntil(next3Days.toISOString().slice(0, 10));
    }
    setBusyReason(initialBusyReason || "");
  }, [initialBusyUntil, initialBusyReason, isOpen]);

  if (!isOpen) return null;

  const handlePreset = (days: number, defaultReason: string) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setBusyUntil(d.toISOString().slice(0, 10));
    if (!busyReason) setBusyReason(defaultReason);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!busyUntil) {
      setError("Please select a date until which you are out of office.");
      return;
    }

    setLoading(true);
    setError(null);

    const targetDate = new Date(`${busyUntil}T23:59:59`);
    const res = await updateUserBusyStatus(userId, {
      busyUntil: targetDate,
      busyReason: busyReason.trim() || "Out of Office / Busy",
    });

    setLoading(false);

    if (res.success && res.data) {
      if (onStatusChanged) {
        onStatusChanged({
          isBusy: true,
          busyUntil: res.data.busyUntil ? new Date(res.data.busyUntil) : null,
          busyReason: res.data.busyReason,
        });
      }
      onClose();
    } else {
      setError(res.error || "Failed to set status.");
    }
  };

  const handleClear = async () => {
    setLoading(true);
    setError(null);

    const res = await clearUserBusyStatus(userId);
    setLoading(false);

    if (res.success) {
      if (onStatusChanged) {
        onStatusChanged({
          isBusy: false,
          busyUntil: null,
          busyReason: null,
        });
      }
      onClose();
    } else {
      setError(res.error || "Failed to clear status.");
    }
  };

  const isCurrentlyBusy = Boolean(initialBusyUntil && new Date(initialBusyUntil) > new Date());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-brand-dark dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-500">
              <Moon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Set Out of Office / Busy Status
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Alert team coordinators and pause task assignments
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isCurrentlyBusy && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold">Active Busy Status Enabled</span>
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Marked busy until{" "}
                <strong>
                  {new Date(initialBusyUntil!).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </strong>
                {initialBusyReason && ` ("${initialBusyReason}")`}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          {/* Quick Presets */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Quick Duration Presets
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handlePreset(1, "Personal Leave")}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-950/30 hover:border-orange-300 transition-colors text-center"
              >
                1 Day
              </button>
              <button
                type="button"
                onClick={() => handlePreset(3, "Final Exams")}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-950/30 hover:border-orange-300 transition-colors text-center"
              >
                3 Days
              </button>
              <button
                type="button"
                onClick={() => handlePreset(7, "Travel / Vacation")}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-950/30 hover:border-orange-300 transition-colors text-center"
              >
                1 Week
              </button>
            </div>
          </div>

          {/* Date Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Busy Until (Return Date) *
            </label>
            <div className="relative">
              <input
                type="date"
                value={busyUntil}
                onChange={(e) => setBusyUntil(e.target.value)}
                min={new Date().toISOString().slice(0, 10)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                required
              />
            </div>
          </div>

          {/* Reason Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Reason / Status Note
            </label>
            <input
              type="text"
              value={busyReason}
              onChange={(e) => setBusyReason(e.target.value)}
              placeholder="e.g. Final Exams, Medical, Family Travel"
              maxLength={80}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Displayed on the team roster to inform team coordinators.
            </span>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
            {isCurrentlyBusy ? (
              <button
                type="button"
                onClick={handleClear}
                disabled={loading}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Clear Status (I'm Available)
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 ml-auto"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{loading ? "Saving..." : "Set Status"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
