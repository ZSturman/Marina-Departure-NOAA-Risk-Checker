"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ConditionsBundle } from "@/lib/types";

export function TideChart({ bundle }: { bundle: ConditionsBundle }) {
  if (bundle.tides.status.status !== "ok" || bundle.tides.points.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Tide</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {bundle.tides.status.status === "unavailable"
            ? `Unavailable: ${bundle.tides.status.reason}`
            : "No tide data."}
        </CardContent>
      </Card>
    );
  }
  const data = bundle.tides.points.map((p) => ({
    t: new Date(p.t).getTime(),
    v: p.v,
    type: p.type,
  }));
  const events = data.filter((d) => d.type === "H" || d.type === "L");
  const wsMs = new Date(bundle.windowStart).getTime();
  const weMs = new Date(bundle.windowEnd).getTime();

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Tide (MLLW, ft)</CardTitle>
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          NOAA CO-OPS predictions
        </span>
      </CardHeader>
      <CardContent className="h-56">
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <defs>
              <linearGradient id="tideFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 6" />
            <XAxis
              dataKey="t"
              type="number"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(v) => format(new Date(v), "ha")}
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              width={32}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 12,
                fontSize: 12,
              }}
              labelFormatter={(v) => format(new Date(v as number), "EEE h:mm a")}
              formatter={(v) => [`${Number(v).toFixed(2)} ft`, "Height"]}
            />
            <ReferenceArea
              x1={wsMs}
              x2={weMs}
              fill="hsl(var(--primary))"
              fillOpacity={0.08}
              stroke="hsl(var(--primary))"
              strokeOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="v"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#tideFill)"
            />
            {events.map((e) => (
              <ReferenceDot
                key={`${e.t}-${e.type}`}
                x={e.t}
                y={e.v}
                r={4}
                fill={e.type === "H" ? "hsl(var(--risk-low))" : "hsl(var(--risk-med))"}
                stroke="hsl(var(--background))"
                strokeWidth={2}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
