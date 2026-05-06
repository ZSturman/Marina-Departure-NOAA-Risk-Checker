"use client";

import { format } from "date-fns";
import type { ConditionsBundle } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SunCard({ bundle }: { bundle: ConditionsBundle }) {
  if (!bundle.sun.info) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sun</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Sunrise/sunset data unavailable.
        </CardContent>
      </Card>
    );
  }
  const { sunrise, sunset, civilTwilightBegin, civilTwilightEnd } = bundle.sun.info;
  const start = new Date(bundle.windowStart).getTime();
  const end = new Date(bundle.windowEnd).getTime();
  const lightStart = Math.max(start, new Date(sunrise).getTime());
  const lightEnd = Math.min(end, new Date(sunset).getTime());
  const total = end - start;
  const lightPct =
    total > 0 ? Math.max(0, ((lightEnd - lightStart) / total) * 100) : 0;
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Sun</CardTitle>
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          sunrise-sunset.org
        </span>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Stat label="Sunrise" value={format(new Date(sunrise), "h:mm a")} sub={format(new Date(civilTwilightBegin), "h:mm a")} subLabel="civil dawn" />
          <Stat label="Sunset" value={format(new Date(sunset), "h:mm a")} sub={format(new Date(civilTwilightEnd), "h:mm a")} subLabel="civil dusk" />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span>Daylight in window</span>
            <span className="font-mono tabular">{Math.round(lightPct)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-amber-400 transition-all"
              style={{ width: `${lightPct}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({
  label,
  value,
  sub,
  subLabel,
}: {
  label: string;
  value: string;
  sub: string;
  subLabel: string;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="font-mono text-2xl tabular">{value}</div>
      <div className="text-xs text-muted-foreground">
        <span className="font-mono tabular">{sub}</span> {subLabel}
      </div>
    </div>
  );
}
