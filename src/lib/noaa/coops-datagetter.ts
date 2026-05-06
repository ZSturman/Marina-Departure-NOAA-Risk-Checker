import type {
  CurrentPoint,
  TidePoint,
  WaterLevelPoint,
} from "@/lib/types";
import { format } from "date-fns";

const DG_BASE = "https://api.tidesandcurrents.noaa.gov/api/prod/datagetter";
const APPLICATION = "marina-risk-checker";

function ymdhm(d: Date): string {
  // CO-OPS expects "yyyyMMdd HH:mm" (URL-encoded space).
  return format(d, "yyyyMMdd HH:mm");
}

interface BaseParams {
  station: string;
  begin: Date;
  end: Date;
}

async function fetchDG(
  params: Record<string, string>,
): Promise<Record<string, unknown>> {
  const url = new URL(DG_BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    next: { revalidate: 5 * 60 },
  });
  if (!res.ok) throw new Error(`CO-OPS data getter ${res.status}`);
  const data = (await res.json()) as Record<string, unknown>;
  if ("error" in data) {
    throw new Error(
      `CO-OPS error: ${(data.error as { message?: string }).message ?? "unknown"}`,
    );
  }
  return data;
}

/**
 * Tide predictions (high/low events). Use interval=hilo to keep payload small;
 * we'll synthesize a denser curve client-side via interpolation if needed,
 * but this returns the events plus 6-minute resolution when interval omitted.
 */
export async function getTidePredictions({
  station,
  begin,
  end,
  hiloOnly = false,
}: BaseParams & { hiloOnly?: boolean }): Promise<TidePoint[]> {
  const data = await fetchDG({
    product: "predictions",
    application: APPLICATION,
    begin_date: ymdhm(begin),
    end_date: ymdhm(end),
    datum: "MLLW",
    station,
    time_zone: "lst_ldt",
    units: "english",
    format: "json",
    ...(hiloOnly ? { interval: "hilo" } : { interval: "h" }),
  });
  const raw = (data.predictions ?? []) as Array<{
    t: string;
    v: string;
    type?: "H" | "L";
  }>;
  return raw.map((p) => ({ t: p.t, v: parseFloat(p.v), type: p.type }));
}

export async function getCurrentPredictions({
  station,
  begin,
  end,
  bin,
}: BaseParams & { bin?: number }): Promise<CurrentPoint[]> {
  const data = await fetchDG({
    product: "currents_predictions",
    application: APPLICATION,
    begin_date: ymdhm(begin),
    end_date: ymdhm(end),
    station,
    time_zone: "lst_ldt",
    units: "english",
    format: "json",
    interval: "MAX_SLACK",
    ...(bin !== undefined ? { bin: String(bin) } : {}),
  });
  const cp = (data.current_predictions ?? data.currents_predictions ?? {}) as {
    cp?: Array<{
      Time: string;
      Velocity_Major?: string;
      Direction?: string;
      Type?: string;
    }>;
  };
  return (cp.cp ?? []).map((p) => {
    const speed = parseFloat(p.Velocity_Major ?? "0");
    const dir = p.Direction ? parseFloat(p.Direction) : undefined;
    const tag = p.Type?.toLowerCase();
    let type: CurrentPoint["type"] | undefined;
    if (tag === "slack") type = "slack";
    else if (tag === "flood") type = "max_flood";
    else if (tag === "ebb") type = "max_ebb";
    return { t: p.Time, v: speed, dir, type };
  });
}

export async function getWaterLevels({
  station,
  begin,
  end,
}: BaseParams): Promise<WaterLevelPoint[]> {
  const data = await fetchDG({
    product: "water_level",
    application: APPLICATION,
    begin_date: ymdhm(begin),
    end_date: ymdhm(end),
    datum: "MLLW",
    station,
    time_zone: "lst_ldt",
    units: "english",
    format: "json",
  });
  const raw = (data.data ?? []) as Array<{ t: string; v: string; s?: string }>;
  return raw
    .map((p) => ({
      t: p.t,
      v: parseFloat(p.v),
      s: p.s ? parseFloat(p.s) : undefined,
    }))
    .filter((p) => Number.isFinite(p.v));
}
