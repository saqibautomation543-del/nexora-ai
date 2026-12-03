import React from "react";
import { FloatingBubbles } from "@/components/three-d/FloatingBubbles";
import { SmartNotesWorkspace } from "@/studios/notes-studio/SmartNotesWorkspace";

export const metadata = {
  title: "Smart Notes & 1-Day Deadline Reminders",
  description:
    "Smart notes & automatic 1-day-before email reminders for Students (assignments), Teachers (class topics, papers & activities), and Freelancers (client deadlines, cost, service charges & today/weekly/monthly profit).",
};

export default function NotesPage() {
  return (
    <div className="relative w-full min-h-screen bg-nexora-soft py-8 sm:py-12 overflow-x-clip">
      <FloatingBubbles variant="subtle" />
      <div className="relative z-10 w-full mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 dark:bg-violet-950/60 px-3 py-0.5 text-[11px] font-bold text-violet-700 dark:text-cyan-300">
            Smart Notes · Automatic 1-Day-Before Deadline Email Alerts
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Smart Notes &amp; Profit Planner
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
            Built for <strong>Students</strong> (assignments &amp; deadlines), <strong>Teachers</strong> (class topics, papers, activities &amp; student reminders), and <strong>Freelancers</strong> (client deadlines, project cost, service charges &amp; today/weekly/monthly profit).
          </p>
        </div>

        <SmartNotesWorkspace />
      </div>
    </div>
  );
}
