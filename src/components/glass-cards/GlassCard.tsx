import React from "react";
import { cn } from "@/utils/cn";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  children: React.ReactNode;
}

export function GlassCard({ hoverable = false, className, children, ...props }: GlassCardProps) {
  return (
    <div
      className={cn(
        "glass-panel rounded-2xl p-5",
        hoverable && "glass-card-hover",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
