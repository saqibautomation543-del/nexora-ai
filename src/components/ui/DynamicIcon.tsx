"use client";

import React from "react";
import * as LucideIcons from "lucide-react";

interface DynamicIconProps {
  name: string;
  className?: string;
  size?: number;
}

export function DynamicIcon({ name, className = "w-5 h-5", size }: DynamicIconProps) {
  const IconComponent =
    (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string; size?: number }>>)[name] ||
    LucideIcons.Sparkles;
  return <IconComponent className={className} size={size} />;
}
