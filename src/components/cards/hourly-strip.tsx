"use client";

import * as React from "react";
import { format } from "date-fns";
import type { ConditionsBundle } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compassFromDeg, knots } from "@/lib/format";
import { cn } from "@/lib/utils";

export function HourlyStrip({ bundle }: { bundle: ConditionsBundle }) {
  const start = new Date(bundle.windowStart).getTime();
  const end = new Date(bundle.windowEnd).getTime();
  const points = bundle.forecast.points
    .filter((p) => {
      const t = new Date(p.t).getTime();
      return t >= start - 3_600_000 && t <= end + 3_600_000;
    })
    .slice(0, 24);

  if (points.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Hourly</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          NWS hourly forecast not available for this location.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hourly</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto pb-2">
        <div className="flex gap-2">
          {points.map((p) => {
            const t = new Date(p.t);
            const inWindow = t.getTime() >= start && t.getTime() <= end;
            const kt = knots(p.windMph);
            return (
              <div
                key={p.t}
                className={cn(
                  "flex min-w-[72px] flex-col items-center rounded-xl border px-2 py-3 text-center",
                  inWindow
                    ? "border-primary/60 bg-primary/5"
                    : "border-border/60",
                )}
              >
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {format(t, "ha")}
                </div>
                <WindArrow deg={p.windDir} className="my-2 h-6 w-6 text-foreground/80" />
                <div className="font-mono text-sm tabular">{Math.round(kt)} kt</div>
                {p.gustMph && p.gustMph > p.windMph + 1 && (
                  <div className="text-[10px] text-muted-foreground">
                    g{Math.round(knots(p.gustMph))}
                  </div>
                )}
                <div className="mt-0.5 text-[10px] text-muted-foreground">
                  {compassFromDeg(p.windDir)}
                </div>
                {typeof p.pop === "number" && p.pop > 10 && (
                  <div className="mt-1 text-[10px] text-sky-400">{p.pop}%</div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function WindArrow({ deg, className }: { deg: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      style={{ transform: `rotate(${(deg + 180) % 360}deg)` }}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v18" />
      <path d="m6 9 6-6 6 6" />
    </svg>
  );
}
