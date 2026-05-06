"use client";

import * as React from "react";
import * as Slider from "@radix-ui/react-slider";
import { format, addHours } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const PRESETS = [
  { label: "Next 3h", hours: 3 },
  { label: "Next 6h", hours: 6 },
  { label: "Next 12h", hours: 12 },
  { label: "Next 24h", hours: 24 },
];

export function DepartureWindowPicker({
  startISO,
  endISO,
  onChange,
  timezone,
}: {
  startISO: string;
  endISO: string;
  onChange: (startISO: string, endISO: string) => void;
  timezone?: string;
}) {
  const start = new Date(startISO);
  const end = new Date(endISO);
  const now = React.useMemo(() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    return d;
  }, []);
  const horizon = React.useMemo(() => addHours(now, 48), [now]);
  const totalHrs = (horizon.getTime() - now.getTime()) / 3_600_000;

  const startH = Math.max(0, (start.getTime() - now.getTime()) / 3_600_000);
  const endH = Math.min(totalHrs, (end.getTime() - now.getTime()) / 3_600_000);

  const update = (a: number, b: number) => {
    const s = new Date(now.getTime() + a * 3_600_000);
    const e = new Date(now.getTime() + b * 3_600_000);
    onChange(s.toISOString(), e.toISOString());
  };

  const setPreset = (h: number) => {
    const s = new Date(now.getTime() + 60 * 60 * 1000);
    const e = new Date(s.getTime() + h * 60 * 60 * 1000);
    onChange(s.toISOString(), e.toISOString());
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Departure window</CardTitle>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => {
              const active = Math.round(endH - startH) === p.hours;
              return (
                <button
                  key={p.label}
                  onClick={() => setPreset(p.hours)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs transition",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-baseline justify-between font-mono text-sm tabular">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Depart</div>
            <div className="text-base">{format(start, "EEE h:mm a")}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Return by</div>
            <div className="text-base">{format(end, "EEE h:mm a")}</div>
          </div>
        </div>
        <Slider.Root
          className="relative flex h-6 w-full touch-none select-none items-center"
          min={0}
          max={totalHrs}
          step={0.5}
          value={[startH, endH]}
          minStepsBetweenThumbs={2}
          onValueChange={([a, b]) => update(a, b)}
        >
          <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted">
            <Slider.Range className="absolute h-full bg-primary" />
          </Slider.Track>
          <Slider.Thumb
            aria-label="Departure"
            className="block h-5 w-5 rounded-full border-2 border-primary bg-background shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Slider.Thumb
            aria-label="Return"
            className="block h-5 w-5 rounded-full border-2 border-primary bg-background shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </Slider.Root>
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>Now</span>
          <span>+24h</span>
          <span>+48h</span>
        </div>
        {timezone && (
          <p className="text-[10px] text-muted-foreground">
            Times shown in your local zone. Station zone: {timezone}.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
