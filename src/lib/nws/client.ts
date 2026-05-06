import { env } from "@/lib/env";
import type { HourlyForecastPoint, NwsAlert } from "@/lib/types";

const NWS_BASE = "https://api.weather.gov";

function headers() {
  return {
    "User-Agent": env.NWS_USER_AGENT,
    Accept: "application/geo+json",
  };
}

interface PointInfo {
  gridId: string;
  gridX: number;
  gridY: number;
  forecastHourly: string;
  forecastZone: string;
  county: string;
  fireWeatherZone: string;
  /** Marine zone (only present for coastal points) */
  marineZone?: string;
  timeZone?: string;
}

export async function getPoint(lat: number, lng: number): Promise<PointInfo> {
  const lat4 = lat.toFixed(4);
  const lng4 = lng.toFixed(4);
  const res = await fetch(`${NWS_BASE}/points/${lat4},${lng4}`, {
    headers: headers(),
    next: { revalidate: 60 * 60 },
  });
  if (!res.ok) throw new Error(`NWS /points ${res.status}`);
  const json = (await res.json()) as {
    properties: {
      gridId: string;
      gridX: number;
      gridY: number;
      forecastHourly: string;
      forecastZone: string;
      county: string;
      fireWeatherZone: string;
      timeZone?: string;
      // Marine zone occasionally appears in relatedAreas but not standardized;
      // we'll attempt to derive from coastal forecast availability instead.
    };
  };
  return {
    gridId: json.properties.gridId,
    gridX: json.properties.gridX,
    gridY: json.properties.gridY,
    forecastHourly: json.properties.forecastHourly,
    forecastZone: json.properties.forecastZone,
    county: json.properties.county,
    fireWeatherZone: json.properties.fireWeatherZone,
    timeZone: json.properties.timeZone,
  };
}

function parseWindSpeed(s: string | number | undefined): number {
  if (typeof s === "number") return s;
  if (!s) return NaN;
  // NWS may return "10 mph" or "5 to 15 mph" — take peak.
  const matches = s.match(/(\d+(?:\.\d+)?)/g);
  if (!matches || matches.length === 0) return NaN;
  return Math.max(...matches.map(Number));
}

function parseDir(s: string | number | undefined): number {
  if (typeof s === "number") return s;
  if (!s) return NaN;
  // Already cardinal? Map to degrees.
  const map: Record<string, number> = {
    N: 0, NNE: 22.5, NE: 45, ENE: 67.5, E: 90, ESE: 112.5,
    SE: 135, SSE: 157.5, S: 180, SSW: 202.5, SW: 225, WSW: 247.5,
    W: 270, WNW: 292.5, NW: 315, NNW: 337.5,
  };
  if (typeof s === "string" && map[s.toUpperCase()] !== undefined) return map[s.toUpperCase()];
  const n = parseFloat(String(s));
  return Number.isFinite(n) ? n : NaN;
}

export async function getHourlyForecast(
  forecastHourlyUrl: string,
): Promise<HourlyForecastPoint[]> {
  const res = await fetch(forecastHourlyUrl, {
    headers: headers(),
    next: { revalidate: 15 * 60 },
  });
  if (!res.ok) throw new Error(`NWS hourly ${res.status}`);
  const json = (await res.json()) as {
    properties: {
      periods: Array<{
        startTime: string;
        temperature: number;
        temperatureUnit: string;
        windSpeed: string;
        windGust?: string | number;
        windDirection: string;
        probabilityOfPrecipitation?: { value: number | null };
        shortForecast?: string;
      }>;
    };
  };
  return json.properties.periods.map((p) => {
    const tempF =
      p.temperatureUnit === "F"
        ? p.temperature
        : (p.temperature * 9) / 5 + 32;
    return {
      t: p.startTime,
      windMph: parseWindSpeed(p.windSpeed),
      gustMph: p.windGust ? parseWindSpeed(p.windGust) : undefined,
      windDir: parseDir(p.windDirection),
      pop: p.probabilityOfPrecipitation?.value ?? undefined,
      shortForecast: p.shortForecast,
      tempF,
    } satisfies HourlyForecastPoint;
  });
}

export async function getActiveAlerts({
  lat,
  lng,
  zones = [],
}: {
  lat: number;
  lng: number;
  zones?: string[];
}): Promise<NwsAlert[]> {
  const url = new URL(`${NWS_BASE}/alerts/active`);
  url.searchParams.set("point", `${lat.toFixed(4)},${lng.toFixed(4)}`);
  const calls = [
    fetch(url.toString(), { headers: headers(), next: { revalidate: 60 } }),
    ...zones.map((z) =>
      fetch(`${NWS_BASE}/alerts/active/zone/${z}`, {
        headers: headers(),
        next: { revalidate: 60 },
      }),
    ),
  ];
  const results = await Promise.allSettled(calls);
  const items = new Map<string, NwsAlert>();
  for (const r of results) {
    if (r.status !== "fulfilled" || !r.value.ok) continue;
    const json = (await r.value.json()) as {
      features?: Array<{
        properties: {
          id: string;
          event: string;
          severity: NwsAlert["severity"];
          urgency?: string;
          certainty?: string;
          headline?: string;
          description?: string;
          instruction?: string;
          effective: string;
          expires: string;
          areaDesc?: string;
        };
      }>;
    };
    for (const f of json.features ?? []) {
      const p = f.properties;
      items.set(p.id, {
        id: p.id,
        event: p.event,
        severity: p.severity,
        urgency: p.urgency,
        certainty: p.certainty,
        headline: p.headline,
        description: p.description,
        instruction: p.instruction,
        effective: p.effective,
        expires: p.expires,
        areaDesc: p.areaDesc,
      });
    }
  }
  return Array.from(items.values());
}
