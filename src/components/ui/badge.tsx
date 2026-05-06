import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "default" | "outline" | "low" | "med" | "high";
}) {
  const styles = {
    default: "bg-secondary text-secondary-foreground",
    outline: "border border-border text-foreground",
    low: "bg-risk-low/15 text-risk-low border border-risk-low/30",
    med: "bg-risk-med/15 text-risk-med border border-risk-med/30",
    high: "bg-risk-high/15 text-risk-high border border-risk-high/30",
  } as const;
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}
