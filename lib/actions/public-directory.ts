"use server";

import { prisma } from "@/lib/prisma";

export interface PublicTeamItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  website: string | null;
  isVerified: boolean;
  category?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  _count: {
    members: number;
    initiatives: number;
  };
}

export interface PublicVolunteerItem {
  id: string;
  name: string | null;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  portfolioSlug: string | null;
  totalVerifiedHours: number;
  skills: string[];
  completedTasksCount: number;
}

export async function getPublicTeams(filters?: {
  search?: string;
  categorySlug?: string;
  take?: number;
  skip?: number;
}): Promise<{
  success: boolean;
  data: PublicTeamItem[];
}> {
  try {
    const whereClause: any = {};

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim();
      whereClause.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters?.categorySlug && filters.categorySlug !== "all") {
      whereClause.category = {
        slug: filters.categorySlug,
      };
    }

    const teams = await prisma.team.findMany({
      where: whereClause,
      take: Math.min(Math.max(filters?.take ?? 20, 1), 100),
      skip: Math.max(filters?.skip ?? 0, 0),
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        website: true,
        isVerified: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            members: true,
            initiatives: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return { success: true, data: teams as unknown as PublicTeamItem[] };
  } catch (error: any) {
    console.error("[getPublicTeams Error]", error);
    return {
      success: false,
      data: [],
    };
  }
}

export async function getPublicVolunteers(filters?: {
  search?: string;
  take?: number;
  skip?: number;
}): Promise<{
  success: boolean;
  data: PublicVolunteerItem[];
}> {
  // CRITICAL: Public volunteer directory is completely retired to protect volunteer privacy.
  // Volunteer profiles are strictly private and only accessible to authorized team admins upon application.
  return {
    success: true,
    data: [],
  };
}

