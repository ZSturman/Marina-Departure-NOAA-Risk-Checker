"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTheme } from "next-themes";
import { FEATURED_STATIONS } from "@/data/featured-stations";
import { Card } from "@/components/ui/card";

const StationMap = dynamic(
  () => import("@/components/map/station-map").then((m) => m.StationMap),
  { ssr: false, loading: () => <div className="h-[440px] w-full animate-pulse rounded-2xl bg-muted/40" /> },
);

const DISMISS_KEY = "marina-risk:hero-dismissed";

export default function HomePage() {
  const { resolvedTheme } = useTheme();
  const [dismissed, setDismissed] = React.useState(true); // start hidden to avoid flash

  React.useEffect(() => {
    setDismissed(localStorage.getItem(DISMISS_KEY) === "true");
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "true");
    setDismissed(true);
  };

  return (
    <div className="container space-y-10 py-10">
      {!dismissed && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border/50 bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground">
          <p className="min-w-0">
            Pick a station, choose a departure window, and get a{" "}
            <span className="font-medium text-risk-low">low</span> /{" "}
            <span className="font-medium text-risk-med">medium</span> /{" "}
            <span className="font-medium text-risk-high">high</span>{" "}
            risk score combining tides, currents, wind, and active marine alerts.
          </p>
          <button
            onClick={dismiss}
            aria-label="Dismiss"
            className="shrink-0 rounded-md p-1 opacity-60 hover:bg-accent hover:opacity-100"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-semibold">Coastal stations</h2>
            <p className="text-sm text-muted-foreground">Tap a marker or use the search to begin.</p>
          </div>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            Press <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd> anywhere
          </span>
        </div>
        <StationMap theme={resolvedTheme === "light" ? "light" : "dark"} />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Featured marinas &amp; harbors</h2>
        <p className="text-sm text-muted-foreground">
          24 curated picks &mdash; search{" "}
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>{" "}
          for 1,000+ NOAA CO-OPS stations nationwide.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_STATIONS.map((s) => (
            <Link key={s.id} href={`/station/${s.id}`} className="group">
              <Card className="flex h-full items-center justify-between gap-4 p-4 transition group-hover:border-primary/40 group-hover:shadow-md">
                <div className="min-w-0">
                  <div className="truncate font-medium">{s.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    #{s.id} · {s.lat.toFixed(2)}, {s.lng.toFixed(2)}
                  </div>
                </div>
                <span className="text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground">→</span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <footer className="border-t border-border/60 pt-6 text-xs text-muted-foreground">
        <p>
          Data sources: NOAA CO-OPS Tides &amp; Currents, NWS forecast &amp; alerts, sunrise-sunset.org.
          Map tiles © OpenStreetMap contributors, © CARTO. This is a portfolio prototype — never the
          sole input to a go/no-go decision.
        </p>
      </footer>
    </div>
  );
}
