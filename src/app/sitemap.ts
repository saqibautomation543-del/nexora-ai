import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site.config";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/ai-creative",
    "/voiceover",
    "/notes",
    "/image-studio",
    "/creator-studio",
    "/client-outreach",
    "/document-studio",
    "/media-studio",
    "/explore-ai",
    "/about",
    "/team",
    "/faq",
    "/contact",
    "/privacy",
    "/terms",
  ];

  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : 0.85,
  }));
}
