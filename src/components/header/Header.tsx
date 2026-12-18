"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, Sun, Moon, LayoutDashboard, Bot } from "lucide-react";
import { siteConfig } from "@/config/site.config";
import { brandingConfig } from "@/config/branding.config";
import { useTheme } from "@/components/ui/ThemeProvider";
import { GoogleAuthButton } from "@/components/ui/AuthProvider";
import { GlobalSearchModal } from "@/components/search/GlobalSearchModal";
import { cn } from "@/utils/cn";
import { openNexoraAssistant } from "@/components/assistant/openAssistant";

export function Header() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src={brandingConfig.logoMark}
              alt="Nexora AI Logo"
              className="h-9 w-9 rounded-xl object-contain bg-white p-0.5 shadow-sm border border-slate-200/70"
            />
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              NEXORA <span className="text-gradient-nexora">AI</span>
            </span>
          </Link>

          {/* Focused Desktop Nav */}
          <nav className="hidden xl:flex items-center gap-0.5">
            {siteConfig.navLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-xl px-3 py-1.5 text-xs font-semibold transition",
                    active
                      ? "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-cyan-300"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-500 hover:border-violet-400 transition"
              aria-label="Search studios"
            >
              <Search className="w-3.5 h-3.5 text-violet-600" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={() => openNexoraAssistant("chat")}
              className="flex items-center gap-1.5 rounded-xl bg-nexora-gradient px-3 py-1.5 text-xs font-bold text-white shadow-md transition hover:scale-[1.03]"
              aria-label="Open Nexora AI Assistant"
            >
              <Bot className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Assistant</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Toggle theme"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-violet-600" />
              )}
            </button>

            <div className="hidden sm:block">
              <GoogleAuthButton compact />
            </div>

            <Link href="/workspace" className="hidden sm:inline-flex btn-nexora !py-2 !px-3.5 !text-xs">
              <LayoutDashboard className="w-3.5 h-3.5" />
              Workspace
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="xl:hidden rounded-xl p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 grid grid-cols-2 gap-2">
            {siteConfig.navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-xs font-semibold",
                  pathname === item.href
                    ? "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-cyan-300"
                    : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openNexoraAssistant("voice");
              }}
              className="col-span-2 btn-glass !text-xs mt-1"
            >
              <Bot className="w-4 h-4" /> Nexora AI Assistant — Voice &amp; Chat
            </button>
            <Link
              href="/workspace"
              onClick={() => setMobileOpen(false)}
              className="col-span-2 btn-nexora !text-xs mt-1"
            >
              <LayoutDashboard className="w-4 h-4" /> Open Personal Workspace
            </Link>
          </div>
        )}
      </header>
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
