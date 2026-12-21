"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { PartnerCategory } from "@prisma/client";
import { z } from "zod";
import { isAuthGuardError, requireMasterAdmin } from "@/lib/auth-guards";
import { mediaUrlSchema } from "@/lib/media-validation";
import { prisma } from "@/lib/prisma";
import { PLATFORM_PARTNERS_CACHE_TAG } from "@/lib/server/site-content-cache";
import type { PlatformPartnerItem } from "@/lib/site-content-types";

const idSchema = z.string().trim().min(1, "المعرف مطلوب.");

const optionalHttpsUrlSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => (typeof val === "string" ? val.trim() : ""))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "يجب أن يبدأ رابط الموقع الإلكتروني بـ https://" }
  )
  .transform((val) => (val ? val : null));

const partnerInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "يجب أن يحتوي اسم الشريك أو الراعي على حرفين على الأقل.")
    .max(160, "الاسم طويل جداً."),
  category: z.enum(PartnerCategory).default(PartnerCategory.PARTNER),
  logoUrl: mediaUrlSchema
    .nullable()
    .optional()
    .transform((val) => (val && val.trim() ? val.trim() : null)),
  websiteUrl: optionalHttpsUrlSchema,
  description: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => (typeof val === "string" ? val.trim() : ""))
    .refine((val) => val.length <= 300, {
      message: "الوصف المختصر يجب ألا يتجاوز 300 حرف.",
    })
    .transform((val) => (val ? val : null)),
  displayOrder: z.coerce.number().int().min(0).max(9999).optional(),
  isVisible: z.boolean().default(true),
});

const reorderSchema = z
  .array(idSchema)
  .min(1, "قائمة الترتيب فارغة.")
  .max(200);

function revalidatePartnerSurfaces() {
  revalidateTag(PLATFORM_PARTNERS_CACHE_TAG, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/dashboard/admin/settings");
}

function formatError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export async function getAllPlatformPartners(): Promise<{
  success: boolean;
  data: PlatformPartnerItem[];
  error?: string;
}> {
  try {
    await requireMasterAdmin();
    const rows = await prisma.platformPartner.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        category: true,
        logoUrl: true,
        websiteUrl: true,
        description: true,
        displayOrder: true,
        isVisible: true,
      },
    });
    return { success: true, data: rows };
  } catch (error) {
    console.error("[getAllPlatformPartners Error]", error);
    return {
      success: false,
      data: [],
      error: formatError(error, "تعذر جلب قائمة الشركاء والرعاة."),
    };
  }
}

export async function createPlatformPartner(input: {
  name: string;
  category?: PartnerCategory;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  description?: string | null;
  displayOrder?: number;
  isVisible?: boolean;
}) {
  try {
    await requireMasterAdmin();

    const parsed = partnerInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات الشريك غير صالحة.",
      };
    }

    let orderValue = parsed.data.displayOrder;
    if (orderValue === undefined) {
      const agg = await prisma.platformPartner.aggregate({
        _max: { displayOrder: true },
      });
      orderValue = (agg._max.displayOrder ?? -1) + 1;
    }

    const created = await prisma.platformPartner.create({
      data: {
        name: parsed.data.name,
        category: parsed.data.category,
        logoUrl: parsed.data.logoUrl ?? null,
        websiteUrl: parsed.data.websiteUrl ?? null,
        description: parsed.data.description ?? null,
        displayOrder: orderValue,
        isVisible: parsed.data.isVisible,
      },
    });

    revalidatePartnerSurfaces();
    return { success: true, data: created };
  } catch (error) {
    console.error("[createPlatformPartner Error]", error);
    return {
      success: false,
      error: formatError(error, "تعذر إضافة الشريك أو الراعي."),
    };
  }
}

export async function updatePlatformPartner(
  id: string,
  input: {
    name: string;
    category?: PartnerCategory;
    logoUrl?: string | null;
    websiteUrl?: string | null;
    description?: string | null;
    displayOrder?: number;
    isVisible?: boolean;
  }
) {
  try {
    await requireMasterAdmin();

    const parsedId = idSchema.safeParse(id);
    if (!parsedId.success) {
      return { success: false, error: "معرف الشريك غير صالح." };
    }

    const parsed = partnerInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات التحديث غير صالحة.",
      };
    }

    const updated = await prisma.platformPartner.update({
      where: { id: parsedId.data },
      data: {
        name: parsed.data.name,
        category: parsed.data.category,
        logoUrl: parsed.data.logoUrl ?? null,
        websiteUrl: parsed.data.websiteUrl ?? null,
        description: parsed.data.description ?? null,
        ...(parsed.data.displayOrder !== undefined
          ? { displayOrder: parsed.data.displayOrder }
          : {}),
        isVisible: parsed.data.isVisible,
      },
    });

    revalidatePartnerSurfaces();
    return { success: true, data: updated };
  } catch (error) {
    console.error("[updatePlatformPartner Error]", error);
    return {
      success: false,
      error: formatError(error, "تعذر تحديث بيانات الشريك."),
    };
  }
}

export async function togglePlatformPartnerVisibility(
  id: string,
  isVisible: boolean
) {
  try {
    await requireMasterAdmin();

    const parsedId = idSchema.safeParse(id);
    const parsedVis = z.boolean().safeParse(isVisible);
    if (!parsedId.success || !parsedVis.success) {
      return { success: false, error: "بيانات الحالة غير صالحة." };
    }

    await prisma.platformPartner.update({
      where: { id: parsedId.data },
      data: { isVisible: parsedVis.data },
    });

    revalidatePartnerSurfaces();
    return { success: true };
  } catch (error) {
    console.error("[togglePlatformPartnerVisibility Error]", error);
    return {
      success: false,
      error: formatError(error, "تعذر تحديث حالة الظهور."),
    };
  }
}

export async function reorderPlatformPartners(orderedIds: string[]) {
  try {
    await requireMasterAdmin();

    const parsed = reorderSchema.safeParse(orderedIds);
    if (!parsed.success) {
      return { success: false, error: "قائمة الترتيب غير صالحة." };
    }

    await prisma.$transaction(
      parsed.data.map((partnerId, idx) =>
        prisma.platformPartner.update({
          where: { id: partnerId },
          data: { displayOrder: idx },
        })
      )
    );

    revalidatePartnerSurfaces();
    return { success: true };
  } catch (error) {
    console.error("[reorderPlatformPartners Error]", error);
    return {
      success: false,
      error: formatError(error, "تعذر إعادة ترتيب الشركاء."),
    };
  }
}

export async function deletePlatformPartner(id: string) {
  try {
    await requireMasterAdmin();

    const parsedId = idSchema.safeParse(id);
    if (!parsedId.success) {
      return { success: false, error: "معرف الشريك غير صالح." };
    }

    await prisma.platformPartner.delete({
      where: { id: parsedId.data },
    });

    revalidatePartnerSurfaces();
    return { success: true };
  } catch (error) {
    console.error("[deletePlatformPartner Error]", error);
    return {
      success: false,
      error: formatError(error, "تعذر حذف الشريك أو الراعي."),
    };
  }
}
