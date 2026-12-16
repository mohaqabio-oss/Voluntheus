"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { ProfileEntryType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  requireSession,
  requireTeamPermission,
  isAuthGuardError,
} from "@/lib/auth-guards";
import { getTeamCacheTag, getUserCacheTag } from "@/lib/server/public-cache";
import {
  detectLinkPlatform,
  MAX_PROFILE_LINKS,
  type ProfileEntryDTO,
  type ProfileLinkDTO,
  type ProfilePublicContactDTO,
  type ProfileShowcaseScope,
} from "@/lib/profile-platforms";

const scopeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("USER") }),
  z.object({
    kind: z.literal("TEAM"),
    teamId: z.string().trim().min(1, "معرّف الفريق مطلوب"),
  }),
]);

const idSchema = z.string().trim().min(1, "المعرّف مطلوب").max(64);

const httpsUrlSchema = z
  .string()
  .trim()
  .min(1, "الرابط مطلوب")
  .max(512, "الحد الأقصى للرابط 512 حرفاً")
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" && Boolean(parsed.hostname);
      } catch {
        return false;
      }
    },
    { message: "يجب أن يبدأ الرابط الآمن بـ https:// فقط" }
  );

const optionalHttpsUrlSchema = z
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
    { message: "يجب أن يبدأ الرابط الآمن بـ https:// فقط وألا يتجاوز 512 حرفاً" }
  )
  .transform((val) => (val ? val : null));

const optionalDateSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => (typeof val === "string" ? val.trim() : ""))
  .refine(
    (val) => {
      if (!val) return true;
      const d = new Date(val);
      return !Number.isNaN(d.getTime());
    },
    { message: "صيغة التاريخ غير صحيحة" }
  )
  .transform((val) => (val ? new Date(val) : null));

const optionalHoursSchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined || val === "") return null;
    const num = typeof val === "number" ? val : Number(val);
    return num;
  })
  .refine(
    (val) =>
      val === null ||
      (Number.isInteger(val) && val >= 0 && val <= 10000),
    { message: "عدد الساعات يجب أن يكون رقماً صحيحاً بين 0 و 10000" }
  );

const profileEntryInputSchema = z
  .object({
    type: z.enum(ProfileEntryType, {
      message: "نوع السجل غير صالح",
    }),
    title: z
      .string()
      .trim()
      .min(2, "العنوان مطلوب (حرفان على الأقل)")
      .max(180, "الحد الأقصى للعنوان 180 حرفاً"),
    organization: z
      .string()
      .trim()
      .min(2, "الجهة المانحة أو المنظمة مطلوبة")
      .max(180, "الحد الأقصى للجهة 180 حرفاً"),
    badgeOrRank: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((val) => (typeof val === "string" ? val.trim() : ""))
      .refine((val) => val.length <= 120, {
        message: "الحد الأقصى للتصنيف 120 حرفاً",
      })
      .transform((val) => (val ? val : null)),
    startDate: optionalDateSchema,
    endDate: optionalDateSchema,
    isCurrent: z.boolean().optional().default(false),
    hours: optionalHoursSchema,
    credentialUrl: optionalHttpsUrlSchema,
    description: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((val) => (typeof val === "string" ? val.trim() : ""))
      .refine((val) => val.length <= 3000, {
        message: "الحد الأقصى للوصف 3000 حرف",
      })
      .transform((val) => (val ? val : null)),
    sortOrder: z.number().int().min(0).max(1000).optional().default(0),
  })
  .superRefine((data, ctx) => {
    if (
      !data.isCurrent &&
      data.startDate &&
      data.endDate &&
      data.endDate.getTime() < data.startDate.getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية",
      });
    }
  });

const profileLinkInputSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "اسم الرابط مطلوب (حرفان على الأقل)")
    .max(80, "الحد الأقصى لاسم الرابط 80 حرفاً"),
  url: httpsUrlSchema,
  sortOrder: z.number().int().min(0).max(100).optional().default(0),
});

const publicContactInputSchema = z.object({
  publicEmail: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => (typeof val === "string" ? val.trim() : ""))
    .refine(
      (val) =>
        !val ||
        (val.length <= 180 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)),
      { message: "صيغة البريد الإلكتروني غير صحيحة" }
    )
    .transform((val) => (val ? val : null)),
  publicPhone: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => (typeof val === "string" ? val.trim() : ""))
    .refine(
      (val) => !val || (val.length <= 40 && /^[+\d\s\-()]{6,40}$/.test(val)),
      { message: "صيغة رقم الهاتف غير صحيحة" }
    )
    .transform((val) => (val ? val : null)),
  showPublicContact: z.boolean(),
});

