"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import type { ConditionsBundle, RiskReport } from "@/lib/types";
import { cn } from "@/lib/utils";

const GRADS = {
  low: "gradient-low",
  medium: "gradient-med",
  high: "gradient-high",
} as const;

const HEADLINES = {
  low: "Looks like a good window to go.",
  medium: "Some caution warranted.",
  high: "Consider postponing.",
} as const;

export function RiskHero({
  report,
  bundle,
}: {
  report: RiskReport;
  bundle: ConditionsBundle;
}) {
  const start = new Date(bundle.windowStart);
  const end = new Date(bundle.windowEnd);
  const grad = GRADS[report.overall];
  return (
    <motion.section
      layout
      className={cn(
        "relative overflow-hidden rounded-3xl text-white",
        grad,
      )}
    >
      <div className="relative z-10 grid gap-6 p-8 sm:p-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-medium uppercase tracking-wider backdrop-blur">
            <span className={`h-1.5 w-1.5 rounded-full bg-white`} />
            {report.overall === "low"
              ? "Low risk"
              : report.overall === "medium"
              ? "Medium risk"
              : "High risk"}
          </p>
          <h2 className="text-balance text-3xl font-semibold leading-tight sm:text-4xl">
            {HEADLINES[report.overall]}
          </h2>
          <p className="mt-2 max-w-xl text-sm/relaxed text-white/85">
            Window {format(start, "EEE MMM d, h:mm a")} – {format(end, "h:mm a")} (
            {Math.round((end.getTime() - start.getTime()) / 3_600_000)}h).
          </p>
          {report.topReasons.length > 0 && (
            <ul className="mt-5 space-y-1.5">
              {report.topReasons.map((r) => (
                <li
                  key={r}
                  className="flex items-start gap-2 text-sm text-white/90"
                >
                  <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-white/80" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col items-end justify-between gap-4 md:items-end">
          <ScoreGauge score={report.score} />
        </div>
      </div>
    </motion.section>
  );
}

function ScoreGauge({ score }: { score: number }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => { setMounted(true); }, []);

  const pct = Math.max(0, Math.min(100, score));
  const r = 60;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="14"
        />
        {mounted && (
          <motion.circle
            cx="80"
            cy="80"
            r={r}
            fill="none"
            stroke="white"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c - dash }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          />
        )}
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="font-mono text-4xl font-semibold tabular">
          {Math.round(score)}
        </span>
        <span className="text-[10px] uppercase tracking-widest text-white/80">
          risk score
        </span>
      </div>
    </div>
  );
}
