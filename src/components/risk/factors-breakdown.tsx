"use client";

import * as Accordion from "@radix-ui/react-accordion";
import type { RiskReport, RiskFactor } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function FactorsBreakdown({ report }: { report: RiskReport }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Why this score</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion.Root type="multiple" className="space-y-2">
          {report.factors.map((f) => (
            <FactorRow key={f.key} f={f} />
          ))}
        </Accordion.Root>
      </CardContent>
    </Card>
  );
}

function FactorRow({ f }: { f: RiskFactor }) {
  const variant = f.level === "high" ? "high" : f.level === "medium" ? "med" : "low";
  return (
    <Accordion.Item
      value={f.key}
      className="overflow-hidden rounded-xl border border-border"
    >
      <Accordion.Header>
        <Accordion.Trigger className="group flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-accent/40">
          <Badge variant={variant} className="min-w-16 justify-center capitalize">
            {f.level}
          </Badge>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">{f.label}</span>
              {f.estimated && (
                <span className="rounded-full border border-border bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                  est.
                </span>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">{f.reason}</p>
          </div>
          <div className="hidden w-32 sm:block">
            <ScoreBar score={f.score} level={f.level} />
          </div>
          <svg
            className="h-4 w-4 text-muted-foreground transition group-data-[state=open]:rotate-180"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Content className="border-t border-border bg-muted/30 px-4 py-3 text-sm overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
        <div className="mb-2 sm:hidden">
          <ScoreBar score={f.score} level={f.level} />
        </div>
        <p className="text-sm/relaxed">{f.reason}</p>
        {f.evidence && (
          <pre className="mt-2 overflow-x-auto rounded-md bg-background/60 p-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
{JSON.stringify(f.evidence, null, 2)}
          </pre>
        )}
      </Accordion.Content>
    </Accordion.Item>
  );
}

function ScoreBar({ score, level }: { score: number; level: RiskFactor["level"] }) {
  const colorClass =
    level === "high"
      ? "bg-risk-high"
      : level === "medium"
        ? "bg-risk-med"
        : "bg-risk-low";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full transition-all", colorClass)}
          style={{ width: `${Math.min(100, score)}%` }}
        />
      </div>
      <span className="font-mono text-[11px] tabular text-muted-foreground">
        {Math.round(score)}
      </span>
    </div>
  );
}
