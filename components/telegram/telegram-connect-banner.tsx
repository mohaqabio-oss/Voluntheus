"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, ArrowUpLeft, Sparkles, Loader2 } from "lucide-react";
import { generateTelegramConnectUrl } from "@/lib/actions/users";

interface TelegramConnectBannerProps {
  user: {
    id: string;
    name?: string | null;
    telegramChatId?: string | null;
    telegramUsername?: string | null;
  } | null;
}

export function TelegramConnectBanner({ user }: TelegramConnectBannerProps) {
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!user?.id) return null;

  const isConnected = Boolean(user.telegramChatId);

  const handleConnect = async () => {
    if (connecting) return;
    setConnecting(true);
    setErrorMsg(null);
    try {
      const res = await generateTelegramConnectUrl();
      if (res.success && res.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      } else {
        setErrorMsg(res.error || "تعذر إنشاء رابط الربط الآمن.");
      }
    } catch {
      setErrorMsg("حدث خطأ أثناء تجهيز رابط الربط. يرجى المحاولة مرة أخرى.");
    } finally {
      setConnecting(false);
    }
  };

  if (isConnected) {
    return (
      <div
        dir="rtl"
        className="rounded-2xl border border-[#CCFBF1] bg-[#F0FDFA] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] text-white shadow-xs">
            <Send className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-sm text-[#0F172A]">
                إشعارات تليجرام الفورية مفعّلة
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                <CheckCircle2 className="h-3 w-3 text-[#0D9488]" />
                <span>متصل</span>
              </span>
            </div>
            <p className="text-xs text-[#475569] mt-0.5 truncate">
              مربوط بالحساب{" "}
              <span className="font-semibold text-[#0F172A]" dir="ltr">
                @{user.telegramUsername || "مستخدم"}
              </span>{" "}
              لاستلام تنبيهات المهام والاعتماد مباشرة.
            </p>
          </div>
        </div>

        <a
          href="https://t.me/VoluntheusBot"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors shrink-0"
        >
          <span>فتح محادثة البوت</span>
          <ArrowUpLeft className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488]">
          <Send className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-sm sm:text-base text-[#0F172A]">
              اربط حسابك بتليجرام لتصلك تنبيهات المهام لحظياً
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488]">
              <Sparkles className="h-3 w-3" />
              <span>تفاعلي</span>
            </span>
          </div>
          <p className="text-xs text-[#475569] max-w-2xl leading-relaxed">
            استلم إشعارات فورية عند إسناد المهام أو اعتماد الساعات، واقبل المهام
            وأرسلها للمراجعة مباشرة من داخل تطبيق تليجرام.
          </p>
          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600 pt-1">{errorMsg}</p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleConnect}
        disabled={connecting}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors shadow-xs shrink-0 disabled:opacity-60 cursor-pointer"
      >
        {connecting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        <span>{connecting ? "جاري التجهيز..." : "ربط حساب تليجرام"}</span>
        <ArrowUpLeft className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
