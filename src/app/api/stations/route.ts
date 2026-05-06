import { NextResponse } from "next/server";
import { fetchStations } from "@/lib/noaa/coops-metadata";
import { FEATURED_STATIONS } from "@/data/featured-stations";
import { haversineKm } from "@/lib/utils";

let cache: Awaited<ReturnType<typeof fetchStations>> | null = null;
let cacheTs = 0;
const TTL = 60 * 60 * 1000;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const limit = Math.min(50, parseInt(searchParams.get("limit") ?? "25", 10) || 25);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  if (!cache || Date.now() - cacheTs > TTL) {
    try {
      cache = await fetchStations();
      cacheTs = Date.now();
    } catch {
      cache = cache ?? FEATURED_STATIONS;
    }
  }
  const all = cache.length ? cache : FEATURED_STATIONS;

  // Geo-sort mode: lat+lng provided, return closest stations with distance
  if (latParam && lngParam) {
    const lat = parseFloat(latParam);
    const lng = parseFloat(lngParam);
    if (!isNaN(lat) && !isNaN(lng)) {
      const withDistance = all
        .map((s) => ({ ...s, distance_km: Math.round(haversineKm(lat, lng, s.lat, s.lng) * 10) / 10 }))
        .sort((a, b) => a.distance_km - b.distance_km);
      return NextResponse.json(
        { stations: withDistance.slice(0, limit), total: withDistance.length },
        { headers: { "Cache-Control": "public, s-maxage=3600" } },
      );
    }
  }

  const filtered = q
    ? all.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.id.includes(q) ||
          (s.state ?? "").toLowerCase().includes(q),
      )
    : all;
  return NextResponse.json(
    { stations: filtered.slice(0, limit), total: filtered.length },
    { headers: { "Cache-Control": "public, s-maxage=3600" } },
  );
}
