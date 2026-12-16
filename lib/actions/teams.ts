"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { TeamRole } from "@prisma/client";
import { z } from "zod";
import {
  isAuthGuardError,
  requireSession,
  requireTeamMember,
  requireTeamPermission,
} from "@/lib/auth-guards";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { mediaUrlSchema } from "@/lib/media-validation";
import { prisma } from "@/lib/prisma";
import {
  getCachedPublicTeamBySlug,
  getTeamCacheTag,
} from "@/lib/server/public-cache";
import { dispatchTelegramAlert } from "@/lib/telegram";

const idSchema = z.string().trim().min(1, "المعرف مطلوب.");

const submitVolunteerApplicationSchema = z.object({
  teamId: idSchema,
  name: z
    .string()
    .trim()
    .min(2, "يرجى إدخال الاسم الكامل (حرفين على الأقل).")
    .max(120, "الاسم طويل جداً."),
  email: z.string().trim().email("يرجى إدخال بريد إلكتروني صالح.").max(200),
  note: z.string().trim().max(2000).optional(),
});

const updateTeamSettingsSchema = z.object({
  teamId: idSchema,
  name: z.string().trim().min(2, "اسم الفريق قصير جداً.").max(150).optional(),
  slug: z.string().trim().min(2, "المعرف الفريد قصير جداً.").max(100).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  website: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      "يرجى إدخال رابط موقع إلكتروني صالح يبدأ بـ http:// أو https://"
    ),
  driveFolderUrl: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => (typeof val === "string" ? val.trim() : ""))
    .refine(
      (val) => {
        if (!val) return true;
        if (val.length > 512) return false;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" && Boolean(parsed.hostname);
        } catch {
          return false;
        }
      },
      { message: "يجب أن يبدأ رابط مجلد الفريق بـ https:// فقط" }
    )
    .transform((val) => (val ? val : null))
    .optional(),
  logoUrl: mediaUrlSchema.nullable().optional(),
  signatureUrl: mediaUrlSchema.nullable().optional(),
  brandColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "صيغة اللون غير صالحة.")
    .optional(),
  pointsPerHour: z.coerce
    .number()
    .int("النقاط لكل ساعة يجب أن تكون رقماً صحيحاً.")
    .min(10, "الحد الأدنى للنقاط لكل ساعة هو 10.")
    .max(10000, "الحد الأقصى للنقاط لكل ساعة هو 10000.")
    .optional(),
  onTimeBonusPercent: z.coerce
    .number()
    .int("نسبة مكافأة الالتزام يجب أن تكون رقماً صحيحاً.")
    .min(0, "النسبة لا يمكن أن تكون سالبة.")
    .max(200, "الحد الأقصى لمكافأة الالتزام هو 200%.")
    .optional(),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export async function getTeams() {
  try {
    const auth = await requireSession();

    const where =
      auth.globalRole === "MASTER_ADMIN"
        ? {}
        : {
            members: {
              some: { userId: auth.userId },
            },
          };

    const teams = await prisma.team.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        brandColor: true,
        isVerified: true,
        teamType: true,
        _count: {
          select: {
            members: true,
            initiatives: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });
    return { success: true, data: teams };
  } catch (error: any) {
    console.error("[getTeams Error]", error);
    return { success: false, error: formatActionError(error, "تعذر جلب قائمة الفرق.") };
  }
}

export async function getTeamMembers(teamId: string) {
  try {
    const teamCtx = await requireTeamMember(teamId);

    const members = await prisma.teamMember.findMany({
      where: { teamId: teamCtx.teamId },
      select: {
        id: true,
        teamId: true,
        userId: true,
        role: true,
        academicRole: true,
        customTitle: true,
        departmentId: true,
        joinedAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            telegramChatId: true,
            totalVerifiedHours: true,
            busyUntil: true,
            busyReason: true,
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });
    return { success: true, data: members };
  } catch (error: any) {
    console.error("[getTeamMembers Error]", error);
    return { success: false, error: formatActionError(error, "تعذر جلب أعضاء الفريق.") };
  }
}

export async function getWorkspaceContext(teamId?: string) {
  try {
    const auth = await requireSession();

    const dbUser = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        globalRole: true,
        telegramChatId: true,
        telegramUsername: true,
        portfolioSlug: true,
        xp: true,
        totalVerifiedHours: true,
        busyUntil: true,
        busyReason: true,
      },
    });

    if (!dbUser) {
      return { success: false, error: "حساب المستخدم غير موجود.", data: null };
    }

    let team: {
      id: string;
      name: string;
      slug: string;
      logoUrl: string | null;
      teamType: string;
    } | null = null;
    let role: TeamRole | null = null;
    let isTeamAdmin = dbUser.globalRole === "MASTER_ADMIN";

    try {
      const teamCtx = await requireTeamMember(teamId);
      team = teamCtx.team;
      role = teamCtx.role;
      isTeamAdmin = teamCtx.isTeamAdmin;
    } catch {
      team = null;
      role = null;
    }

    const teams =
      dbUser.globalRole === "MASTER_ADMIN"
        ? await prisma.team.findMany({
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
              isVerified: true,
              teamType: true,
            },
            orderBy: { name: "asc" },
          })
        : (
            await prisma.teamMember.findMany({
              where: { userId: auth.userId },
              include: {
                team: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    logoUrl: true,
                    isVerified: true,
                    teamType: true,
                  },
                },
              },
              orderBy: { joinedAt: "asc" },
            })
          ).map((m) => m.team);

    return {
      success: true,
      data: {
        user: dbUser,
        team,
        teams,
        role,
        isMasterAdmin: dbUser.globalRole === "MASTER_ADMIN",
        isTeamAdmin,
      },
    };
  } catch (error: any) {
    console.error("[getWorkspaceContext Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر تحميل سياق مساحة العمل."),
      data: null,
    };
  }
}

