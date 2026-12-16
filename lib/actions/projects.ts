"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { TeamRole } from "@prisma/client";
import { z } from "zod";
import {
  isAuthGuardError,
  requireSession,
  requireTeamMember,
  requireTeamPermission,
} from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { getTeamCacheTag } from "@/lib/server/public-cache";

export interface TeamProjectItem {
  id: string;
  teamId: string;
  title: string;
  description: string;
  links: string[];
  createdAt: Date;
  updatedAt: Date;
}

const projectLinksSchema = z
  .array(z.string().trim())
  .max(10, "الحد الأقصى للروابط هو 10 روابط.")
  .transform((links) => links.filter((l) => l.length > 0))
  .refine(
    (links) => links.every((l) => /^https?:\/\/.+/i.test(l)),
    "يجب أن تبدأ جميع الروابط بـ http:// أو https://"
  );

const createProjectSchema = z.object({
  teamId: z.string().trim().min(1, "معرف الفريق مطلوب."),
  title: z
    .string()
    .trim()
    .min(2, "عنوان المشروع مطلوب (حرفين على الأقل).")
    .max(200, "عنوان المشروع طويل جداً."),
  description: z
    .string()
    .trim()
    .min(5, "وصف المشروع مطلوب (5 أحرف على الأقل).")
    .max(5000, "وصف المشروع طويل جداً."),
  links: projectLinksSchema.default([]),
});

const updateProjectSchema = createProjectSchema.extend({
  id: z.string().trim().min(1, "معرف المشروع مطلوب."),
});

const deleteProjectSchema = z.object({
  id: z.string().trim().min(1, "معرف المشروع مطلوب."),
  teamId: z.string().trim().min(1, "معرف الفريق مطلوب."),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export async function getAdminTeamsForUser() {
  try {
    const auth = await requireSession();

    if (auth.globalRole === "MASTER_ADMIN") {
      const teams = await prisma.team.findMany({
        select: { id: true, name: true, slug: true },
        orderBy: { name: "asc" },
      });
      return { success: true, data: teams };
    }

    const memberships = await prisma.teamMember.findMany({
      where: {
        userId: auth.userId,
        role: { in: [TeamRole.TEAM_OWNER, TeamRole.TEAM_ADMIN] },
      },
      include: {
        team: {
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: { team: { name: "asc" } },
    });

    const teams = memberships.map((m) => m.team);
    return { success: true, data: teams };
  } catch (error: any) {
    console.error("[getAdminTeamsForUser Error]", error);
    return { success: false, error: formatActionError(error, "فشل جلب الفرق المدارة.") };
  }
}

export async function getTeamProjects(teamId: string) {
  try {
    const teamCtx = await requireTeamMember(teamId);

    const projects = await prisma.teamProject.findMany({
      where: { teamId: teamCtx.teamId },
      orderBy: { createdAt: "desc" },
    });

    const parsedProjects: TeamProjectItem[] = projects.map((p) => {
      let links: string[] = [];
      if (Array.isArray(p.links)) {
        links = p.links.map(String);
      } else if (typeof p.links === "string") {
        try {
          const parsed = JSON.parse(p.links);
          if (Array.isArray(parsed)) links = parsed.map(String);
        } catch {
          links = [p.links];
        }
      }
      return {
        id: p.id,
        teamId: p.teamId,
        title: p.title,
        description: p.description,
        links,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      };
    });

    return { success: true, data: parsedProjects };
  } catch (error: any) {
    console.error("[getTeamProjects Error]", error);
    return { success: false, error: formatActionError(error, "فشل جلب مشاريع الفريق.") };
  }
}

export async function createTeamProject(input: {
  teamId: string;
  title: string;
  description: string;
  links: string[];
}) {
  try {
    const parsed = createProjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات المشروع غير صالحة.",
      };
    }

    const adminCtx = await requireTeamPermission(
      "canManageProjects",
      parsed.data.teamId
    );

    const project = await prisma.teamProject.create({
      data: {
        teamId: adminCtx.teamId,
        title: parsed.data.title,
        description: parsed.data.description,
        links: parsed.data.links,
      },
    });

    revalidatePath("/dashboard/projects");
    if (adminCtx.team.slug) {
      revalidateTag(getTeamCacheTag(adminCtx.team.slug), { expire: 0 });
      revalidatePath(`/teams/${adminCtx.team.slug}`);
    }

    return { success: true, data: project };
  } catch (error: any) {
    console.error("[createTeamProject Error]", error);
    return { success: false, error: formatActionError(error, "فشل إضافة المشروع.") };
  }
}

export async function updateTeamProject(input: {
  id: string;
  teamId: string;
  title: string;
  description: string;
  links: string[];
}) {
  try {
    const parsed = updateProjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات تحديث المشروع غير صالحة.",
      };
    }

    // Look up project's real teamId from DB to prevent cross-tenant IDOR
    const existing = await prisma.teamProject.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, teamId: true },
    });

    if (!existing) {
      return { success: false, error: "المشروع غير موجود." };
    }

    const adminCtx = await requireTeamPermission(
      "canManageProjects",
      existing.teamId
    );

    const updated = await prisma.teamProject.update({
      where: { id: existing.id },
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        links: parsed.data.links,
      },
    });

    revalidatePath("/dashboard/projects");
    if (adminCtx.team.slug) {
      revalidateTag(getTeamCacheTag(adminCtx.team.slug), { expire: 0 });
      revalidatePath(`/teams/${adminCtx.team.slug}`);
    }

    return { success: true, data: updated };
  } catch (error: any) {
    console.error("[updateTeamProject Error]", error);
    return { success: false, error: formatActionError(error, "فشل تحديث المشروع.") };
  }
}

export async function deleteTeamProject(id: string, teamId: string) {
  try {
    const parsed = deleteProjectSchema.safeParse({ id, teamId });
    if (!parsed.success) {
      return { success: false, error: "بيانات حذف المشروع غير صالحة." };
    }

    // Verify real owning team from DB to close cross-tenant IDOR
    const existing = await prisma.teamProject.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, teamId: true },
    });

    if (!existing) {
      return { success: false, error: "المشروع غير موجود." };
    }

    const adminCtx = await requireTeamPermission(
      "canManageProjects",
      existing.teamId
    );

    await prisma.teamProject.delete({
      where: { id: existing.id },
    });

    revalidatePath("/dashboard/projects");
    if (adminCtx.team.slug) {
      revalidateTag(getTeamCacheTag(adminCtx.team.slug), { expire: 0 });
      revalidatePath(`/teams/${adminCtx.team.slug}`);
    }

    return { success: true };
  } catch (error: any) {
    console.error("[deleteTeamProject Error]", error);
    return { success: false, error: formatActionError(error, "فشل حذف المشروع.") };
  }
}
