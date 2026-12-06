import { GlobalRole, TeamRole } from "@prisma/client";
import "next-auth";
import "next-auth/jwt";

export interface UserTeamMembership {
  teamId: string;
  teamSlug: string;
  teamName: string;
  role: TeamRole;
}

declare module "next-auth" {
  interface User {
    id: string;
    role?: string | GlobalRole;
    globalRole: GlobalRole;
    telegramChatId?: string | null;
    telegramUsername?: string | null;
    portfolioSlug?: string | null;
    memberships?: UserTeamMembership[];
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      globalRole: GlobalRole;
      telegramChatId?: string | null;
      telegramUsername?: string | null;
      portfolioSlug?: string | null;
      activeTeamId?: string | null;
      activeTeamRole?: TeamRole | null;
      memberships: UserTeamMembership[];
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    globalRole: GlobalRole;
    telegramChatId?: string | null;
    telegramUsername?: string | null;
    portfolioSlug?: string | null;
    activeTeamId?: string | null;
    activeTeamRole?: TeamRole | null;
    memberships: UserTeamMembership[];
  }
}
