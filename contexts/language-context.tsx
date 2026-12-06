"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Language = "ar" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  isArabic: boolean;
  t: (key: string, fallback?: string) => string;
}

const DICTIONARY: Record<string, { ar: string; en: string }> = {
  // Navigation & General
  "nav.dashboard": { ar: "لوحة التحكم", en: "Dashboard" },
  "nav.tasks": { ar: "المهام والمسارات", en: "Tasks" },
  "nav.calendar": { ar: "تقويم المهام", en: "Calendar" },
  "nav.roster": { ar: "أعضاء الفريق", en: "Roster" },
  "nav.approvals": { ar: "اعتماد الساعات", en: "Approvals" },
  "nav.disputes": { ar: "صندوق الاعتراضات", en: "Disputes" },
  "nav.hall_of_fame": { ar: "لوحة الشرف والتميز", en: "Hall of Fame" },
  "nav.departments": { ar: "الأقسام الداخلية", en: "Departments" },
  "nav.initiatives": { ar: "المبادرات والمشاريع", en: "Initiatives" },
  "nav.settings": { ar: "الإعدادات", en: "Settings" },
  "nav.applications": { ar: "طلبات الانضمام", en: "Applications" },
  "nav.feedback": { ar: "المقترحات والشكاوى", en: "Feedback" },
  "nav.inbox": { ar: "صندوق الوارد للإدارة", en: "Admin Inbox" },
  "nav.portfolio": { ar: "جواز التطوع المعتمد", en: "Impact Passport" },
  "nav.open_tasks": { ar: "بورصة المهام المفتوحة", en: "Open Tasks" },
  "nav.workload": { ar: "مؤشر ضغط العمل", en: "Workload Index" },
  "nav.features": { ar: "المميزات", en: "Features" },
  "nav.reviews": { ar: "آراء الشركاء", en: "Reviews" },
  "nav.about": { ar: "عن المنصة", en: "About" },
  "nav.terms": { ar: "الشروط والأحكام", en: "Terms" },
  "nav.privacy": { ar: "سياسة الخصوصية", en: "Privacy" },
  "nav.signin": { ar: "تسجيل الدخول", en: "Sign In" },
  "nav.signout": { ar: "تسجيل الخروج", en: "Sign Out" },
  "nav.register": { ar: "إنشاء حساب جديد", en: "Register" },
  "nav.workspace": { ar: "مساحة العمل", en: "Workspace" },

  // Roles
  "role.master_admin": { ar: "مدير النظام العام", en: "Master Admin" },
  "role.team_admin": { ar: "مدير المنظمة / الفريق", en: "Team Admin" },
  "role.volunteer": { ar: "متطوع معتمد", en: "Volunteer Contributor" },
  "role.academic_member": { ar: "باحث / طالب", en: "Academic Member" },
  "role.advisor": { ar: "مستشار أكاديمي", en: "Academic Advisor" },

  // Actions
  "action.save": { ar: "حفظ التغييرات", en: "Save Changes" },
  "action.cancel": { ar: "إلغاء", en: "Cancel" },
  "action.submit": { ar: "إرسال", en: "Submit" },
  "action.delete": { ar: "حذف", en: "Delete" },
  "action.edit": { ar: "تعديل", en: "Edit" },
  "action.export_pdf": { ar: "تصدير وثيقة PDF", en: "Export PDF Document" },
  "action.apply_now": { ar: "تقديم طلب انضمام", en: "Apply for Membership" },
  "action.close": { ar: "إغلاق", en: "Close" },

  // Passport & Verification
  "passport.title_volunteer": { ar: "جواز التطوع المعتمد", en: "Official Impact Passport" },
  "passport.title_academic": { ar: "سجل الأداء الأكاديمي اللاصفي", en: "Academic Performance Transcript" },
  "passport.hours_verified": { ar: "ساعات الأثر المعتمدة", en: "Audited Hours" },
  "passport.civic_xp": { ar: "نقاط الخبرة المدنية", en: "Civic XP" },
};

const LanguageContext = createContext<LanguageContextType>({
  language: "ar",
  setLanguage: () => {},
  toggleLanguage: () => {},
  isArabic: true,
  t: (key, fallback) => fallback || key,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("ar");

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("voluntheus_lang") as Language;
      if (savedLang === "ar" || savedLang === "en") {
        setLanguageState(savedLang);
        applyLanguageToDOM(savedLang);
      } else {
        applyLanguageToDOM("ar");
      }
    } catch {
      applyLanguageToDOM("ar");
    }
  }, []);

  const applyLanguageToDOM = (lang: Language) => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    }
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    applyLanguageToDOM(lang);
    try {
      localStorage.setItem("voluntheus_lang", lang);
    } catch (e) {
      console.warn("Could not save language to localStorage:", e);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === "ar" ? "en" : "ar");
  };

  const t = (key: string, fallback?: string): string => {
    const entry = DICTIONARY[key];
    if (!entry) return fallback || key;
    return entry[language] || fallback || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        isArabic: language === "ar",
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
