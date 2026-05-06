import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchStation, fetchStations } from "@/lib/noaa/coops-metadata";
import { getDepartureConditions } from "@/lib/aggregate/conditions";
import { scoreConditions } from "@/lib/risk/engine";
import { FEATURED_STATIONS } from "@/data/featured-stations";

const QuerySchema = z.object({
  station: z.string().min(2),
  start: z.string().datetime(),
  end: z.string().datetime(),
});

let stationCache: Awaited<ReturnType<typeof fetchStations>> | null = null;
let stationCacheTs = 0;
const CACHE_MS = 60 * 60 * 1000;

async function lookupStation(id: string) {
  const featured = FEATURED_STATIONS.find((s) => s.id === id);
  if (featured) return featured;
  if (!stationCache || Date.now() - stationCacheTs > CACHE_MS) {
    try {
      stationCache = await fetchStations();
      stationCacheTs = Date.now();
    } catch {
      stationCache = stationCache ?? [];
    }
  }
  const hit = stationCache.find((s) => s.id === id);
  if (hit) return hit;
  // Last resort: fetch single station record (no products list).
  const s = await fetchStation(id);
  return s;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    station: searchParams.get("station"),
    start: searchParams.get("start"),
    end: searchParams.get("end"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_query", details: parsed.error.issues },
      { status: 400 },
    );
  }

  const station = await lookupStation(parsed.data.station);
  if (!station) {
    return NextResponse.json({ error: "station_not_found" }, { status: 404 });
  }

  const windowStart = new Date(parsed.data.start);
  const windowEnd = new Date(parsed.data.end);

  const conditions = await getDepartureConditions({
    station,
    windowStart,
    windowEnd,
  });
  const risk = scoreConditions(conditions);

  return NextResponse.json(
    { conditions, risk },
    {
      headers: {
        "Cache-Control":
          "public, s-maxage=300, stale-while-revalidate=900",
      },
    },
  );
}
