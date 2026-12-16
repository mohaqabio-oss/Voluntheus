"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  isAuthGuardError,
  requireTeamMember,
  requireTeamPermission,
} from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

export interface DepartmentItem {
  id: string;
  name: string;
  teamId: string;
  _count?: {
    members: number;
  };
}

const createDepartmentSchema = z.object({
  teamId: z.string().trim().min(1, "معرف الفريق مطلوب."),
  name: z
    .string()
    .trim()
    .min(2, "يجب أن يحتوي اسم القسم على حرفين على الأقل.")
    .max(120, "اسم القسم طويل جداً."),
});

const departmentIdSchema = z.string().trim().min(1, "معرف القسم مطلوب.");

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export async function getTeamDepartments(teamId: string): Promise<{
  success: boolean;
  data: DepartmentItem[];
  error?: string;
}> {
  try {
    const teamCtx = await requireTeamMember(teamId);

    const departments = await prisma.teamDepartment.findMany({
      where: { teamId: teamCtx.teamId },
      include: {
        _count: {
          select: { members: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return { success: true, data: departments };
  } catch (error: any) {
    console.error("[getTeamDepartments Error]", error);
    return {
      success: false,
      data: [],
      error: formatActionError(error, "تعذر جلب قائمة الأقسام."),
    };
  }
}

export async function createTeamDepartment(teamId: string, name: string) {
  try {
    const parsed = createDepartmentSchema.safeParse({ teamId, name });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات القسم غير صالحة.",
      };
    }

    const adminCtx = await requireTeamPermission(
      "canManageMembers",
      parsed.data.teamId
    );

    const existing = await prisma.teamDepartment.findFirst({
      where: {
        teamId: adminCtx.teamId,
        name: parsed.data.name,
      },
    });

    if (existing) {
      return { success: false, error: "يوجد قسم بهذا الاسم بالفعل ضمن الفريق." };
    }

    const dept = await prisma.teamDepartment.create({
      data: {
        name: parsed.data.name,
        teamId: adminCtx.teamId,
      },
    });

    revalidatePath("/dashboard/departments");
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/members");

    return { success: true, data: dept };
  } catch (error: any) {
    console.error("[createTeamDepartment Error]", error);
    return { success: false, error: formatActionError(error, "تعذر إنشاء القسم.") };
  }
}

export async function deleteTeamDepartment(departmentId: string) {
  try {
    const parsedId = departmentIdSchema.safeParse(departmentId);
    if (!parsedId.success) {
      return { success: false, error: "معرف القسم غير صالح." };
    }

    const dept = await prisma.teamDepartment.findUnique({
      where: { id: parsedId.data },
      select: { id: true, teamId: true },
    });

    if (!dept) {
      return { success: false, error: "القسم غير موجود." };
    }

    await requireTeamPermission("canManageMembers", dept.teamId);

    await prisma.$transaction([
      prisma.teamMember.updateMany({
        where: { departmentId: dept.id, teamId: dept.teamId },
        data: { departmentId: null },
      }),
      prisma.teamDepartment.delete({
        where: { id: dept.id },
      }),
    ]);

    revalidatePath("/dashboard/departments");
    revalidatePath("/dashboard/team");
    revalidatePath("/dashboard/members");

    return { success: true };
  } catch (error: any) {
    console.error("[deleteTeamDepartment Error]", error);
    return { success: false, error: formatActionError(error, "تعذر حذف القسم.") };
  }
}
