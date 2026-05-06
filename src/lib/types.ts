/**
 * Shared types for stations, conditions, and risk.
 * Internal canonical units: knots for wind/current speed; feet for water height/tide.
 */

export type StationProduct =
  | "tide_predictions"
  | "currents_predictions"
  | "water_levels"
  | "wind"
  | "air_temperature"
  | "currents";

export interface Station {
  id: string;
  name: string;
  lat: number;
  lng: number;
  state?: string;
  timezone?: string;
  products: StationProduct[];
  /** "subordinate" / "harmonic" for tides; "weak_and_variable" / "rotary" for currents (CO-OPS terminology) */
  type?: string;
  /** For current stations, the bin associated with the prediction */
  bin?: number;
}

export interface TidePoint {
  /** ISO-8601 in station local time */
  t: string;
  /** Predicted height in feet (MLLW). */
  v: number;
  /** Tide event type when applicable */
  type?: "H" | "L";
}

export interface CurrentPoint {
  t: string;
  /** Speed in knots, signed with ebb negative when bearings provided. */
  v: number;
  /** Direction in degrees true. */
  dir?: number;
  /** Slack/flood/ebb tag from CO-OPS when present */
  type?: "slack" | "flood" | "ebb" | "max_flood" | "max_ebb" | "max" | "min";
}

export interface WaterLevelPoint {
  t: string;
  /** Observed height in feet (MLLW). */
  v: number;
  /** Sigma — quality indicator. */
  s?: number;
}

export interface HourlyForecastPoint {
  /** ISO-8601 UTC start of the hour */
  t: string;
  /** Wind speed mph (sustained). */
  windMph: number;
  /** Gust mph if available. */
  gustMph?: number;
  /** Wind direction in degrees true. */
  windDir: number;
  /** Probability of precipitation 0–100 */
  pop?: number;
  /** Sky cover 0–100 */
  cloudPct?: number;
  /** Short forecast string */
  shortForecast?: string;
  /** Air temp °F */
  tempF?: number;
}

export interface NwsAlert {
  id: string;
  event: string;
  severity: "Extreme" | "Severe" | "Moderate" | "Minor" | "Unknown";
  urgency?: string;
  certainty?: string;
  headline?: string;
  description?: string;
  instruction?: string;
  effective: string;
  expires: string;
  areaDesc?: string;
}

export interface SunInfo {
  sunrise: string;
  sunset: string;
  civilTwilightBegin: string;
  civilTwilightEnd: string;
}

export type SourceStatus =
  | { status: "ok" }
  | { status: "unavailable"; reason: string };

export interface ConditionsBundle {
  station: Station;
  windowStart: string;
  windowEnd: string;
  tides: { points: TidePoint[]; status: SourceStatus };
  currents: { points: CurrentPoint[]; status: SourceStatus };
  waterLevels: { points: WaterLevelPoint[]; status: SourceStatus };
  forecast: { points: HourlyForecastPoint[]; status: SourceStatus };
  alerts: { items: NwsAlert[]; status: SourceStatus };
  sun: { info: SunInfo | null; status: SourceStatus };
}

export type RiskLevel = "low" | "medium" | "high";

export interface RiskFactor {
  key: string;
  label: string;
  /** Score 0–100 (0 best). */
  score: number;
  level: RiskLevel;
  reason: string;
  /** Free-form structured evidence for tooltips. */
  evidence?: Record<string, unknown>;
  /** Whether this factor uses an estimated/proxy signal. */
  estimated?: boolean;
}

export interface RiskReport {
  overall: RiskLevel;
  /** Aggregated 0–100 score. */
  score: number;
  factors: RiskFactor[];
  topReasons: string[];
  advice: string[];
}
