"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import type { Station } from "@/lib/types";
import { cn } from "@/lib/utils";

type NearbyStation = Station & { distance_km: number };
type GeoStatus = "idle" | "loading" | "error";

export function StationCommand({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [stations, setStations] = React.useState<Station[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [favorites, setFavorites] = React.useState<Station[]>([]);
  const [geoStatus, setGeoStatus] = React.useState<GeoStatus>("idle");
  const [nearbyStations, setNearbyStations] = React.useState<NearbyStation[]>([]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("marina-risk:favorites");
      if (raw) setFavorites(JSON.parse(raw));
    } catch {}
  }, [open]);

  // Reset geo state when dialog closes
  React.useEffect(() => {
    if (!open) {
      setGeoStatus("idle");
      setNearbyStations([]);
      setQuery("");
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/stations?q=${encodeURIComponent(query)}&limit=40`,
          { signal: ctrl.signal },
        );
        const json = await res.json();
        setStations(json.stations ?? []);
      } catch {
        /* ignored */
      } finally {
        setLoading(false);
      }
    }, 120);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [query, open]);

  const choose = (s: Station) => {
    onOpenChange(false);
    router.push(`/station/${s.id}`);
  };

  const handleNearMe = () => {
    if (!navigator.geolocation) {
      setGeoStatus("error");
      return;
    }
    setGeoStatus("loading");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude: lat, longitude: lng } = pos.coords;
          const res = await fetch(`/api/stations?lat=${lat}&lng=${lng}&limit=20`);
          const json = await res.json();
          const results: NearbyStation[] = json.stations ?? [];
          if (results.length > 0 && results[0].distance_km < 50) {
            onOpenChange(false);
            router.push(`/station/${results[0].id}`);
          } else {
            setNearbyStations(results);
            setGeoStatus("idle");
          }
        } catch {
          setGeoStatus("error");
        }
      },
      () => setGeoStatus("error"),
      { timeout: 8000 },
    );
  };

  const showNearMe = !query;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-[15%] z-50 w-[92vw] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          )}
        >
          <Dialog.Title className="sr-only">Search stations</Dialog.Title>
          <Command shouldFilter={false} className="flex flex-col">
            <div className="flex items-center border-b border-border px-3">
              <svg
                className="h-4 w-4 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder="Search by name, state, or NOAA station ID…"
                className="flex h-12 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
                autoFocus
              />
              {loading && (
                <span className="text-xs text-muted-foreground">Loading…</span>
              )}
            </div>

            {/* Near Me button */}
            {showNearMe && (
              <div className="border-b border-border px-3 py-2">
                <button
                  onClick={handleNearMe}
                  disabled={geoStatus === "loading"}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-accent disabled:opacity-50"
                >
                  {geoStatus === "loading" ? (
                    <svg className="h-4 w-4 animate-spin text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0" strokeDasharray="56.5" strokeDashoffset="28" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                      <circle cx="12" cy="12" r="8" strokeOpacity="0.3" />
                    </svg>
                  )}
                  <span className={geoStatus === "error" ? "text-destructive" : ""}>
                    {geoStatus === "loading"
                      ? "Locating…"
                      : geoStatus === "error"
                      ? "Location unavailable — check browser permissions"
                      : "Use my location"}
                  </span>
                </button>
              </div>
            )}

            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
              <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
                No stations match.
              </Command.Empty>
              {favorites.length > 0 && !query && nearbyStations.length === 0 && (
                <Command.Group
                  heading="Favorites"
                  className="text-xs text-muted-foreground"
                >
                  {favorites.map((s) => (
                    <ResultItem key={`fav-${s.id}`} s={s} onSelect={choose} />
                  ))}
                </Command.Group>
              )}
              {nearbyStations.length > 0 && !query && (
                <Command.Group
                  heading="Near you"
                  className="text-xs text-muted-foreground"
                >
                  {nearbyStations.map((s) => (
                    <ResultItem key={`near-${s.id}`} s={s} onSelect={choose} distanceKm={s.distance_km} />
                  ))}
                </Command.Group>
              )}
              <Command.Group
                heading={query ? "Results" : "Coastal stations"}
                className="text-xs text-muted-foreground"
              >
                {stations.map((s) => (
                  <ResultItem key={s.id} s={s} onSelect={choose} />
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ResultItem({
  s,
  onSelect,
  distanceKm,
}: {
  s: Station;
  onSelect: (s: Station) => void;
  distanceKm?: number;
}) {
  return (
    <Command.Item
      value={`${s.name} ${s.id} ${s.state ?? ""}`}
      onSelect={() => onSelect(s)}
      className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
    >
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{s.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {s.state ? `${s.state} · ` : ""}#{s.id}
          {s.products.length
            ? ` · ${s.products.length} product${s.products.length > 1 ? "s" : ""}`
            : ""}
        </span>
      </div>
      {distanceKm !== undefined ? (
        <span className="shrink-0 text-xs text-muted-foreground">{distanceKm} km</span>
      ) : (
        <span className="text-xs text-muted-foreground">↵</span>
      )}
    </Command.Item>
  );
}


