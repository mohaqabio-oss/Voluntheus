"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAuthGuardError, requireSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

const updateBusyStatusSchema = z.object({
  busyUntil: z
    .union([z.date(), z.string(), z.null()])
    .transform((val) => {
      if (!val) return null;
      const d = val instanceof Date ? val : new Date(val);
      return Number.isNaN(d.getTime()) ? null : d;
    }),
  busyReason: z.string().trim().max(300, "سبب الإجازة طويل جداً.").nullable().optional(),
});

/**
 * Fetches busy status strictly for the authenticated user.
 * Note: _userId is ignored; identity comes strictly from requireSession().
 */
export async function getUserBusyStatus(_userId?: string) {
  try {
    const auth = await requireSession();

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        name: true,
        busyUntil: true,
        busyReason: true,
        xp: true,
        totalVerifiedHours: true,
      },
    });

    if (!user) return { success: false, error: "المستخدم غير موجود." };

    const isBusy = Boolean(user.busyUntil && new Date(user.busyUntil) > new Date());

    return {
      success: true,
      data: {
        ...user,
        isBusy,
      },
    };
  } catch (error: any) {
    console.error("[getUserBusyStatus Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر جلب حالة التفرغ.",
    };
  }
}

/**
 * Updates Out-of-Office / busy status strictly for the authenticated session user.
 * Note: _userId is ignored to prevent IDOR.
 */
export async function updateUserBusyStatus(
  _userId: string,
  data: {
    busyUntil: Date | string | null;
    busyReason?: string | null;
  }
) {
  try {
    const auth = await requireSession();

    const parsed = updateBusyStatusSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات حالة التفرغ غير صالحة.",
      };
    }

    const updated = await prisma.user.update({
      where: { id: auth.userId },
      data: {
        busyUntil: parsed.data.busyUntil,
        busyReason: parsed.data.busyReason || null,
      },
      select: {
        id: true,
        name: true,
        busyUntil: true,
        busyReason: true,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/roster");
    revalidatePath("/dashboard/members");
    revalidatePath("/dashboard/workload");

    const isBusy = Boolean(updated.busyUntil && new Date(updated.busyUntil) > new Date());

    return {
      success: true,
      data: {
        ...updated,
        isBusy,
      },
    };
  } catch (error: any) {
    console.error("[updateUserBusyStatus Error]", error);
    return {
      success: false,
      error: isAuthGuardError(error) ? error.message : "تعذر تحديث حالة التفرغ.",
    };
  }
}

export async function clearUserBusyStatus(_userId?: string) {
  return updateUserBusyStatus("", { busyUntil: null, busyReason: null });
}
