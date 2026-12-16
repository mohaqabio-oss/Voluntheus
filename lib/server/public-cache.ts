import crypto from "crypto";
import { unstable_cache } from "next/cache";
import { SubmissionStatus, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ProfileEntryDTO, ProfileLinkDTO } from "@/lib/profile-platforms";

export function getTeamCacheTag(slug: string): string {
  return `team-${slug.trim().toLowerCase()}`;
}

export function getUserCacheTag(slug: string): string {
  return `user-${slug.trim().toLowerCase()}`;
}

/**
 * Cached public team hub data tagged with `team-${slug}` for instant
 * invalidation on task approvals, project updates, and initiative changes.
 */
export async function getCachedPublicTeamBySlug(rawSlug: string) {
  const slug = rawSlug.trim().toLowerCase();
  if (!slug) return null;

  const cachedFetcher = unstable_cache(
    async () => {
      const team = await prisma.team.findUnique({
        where: { slug },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          logoUrl: true,
          brandColor: true,
          website: true,
          isVerified: true,
          teamType: true,
          isAdvisorVerified: true,
          isOpenForApplications: true,
          isOfficiallyVerified: true,
          governorate: true,
          officialRegNumber: true,
          oversightEntity: {
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
            },
          },
          publicEmail: true,
          publicPhone: true,
          showPublicContact: true,
          createdAt: true,
          profileEntries: {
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
            orderBy: [
              { sortOrder: "asc" },
              { startDate: "desc" },
              { createdAt: "desc" },
            ],
          },
          profileLinks: {
            select: {
              id: true,
              label: true,
              url: true,
              platform: true,
              sortOrder: true,
            },
            orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            take: 7,
          },
          category: {
            select: { id: true, name: true, slug: true },
          },
          initiatives: {
            select: {
              id: true,
              title: true,
              slug: true,
              description: true,
              status: true,
              startDate: true,
              endDate: true,
              createdAt: true,
              _count: {
                select: { tasks: true },
              },
            },
            orderBy: { createdAt: "desc" },
          },
          projects: {
            select: {
              id: true,
              title: true,
              description: true,
              links: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
          },
          departments: {
            select: {
              id: true,
              name: true,
              _count: { select: { members: true } },
            },
            orderBy: { name: "asc" },
          },
          members: {
            select: {
              id: true,
              role: true,
              academicRole: true,
              customTitle: true,
              department: {
                select: { id: true, name: true },
              },
              user: {
                select: {
                  id: true,
                  name: true,
                  avatarUrl: true,
                  totalVerifiedHours: true,
                  globalRole: true,
                  headline: true,
                  portfolioSlug: true,
                },
              },
            },
            orderBy: { joinedAt: "asc" },
          },
          monthlyAwards: {
            select: {
              id: true,
              month: true,
              year: true,
              pointsEarned: true,
              hoursEarned: true,
              createdAt: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  avatarUrl: true,
                  portfolioSlug: true,
                },
              },
            },
            orderBy: [{ year: "desc" }, { month: "desc" }],
            take: 12,
          },
        },
      });

      if (!team) return null;

      const [approvedAggregate, completedTasksCount] = await Promise.all([
        prisma.taskSubmission.aggregate({
          where: {
            status: SubmissionStatus.APPROVED,
            task: {
              OR: [{ teamId: team.id }, { parentInitiative: { teamId: team.id } }],
            },
          },
          _sum: {
            approvedHours: true,
            submittedHours: true,
          },
        }),
        prisma.task.count({
          where: {
            OR: [{ teamId: team.id }, { parentInitiative: { teamId: team.id } }],
            status: TaskStatus.COMPLETED,
          },
        }),
      ]);

      const approvedHoursFromSubmissions =
        approvedAggregate._sum.approvedHours ??
        approvedAggregate._sum.submittedHours ??
        0;
      const memberVerifiedHours = team.members.reduce(
        (sum, m) => sum + (m.user.totalVerifiedHours || 0),
        0
      );
      const totalImpactHours = Math.max(
        approvedHoursFromSubmissions,
        memberVerifiedHours
      );

      const formattedProjects = (team.projects || []).map((p) => {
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
          ...p,
          createdAt: p.createdAt.toISOString(),
          links,
        };
      });

      const {
        publicEmail: rawTeamPublicEmail,
        publicPhone: rawTeamPublicPhone,
        showPublicContact: teamShowPublicContact,
        profileEntries: rawTeamProfileEntries,
        profileLinks: teamProfileLinks,
        ...safePublicTeam
      } = team;

      const publicContact =
        teamShowPublicContact && (rawTeamPublicEmail || rawTeamPublicPhone)
          ? {
              email: rawTeamPublicEmail || null,
              phone: rawTeamPublicPhone || null,
            }
          : null;

      const profileEntries: ProfileEntryDTO[] = (
        rawTeamProfileEntries || []
      ).map((entry) => ({
        ...entry,
        startDate: entry.startDate ? entry.startDate.toISOString() : null,
        endDate: entry.endDate ? entry.endDate.toISOString() : null,
        createdAt: entry.createdAt.toISOString(),
      }));

      const profileLinks: ProfileLinkDTO[] = teamProfileLinks || [];

      const monthlyAwards = (team.monthlyAwards || []).map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      }));

      return {
        ...safePublicTeam,
        createdAt: team.createdAt.toISOString(),
        initiatives: team.initiatives.map((init) => ({
          ...init,
          startDate: init.startDate ? init.startDate.toISOString() : null,
          endDate: init.endDate ? init.endDate.toISOString() : null,
          createdAt: init.createdAt.toISOString(),
        })),
        projects: formattedProjects,
        publicContact,
        profileEntries,
        profileLinks,
        monthlyAwards,
        totalImpactHours,
        completedTasksCount,
      };
    },
    ["public-team-hub", slug],
    {
      revalidate: 300,
      tags: [getTeamCacheTag(slug)],
    }
  );

  return cachedFetcher();
}

