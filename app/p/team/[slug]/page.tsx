import { permanentRedirect } from "next/navigation";

interface LegacyTeamPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Permanent HTTP 308 redirect from legacy /p/team/[slug] to canonical /teams/[slug].
 */
export default async function LegacyPublicTeamRedirectPage({
  params,
}: LegacyTeamPageProps) {
  const { slug } = await params;
  permanentRedirect(`/teams/${encodeURIComponent(slug)}`);
}
