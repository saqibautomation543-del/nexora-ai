"use client";

import React, { useState } from "react";
import { teamConfig } from "@/config/team.config";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { TeamMember } from "@/types";
import { Award, Crown } from "lucide-react";

function MemberAvatar({ member, prominent }: { member: TeamMember; prominent?: boolean }) {
  const [imgError, setImgError] = useState(false);
  const dim = prominent ? "w-24 h-24" : "w-20 h-20";

  if (member.photoUrl && !imgError) {
    return (
      <div
        style={{ background: member.accentGradient }}
        className={`p-1 rounded-2xl ${dim} shrink-0 shadow-lg`}
      >
        <img
          src={member.photoUrl}
          alt={member.name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover rounded-xl bg-white"
        />
      </div>
    );
  }

  return (
    <div
      style={{ background: member.accentGradient }}
      className={`flex ${dim} shrink-0 items-center justify-center rounded-2xl text-white font-display text-2xl font-extrabold shadow-lg`}
    >
      {member.initials}
    </div>
  );
}

export function TeamSection({ showNotes = false }: { showNotes?: boolean }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
      {teamConfig.map((member, idx) => {
        const isFounder = idx === 0;
        return (
          <GlassCard
            key={member.id}
            hoverable
            className={`flex flex-col justify-between h-full ${
              isFounder
                ? "ring-2 ring-violet-500/40 dark:ring-cyan-400/40 bg-gradient-to-b from-violet-50/70 via-white/90 to-white/80 dark:from-violet-950/40 dark:to-slate-900/80"
                : ""
            }`}
          >
            <div className="space-y-4">
              <div className="flex flex-col items-center text-center space-y-3">
                <MemberAvatar member={member} prominent={isFounder} />
                <div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-violet-100/80 dark:bg-violet-950/70 border border-violet-200/70 dark:border-violet-800 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:text-cyan-300 mb-1.5">
                    {isFounder ? <Crown className="w-3 h-3" /> : <Award className="w-3 h-3" />}
                    {member.titleBadge}
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {member.name}
                  </h3>
                  <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400 mt-0.5">
                    {member.role}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed text-center">
                {member.bio}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex flex-wrap justify-center gap-1.5">
                {member.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
              {showNotes && member.configurableNote && (
                <p className="text-[10px] text-center text-slate-400 italic">
                  {member.configurableNote}
                </p>
              )}
            </div>
          </GlassCard>
        );
      })}
    </div>
  );
}
