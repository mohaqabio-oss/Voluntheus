"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { InitiativeStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getTeamCacheTag } from "@/lib/server/public-cache";
import {
  isAuthGuardError,
  requireTeamMember,
  requireTeamPermission,
} from "@/lib/auth-guards";

const createInitiativeSchema = z.object({
  teamId: z.string().trim().min(1, "معرف الفريق مطلوب."),
  title: z
    .string()
    .trim()
    .min(2, "يجب أن يحتوي عنوان المبادرة على حرفين على الأقل.")
    .max(200, "عنوان المبادرة طويل جداً."),
  description: z.string().trim().max(5000).optional(),
  startDate: z.union([z.date(), z.string(), z.null()]).optional(),
  endDate: z.union([z.date(), z.string(), z.null()]).optional(),
});

const updateInitiativeStatusSchema = z.object({
  id: z.string().trim().min(1, "معرف المبادرة مطلوب."),
  status: z.enum(InitiativeStatus),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export async function getInitiatives(teamId?: string) {
  try {
    const teamCtx = await requireTeamMember(teamId);

    const initiatives = await prisma.initiative.findMany({
      where: { teamId: teamCtx.teamId },
      include: {
        team: {
          select: { id: true, name: true, slug: true },
        },
        createdBy: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: { tasks: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: initiatives };
  } catch (error: any) {
    console.error("[getInitiatives Error]", error);
    return { success: false, error: formatActionError(error, "تعذر جلب المبادرات.") };
  }
}

export async function createInitiative(input: {
  teamId: string;
  title: string;
  description?: string;
  startDate?: Date | null;
  endDate?: Date | null;
  createdById?: string;
}) {
  try {
    const parsed = createInitiativeSchema.safeParse({
      teamId: input.teamId,
      title: input.title,
      description: input.description,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات المبادرة غير صالحة.",
      };
    }

    const adminCtx = await requireTeamPermission(
      "canManageProjects",
      parsed.data.teamId
    );

    const baseSlug = parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const slug = `${baseSlug || "initiative"}-${Math.random().toString(36).substring(2, 6)}`;

    const parseDate = (d: Date | string | null | undefined) => {
      if (!d) return null;
      const date = d instanceof Date ? d : new Date(d);
      return Number.isNaN(date.getTime()) ? null : date;
    };

    const initiative = await prisma.initiative.create({
      data: {
        teamId: adminCtx.teamId,
        title: parsed.data.title,
        slug,
        description: parsed.data.description || null,
        startDate: parseDate(parsed.data.startDate),
        endDate: parseDate(parsed.data.endDate),
        createdById: adminCtx.userId,
        status: InitiativeStatus.ACTIVE,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/initiatives");
    if (adminCtx.team.slug) {
      revalidateTag(getTeamCacheTag(adminCtx.team.slug), { expire: 0 });
      revalidatePath(`/teams/${adminCtx.team.slug}`);
    }
    return { success: true, data: initiative };
  } catch (error: any) {
    console.error("[createInitiative Error]", error);
    return { success: false, error: formatActionError(error, "تعذر إنشاء المبادرة.") };
  }
}

export async function updateInitiativeStatus(id: string, status: InitiativeStatus) {
  try {
    const parsed = updateInitiativeStatusSchema.safeParse({ id, status });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات تحديث المبادرة غير صالحة.",
      };
    }

    const existing = await prisma.initiative.findUnique({
      where: { id: parsed.data.id },
      select: { teamId: true },
    });

    if (!existing) {
      return { success: false, error: "المبادرة غير موجودة." };
    }

    const adminCtx = await requireTeamPermission(
      "canManageProjects",
      existing.teamId
    );

    const updated = await prisma.initiative.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/initiatives");
    if (adminCtx.team.slug) {
      revalidateTag(getTeamCacheTag(adminCtx.team.slug), { expire: 0 });
      revalidatePath(`/teams/${adminCtx.team.slug}`);
    }
    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateInitiativeStatus Error]", error);
    return { success: false, error: formatActionError(error, "تعذر تحديث حالة المبادرة.") };
  }
}
