"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { GlobalRole, TeamRole, TeamType } from "@prisma/client";
import { z } from "zod";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { mediaUrlSchema } from "@/lib/media-validation";
import { prisma } from "@/lib/prisma";

const registerVolunteerSchema = z.object({
  name: z.string().trim().min(2, "الاسم يجب أن يحتوي على حرفين على الأقل.").max(120),
  email: z.string().trim().email("يرجى إدخال بريد إلكتروني صالح.").max(200),
  password: z
    .string()
    .min(6, "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.")
    .max(128, "كلمة المرور طويلة جداً."),
  headline: z.string().trim().max(160).optional(),
  bio: z.string().trim().max(2000).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  isPortfolioPublic: z.boolean().optional(),
  avatarUrl: mediaUrlSchema.nullable().optional(),
});

const registerTeamSchema = z.object({
  leaderName: z.string().trim().min(2, "اسم قائد الفريق مطلوب.").max(120),
  email: z.string().trim().email("يرجى إدخال بريد إلكتروني صالح.").max(200),
  password: z
    .string()
    .min(6, "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.")
    .max(128, "كلمة المرور طويلة جداً."),
  teamName: z.string().trim().min(2, "اسم الفريق أو المنظمة مطلوب.").max(150),
  teamSlug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(3000).optional(),
  website: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      "يرجى إدخال رابط موقع إلكتروني صالح يبدأ بـ http:// أو https://"
    ),
  logoUrl: mediaUrlSchema.nullable().optional(),
  teamType: z.enum(TeamType).default(TeamType.VOLUNTEER),
  advisorEmail: z
    .string()
    .trim()
    .email("البريد الإلكتروني للمشرف الأكاديمي غير صالح.")
    .optional()
    .or(z.literal("")),
});

const emailSchema = z.string().trim().email("يرجى إدخال بريد إلكتروني صالح.").max(200);

async function enforceAuthRateLimit(bucket: string, limit: number, windowMs: number) {
  const hdrs = await headers();
  const clientIp = getClientIdentifier(hdrs);
  return checkRateLimit(`${bucket}:${clientIp}`, { limit, windowMs });
}