export async function getPublicTeamBySlug(slug: string) {
  try {
    const cleanSlug = z.string().trim().min(1).safeParse(slug);
    if (!cleanSlug.success) {
      return { success: false, error: "معرف الفريق غير صالح." };
    }

    const team = await getCachedPublicTeamBySlug(cleanSlug.data);
    if (!team) {
      return { success: false, error: "الفريق المطلوب غير موجود." };
    }

    return {
      success: true,
      data: team,
    };
  } catch (error: any) {
    console.error("[getPublicTeamBySlug Error]", error);
    return { success: false, error: "تعذر تحميل صفحة الفريق." };
  }
}

export async function submitVolunteerApplication(input: {
  teamId: string;
  name: string;
  email: string;
  note?: string;
}) {
  try {
    const hdrs = await headers();
    const clientIp = getClientIdentifier(hdrs);
    const rate = checkRateLimit(`public:apply-quick:${clientIp}`, {
      limit: 10,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return {
        success: false,
        error: "تم تجاوز عدد محاولات التقديم المسموح بها. يرجى المحاولة لاحقاً.",
      };
    }

    const parsed = submitVolunteerApplicationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "جميع الحقول المطلوبة يجب تعبئتها بشكل صحيح.",
      };
    }

    const auth = await requireSession();

    const team = await prisma.team.findUnique({
      where: { id: parsed.data.teamId },
      include: {
        members: {
          where: { role: { in: ["TEAM_OWNER", "TEAM_ADMIN"] } },
          select: { userId: true },
        },
      },
    });

    if (!team) {
      return { success: false, error: "الفريق المحدد غير موجود." };
    }

    const existingMember = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId: team.id,
          userId: auth.userId,
        },
      },
    });

    if (existingMember) {
      return { success: false, error: "أنت عضو بالفعل في هذا الفريق." };
    }

    const existingApplication = await prisma.teamApplication.findFirst({
      where: {
        teamId: team.id,
        userId: auth.userId,
        status: "PENDING",
      },
    });

    if (existingApplication) {
      return {
        success: false,
        error: "لديك طلب انضمام قيد المراجعة بالفعل لهذا الفريق.",
      };
    }

    const application = await prisma.teamApplication.create({
      data: {
        teamId: team.id,
        userId: auth.userId,
        name: parsed.data.name,
        age: 20,
        studyStage: "متطوع ميداني",
        reason: parsed.data.note || "طلب انضمام تطوعي عبر صفحة الفريق العامة",
        status: "PENDING",
      },
    });

    for (const m of team.members) {
      await dispatchTelegramAlert({
        userId: m.userId,
        eventType: "VOLUNTEER_JOIN_REQUEST",
        payload: {
          volunteerName: parsed.data.name,
          teamName: team.name,
          note: parsed.data.note,
        },
      }).catch((err) => {
        console.warn("[Telegram Alert Warning]", err);
      });
    }

    return {
      success: true,
      data: application,
      message: "تم إرسال طلب الانضمام بنجاح! سيقوم منسقو الفريق بمراجعته والتواصل معك قريباً.",
    };
  } catch (error: any) {
    console.error("[submitVolunteerApplication Error]", error);
    return { success: false, error: formatActionError(error, "فشل إرسال طلب الانضمام.") };
  }
}

export async function getTeamById(teamId: string) {
  try {
    const teamCtx = await requireTeamMember(teamId);

    const team = await prisma.team.findUnique({
      where: { id: teamCtx.teamId },
      include: {
        _count: {
          select: { members: true, initiatives: true },
        },
      },
    });
    return { success: true, data: team };
  } catch (error: any) {
    console.error("[getTeamById Error]", error);
    return { success: false, error: formatActionError(error, "تعذر جلب بيانات الفريق.") };
  }
}

