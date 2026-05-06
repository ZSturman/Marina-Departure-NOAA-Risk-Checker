"use client";

import type { RiskReport } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AdviceCard({ report }: { report: RiskReport }) {
  if (report.advice.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Skipper&rsquo;s tips</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Conditions look benign — standard pre-departure checks apply.
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Skipper&rsquo;s tips</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {report.advice.map((a) => (
            <li key={a} className="flex items-start gap-2 text-sm/relaxed">
              <span className="mt-1.5 inline-block h-1.5 w-1.5 flex-none rounded-full bg-primary" />
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