export async function registerVolunteer(input: {
  name: string;
  email: string;
  password: string;
  headline?: string;
  bio?: string;
  skills?: string[];
  isPortfolioPublic?: boolean;
  avatarUrl?: string;
}) {
  try {
    const rate = await enforceAuthRateLimit("auth:register-volunteer", 10, 60 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: "تم تجاوز عدد محاولات إنشاء الحساب المسموح بها. يرجى المحاولة لاحقاً.",
      };
    }

    const parsed = registerVolunteerSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "البيانات المدخلة غير مكتملة أو غير صالحة.",
      };
    }

    const v = parsed.data;
    const email = v.email.toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return {
        success: false,
        error: "يوجد حساب مسجل بهذا البريد الإلكتروني بالفعل. يرجى تسجيل الدخول.",
      };
    }

    const hashedPassword = await bcrypt.hash(v.password, 10);

    const baseSlug = v.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    let portfolioSlug = baseSlug || "volunteer";
    const existingSlug = await prisma.user.findUnique({
      where: { portfolioSlug },
      select: { id: true },
    });
    if (existingSlug) {
      portfolioSlug = `${portfolioSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const user = await prisma.user.create({
      data: {
        name: v.name,
        email,
        passwordHash: hashedPassword,
        avatarUrl: v.avatarUrl || null,
        headline: v.headline || "متطوع نشط",
        bio: v.bio || null,
        skills: v.skills || [],
        isPortfolioPublic: v.isPortfolioPublic ?? true,
        portfolioSlug,
        globalRole: GlobalRole.USER,
      },
    });

    return {
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  } catch (error: any) {
    console.error("[registerVolunteer Error]", error);
    return { success: false, error: "تعذر إنشاء الحساب في الوقت الحالي." };
  }
}

export async function registerTeam(input: {
  leaderName: string;
  email: string;
  password: string;
  teamName: string;
  teamSlug: string;
  description?: string;
  website?: string;
  logoUrl?: string;
  teamType?: string;
  advisorEmail?: string;
}) {
  try {
    const rate = await enforceAuthRateLimit("auth:register-team", 5, 60 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: "تم تجاوز عدد محاولات تسجيل الفرق المسموح بها. يرجى المحاولة لاحقاً.",
      };
    }

    const parsed = registerTeamSchema.safeParse({
      ...input,
      teamType: input.teamType || "VOLUNTEER",
    });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "البيانات المدخلة غير مكتملة أو غير صالحة.",
      };
    }

    const v = parsed.data;
    const email = v.email.toLowerCase();

    const rawSlug = (v.teamSlug || v.teamName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const teamSlug = rawSlug || `team-${Math.floor(1000 + Math.random() * 9000)}`;

    const [existingUser, existingTeam] = await Promise.all([
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      prisma.team.findUnique({ where: { slug: teamSlug }, select: { id: true } }),
    ]);

    if (existingUser) {
      return {
        success: false,
        error: "يوجد حساب مسجل بهذا البريد الإلكتروني بالفعل. يرجى تسجيل الدخول.",
      };
    }

    if (existingTeam) {
      return {
        success: false,
        error: "المعرف الفريد للفريق مستخدم بالفعل. يرجى اختيار معرف آخر.",
      };
    }

    const hashedPassword = await bcrypt.hash(v.password, 10);

    const baseUserSlug = v.leaderName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const portfolioSlug = `${baseUserSlug || "leader"}-${Math.floor(1000 + Math.random() * 9000)}`;

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: v.leaderName,
          email,
          passwordHash: hashedPassword,
          headline: `مؤسس وقائد فريق ${v.teamName}`,
          globalRole: GlobalRole.USER,
          portfolioSlug,
          isPortfolioPublic: false,
        },
      });

      const team = await tx.team.create({
        data: {
          name: v.teamName,
          slug: teamSlug,
          description: v.description || null,
          website: v.website || null,
          logoUrl: v.logoUrl || null,
          isVerified: false,
          teamType: v.teamType,
          advisorEmail: v.advisorEmail || null,
        },
      });

      const defaultDepartment = await tx.teamDepartment.create({
        data: {
          name: "العمليات العامة",
          teamId: team.id,
        },
      });

      await tx.teamMember.create({
        data: {
          teamId: team.id,
          userId: user.id,
          role: TeamRole.TEAM_OWNER,
          customTitle: "مؤسس ومالك الفريق",
          departmentId: defaultDepartment.id,
        },
      });

      return { user, team };
    });

    return {
      success: true,
      data: {
        userId: result.user.id,
        email: result.user.email,
        teamId: result.team.id,
        teamSlug: result.team.slug,
      },
    };
  } catch (error: any) {
    console.error("[registerTeam Error]", error);
    return { success: false, error: "تعذر تسجيل الفريق في الوقت الحالي." };
  }
}

export async function register(data: FormData | any) {
  try {
    let input: any = {};
    if (typeof FormData !== "undefined" && data instanceof FormData) {
      const rawPassword = data.get("password");
      input = {
        type: data.get("type")?.toString(),
        name: data.get("name")?.toString() || data.get("leaderName")?.toString(),
        email: data.get("email")?.toString(),
        password:
          typeof rawPassword === "string"
            ? rawPassword
            : rawPassword
            ? String(rawPassword)
            : "",
        teamName: data.get("teamName")?.toString(),
        teamSlug: data.get("teamSlug")?.toString(),
        headline: data.get("headline")?.toString(),
        bio: data.get("bio")?.toString(),
        avatarUrl: data.get("avatarUrl")?.toString(),
        logoUrl: data.get("logoUrl")?.toString(),
        website: data.get("website")?.toString(),
        description: data.get("description")?.toString(),
        teamType: data.get("teamType")?.toString(),
        advisorEmail: data.get("advisorEmail")?.toString(),
      };
    } else {
      input = data || {};
    }

    if (input.type === "team" || input.teamName) {
      return await registerTeam({
        leaderName: input.name || input.leaderName || "",
        email: input.email || "",
        password: input.password || "",
        teamName: input.teamName || "",
        teamSlug: input.teamSlug || input.teamName || "",
        description: input.description,
        website: input.website,
        logoUrl: input.logoUrl,
        teamType: input.teamType,
        advisorEmail: input.advisorEmail,
      });
    } else {
      return await registerVolunteer({
        name: input.name || "",
        email: input.email || "",
        password: input.password || "",
        headline: input.headline,
        bio: input.bio,
        skills: Array.isArray(input.skills)
          ? input.skills
          : input.skills
          ? String(input.skills)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        isPortfolioPublic: input.isPortfolioPublic ?? true,
        avatarUrl: input.avatarUrl,
      });
    }
  } catch (err: any) {
    console.error("[register Error]", err);
    return { success: false, error: "تعذر إتمام عملية التسجيل." };
  }
}

export async function verifyAdminCredentials(email: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const rate = await enforceAuthRateLimit("auth:verify-admin", 15, 15 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: "تم تجاوز عدد محاولات التحقق المسموح بها. يرجى المحاولة لاحقاً.",
      };
    }

    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) {
      return { success: false, error: "بيانات الدخول غير صالحة." };
    }

    const inputEmail = parsedEmail.data.toLowerCase();
    const configuredAdminEmail = (
      process.env.ADMIN_EMAIL ||
      process.env.MASTER_ADMIN_EMAIL ||
      ""
    )
      .toLowerCase()
      .trim();

    if (configuredAdminEmail && inputEmail === configuredAdminEmail) {
      return { success: true };
    }

    const user = await prisma.user.findUnique({
      where: { email: inputEmail },
      select: { globalRole: true },
    });

    if (!user || user.globalRole !== GlobalRole.MASTER_ADMIN) {
      return {
        success: false,
        error: "تعذر التحقق من صلاحية الوصول لهذه البوابة.",
      };
    }

    return { success: true };
  } catch {
    return { success: false, error: "تعذر التحقق من صلاحية الوصول." };
  }
}
