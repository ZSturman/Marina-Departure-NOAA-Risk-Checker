"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useQueryStates, parseAsString } from "nuqs";
import { motion, AnimatePresence } from "framer-motion";
import type { ConditionsBundle, RiskReport, Station } from "@/lib/types";
import { RiskHero } from "@/components/risk/risk-hero";
import { DepartureWindowPicker } from "@/components/window/departure-window-picker";
import { HourlyStrip } from "@/components/cards/hourly-strip";
import { TideChart } from "@/components/charts/tide-chart";
import { CurrentChart } from "@/components/charts/current-chart";
import { WindChart } from "@/components/charts/wind-chart";
import { AlertsPanel } from "@/components/cards/alerts-panel";
import { SunCard } from "@/components/cards/sun-card";
import { FactorsBreakdown } from "@/components/risk/factors-breakdown";
import { AdviceCard } from "@/components/risk/advice-card";
import { Skeleton } from "@/components/ui/skeleton";

interface ApiResponse {
  conditions: ConditionsBundle;
  risk: RiskReport;
}

function defaultWindow(): { start: string; end: string } {
  const now = new Date();
  // Round to next hour
  now.setMinutes(0, 0, 0);
  const start = new Date(now.getTime() + 60 * 60 * 1000);
  const end = new Date(start.getTime() + 6 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function StationView({ initialStation }: { initialStation: Station }) {
  const def = React.useMemo(() => defaultWindow(), []);
  const [params, setParams] = useQueryStates({
    start: parseAsString.withDefault(def.start),
    end: parseAsString.withDefault(def.end),
  });

  const { data, isLoading, isError, error } = useQuery<ApiResponse>({
    queryKey: ["conditions", initialStation.id, params.start, params.end],
    queryFn: async () => {
      const res = await fetch(
        `/api/conditions?station=${initialStation.id}&start=${encodeURIComponent(params.start)}&end=${encodeURIComponent(params.end)}`,
      );
      if (!res.ok) throw new Error(`API ${res.status}`);
      return res.json();
    },
  });

  return (
    <div className="container space-y-6 py-6 sm:py-10">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            NOAA Station #{initialStation.id}
            {initialStation.state ? ` · ${initialStation.state}` : ""}
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">{initialStation.name}</h1>
          <p className="text-sm text-muted-foreground">
            {initialStation.lat.toFixed(4)}, {initialStation.lng.toFixed(4)}
          </p>
        </div>
        <FavoriteButton station={initialStation} />
      </header>

      <DepartureWindowPicker
        startISO={params.start}
        endISO={params.end}
        onChange={(start, end) => setParams({ start, end })}
        timezone={initialStation.timezone}
      />

      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid gap-4"
          >
            <Skeleton className="h-56 w-full rounded-3xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
            <div className="grid gap-4 lg:grid-cols-2">
              <Skeleton className="h-64 w-full rounded-2xl" />
              <Skeleton className="h-64 w-full rounded-2xl" />
            </div>
          </motion.div>
        ) : isError ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
            Failed to load conditions: {(error as Error)?.message ?? "unknown error"}
          </div>
        ) : data ? (
          <motion.div
            key="data"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="space-y-6"
          >
            <RiskHero report={data.risk} bundle={data.conditions} />
            <HourlyStrip bundle={data.conditions} />
            <div className="grid gap-4 lg:grid-cols-2">
              <WindChart bundle={data.conditions} />
              <TideChart bundle={data.conditions} />
              <CurrentChart bundle={data.conditions} />
              <SunCard bundle={data.conditions} />
            </div>
            <AlertsPanel alerts={data.conditions.alerts} />
            <FactorsBreakdown report={data.risk} />
            <AdviceCard report={data.risk} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function FavoriteButton({ station }: { station: Station }) {
  const [fav, setFav] = React.useState(false);
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem("marina-risk:favorites");
      if (raw) {
        const arr = JSON.parse(raw) as Station[];
        setFav(arr.some((s) => s.id === station.id));
      }
    } catch {}
  }, [station.id]);
  const toggle = () => {
    try {
      const raw = localStorage.getItem("marina-risk:favorites");
      const arr: Station[] = raw ? JSON.parse(raw) : [];
      const exists = arr.some((s) => s.id === station.id);
      const next = exists
        ? arr.filter((s) => s.id !== station.id)
        : [...arr, station];
      localStorage.setItem("marina-risk:favorites", JSON.stringify(next));
      setFav(!exists);
    } catch {}
  };
  return (
    <button
      onClick={toggle}
      className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium transition ${
        fav
          ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
          : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      <svg viewBox="0 0 24 24" fill={fav ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} className="h-4 w-4">
        <polygon points="12 2 15 8.5 22 9.3 17 14 18.5 21 12 17.7 5.5 21 7 14 2 9.3 9 8.5 12 2" />
      </svg>
      {fav ? "Saved" : "Save marina"}
    </button>
  );
}
