"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ConditionsBundle } from "@/lib/types";
import { knots } from "@/lib/format";

export function WindChart({ bundle }: { bundle: ConditionsBundle }) {
  if (bundle.forecast.points.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Wind forecast</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          NWS hourly forecast unavailable.
        </CardContent>
      </Card>
    );
  }
  const data = bundle.forecast.points.slice(0, 36).map((p) => ({
    t: new Date(p.t).getTime(),
    sus: knots(p.windMph),
    gust: p.gustMph ? knots(p.gustMph) : undefined,
  }));
  const wsMs = new Date(bundle.windowStart).getTime();
  const weMs = new Date(bundle.windowEnd).getTime();
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Wind (kt)</CardTitle>
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          NWS hourly
        </span>
      </CardHeader>
      <CardContent className="h-56">
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <defs>
              <linearGradient id="windFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--risk-med))" stopOpacity={0.35} />
                <stop offset="100%" stopColor="hsl(var(--risk-med))" stopOpacity={0.02} />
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
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} width={32} />
            <ReferenceArea x1={wsMs} x2={weMs} fill="hsl(var(--primary))" fillOpacity={0.08} />
            <ReferenceLine y={18} stroke="hsl(var(--risk-med))" strokeDasharray="4 4" label={{ value: "SCA", fill: "hsl(var(--risk-med))", fontSize: 10, position: "right" }} />
            <ReferenceLine y={34} stroke="hsl(var(--risk-high))" strokeDasharray="4 4" label={{ value: "Gale", fill: "hsl(var(--risk-high))", fontSize: 10, position: "right" }} />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 12,
                fontSize: 12,
              }}
              labelFormatter={(v) => format(new Date(v as number), "EEE h:mm a")}
              formatter={(v, n) => [`${Number(v).toFixed(0)} kt`, n === "sus" ? "Sustained" : "Gust"]}
            />
            <Area
              type="monotone"
              dataKey="sus"
              stroke="hsl(var(--risk-med))"
              fill="url(#windFill)"
              strokeWidth={2}
            />
            <Line
              type="monotone"
              dataKey="gust"
              stroke="hsl(var(--risk-high))"
              strokeWidth={2}
              dot={false}
              strokeDasharray="4 4"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
