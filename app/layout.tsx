import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SessionProvider } from "@/components/providers/session-provider";
import { LanguageProvider } from "@/contexts/language-context";

const adirFont = localFont({
  src: [
    {
      path: "./fonts/29LTAdir-Regular.woff2",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-adir",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: "فولنثيوس | منصة إدارة الفرق وتوزيع المهام وتوثيق الأثر",
  description:
    "منصة تنفيذية متكاملة لإدارة الفرق التطوعية والعلمية والأكاديمية، توزيع المهام، مراجعة الإنجاز، وتوثيق الساعات المعتمدة.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={adirFont.variable}>
      <body className="min-h-screen bg-[#F8FAFC] font-sans text-[#0F172A] antialiased selection:bg-[#0D9488] selection:text-white">
        <SessionProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