export async function updateTeamSettings(
  teamId: string,
  input: {
    name?: string;
    slug?: string;
    description?: string;
    website?: string;
    driveFolderUrl?: string | null;
    logoUrl?: string | null;
    signatureUrl?: string | null;
    brandColor?: string;
    pointsPerHour?: number;
    onTimeBonusPercent?: number;
  }
) {
  try {
    const parsed = updateTeamSettingsSchema.safeParse({
      teamId,
      ...input,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات إعدادات الفريق غير صالحة.",
      };
    }

    const adminCtx = await requireTeamPermission(
      "canManageSettings",
      parsed.data.teamId
    );

    let normalizedSlug: string | undefined = undefined;
    if (parsed.data.slug) {
      normalizedSlug = parsed.data.slug
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

      if (normalizedSlug) {
        const existingTeam = await prisma.team.findUnique({
          where: { slug: normalizedSlug },
        });
        if (existingTeam && existingTeam.id !== adminCtx.teamId) {
          return {
            success: false,
            error: "المعرف الفريد مستخدم بالفعل لفريق آخر. يرجى اختيار معرف آخر.",
          };
        }
      }
    }

    const updated = await prisma.team.update({
      where: { id: adminCtx.teamId },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(normalizedSlug ? { slug: normalizedSlug } : {}),
        description:
          parsed.data.description !== undefined ? parsed.data.description || null : undefined,
        website: parsed.data.website !== undefined ? parsed.data.website || null : undefined,
        driveFolderUrl:
          parsed.data.driveFolderUrl !== undefined
            ? parsed.data.driveFolderUrl
            : undefined,
        logoUrl: parsed.data.logoUrl !== undefined ? parsed.data.logoUrl : undefined,
        signatureUrl:
          parsed.data.signatureUrl !== undefined ? parsed.data.signatureUrl : undefined,
        brandColor: parsed.data.brandColor || undefined,
        ...(parsed.data.pointsPerHour !== undefined
          ? { pointsPerHour: parsed.data.pointsPerHour }
          : {}),
        ...(parsed.data.onTimeBonusPercent !== undefined
          ? { onTimeBonusPercent: parsed.data.onTimeBonusPercent }
          : {}),
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    revalidatePath(`/teams/${updated.slug}`);
    revalidatePath("/explore/teams");
    revalidateTag(getTeamCacheTag(updated.slug), { expire: 0 });
    if (adminCtx.team.slug && adminCtx.team.slug !== updated.slug) {
      revalidateTag(getTeamCacheTag(adminCtx.team.slug), { expire: 0 });
    }

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateTeamSettings Error]", error);
    return { success: false, error: formatActionError(error, "تعذر تحديث إعدادات الفريق.") };
  }
}

export async function getTeamPassportData(teamId: string) {
  try {
    const teamCtx = await requireTeamMember(teamId);

    const team = await prisma.team.findUnique({
      where: { id: teamCtx.teamId },
      include: {
        initiatives: {
          include: {
            _count: { select: { tasks: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                totalVerifiedHours: true,
              },
            },
            department: {
              select: { name: true },
            },
          },
          orderBy: { joinedAt: "asc" },
        },
        _count: {
          select: { members: true, initiatives: true, reviews: true },
        },
      },
    });

    if (!team) {
      return { success: false, error: "الفريق غير موجود." };
    }

    const approvedSubmissions = await prisma.taskSubmission.findMany({
      where: {
        status: "APPROVED",
        task: { parentInitiative: { teamId: teamCtx.teamId } },
      },
      select: { approvedHours: true, submittedHours: true },
    });

    const totalApprovedFromSubmissions = approvedSubmissions.reduce(
      (sum, s) => sum + (s.approvedHours ?? s.submittedHours ?? 0),
      0
    );

    const totalFromMembers = team.members.reduce(
      (sum, m) => sum + (m.user?.totalVerifiedHours || 0),
      0
    );

    const totalImpactHours = Math.max(totalApprovedFromSubmissions, totalFromMembers);

    return {
      success: true,
      data: {
        id: team.id,
        name: team.name,
        slug: team.slug,
        description: team.description,
        logoUrl: team.logoUrl,
        signatureUrl: team.signatureUrl,
        brandColor: team.brandColor,
        website: team.website,
        isVerified: team.isVerified,
        createdAt: team.createdAt,
        totalImpactHours,
        activeMembersCount: team.members.length,
        members: team.members,
        initiatives: team.initiatives,
      },
    };
  } catch (error: any) {
    console.error("[getTeamPassportData Error]", error);
    return {
      success: false,
      error: formatActionError(error, "تعذر جلب بيانات الجواز المؤسسي للفريق."),
    };
  }
}