type ResolvedScope =
  | { kind: "USER"; userId: string; teamId: null; slug: string | null }
  | { kind: "TEAM"; userId: null; teamId: string; slug: string };

async function resolveAuthorizedScope(
  rawScope: ProfileShowcaseScope
): Promise<ResolvedScope> {
  const parsedScope = scopeSchema.parse(rawScope);

  if (parsedScope.kind === "USER") {
    const auth = await requireSession();
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { id: true, portfolioSlug: true },
    });
    if (!user) {
      throw new Error("تعذر العثور على حساب المستخدم.");
    }
    return {
      kind: "USER",
      userId: user.id,
      teamId: null,
      slug: user.portfolioSlug,
    };
  }

  const adminCtx = await requireTeamPermission(
    "canManageSettings",
    parsedScope.teamId
  );
  return {
    kind: "TEAM",
    userId: null,
    teamId: adminCtx.teamId,
    slug: adminCtx.team.slug,
  };
}

function revalidateShowcaseScope(resolved: ResolvedScope) {
  if (resolved.kind === "USER" && resolved.slug) {
    revalidateTag(getUserCacheTag(resolved.slug), { expire: 0 });
    revalidatePath(`/p/${resolved.slug}`);
  } else if (resolved.kind === "TEAM" && resolved.slug) {
    revalidateTag(getTeamCacheTag(resolved.slug), { expire: 0 });
    revalidatePath(`/teams/${resolved.slug}`);
  }
  revalidatePath("/dashboard/settings");
}

function serializeEntry(entry: {
  id: string;
  type: ProfileEntryType;
  title: string;
  organization: string;
  badgeOrRank: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
  hours: number | null;
  credentialUrl: string | null;
  description: string | null;
  sortOrder: number;
  createdAt: Date;
}): ProfileEntryDTO {
  return {
    id: entry.id,
    type: entry.type,
    title: entry.title,
    organization: entry.organization,
    badgeOrRank: entry.badgeOrRank,
    startDate: entry.startDate ? entry.startDate.toISOString() : null,
    endDate: entry.endDate ? entry.endDate.toISOString() : null,
    isCurrent: entry.isCurrent,
    hours: entry.hours,
    credentialUrl: entry.credentialUrl,
    description: entry.description,
    sortOrder: entry.sortOrder,
    createdAt: entry.createdAt.toISOString(),
  };
}

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) {
    return error.message;
  }
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export async function getProfileShowcase(scope: ProfileShowcaseScope): Promise<
  | {
      success: true;
      entries: ProfileEntryDTO[];
      links: ProfileLinkDTO[];
      contact: ProfilePublicContactDTO;
    }
  | { success: false; error: string }
> {
  try {
    const resolved = await resolveAuthorizedScope(scope);
    const ownerWhere =
      resolved.kind === "USER"
        ? { userId: resolved.userId }
        : { teamId: resolved.teamId };

    const [entries, links, contactRecord] = await Promise.all([
      prisma.profileEntry.findMany({
        where: ownerWhere,
        select: {
          id: true,
          type: true,
          title: true,
          organization: true,
          badgeOrRank: true,
          startDate: true,
          endDate: true,
          isCurrent: true,
          hours: true,
          credentialUrl: true,
          description: true,
          sortOrder: true,
          createdAt: true,
        },
        orderBy: [{ sortOrder: "asc" }, { startDate: "desc" }, { createdAt: "desc" }],
      }),
      prisma.profileLink.findMany({
        where: ownerWhere,
        select: {
          id: true,
          label: true,
          url: true,
          platform: true,
          sortOrder: true,
        },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      }),
      resolved.kind === "USER"
        ? prisma.user.findUnique({
            where: { id: resolved.userId },
            select: {
              publicEmail: true,
              publicPhone: true,
              showPublicContact: true,
            },
          })
        : prisma.team.findUnique({
            where: { id: resolved.teamId },
            select: {
              publicEmail: true,
              publicPhone: true,
              showPublicContact: true,
            },
          }),
    ]);

    return {
      success: true,
      entries: entries.map(serializeEntry),
      links,
      contact: {
        publicEmail: contactRecord?.publicEmail ?? null,
        publicPhone: contactRecord?.publicPhone ?? null,
        showPublicContact: contactRecord?.showPublicContact ?? false,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر تحميل بيانات الملف الإضافية."),
    };
  }
}

export async function createProfileEntry(
  scope: ProfileShowcaseScope,
  payload: z.input<typeof profileEntryInputSchema>
): Promise<
  | { success: true; entry: ProfileEntryDTO }
  | { success: false; error: string }
> {
  try {
    const resolved = await resolveAuthorizedScope(scope);
    const parsed = profileEntryInputSchema.parse(payload);

    const created = await prisma.profileEntry.create({
      data: {
        userId: resolved.kind === "USER" ? resolved.userId : null,
        teamId: resolved.kind === "TEAM" ? resolved.teamId : null,
        type: parsed.type,
        title: parsed.title,
        organization: parsed.organization,
        badgeOrRank: parsed.badgeOrRank,
        startDate: parsed.startDate,
        endDate: parsed.isCurrent ? null : parsed.endDate,
        isCurrent: parsed.isCurrent,
        hours: parsed.hours,
        credentialUrl: parsed.credentialUrl,
        description: parsed.description,
        sortOrder: parsed.sortOrder,
      },
      select: {
        id: true,
        type: true,
        title: true,
        organization: true,
        badgeOrRank: true,
        startDate: true,
        endDate: true,
        isCurrent: true,
        hours: true,
        credentialUrl: true,
        description: true,
        sortOrder: true,
        createdAt: true,
      },
    });

    revalidateShowcaseScope(resolved);

    return {
      success: true,
      entry: serializeEntry(created),
    };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر إضافة السجل الجديد."),
    };
  }
}

