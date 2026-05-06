"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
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

export function CurrentChart({ bundle }: { bundle: ConditionsBundle }) {
  if (
    bundle.currents.status.status !== "ok" ||
    bundle.currents.points.length === 0
  ) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Current</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {bundle.currents.status.status === "unavailable"
            ? "No current predictions for this station."
            : "No current data."}
        </CardContent>
      </Card>
    );
  }
  const data = bundle.currents.points.map((p) => ({
    t: new Date(p.t).getTime(),
    v: p.v,
    label: p.type,
  }));
  const wsMs = new Date(bundle.windowStart).getTime();
  const weMs = new Date(bundle.windowEnd).getTime();
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Current (kt)</CardTitle>
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          flood +, ebb −
        </span>
      </CardHeader>
      <CardContent className="h-56">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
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
            <ReferenceLine y={0} stroke="hsl(var(--border))" />
            <ReferenceArea
              x1={wsMs}
              x2={weMs}
              fill="hsl(var(--primary))"
              fillOpacity={0.08}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 12,
                fontSize: 12,
              }}
              labelFormatter={(v) => format(new Date(v as number), "EEE h:mm a")}
              formatter={(v, _name, item) => [
                `${Number(v).toFixed(2)} kt`,
                ((item as { payload?: { label?: string } })?.payload?.label as string) ?? "Speed",
              ]}
            />
            <Bar
              dataKey="v"
              fill="hsl(var(--primary))"
              radius={[4, 4, 4, 4]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
