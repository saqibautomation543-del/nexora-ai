import React from "react";
import Link from "next/link";
import { Home, Search } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-nexora-soft px-4 py-16">
      <GlassCard className="max-w-md w-full text-center !p-8 space-y-4">
        <p className="font-display text-6xl font-extrabold text-gradient-nexora">404</p>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          The tool or page you requested could not be found. Explore our digital studios or return to the homepage.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/" className="btn-nexora">
            <Home className="w-4 h-4" />
            Go Home
          </Link>
          <Link href="/image-studio" className="btn-glass">
            <Search className="w-4 h-4" />
            Open Image Studio
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
