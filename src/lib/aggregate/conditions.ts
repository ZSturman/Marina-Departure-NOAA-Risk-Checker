import type { ConditionsBundle, SourceStatus, Station } from "@/lib/types";
import {
  getCurrentPredictions,
  getTidePredictions,
  getWaterLevels,
} from "@/lib/noaa/coops-datagetter";
import {
  getActiveAlerts,
  getHourlyForecast,
  getPoint,
} from "@/lib/nws/client";
import { getSunInfo } from "@/lib/sun/sunrise-sunset";

function ok(): SourceStatus {
  return { status: "ok" };
}
function unavailable(reason: string): SourceStatus {
  return { status: "unavailable", reason };
}

async function safe<T>(
  fn: () => Promise<T>,
): Promise<{ value: T | null; status: SourceStatus }> {
  try {
    const value = await fn();
    return { value, status: ok() };
  } catch (e) {
    const reason = e instanceof Error ? e.message : "unknown error";
    return { value: null, status: unavailable(reason) };
  }
}

/**
 * Build a complete `ConditionsBundle` for the given station + window.
 * Each source is fetched independently and may be marked `unavailable`.
 */
export async function getDepartureConditions({
  station,
  windowStart,
  windowEnd,
}: {
  station: Station;
  windowStart: Date;
  windowEnd: Date;
}): Promise<ConditionsBundle> {
  // Pad NOAA fetches a bit so charts have context flanking the window.
  const padMs = 2 * 60 * 60 * 1000;
  const begin = new Date(windowStart.getTime() - padMs);
  const end = new Date(windowEnd.getTime() + padMs);

  const [
    tideRes,
    currentRes,
    waterRes,
    pointRes,
    alertsRes,
    sunRes,
  ] = await Promise.all([
    safe(() =>
      station.products.includes("tide_predictions")
        ? getTidePredictions({ station: station.id, begin, end })
        : Promise.reject(new Error("station has no tide predictions")),
    ),
    safe(() =>
      station.products.includes("currents_predictions")
        ? getCurrentPredictions({ station: station.id, begin, end })
        : Promise.reject(new Error("station has no current predictions")),
    ),
    safe(() =>
      station.products.includes("water_levels")
        ? getWaterLevels({
            station: station.id,
            begin: new Date(Date.now() - 24 * 60 * 60 * 1000),
            end: new Date(),
          })
        : Promise.reject(new Error("station has no water level data")),
    ),
    safe(() => getPoint(station.lat, station.lng)),
    safe(() => getActiveAlerts({ lat: station.lat, lng: station.lng })),
    safe(() =>
      getSunInfo({ lat: station.lat, lng: station.lng, date: windowStart }),
    ),
  ]);

  // Forecast depends on point lookup
  let forecastPoints: ConditionsBundle["forecast"];
  if (pointRes.value) {
    const fr = await safe(() => getHourlyForecast(pointRes.value!.forecastHourly));
    forecastPoints = {
      points: fr.value ?? [],
      status: fr.status,
    };
  } else {
    forecastPoints = {
      points: [],
      status: unavailable(
        pointRes.status.status === "unavailable"
          ? `NWS point: ${pointRes.status.reason}`
          : "no NWS point",
      ),
    };
  }

  return {
    station,
    windowStart: windowStart.toISOString(),
    windowEnd: windowEnd.toISOString(),
    tides: { points: tideRes.value ?? [], status: tideRes.status },
    currents: { points: currentRes.value ?? [], status: currentRes.status },
    waterLevels: { points: waterRes.value ?? [], status: waterRes.status },
    forecast: forecastPoints,
    alerts: { items: alertsRes.value ?? [], status: alertsRes.status },
    sun: { info: sunRes.value ?? null, status: sunRes.status },
  };
}
