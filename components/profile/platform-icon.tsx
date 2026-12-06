import React from "react";
import {
  Briefcase,
  Building2,
  Camera,
  Code2,
  Globe,
  GraduationCap,
  Link2,
  PlayCircle,
  Send,
} from "lucide-react";

export function PlatformIcon({
  platform,
  className = "h-4 w-4",
}: {
  platform: string;
  className?: string;
}) {
  switch (platform) {
    case "github":
      return <Code2 className={className} />;
    case "linkedin":
      return <Building2 className={className} />;
    case "instagram":
      return <Camera className={className} />;
    case "telegram":
      return <Send className={className} />;
    case "youtube":
      return <PlayCircle className={className} />;
    case "scholar":
      return <GraduationCap className={className} />;
    case "portfolio":
      return <Briefcase className={className} />;
    case "website":
      return <Globe className={className} />;
    default:
      return <Link2 className={className} />;
  }
}
