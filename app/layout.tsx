import type { Metadata } from "next";
import "./globals.css";
import { SessionProvider } from "@/components/providers/session-provider";
import { LanguageProvider } from "@/contexts/language-context";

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
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] font-arabic text-[#0F172A] antialiased selection:bg-[#0D9488] selection:text-white">
        <SessionProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
