"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Image as ImageIcon, Sparkles, FileText, LayoutDashboard } from "lucide-react";
import { cn } from "@/utils/cn";

const items = [
  { label: "Home", href: "/", icon: Home },
  { label: "Images", href: "/image-studio", icon: ImageIcon },
  { label: "AI Studio", href: "/ai-creative", icon: Sparkles },
  { label: "Docs", href: "/document-studio", icon: FileText },
  { label: "Workspace", href: "/workspace", icon: LayoutDashboard },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-5 h-14">
        {items.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition",
                active ? "text-violet-700 dark:text-cyan-300" : "text-slate-500 dark:text-slate-400"
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
