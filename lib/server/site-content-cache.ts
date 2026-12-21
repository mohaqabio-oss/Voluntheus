import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SITE_CONTENT,
  mergeSiteContent,
  type FullSiteContent,
  type PlatformPartnerItem,
} from "@/lib/site-content-types";

export const SITE_CONTENT_CACHE_TAG = "site-content";
export const PLATFORM_PARTNERS_CACHE_TAG = "platform-partners";

const loadCachedSiteContent = unstable_cache(
  async (): Promise<FullSiteContent> => {
    const row = await prisma.siteContent.findUnique({
      where: { id: "default" },
    });
    return mergeSiteContent(row);
  },
  ["site-content-v2"],
  { revalidate: 300, tags: [SITE_CONTENT_CACHE_TAG] }
);

export async function getCachedSiteContent(): Promise<FullSiteContent> {
  try {
    return await loadCachedSiteContent();
  } catch (error) {
    console.error("[getCachedSiteContent Error]", error);
    return DEFAULT_SITE_CONTENT;
  }
}

const loadCachedVisiblePartners = unstable_cache(
  async (): Promise<PlatformPartnerItem[]> => {
    const rows = await prisma.platformPartner.findMany({
      where: { isVisible: true },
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
    return rows;
  },
  ["platform-partners-visible"],
  { revalidate: 300, tags: [PLATFORM_PARTNERS_CACHE_TAG] }
);

export async function getCachedVisiblePartners(): Promise<PlatformPartnerItem[]> {
  try {
    return await loadCachedVisiblePartners();
  } catch (error) {
    console.error("[getCachedVisiblePartners Error]", error);
    return [];
  }
}
