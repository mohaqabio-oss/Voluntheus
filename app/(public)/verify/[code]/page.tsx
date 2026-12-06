import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  AlertOctagon,
} from "lucide-react";
import { getCertificateByCode } from "@/lib/actions/certificates";
import { getTerminology } from "@/lib/terminology";
import { PrintCertificateButton } from "@/components/portfolio/print-certificate-button";
import { QRCodeSVG } from "qrcode.react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return {
    title: `التحقق من الشهادة #${code} | فولنثيوس`,
    description: `التحقق الرسمي والفوري من صحة شهادة الأثر المعتمدة برقم #${code} على منصة فولنثيوس.`,
  };
}

export default async function CertificateVerificationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const res = await getCertificateByCode(code);

  if (!res.success || !res.data) {
    return (
      <div
        dir="rtl"
        className="py-16 px-4 sm:px-6 lg:px-8 max-w-2xl mx-auto text-center"
      >
        <div className="bg-white rounded-3xl border border-dashed border-rose-200 p-8 sm:p-12 shadow-xs space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
            <AlertOctagon className="h-8 w-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            تعذر العثور على الشهادة أو الرمز غير صالح
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] max-w-md mx-auto leading-relaxed">
            لم يتم العثور على سجل مطابق لرمز التحقق{" "}
            <span className="font-bold text-rose-600" dir="ltr">
              #{code}
            </span>{" "}
            في قاعدة بيانات فولنثيوس. يرجى التأكد من صحة الرمز والمحاولة مجدداً.
          </p>
          <div className="pt-3 flex justify-center">
            <Link
              href="/"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold transition-colors"
            >
              <span>العودة إلى الصفحة الرئيسية</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const cert = res.data;
  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "https://voluntheus.pmthiq.online";
  const verificationUrl = `${appOrigin}/verify/${cert.uniqueVerifyCode}`;
  const teamColor = (cert.team as any).brandColor || "#0D9488";
  const terms = getTerminology((cert.team as any).teamType);

  return (
    <div
      dir="rtl"
      className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-6 print:p-0 print:max-w-none"
    >
      {/* Official Verification Status Bar */}
      <div className="rounded-2xl border border-[#CCFBF1] bg-[#F0FDFA] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0D9488] text-white shadow-xs">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488]" />
                <span>وثيقة أصلية ومعتمدة</span>
              </span>
              <span
                className="text-xs font-bold text-[#0F766E]"
                dir="ltr"
              >
                #{cert.uniqueVerifyCode}
              </span>
            </div>
            <h1 className="text-base sm:text-xl font-bold text-[#0F172A] mt-1">
              شهادة أثر رقمية موثّقة عبر فولنثيوس
            </h1>
            <p className="text-xs text-[#475569]">
              تم التحقق بنجاح من صحة السجل والساعات المعتمدة في قاعدة البيانات.
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <PrintCertificateButton label="طباعة / حفظ PDF" />
        </div>
      </div>

      {/* Print-Ready Responsive Certificate Frame */}
      <article
        className="bg-white rounded-3xl border shadow-sm p-6 sm:p-10 lg:p-12 relative overflow-hidden text-center space-y-6 sm:space-y-8 print:shadow-none print:rounded-none print:p-8"
        style={{ borderColor: `${teamColor}40` }}
      >
        {/* Top Accent Stripe */}
        <div
          className="absolute top-0 inset-x-0 h-2.5"
          style={{ backgroundColor: teamColor }}
        />

        {/* Issuer Branding */}
        <div className="flex flex-col items-center justify-center space-y-3 pt-2">
          {cert.team.logoUrl ? (
            <img
              src={cert.team.logoUrl}
              alt={cert.team.name}
              className="h-16 w-16 rounded-2xl object-contain p-1 bg-white border border-[#E2E8F0] shadow-xs"
            />
          ) : (
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-xs p-2"
              style={{ backgroundColor: teamColor }}
            >
              <Image
                src="/assets/logo.png"
                alt="شعار فولنثيوس"
                width={40}
                height={40}
                className="h-10 w-10 object-contain"
              />
            </div>
          )}

          <div className="space-y-1">
            <span
              className="text-xs font-bold block"
              style={{ color: teamColor }}
            >
              {cert.team.name} • {terms.typeBadge}
            </span>
            <h2 className="text-xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {cert.title || terms.passportTitle}
            </h2>
            <p className="text-xs text-[#475569] max-w-lg mx-auto leading-relaxed">
              تُشهد هذه الوثيقة الرقمية المعتمدة بإنجاز وتوثيق الساعات المذكورة
              أدناه ضمن برامج ومبادرات الفريق المسجلة على منصة فولنثيوس.
            </p>
          </div>
        </div>

        {/* Recipient Section */}
        <div className="py-5 sm:py-6 border-y border-[#E2E8F0] space-y-2">
          <span className="text-xs font-semibold text-[#475569] block">
            تُمنح هذه الشهادة بكل تقدير إلى
          </span>
          <h3 className="text-2xl sm:text-4xl font-black text-[#0F172A] break-words">
            {cert.user.name || terms.volunteerWithDef}
          </h3>
          {cert.user.portfolioSlug && (
            <Link
              href={`/p/${cert.user.portfolioSlug}`}
              className="print:hidden inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] hover:underline pt-1"
            >
              <span>استعراض جواز الأثر الموثق</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {/* Verified Hours Highlight */}
        <div className="space-y-1.5">
          <span className="text-xs text-[#475569] font-medium block">
            نظير إتمام وتوثيق
          </span>
          <div
            className="text-3xl sm:text-5xl font-black tabular-nums"
            style={{ color: teamColor }}
          >
            {cert.hoursEarned.toFixed(1)} {terms.hoursUnit}
          </div>
          <p className="text-xs text-[#475569] max-w-md mx-auto">
            معتمدة ومراجعة رسمياً من قِبل إدارة{" "}
            <strong className="text-[#0F172A]">{cert.team.name}</strong>.
          </p>
        </div>

        {/* Footer: Metadata, Signature, and QR Code (Stacks cleanly on 375px mobile) */}
        <div className="pt-5 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-6 items-center bg-[#F8FAFC] p-5 rounded-2xl text-center sm:text-start">
          {/* Metadata */}
          <div className="space-y-2.5 text-xs">
            <div>
              <span className="text-[11px] font-semibold text-[#64748B] block">
                رمز التحقق المرجعي
              </span>
              <span className="font-bold text-[#0F172A] text-sm" dir="ltr">
                #{cert.uniqueVerifyCode}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#64748B] block">
                تاريخ الإصدار
              </span>
              <span className="text-[#0F172A] font-semibold">
                {new Date(cert.issueDate).toLocaleDateString("ar-EG", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>

          {/* Official Signature */}
          <div className="flex flex-col items-center justify-center space-y-1.5">
            {cert.team.signatureUrl ? (
              <img
                src={cert.team.signatureUrl}
                alt="التوقيع المعتمد"
                className="h-12 object-contain max-w-[160px]"
              />
            ) : (
              <div className="h-12 flex items-center justify-center text-[#0F172A] text-base font-bold">
                {cert.team.name}
              </div>
            )}
            <span className="text-[11px] text-[#475569] font-semibold pt-1.5 border-t border-[#CBD5E1] block w-36 text-center">
              التوقيع والاعتماد الرسمي
            </span>
          </div>

          {/* Live QR Code */}
          <div className="flex flex-col items-center sm:items-end justify-center">
            <div className="p-2 bg-white rounded-xl border border-[#E2E8F0] shadow-xs">
              <QRCodeSVG
                value={verificationUrl}
                size={88}
                level="M"
                includeMargin={false}
              />
            </div>
            <span className="text-[10px] font-semibold text-[#475569] mt-1.5">
              امسح الرمز للتحقق الفوري
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
