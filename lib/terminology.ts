export type TeamType = "VOLUNTEER" | "SCIENTIFIC" | "ACADEMIC" | "COMMUNITY";

export interface Terminology {
  teamType: TeamType;
  typeBadge: string;
  isAcademic: boolean;
  isScientific: boolean;
  volunteer: string;
  volunteers: string;
  volunteerWithDef: string;
  volunteerLabel: string;
  initiative: string;
  initiatives: string;
  initiativesSectionTitle: string;
  initiativesSectionSubtitle: string;
  projectsSectionTitle: string;
  projectsSectionSubtitle: string;
  projectUnit: string;
  hours: string;
  hoursLabel: string;
  hoursUnit: string;
  impactHoursLabel: string;
  highlightsTitle: string;
  highlights: string[];
  joinCtaBadge: string;
  joinCtaTitle: string;
  joinCtaSubtitle: string;
  joinBenefits: string[];
  memberOfMonthTitle: string;
  passportTitle: string;
  passportSubtitle: string;
}

export function normalizeTeamType(teamType?: string | null): TeamType {
  switch (teamType) {
    case "SCIENTIFIC":
      return "SCIENTIFIC";
    case "ACADEMIC":
      return "ACADEMIC";
    case "COMMUNITY":
      return "COMMUNITY";
    default:
      return "VOLUNTEER";
  }
}