export async function updateProfileEntry(
  scope: ProfileShowcaseScope,
  entryId: string,
  payload: z.input<typeof profileEntryInputSchema>
): Promise<
  | { success: true; entry: ProfileEntryDTO }
  | { success: false; error: string }
> {
  try {
    const resolved = await resolveAuthorizedScope(scope);
    const validId = idSchema.parse(entryId);
    const parsed = profileEntryInputSchema.parse(payload);

    const ownerWhere =
      resolved.kind === "USER"
        ? { id: validId, userId: resolved.userId }
        : { id: validId, teamId: resolved.teamId };

    const existing = await prisma.profileEntry.findFirst({
      where: ownerWhere,
      select: { id: true },
    });

    if (!existing) {
      return {
        success: false,
        error: "السجل المطلوب غير موجود أو لا تملك صلاحية تعديله.",
      };
    }

    const updated = await prisma.profileEntry.update({
      where: { id: existing.id },
      data: {
        type: parsed.type,
        title: parsed.title,
        organization: parsed.organization,
        badgeOrRank: parsed.badgeOrRank,
        startDate: parsed.startDate,
        endDate: parsed.isCurrent ? null : parsed.endDate,
        isCurrent: parsed.isCurrent,
        hours: parsed.hours,
        credentialUrl: parsed.credentialUrl,
        description: parsed.description,
        sortOrder: parsed.sortOrder,
      },
      select: {
        id: true,
        type: true,
        title: true,
        organization: true,
        badgeOrRank: true,
        startDate: true,
        endDate: true,
        isCurrent: true,
        hours: true,
        credentialUrl: true,
        description: true,
        sortOrder: true,
        createdAt: true,
      },
    });

    revalidateShowcaseScope(resolved);

    return {
      success: true,
      entry: serializeEntry(updated),
    };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر تحديث السجل."),
    };
  }
}

export async function deleteProfileEntry(
  scope: ProfileShowcaseScope,
  entryId: string
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const resolved = await resolveAuthorizedScope(scope);
    const validId = idSchema.parse(entryId);

    const ownerWhere =
      resolved.kind === "USER"
        ? { id: validId, userId: resolved.userId }
        : { id: validId, teamId: resolved.teamId };

    const result = await prisma.profileEntry.deleteMany({
      where: ownerWhere,
    });

    if (result.count === 0) {
      return {
        success: false,
        error: "السجل المطلوب غير موجود أو لا تملك صلاحية حذفه.",
      };
    }

    revalidateShowcaseScope(resolved);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر حذف السجل."),
    };
  }
}

export async function createProfileLink(
  scope: ProfileShowcaseScope,
  payload: z.input<typeof profileLinkInputSchema>
): Promise<
  | { success: true; link: ProfileLinkDTO }
  | { success: false; error: string }