/**
 * Cached public volunteer/researcher portfolio tagged with `user-${slug}` for
 * immediate live updates whenever tasks are approved or profile settings change.
 */
export async function getCachedPublicPortfolioBySlug(rawSlug: string) {
  const slug = rawSlug.trim().toLowerCase();
  if (!slug) return null;

  const cachedFetcher = unstable_cache(
    async () => {
      const user = await prisma.user.findUnique({
        where: { portfolioSlug: slug },
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          headline: true,
          bio: true,
          skills: true,
          isPortfolioPublic: true,
          totalVerifiedHours: true,
          xp: true,
          badges: true,
          memberOfMonthCount: true,
          currentStreak: true,
          maxStreak: true,
          timelySubmissions: true,
          fastestCompletionTime: true,
          activeOrganizationTitle: true,
          portfolioSlug: true,
          googleEmail: true,
          showGoogleEmail: true,
          publicEmail: true,
          publicPhone: true,
          showPublicContact: true,
          createdAt: true,
          profileEntries: {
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
            orderBy: [
              { sortOrder: "asc" },
              { startDate: "desc" },
              { createdAt: "desc" },
            ],
          },
          profileLinks: {
            select: {
              id: true,
              label: true,
              url: true,
              platform: true,
              sortOrder: true,
            },
            orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            take: 7,
          },
          taskSubmissions: {
            where: {
              status: SubmissionStatus.APPROVED,
              showcaseInPortfolio: true,
            },
            select: {
              id: true,
              submittedHours: true,
              approvedHours: true,
              notes: true,
              links: true,
              reviewedAt: true,
              createdAt: true,
              task: {
                select: {
                  id: true,
                  title: true,
                  description: true,
                  initiative: true,
                  parentInitiative: {
                    select: {
                      id: true,
                      title: true,
                      team: {
                        select: {
                          id: true,
                          name: true,
                          slug: true,
                          logoUrl: true,
                          brandColor: true,
                          isVerified: true,
                          teamType: true,
                        },
                      },
                    },
                  },
                },
              },
            },
            orderBy: { reviewedAt: "desc" },
            take: 50,
          },
          memberships: {
            select: {
              id: true,
              role: true,
              academicRole: true,
              customTitle: true,
              team: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  logoUrl: true,
                  signatureUrl: true,
                  brandColor: true,
                  website: true,
                  teamType: true,
                  isAdvisorVerified: true,
                },
              },
              department: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          certificates: {
            select: {
              id: true,
              uniqueVerifyCode: true,
              title: true,
              hoursEarned: true,
              issueDate: true,
              team: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  logoUrl: true,
                  signatureUrl: true,
                  brandColor: true,
                  website: true,
                  teamType: true,
                },
              },
            },
            orderBy: { issueDate: "desc" },
            take: 10,
          },
          monthlyAwards: {
            select: {
              id: true,
              month: true,
              year: true,
              pointsEarned: true,
              hoursEarned: true,
              createdAt: true,
              team: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  teamType: true,
                  logoUrl: true,
                },
              },
            },
            orderBy: [{ year: "desc" }, { month: "desc" }],
            take: 24,
          },
        },
      });

      if (!user || !user.isPortfolioPublic) {
        return null;
      }

      const activeCertificate = user.certificates?.[0] || null;
      const createdAtIso = user.createdAt.toISOString();
      const certificatePayload = `${user.id}:${user.portfolioSlug}:${user.totalVerifiedHours}:${createdAtIso}`;
      const verificationHash = crypto
        .createHash("sha256")
        .update(certificatePayload)
        .digest("hex")
        .substring(0, 24)
        .toUpperCase();
      const certificateSerial =
        activeCertificate?.uniqueVerifyCode ||
        `VLT-${user.createdAt.getFullYear()}-${verificationHash.substring(0, 8)}`;

      const {
        googleEmail,
        showGoogleEmail,
        publicEmail: rawUserPublicEmail,
        publicPhone: rawUserPublicPhone,
        showPublicContact: userShowPublicContact,
        profileEntries: rawUserProfileEntries,
        profileLinks: userProfileLinks,
        ...safePublicUser
      } = user;

      const publicContact =
        userShowPublicContact && (rawUserPublicEmail || rawUserPublicPhone)
          ? {
              email: rawUserPublicEmail || null,
              phone: rawUserPublicPhone || null,
            }
          : null;

      const profileEntries: ProfileEntryDTO[] = (
        rawUserProfileEntries || []
      ).map((entry) => ({
        ...entry,
        startDate: entry.startDate ? entry.startDate.toISOString() : null,
        endDate: entry.endDate ? entry.endDate.toISOString() : null,
        createdAt: entry.createdAt.toISOString(),
      }));

      const profileLinks: ProfileLinkDTO[] = userProfileLinks || [];

      return {
        ...safePublicUser,
        contactEmail: showGoogleEmail ? googleEmail : null,
        publicContact,
        profileEntries,
        profileLinks,
        createdAt: createdAtIso,
        taskSubmissions: user.taskSubmissions.map((sub) => ({
          ...sub,
          createdAt: sub.createdAt.toISOString(),
          reviewedAt: sub.reviewedAt ? sub.reviewedAt.toISOString() : null,
        })),
        certificates: user.certificates.map((cert) => ({
          ...cert,
          issueDate: cert.issueDate.toISOString(),
        })),
        monthlyAwards: (user.monthlyAwards || []).map((a) => ({
          ...a,
          createdAt: a.createdAt.toISOString(),
        })),
        activeCertificate: activeCertificate
          ? {
              ...activeCertificate,
              issueDate: activeCertificate.issueDate.toISOString(),
            }
          : null,
        verificationHash,
        certificateSerial,
      };
    },
    ["public-portfolio", slug],
    {
      revalidate: 300,
      tags: [getUserCacheTag(slug)],
    }
  );

  return cachedFetcher();
}