export function getTerminology(teamType?: string | null): Terminology {
  const normalized = normalizeTeamType(teamType);

  if (normalized === "SCIENTIFIC") {
    return {
      teamType: "SCIENTIFIC",
      typeBadge: "فريق علمي وبحثي",
      isAcademic: true,
      isScientific: true,
      volunteer: "باحث",
      volunteers: "باحثون ومشاركون",
      volunteerWithDef: "الباحث",
      volunteerLabel: "باحث",
      initiative: "برنامج علمي",
      initiatives: "الأبحاث والورش والندوات",
      initiativesSectionTitle: "الأبحاث والورش والندوات العلمية",
      initiativesSectionSubtitle:
        "البرامج البحثية، الورش التخصصية، الندوات، والمعارض العلمية الجارية",
      projectsSectionTitle: "الأبحاث والمنشورات والمعارض العلمية",
      projectsSectionSubtitle:
        "أبرز الأوراق البحثية، المنشورات، الورش التدريبية، والمشاركات العلمية الموثقة",
      projectUnit: "مخرج علمي موثق",
      hours: "ساعات بحث وإشراف",
      hoursLabel: "ساعات البحث والإشراف المعتمدة",
      hoursUnit: "ساعة بحثية",
      impactHoursLabel: "ساعات البحث والإشراف",
      highlightsTitle: "مسارات التميز العلمي والبحثي",
      highlights: [
        "الأبحاث والمنشورات العلمية",
        "الورش والندوات التخصصية",
        "المعارض والمؤتمرات العلمية",
        "ساعات البحث والإشراف المعتمدة",
      ],
      joinCtaBadge: "الانضمام للمسار البحثي",
      joinCtaTitle: "انضم إلى الفريق العلمي",
      joinCtaSubtitle:
        "شارك في الأبحاث والورش والندوات والمعارض العلمية ووثّق ساعات البحث والإشراف في سجلك الرسمي.",
      joinBenefits: [
        "توثيق رسمي لساعات البحث والإشراف العلمي",
        "اعتماد المشاركة في الأبحاث والمنشورات والورش",
        "شهادات إنجاز علمية معتمدة برمز تحقق رقمي",
      ],
      memberOfMonthTitle: "باحث الشهر المتميز",
      passportTitle: "سجل الإنجاز العلمي والبحثي",
      passportSubtitle: "وثيقة رسمية لساعات البحث والإشراف والمخرجات العلمية الموثقة",
    };
  }

  if (normalized === "ACADEMIC") {
    return {
      teamType: "ACADEMIC",
      typeBadge: "فريق أكاديمي",
      isAcademic: true,
      isScientific: true,
      volunteer: "طالب وباحث",
      volunteers: "طلاب وباحثون",
      volunteerWithDef: "الطالب الباحث",
      volunteerLabel: "طالب وباحث",
      initiative: "مشروع أكاديمي",
      initiatives: "المشاريع والأنشطة الأكاديمية",
      initiativesSectionTitle: "المشاريع الدراسية والأنشطة الأكاديمية",
      initiativesSectionSubtitle:
        "البرامج الطلابية، حلقات النقاش، والمشاريع البحثية تحت إشراف أكاديمي",
      projectsSectionTitle: "المشاريع والمخرجات الأكاديمية",
      projectsSectionSubtitle:
        "أبرز الأبحاث الطلابية، الورش الأكاديمية، والمبادرات الجامعية الموثقة",
      projectUnit: "مشروع أكاديمي موثق",
      hours: "ساعات أكاديمية لاصفية",
      hoursLabel: "ساعات معتمدة لاصفية",
      hoursUnit: "ساعة أكاديمية",
      impactHoursLabel: "الساعات الأكاديمية المعتمدة",
      highlightsTitle: "محاور النشاط الأكاديمي",
      highlights: [
        "المشاريع البحثية والدراسية",
        "الإشراف الأكاديمي الموثق",
        "الورش والندوات الطلابية",
        "الساعات اللاصفية المعتمدة",
      ],
      joinCtaBadge: "الأنشطة الطلابية والأكاديمية",
      joinCtaTitle: "انضم إلى الفريق الأكاديمي",
      joinCtaSubtitle:
        "طوّر مهاراتك البحثية وشارك في المشاريع الدراسية والندوات تحت إشراف أكاديمي معتمد.",
      joinBenefits: [
        "توثيق رسمي للساعات الأكاديمية اللاصفية",
        "إشراف وتزكية معتمدة للمخرجات البحثية",
        "سجل أداء أكاديمي قابل للتحقق الفوري",
      ],
      memberOfMonthTitle: "طالب الشهر المتميز",
      passportTitle: "سجل الأداء الأكاديمي اللاصفي",
      passportSubtitle: "وثيقة إنجاز الأنشطة والمهام الأكاديمية والبحثية المعتمدة",
    };
  }

  if (normalized === "COMMUNITY") {
    return {
      teamType: "COMMUNITY",
      typeBadge: "فريق مجتمعي",
      isAcademic: false,
      isScientific: false,
      volunteer: "عضو مجتمعي",
      volunteers: "أعضاء ومشاركون",
      volunteerWithDef: "العضو المجتمعي",
      volunteerLabel: "عضو مجتمعي",
      initiative: "برنامج مجتمعي",
      initiatives: "البرامج والفعاليات المجتمعية",
      initiativesSectionTitle: "البرامج والفعاليات المجتمعية النشطة",
      initiativesSectionSubtitle:
        "اللقاءات المجتمعية، المبادرات التوعوية، والأنشطة الثقافية المحلية",
      projectsSectionTitle: "المشاريع والبرامج المجتمعية المنجزة",
      projectsSectionSubtitle:
        "أبرز البرامج المجتمعية والفعاليات التشاركية ذات الأثر المستدام",
      projectUnit: "برنامج مجتمعي موثق",
      hours: "ساعات مشاركة مجتمعية",
      hoursLabel: "ساعات المشاركة المجتمعية المعتمدة",
      hoursUnit: "ساعة مجتمعية",
      impactHoursLabel: "ساعات الأثر المجتمعي",
      highlightsTitle: "مجالات الأثر المجتمعي",
      highlights: [
        "البرامج والفعاليات المجتمعية",
        "المبادرات الشبابية والثقافية",
        "شراكات التنمية المحلية",
        "ساعات المشاركة المجتمعية المعتمدة",
      ],
      joinCtaBadge: "المشاركة المجتمعية",
      joinCtaTitle: "انضم إلى الفريق المجتمعي",
      joinCtaSubtitle:
        "ساهم في تصميم وتنفيذ الفعاليات والبرامج المجتمعية وبناء أثر محلي ملموس.",
      joinBenefits: [
        "توثيق رسمي لساعات المشاركة المجتمعية",
        "شهادات مساهمة معتمدة برمز تحقق إلكتروني",
        "توسيع شبكة العلاقات وتطوير المهارات القيادية",
      ],
      memberOfMonthTitle: "عضو الشهر المجتمعي",
      passportTitle: "جواز المشاركة المجتمعية",
      passportSubtitle: "السجل الرسمي لساعات الأثر والبرامج المجتمعية الموثقة",
    };
  }

  return {
    teamType: "VOLUNTEER",
    typeBadge: "فريق تطوعي",
    isAcademic: false,
    isScientific: false,
    volunteer: "متطوع",
    volunteers: "متطوعون",
    volunteerWithDef: "المتطوع",
    volunteerLabel: "متطوع",
    initiative: "مبادرة ميدانية",
    initiatives: "المبادرات الميدانية",
    initiativesSectionTitle: "المبادرات الميدانية النشطة",
    initiativesSectionSubtitle:
      "الحملات الميدانية والبرامج التطوعية الجارية لخدمة المجتمع",
    projectsSectionTitle: "المشاريع المجتمعية والإنجازات السابقة",
    projectsSectionSubtitle:
      "أبرز المبادرات الميدانية والمشاريع المجتمعية التي أنجزها الفريق",
    projectUnit: "مشروع مجتمعي موثق",
    hours: "ساعات تطوعية",
    hoursLabel: "ساعات التطوع المعتمدة",
    hoursUnit: "ساعة تطوعية",
    impactHoursLabel: "ساعات التطوع المعتمدة",
    highlightsTitle: "مسارات العمل التطوعي والأثر",
    highlights: [
      "المبادرات الميدانية المستدامة",
      "المشاريع المجتمعية التطوعية",
      "ساعات التطوع المعتمدة",
      "شهادات الإنجاز وجواز الأثر الرقمي",
    ],
    joinCtaBadge: "فرص التطوع والمشاركة",
    joinCtaTitle: "انضم إلى الفريق التطوعي",
    joinCtaSubtitle:
      "كن جزءاً من مسيرة العطاء وشارك مهاراتك في المبادرات الميدانية والمشاريع المجتمعية.",
    joinBenefits: [
      "توثيق رسمي لساعات التطوع المعتمدة",
      "شهادات إنجاز موثقة قابلة للتحقق الفوري",
      "بناء جواز تطوعي رقمي يعزز سيرتك المهنية",
    ],
    memberOfMonthTitle: "متطوع الشهر",
    passportTitle: "جواز التطوع والأثر المعتمد",
    passportSubtitle: "السجل الرسمي لساعات التطوع والمهام الميدانية الموثقة",
  };
}
