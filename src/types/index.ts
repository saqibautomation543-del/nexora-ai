export type ToolStatus =
  | "Native — Ready"
  | "External — Official Website"
  | "External — Custom Integration"
  | "Local Processing Required"
  | "Backend Required"
  | "Setup Required"
  | "Planned"
  | "Temporarily Unavailable";

export type ProcessingType = "Browser Native" | "External Official" | "Custom Integration" | "Optional Local Backend";

export type AudienceSlug =
  | "content-creators"
  | "freelancers"
  | "digital-marketers"
  | "students-researchers"
  | "designers-editors"
  | "business-owners"
  | "general-public";

export type StudioSlug =
  | "ai-studio"
  | "social-media"
  | "client-outreach"
  | "seo-tools"
  | "image-tools"
  | "media-tools"
  | "pdf-tools"
  | "freelancer-tools"
  | "productivity"
  | "assistant"
  | "dashboard"
  | "admin";

export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  studio: StudioSlug;
  categoryLabel: string;
  icon: string;
  status: ToolStatus;
  processingType: ProcessingType;
  featured?: boolean;
  audiences: AudienceSlug[];
  keywords: string[];
  supportedFormats?: string[];
  privacyNote: string;
  limitations: string[];
  howToUse: string[];
  externalUrl?: string;
  relatedSlugs?: string[];
}

export interface StudioCategory {
  id: StudioSlug;
  name: string;
  shortName: string;
  route: string;
  description: string;
  icon: string;
  accentFrom: string;
  accentTo: string;
  badgeText: string;
}

export interface AudienceProfile {
  slug: AudienceSlug;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  benefits: string[];
  recommendedToolSlugs: string[];
  accentColor: string;
}

export interface WorkflowItem {
  id: string;
  title: string;
  description: string;
  audience: string;
  estimatedTime: string;
  steps: { label: string; toolSlug: string }[];
}

export interface ExternalIntegration {
  id: string;
  name: string;
  category:
    | "General AI Assistants"
    | "AI Image & Creative"
    | "AI Video"
    | "AI Voice & Music"
    | "Coding & Development"
    | "Research & Productivity"
    | "Custom Owner Tools";
  description: string;
  officialUrl: string;
  customUrl?: string;
  icon: string;
  integrationType: "Official External" | "Custom Integration";
  authRequired: string;
  accessInfo: string;
  enabled: boolean;
  featured?: boolean;
  priority: number;
  instructions: string;
  lastVerified: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  titleBadge: string;
  bio: string;
  photoUrl?: string;
  initials: string;
  accentGradient: string;
  skills: string[];
  social?: {
    github?: string;
    linkedin?: string;
    email?: string;
  };
  configurableNote?: string;
}

export interface SavedPrompt {
  id: string;
  title: string;
  prompt: string;
  category: string;
  createdAt: string;
}

export interface HistoryEntry {
  id: string;
  toolSlug: string;
  toolName: string;
  summary: string;
  timestamp: string;
}
