import React from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site.config";
import { brandingConfig } from "@/config/branding.config";
import { GraduationCap } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 pb-20 md:pb-10 pt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src={brandingConfig.logoMark}
                alt="Nexora AI"
                className="h-9 w-9 rounded-xl bg-white p-0.5 border border-slate-200"
              />
              <span className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                NEXORA <span className="text-gradient-nexora">AI</span>
              </span>
            </Link>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              Six focused, browser-native productivity and AI creative studios built for real work at zero additional software cost.
            </p>
            <div className="inline-flex items-center gap-2 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-300">
              <GraduationCap className="w-4 h-4 text-violet-600 shrink-0" />
              <span>
                {siteConfig.institution} · Lead: {siteConfig.lead} · Manager: {siteConfig.manager}
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-3">Six Studios</h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              {siteConfig.studios.map((s) => (
                <li key={s.id}>
                  <Link href={s.href} className="hover:text-violet-700 dark:hover:text-cyan-300 transition">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/explore-ai" className="hover:text-violet-700">Official AI Hub</Link></li>
              <li><Link href="/workspace" className="hover:text-violet-700">Personal Workspace</Link></li>
              <li><Link href="/about" className="hover:text-violet-700">About &amp; Team</Link></li>
              <li><Link href="/faq" className="hover:text-violet-700">FAQs</Link></li>
              <li><Link href="/contact" className="hover:text-violet-700">Contact</Link></li>
              <li><Link href="/privacy" className="hover:text-violet-700">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-violet-700">Terms of Use</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} NEXORA AI — Emerson University Multan Project. All rights reserved.</p>
          <p>Browser-Native Processing · Zero Paid APIs</p>
        </div>
      </div>
    </footer>
  );
}