> {
  try {
    const resolved = await resolveAuthorizedScope(scope);
    const parsed = profileLinkInputSchema.parse(payload);
    const platform = detectLinkPlatform(parsed.url);

    const ownerWhere =
      resolved.kind === "USER"
        ? { userId: resolved.userId }
        : { teamId: resolved.teamId };

    const txResult = await prisma.$transaction(async (tx) => {
      const existingCount = await tx.profileLink.count({
        where: ownerWhere,
      });

      if (existingCount >= MAX_PROFILE_LINKS) {
        return { limitReached: true as const };
      }

      const link = await tx.profileLink.create({
        data: {
          userId: resolved.kind === "USER" ? resolved.userId : null,
          teamId: resolved.kind === "TEAM" ? resolved.teamId : null,
          label: parsed.label,
          url: parsed.url,
          platform,
          sortOrder: parsed.sortOrder || existingCount,
        },
        select: {
          id: true,
          label: true,
          url: true,
          platform: true,
          sortOrder: true,
        },
      });

      return { limitReached: false as const, link };
    });

    if (txResult.limitReached) {
      return {
        success: false,
        error: "الحد الأقصى هو 7 روابط فقط",
      };
    }

    revalidateShowcaseScope(resolved);

    return {
      success: true,
      link: txResult.link,
    };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر إضافة الرابط."),
    };
  }
}

export async function updateProfileLink(
  scope: ProfileShowcaseScope,
  linkId: string,
  payload: z.input<typeof profileLinkInputSchema>
): Promise<
  | { success: true; link: ProfileLinkDTO }
  | { success: false; error: string }
> {
  try {
    const resolved = await resolveAuthorizedScope(scope);
    const validId = idSchema.parse(linkId);
    const parsed = profileLinkInputSchema.parse(payload);
    const platform = detectLinkPlatform(parsed.url);

    const ownerWhere =
      resolved.kind === "USER"
        ? { id: validId, userId: resolved.userId }
        : { id: validId, teamId: resolved.teamId };

    const existing = await prisma.profileLink.findFirst({
      where: ownerWhere,
      select: { id: true },
    });

    if (!existing) {
      return {
        success: false,
        error: "الرابط المطلوب غير موجود أو لا تملك صلاحية تعديله.",
      };
    }

    const updated = await prisma.profileLink.update({
      where: { id: existing.id },
      data: {
        label: parsed.label,
        url: parsed.url,
        platform,
        sortOrder: parsed.sortOrder,
      },
      select: {
        id: true,
        label: true,
        url: true,
        platform: true,
        sortOrder: true,
      },
    });

    revalidateShowcaseScope(resolved);

    return {
      success: true,
      link: updated,
    };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر تحديث الرابط."),
    };
  }
}

export async function deleteProfileLink(
  scope: ProfileShowcaseScope,
  linkId: string
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const resolved = await resolveAuthorizedScope(scope);
    const validId = idSchema.parse(linkId);

    const ownerWhere =
      resolved.kind === "USER"
        ? { id: validId, userId: resolved.userId }
        : { id: validId, teamId: resolved.teamId };

    const result = await prisma.profileLink.deleteMany({
      where: ownerWhere,
    });

    if (result.count === 0) {
      return {
        success: false,
        error: "الرابط المطلوب غير موجود أو لا تملك صلاحية حذفه.",
      };
    }

    revalidateShowcaseScope(resolved);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر حذف الرابط."),
    };
  }
}

export async function updatePublicContact(
  scope: ProfileShowcaseScope,
  payload: z.input<typeof publicContactInputSchema>
): Promise<
  | { success: true; contact: ProfilePublicContactDTO }
  | { success: false; error: string }
> {
  try {
    const resolved = await resolveAuthorizedScope(scope);
    const parsed = publicContactInputSchema.parse(payload);

    if (resolved.kind === "USER") {
      const updated = await prisma.user.update({
        where: { id: resolved.userId },
        data: {
          publicEmail: parsed.publicEmail,
          publicPhone: parsed.publicPhone,
          showPublicContact: parsed.showPublicContact,
        },
        select: {
          publicEmail: true,
          publicPhone: true,
          showPublicContact: true,
        },
      });
      revalidateShowcaseScope(resolved);
      return { success: true, contact: updated };
    }

    const updated = await prisma.team.update({
      where: { id: resolved.teamId },
      data: {
        publicEmail: parsed.publicEmail,
        publicPhone: parsed.publicPhone,
        showPublicContact: parsed.showPublicContact,
      },
      select: {
        publicEmail: true,
        publicPhone: true,
        showPublicContact: true,
      },
    });

    revalidateShowcaseScope(resolved);
    return { success: true, contact: updated };
  } catch (error) {
    return {
      success: false,
      error: formatActionError(error, "تعذر تحديث بيانات التواصل الإضافية."),
    };
  }
}
