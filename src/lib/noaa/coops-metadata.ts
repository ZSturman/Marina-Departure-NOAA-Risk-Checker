import type { Station, StationProduct } from "@/lib/types";

const MD_BASE = "https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi";

interface RawStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  state?: string;
  timezone?: string;
  type?: string;
  reference_id?: string;
}

async function fetchProduct(
  product: string,
): Promise<{ stations: RawStation[] }> {
  const res = await fetch(`${MD_BASE}/stations.json?type=${product}`, {
    headers: { Accept: "application/json" },
    // Station list payloads exceed Next's 2MB fetch-cache limit; we cache
    // in-memory at the API-route level instead.
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`CO-OPS metadata ${product} ${res.status}`);
  return res.json();
}

/**
 * Fetch the unified station list. CO-OPS returns separate lists per product;
 * we union them and tag each station with the products it supports.
 */
export async function fetchStations(): Promise<Station[]> {
  const productMap: Record<string, StationProduct> = {
    tidepredictions: "tide_predictions",
    currentpredictions: "currents_predictions",
    waterlevels: "water_levels",
  };
  const results = await Promise.all(
    Object.keys(productMap).map((p) =>
      fetchProduct(p).catch(() => ({ stations: [] as RawStation[] })),
    ),
  );

  const map = new Map<string, Station>();
  for (let i = 0; i < results.length; i++) {
    const tag = productMap[Object.keys(productMap)[i]];
    for (const s of results[i].stations ?? []) {
      const existing = map.get(s.id);
      if (existing) {
        if (!existing.products.includes(tag)) existing.products.push(tag);
      } else {
        map.set(s.id, {
          id: s.id,
          name: s.name,
          lat: s.lat,
          lng: s.lng,
          state: s.state,
          timezone: s.timezone,
          type: s.type,
          products: [tag],
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchStation(id: string): Promise<Station | null> {
  const res = await fetch(`${MD_BASE}/stations/${id}.json?expand=details`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { stations?: RawStation[] };
  const s = data.stations?.[0];
  if (!s) return null;
  return {
    id: s.id,
    name: s.name,
    lat: s.lat,
    lng: s.lng,
    state: s.state,
    timezone: s.timezone,
    type: s.type,
    products: [],
  };
}
