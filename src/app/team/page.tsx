import React from "react";
import { TeamSection } from "@/sections/team/TeamSection";
import { siteConfig } from "@/config/site.config";

export const metadata = {
  title: "Meet Our Team",
  description: "Meet the four-member development team behind Nexora AI at Emerson University Multan.",
};

export default function TeamPage() {
  return (
    <div className="min-h-screen bg-nexora-soft py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-cyan-400">
            {siteConfig.institution}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Meet the Nexora AI Team
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Four dedicated builders uniting AI automation, full-stack engineering, UI/UX design, SEO, testing, and documentation.
          </p>
        </div>
        <TeamSection showNotes />
      </div>
    </div>
  );
}
