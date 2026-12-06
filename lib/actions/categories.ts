"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAuthGuardError, requireMasterAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

export interface TeamCategoryWithCount {
  id: string;
  name: string;
  slug: string;
  _count?: {
    teams: number;
  };
}

const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "يجب أن يحتوي اسم التصنيف على حرفين على الأقل.")
    .max(100, "اسم التصنيف طويل جداً."),
  slug: z.string().trim().max(100).optional(),
});

const categoryIdSchema = z.string().trim().min(1, "معرف التصنيف مطلوب.");

export async function getTeamCategories(): Promise<{
  success: boolean;
  data: TeamCategoryWithCount[];
}> {
  try {
    const categories = await prisma.teamCategory.findMany({
      include: {
        _count: {
          select: { teams: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return { success: true, data: categories || [] };
  } catch (error: any) {
    console.error("[getTeamCategories Error]", error);
    return { success: false, data: [] };
  }
}

export async function createTeamCategory(input: {
  name: string;
  slug?: string;
}) {
  try {
    await requireMasterAdmin();

    const parsed = createCategorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات التصنيف غير صالحة.",
      };
    }

    const baseSlug = (parsed.data.slug || parsed.data.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const slug = baseSlug || `category-${Math.random().toString(36).substring(2, 6)}`;

    const existing = await prisma.teamCategory.findUnique({
      where: { slug },
    });

    if (existing) {
      return { success: false, error: "يوجد تصنيف بنفس المعرف الفريد مسبقاً." };
    }

    const created = await prisma.teamCategory.create({
      data: {
        name: parsed.data.name,
        slug,
      },
    });

    revalidatePath("/explore/teams");
    revalidatePath("/dashboard/admin/settings");

    return { success: true, data: created };
  } catch (error: any) {
    console.error("[createTeamCategory Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر إنشاء التصنيف.",
    };
  }
}

export async function deleteTeamCategory(id: string) {
  try {
    await requireMasterAdmin();

    const parsedId = categoryIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { success: false, error: "معرف التصنيف غير صالح." };
    }

    await prisma.teamCategory.delete({
      where: { id: parsedId.data },
    });

    revalidatePath("/explore/teams");
    revalidatePath("/dashboard/admin/settings");

    return { success: true };
  } catch (error: any) {
    console.error("[deleteTeamCategory Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر حذف التصنيف.",
    };
  }
}
