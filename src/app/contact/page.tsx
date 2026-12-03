"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { siteConfig } from "@/config/site.config";
import { Mail, MapPin, CheckCircle2, Send } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    const saved = JSON.parse(localStorage.getItem("nexora_contact_messages_v1") || "[]");
    saved.unshift({ name, email, message, createdAt: new Date().toISOString() });
    localStorage.setItem("nexora_contact_messages_v1", JSON.stringify(saved.slice(0, 50)));
    setSubmitted(true);
    setName("");
    setEmail("");
    setMessage("");
  };

  return (
    <div className="min-h-screen bg-nexora-soft py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Contact Nexora AI
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Reach out to the project team regarding collaborations, academic reviews, or custom tool suggestions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <GlassCard className="md:col-span-5 space-y-4">
            <h2 className="font-bold text-slate-900 dark:text-white">Project Information</h2>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{siteConfig.institution}</p>
                  <p>{siteConfig.department}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">Project Lead</p>
                  <p>{siteConfig.lead} (CEO &amp; AI Automation Builder)</p>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-white">Project Manager</p>
                  <p>{siteConfig.manager}</p>
                </div>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="md:col-span-7">
            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Message Saved Locally</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  In static public web mode, contact submissions are stored locally in your browser (reviewable under Configuration Studio) with zero third-party tracking.
                </p>
                <button type="button" onClick={() => setSubmitted(false)} className="btn-glass">
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Your Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="input-nexora"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-nexora"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Message
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your inquiry or suggestion..."
                    className="input-nexora"
                  />
                </div>
                <button type="submit" className="btn-nexora w-full">
                  <Send className="w-4 h-4" />
                  Submit Message
                </button>
              </form>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
