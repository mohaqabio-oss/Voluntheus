"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAuthGuardError, requireTeamMember } from "@/lib/auth-guards";

const taskIdSchema = z.string().trim().min(1, "معرف المهمة مطلوب.");

const addTaskCommentSchema = z.object({
  taskId: taskIdSchema,
  content: z
    .string()
    .trim()
    .min(1, "لا يمكن إرسال تعليق فارغ.")
    .max(3000, "محتوى التعليق طويل جداً."),
  parentId: z.string().trim().min(1).nullable().optional(),
  attachmentUrls: z.array(z.string().trim().url("رابط المرفق غير صالح.")).max(10).optional(),
});

function formatActionError(error: unknown, fallback: string): string {
  if (isAuthGuardError(error)) return error.message;
  return fallback;
}

export async function getTaskComments(taskId: string) {
  try {
    const parsedId = taskIdSchema.safeParse(taskId);
    if (!parsedId.success) {
      return { success: false, error: "معرف المهمة غير صالح." };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsedId.data },
      select: { parentInitiative: { select: { teamId: true } } },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    await requireTeamMember(task.parentInitiative.teamId);

    const comments = await prisma.taskComment.findMany({
      where: {
        taskId: parsedId.data,
        parentId: null,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            globalRole: true,
          },
        },
        replies: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                globalRole: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return { success: true, data: comments };
  } catch (error: any) {
    console.error("[getTaskComments Error]", error);
    return { success: false, error: formatActionError(error, "تعذر جلب التعليقات.") };
  }
}

/**
 * Adds a comment strictly authored by the authenticated team member.
 * Note: input.authorId is ignored; author is derived strictly from the session.
 */
export async function addTaskComment(input: {
  taskId: string;
  authorId?: string;
  content: string;
  parentId?: string | null;
  attachmentUrls?: string[];
}) {
  try {
    const parsed = addTaskCommentSchema.safeParse({
      taskId: input.taskId,
      content: input.content,
      parentId: input.parentId ?? null,
      attachmentUrls: input.attachmentUrls,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "بيانات التعليق غير صالحة.",
      };
    }

    const task = await prisma.task.findUnique({
      where: { id: parsed.data.taskId },
      select: { parentInitiative: { select: { teamId: true } } },
    });

    if (!task) {
      return { success: false, error: "المهمة غير موجودة." };
    }

    const memberCtx = await requireTeamMember(task.parentInitiative.teamId);

    if (parsed.data.parentId) {
      const parentComment = await prisma.taskComment.findFirst({
        where: {
          id: parsed.data.parentId,
          taskId: parsed.data.taskId,
        },
        select: { id: true },
      });
      if (!parentComment) {
        return { success: false, error: "التعليق الأصلي غير موجود في هذه المهمة." };
      }
    }

    const comment = await prisma.taskComment.create({
      data: {
        taskId: parsed.data.taskId,
        authorId: memberCtx.userId,
        content: parsed.data.content,
        parentId: parsed.data.parentId || null,
        attachmentUrls: parsed.data.attachmentUrls || [],
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            globalRole: true,
          },
        },
      },
    });

    revalidatePath(`/dashboard/tasks/${parsed.data.taskId}`);
    return { success: true, data: comment };
  } catch (error: any) {
    console.error("[addTaskComment Error]", error);
    return { success: false, error: formatActionError(error, "فشل إضافة التعليق.") };
  }
}
