/**
 * Unit conversion + formatting helpers.
 * The app uses English (imperial) units everywhere internally because that's
 * what NOAA CO-OPS returns when we request `units=english` and what NWS
 * returns by default. We expose a `Units` toggle for display.
 */

export type UnitSystem = "imperial" | "metric";

const KT_PER_MPH = 0.868976;
const M_PER_FT = 0.3048;

export function knots(mph: number): number {
  return mph * KT_PER_MPH;
}

export function formatWind(speedMph: number, units: UnitSystem): string {
  if (!Number.isFinite(speedMph)) return "—";
  if (units === "imperial") return `${Math.round(knots(speedMph))} kt`;
  return `${(speedMph * 0.44704).toFixed(1)} m/s`;
}

export function formatSpeedKt(speedKt: number, units: UnitSystem): string {
  if (!Number.isFinite(speedKt)) return "—";
  if (units === "imperial") return `${speedKt.toFixed(1)} kt`;
  return `${(speedKt * 0.514444).toFixed(2)} m/s`;
}

export function formatHeight(ft: number, units: UnitSystem): string {
  if (!Number.isFinite(ft)) return "—";
  if (units === "imperial") return `${ft.toFixed(1)} ft`;
  return `${(ft * M_PER_FT).toFixed(2)} m`;
}

export function formatTemp(f: number, units: UnitSystem): string {
  if (!Number.isFinite(f)) return "—";
  if (units === "imperial") return `${Math.round(f)}°F`;
  return `${Math.round(((f - 32) * 5) / 9)}°C`;
}

const COMPASS = [
  "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW",
];

export function compassFromDeg(deg: number): string {
  if (!Number.isFinite(deg)) return "—";
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return COMPASS[idx];
}

export function formatPercent(p: number): string {
  if (!Number.isFinite(p)) return "—";
  return `${Math.round(p)}%`;
}
