"use client";

import * as React from "react";
import * as Accordion from "@radix-ui/react-accordion";
import { format } from "date-fns";
import type { NwsAlert, SourceStatus } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function severityVariant(s: NwsAlert["severity"]): "low" | "med" | "high" {
  if (s === "Extreme" || s === "Severe") return "high";
  if (s === "Moderate") return "med";
  return "low";
}

export function AlertsPanel({
  alerts,
}: {
  alerts: { items: NwsAlert[]; status: SourceStatus };
}) {
  if (alerts.status.status !== "ok") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Active alerts</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          NWS alerts unavailable.
        </CardContent>
      </Card>
    );
  }
  if (alerts.items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Active alerts</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          No active NWS alerts for this location.
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Active alerts ({alerts.items.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion.Root type="multiple" className="space-y-2">
          {alerts.items.map((a) => (
            <Accordion.Item
              key={a.id}
              value={a.id}
              className="overflow-hidden rounded-xl border border-border bg-background/40"
            >
              <Accordion.Header>
                <Accordion.Trigger
                  className={cn(
                    "flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition hover:bg-accent/40",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Badge variant={severityVariant(a.severity)}>
                      {a.severity}
                    </Badge>
                    <span className="truncate font-medium">{a.event}</span>
                  </div>
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    until {format(new Date(a.expires), "EEE h:mm a")}
                  </span>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="space-y-2 border-t border-border bg-muted/30 px-4 py-3 text-sm overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
                {a.headline && <p className="font-medium">{a.headline}</p>}
                {a.areaDesc && (
                  <p className="text-xs text-muted-foreground">{a.areaDesc}</p>
                )}
                {a.description && (
                  <p className="whitespace-pre-line text-sm/relaxed">
                    {a.description}
                  </p>
                )}
                {a.instruction && (
                  <p className="rounded-md border border-border bg-background/60 p-3 text-sm">
                    <span className="font-semibold">Instruction:</span>{" "}
                    {a.instruction}
                  </p>
                )}
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </CardContent>
    </Card>
  );
}
