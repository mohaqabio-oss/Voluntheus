import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { UserTeamMembership } from "@/types/next-auth";

const nextAuthSecret = process.env.NEXTAUTH_SECRET;
if (!nextAuthSecret) {
  throw new Error(
    "Missing required environment variable: NEXTAUTH_SECRET must be configured before starting Voluntheus."
  );
}

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
export const isGoogleOAuthConfigured = Boolean(googleClientId && googleClientSecret);

export const GOOGLE_LINK_COOKIE_NAME = "voluntheus_google_link";

/**
 * Signs a short-lived userId payload for linking Google OAuth to an existing
 * authenticated email/password account.
 */
export function createGoogleLinkToken(userId: string): string {
  const exp = Date.now() + 5 * 60 * 1000; // 5 minutes
  const payload = `${userId}.${exp}`;
  const sig = crypto
    .createHmac("sha256", nextAuthSecret!)
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

function verifyGoogleLinkToken(rawToken?: string | null): string | null {
  if (!rawToken) return null;
  const parts = rawToken.split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, providedSig] = parts;
  const exp = Number(expStr);
  if (!userId || !Number.isFinite(exp) || exp < Date.now()) return null;

  const expectedSig = crypto
    .createHmac("sha256", nextAuthSecret!)
    .update(`${userId}.${expStr}`)
    .digest("hex");

  const a = Buffer.from(expectedSig, "utf8");
  const b = Buffer.from(providedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return userId;
}

async function generateUniquePortfolioSlug(seedText: string): Promise<string> {
  const baseSlug = seedText
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  let candidate = baseSlug || `member-${crypto.randomBytes(3).toString("hex")}`;
  const existing = await prisma.user.findUnique({
    where: { portfolioSlug: candidate },
    select: { id: true },
  });
  if (existing) {
    candidate = `${candidate}-${crypto.randomBytes(2).toString("hex")}`;
  }
  return candidate;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function extractClientIpFromAuthReq(req: any): string {
  const headers = req?.headers;
  if (!headers) return "unknown";
  const readHeader = (name: string): string | null => {
    if (typeof headers.get === "function") {
      return headers.get(name);
    }
    const lower = name.toLowerCase();
    const val = headers[lower] ?? headers[name];
    return typeof val === "string" ? val : null;
  };
  const forwarded = readHeader("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = readHeader("x-real-ip")?.trim();
  return realIp || "unknown";
}

const providers: AuthOptions["providers"] = [
  CredentialsProvider({
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials, req) {
      try {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const inputEmail = credentials.email.toLowerCase().trim();
        const inputPassword = credentials.password;
        const clientIp = extractClientIpFromAuthReq(req);

        const emailRate = checkRateLimit(`login:email:${inputEmail}`, {
          limit: 10,
          windowMs: 15 * 60 * 1000,
        });
        if (!emailRate.allowed) {
          return null;
        }
        if (clientIp !== "unknown") {
          const ipRate = checkRateLimit(`login:ip:${clientIp}`, {
            limit: 30,
            windowMs: 15 * 60 * 1000,
          });
          if (!ipRate.allowed) {
            return null;
          }
        }

        const configuredAdminEmail = (
          process.env.ADMIN_EMAIL ||
          process.env.MASTER_ADMIN_EMAIL ||
          ""
        )
          .toLowerCase()
          .trim();
        const configuredAdminPassword =
          process.env.ADMIN_PASSWORD || process.env.MASTER_ADMIN_PASSWORD || "";

        // 1. Env-Configured Master Admin Bootstrap (only when both env vars are explicitly set)
        if (
          configuredAdminEmail &&
          configuredAdminPassword &&
          inputEmail === configuredAdminEmail &&
          timingSafeStringEqual(inputPassword, configuredAdminPassword)
        ) {
          let adminUser = await prisma.user.findUnique({
            where: { email: inputEmail },
            include: {
              memberships: {
                include: {
                  team: {
                    select: {
                      id: true,
                      name: true,
                      slug: true,
                    },
                  },
                },
                orderBy: { joinedAt: "asc" },
              },
            },
          });

          if (!adminUser) {
            const passwordHash = await bcrypt.hash(configuredAdminPassword, 10);
            adminUser = await prisma.user.create({
              data: {
                email: inputEmail,
                name: "مدير النظام العام",
                passwordHash,
                globalRole: "MASTER_ADMIN",
                portfolioSlug: "admin",
                isPortfolioPublic: false,
              },
              include: {
                memberships: {
                  include: {
                    team: {
                      select: {
                        id: true,
                        name: true,
                        slug: true,
                      },
                    },
                  },
                  orderBy: { joinedAt: "asc" },
                },
              },
            });
          } else if (adminUser.globalRole !== "MASTER_ADMIN") {
            adminUser = await prisma.user.update({
              where: { email: inputEmail },
              data: { globalRole: "MASTER_ADMIN" },
              include: {
                memberships: {
                  include: {
                    team: {
                      select: {
                        id: true,
                        name: true,
                        slug: true,
                      },
                    },
                  },
                  orderBy: { joinedAt: "asc" },
                },
              },
            });
          }

          const formattedMemberships: UserTeamMembership[] = adminUser.memberships.map((m) => ({
            teamId: m.team.id,
            teamSlug: m.team.slug,
            teamName: m.team.name,
            role: m.role,
          }));

          return {
            id: adminUser.id,
            name: adminUser.name,
            email: adminUser.email,
            role: adminUser.globalRole,
            globalRole: adminUser.globalRole,
            telegramChatId: adminUser.telegramChatId || null,
            telegramUsername: adminUser.telegramUsername || null,
            portfolioSlug: adminUser.portfolioSlug || null,
            memberships: formattedMemberships,
          };
        }

        // 2. Standard Database User Authentication (strictly rejects Google-only users with null passwordHash)
        const user = await prisma.user.findUnique({
          where: { email: inputEmail },
          include: {
            memberships: {
              include: {
                team: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                  },
                },
              },
              orderBy: { joinedAt: "asc" },
            },
          },
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(inputPassword, user.passwordHash);
        if (!isPasswordValid) {
          return null;
        }

        const formattedMemberships: UserTeamMembership[] = user.memberships.map((m) => ({
          teamId: m.team.id,
          teamSlug: m.team.slug,
          teamName: m.team.name,
          role: m.role,
        }));

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.globalRole,
          globalRole: user.globalRole,
          telegramChatId: user.telegramChatId || null,
          telegramUsername: user.telegramUsername || null,
          portfolioSlug: user.portfolioSlug || null,
          memberships: formattedMemberships,
        };
      } catch (error) {
        console.error("[NextAuth Authorize Error]", error);
        return null;
      }
    },
  }),
];

if (isGoogleOAuthConfigured) {
  providers.push(
    GoogleProvider({
      clientId: googleClientId!,
      clientSecret: googleClientSecret!,
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    })
  );
}

export const authOptions: AuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") {
        return true;
      }

      try {
        const googleProfile = profile as
          | {
              sub?: string;
              email?: string;
              email_verified?: boolean;
              name?: string;
              picture?: string;
            }
          | undefined;

        const googleId = account.providerAccountId || googleProfile?.sub;
        const googleEmail = (googleProfile?.email || user.email || "")
          .toLowerCase()
          .trim();
        const isEmailVerified = googleProfile?.email_verified === true;
        const rawAvatar = googleProfile?.picture || user.image || null;
        const googleAvatarUrl =
          rawAvatar && /^https?:\/\//i.test(rawAvatar)
            ? rawAvatar.slice(0, 512)
            : null;
        const displayName = (googleProfile?.name || user.name || "عضو فولنثيوس").trim();

        if (!googleId || !googleEmail || !isEmailVerified) {
          return false;
        }

        // Check if an existing signed-in user initiated explicit Google linking from settings
        let linkTargetUserId: string | null = null;
        try {
          const cookieStore = await cookies();
          const linkCookie = cookieStore.get(GOOGLE_LINK_COOKIE_NAME)?.value;
          linkTargetUserId = verifyGoogleLinkToken(linkCookie);
          if (linkCookie) {
            cookieStore.delete(GOOGLE_LINK_COOKIE_NAME);
          }
        } catch {
          linkTargetUserId = null;
        }

        // 1. Existing user already linked by googleId
        const existingByGoogleId = await prisma.user.findUnique({
          where: { googleId },
          select: {
            id: true,
            useGoogleAvatar: true,
            avatarUrl: true,
          },
        });

        if (existingByGoogleId) {
          if (linkTargetUserId && linkTargetUserId !== existingByGoogleId.id) {
            return "/dashboard/settings?googleError=already_linked";
          }

          await prisma.user.update({
            where: { id: existingByGoogleId.id },
            data: {
              googleEmail,
              googleAvatarUrl,
              ...(existingByGoogleId.useGoogleAvatar && googleAvatarUrl
                ? { avatarUrl: googleAvatarUrl }
                : {}),
            },
          });
          return true;
        }

        // 2. Explicit link from an authenticated email/password account in settings
        if (linkTargetUserId) {
          const targetUser = await prisma.user.findUnique({
            where: { id: linkTargetUserId },
            select: { id: true, avatarUrl: true },
          });

          if (targetUser) {
            await prisma.user.update({
              where: { id: targetUser.id },
              data: {
                googleId,
                googleEmail,
                googleAvatarUrl,
                ...(!targetUser.avatarUrl && googleAvatarUrl
                  ? { avatarUrl: googleAvatarUrl }
                  : {}),
              },
            });
            return true;
          }
        }

        // 3. Existing user matching the verified Google email (safe auto-link without overwriting custom avatar)
        const existingByEmail = await prisma.user.findUnique({
          where: { email: googleEmail },
          select: {
            id: true,
            avatarUrl: true,
            emailVerified: true,
          },
        });

        if (existingByEmail) {
          await prisma.user.update({
            where: { id: existingByEmail.id },
            data: {
              googleId,
              googleEmail,
              googleAvatarUrl,
              emailVerified: existingByEmail.emailVerified ?? new Date(),
              ...(!existingByEmail.avatarUrl && googleAvatarUrl
                ? { avatarUrl: googleAvatarUrl }
                : {}),
            },
          });
          return true;
        }

        // 4. Brand-new Google signup
        const slugSeed = displayName || googleEmail.split("@")[0] || "member";
        const portfolioSlug = await generateUniquePortfolioSlug(slugSeed);

        await prisma.user.create({
          data: {
            email: googleEmail,
            name: displayName,
            passwordHash: null,
            globalRole: "USER",
            portfolioSlug,
            isPortfolioPublic: false,
            emailVerified: new Date(),
            googleId,
            googleEmail,
            googleAvatarUrl,
            useGoogleAvatar: true,
            avatarUrl: googleAvatarUrl,
          },
        });

        return true;
      } catch (error) {
        console.error("[NextAuth Google SignIn Error]", error);
        return false;
      }
    },

    async jwt({ token, user, account, trigger, session }) {
      // Initial Google OAuth sign-in: hydrate JWT directly from our Prisma User row
      if (account?.provider === "google" && account.providerAccountId) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { googleId: account.providerAccountId },
            include: {
              memberships: {
                include: {
                  team: {
                    select: {
                      id: true,
                      name: true,
                      slug: true,
                    },
                  },
                },
                orderBy: { joinedAt: "asc" },
              },
            },
          });

          if (dbUser) {
            const formattedMemberships: UserTeamMembership[] = dbUser.memberships.map((m) => ({
              teamId: m.team.id,
              teamSlug: m.team.slug,
              teamName: m.team.name,
              role: m.role,
            }));

            token.id = dbUser.id;
            token.name = dbUser.name;
            token.email = dbUser.email;
            token.globalRole = dbUser.globalRole;
            token.telegramChatId = dbUser.telegramChatId || null;
            token.telegramUsername = dbUser.telegramUsername || null;
            token.portfolioSlug = dbUser.portfolioSlug || null;
            token.memberships = formattedMemberships;
            token.picture = null;

            if (formattedMemberships.length > 0) {
              token.activeTeamId = formattedMemberships[0].teamId;
              token.activeTeamRole = formattedMemberships[0].role;
            } else {
              token.activeTeamId = null;
              token.activeTeamRole = null;
            }
          }
        } catch (error) {
          console.error("[NextAuth Google JWT Hydration Error]", error);
        }
        return token;
      }

      if (user) {
        token.id = user.id;
        token.globalRole = user.globalRole || (user.role as any);
        token.telegramChatId = user.telegramChatId;
        token.telegramUsername = user.telegramUsername;
        token.portfolioSlug = user.portfolioSlug;
        token.memberships = user.memberships || [];
        token.picture = null;

        if (token.memberships.length > 0) {
          token.activeTeamId = token.memberships[0].teamId;
          token.activeTeamRole = token.memberships[0].role;
        } else {
          token.activeTeamId = null;
          token.activeTeamRole = null;
        }
      }

      // Handle client-side session.update({ activeTeamId }) with strict DB verification
      if (trigger === "update" && token.id) {
        try {
          const [dbUser, dbMemberships] = await Promise.all([
            prisma.user.findUnique({
              where: { id: token.id },
              select: {
                name: true,
                email: true,
                globalRole: true,
                telegramChatId: true,
                telegramUsername: true,
                portfolioSlug: true,
              },
            }),
            prisma.teamMember.findMany({
              where: { userId: token.id },
              include: {
                team: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                  },
                },
              },
              orderBy: { joinedAt: "asc" },
            }),
          ]);

          if (dbUser) {
            token.name = dbUser.name;
            token.email = dbUser.email;
            token.globalRole = dbUser.globalRole;
            token.telegramChatId = dbUser.telegramChatId;
            token.telegramUsername = dbUser.telegramUsername;
            token.portfolioSlug = dbUser.portfolioSlug;
          }

          const refreshedMemberships: UserTeamMembership[] = dbMemberships.map((m) => ({
            teamId: m.team.id,
            teamSlug: m.team.slug,
            teamName: m.team.name,
            role: m.role,
          }));
          token.memberships = refreshedMemberships;

          const requestedTeamId =
            typeof session?.activeTeamId === "string" ? session.activeTeamId : undefined;

          if (requestedTeamId) {
            const verifiedMembership = refreshedMemberships.find(
              (m) => m.teamId === requestedTeamId
            );

            if (verifiedMembership) {
              token.activeTeamId = verifiedMembership.teamId;
              token.activeTeamRole = verifiedMembership.role;
            } else if (token.globalRole === "MASTER_ADMIN") {
              const targetTeam = await prisma.team.findUnique({
                where: { id: requestedTeamId },
                select: { id: true },
              });
              if (targetTeam) {
                token.activeTeamId = targetTeam.id;
                token.activeTeamRole = null;
              }
            }
          } else if (token.activeTeamId) {
            const currentMembership = refreshedMemberships.find(
              (m) => m.teamId === token.activeTeamId
            );
            if (currentMembership) {
              token.activeTeamRole = currentMembership.role;
            } else if (token.globalRole !== "MASTER_ADMIN") {
              token.activeTeamId = refreshedMemberships[0]?.teamId ?? null;
              token.activeTeamRole = refreshedMemberships[0]?.role ?? null;
            }
          }
        } catch (error) {
          console.error("[NextAuth JWT Update Error]", error);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.globalRole = token.globalRole;
        session.user.telegramChatId = token.telegramChatId;
        session.user.telegramUsername = token.telegramUsername;
        session.user.portfolioSlug = token.portfolioSlug;
        session.user.activeTeamId = token.activeTeamId ?? null;
        session.user.activeTeamRole = token.activeTeamRole ?? null;
        session.user.memberships = token.memberships || [];
        session.user.image = null;
      }
      return session;
    },
  },
  secret: nextAuthSecret,
};
