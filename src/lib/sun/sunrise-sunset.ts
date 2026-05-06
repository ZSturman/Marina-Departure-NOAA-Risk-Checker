import type { SunInfo } from "@/lib/types";

const BASE = "https://api.sunrise-sunset.org/json";

interface RawResp {
  status: string;
  results: {
    sunrise: string;
    sunset: string;
    civil_twilight_begin: string;
    civil_twilight_end: string;
  };
}

export async function getSunInfo({
  lat,
  lng,
  date,
}: {
  lat: number;
  lng: number;
  date: Date;
}): Promise<SunInfo | null> {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const url = `${BASE}?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}&date=${yyyy}-${mm}-${dd}&formatted=0`;
  const res = await fetch(url, { next: { revalidate: 60 * 60 * 6 } });
  if (!res.ok) return null;
  const json = (await res.json()) as RawResp;
  if (json.status !== "OK") return null;
  return {
    sunrise: json.results.sunrise,
    sunset: json.results.sunset,
    civilTwilightBegin: json.results.civil_twilight_begin,
    civilTwilightEnd: json.results.civil_twilight_end,
  };
}
