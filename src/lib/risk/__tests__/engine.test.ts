/**
 * Unit tests for src/lib/risk/engine.ts
 *
 * Strategy: build minimal ConditionsBundle fixtures and assert that
 * scoreConditions returns the expected overall level and factors.
 */

import { describe, it, expect } from "vitest";
import { scoreConditions } from "@/lib/risk/engine";
import type { ConditionsBundle, HourlyForecastPoint, NwsAlert } from "@/lib/types";

// ─── Fixture helpers ───────────────────────────────────────────────────────────

const WIN_START = "2026-05-06T15:00:00Z";
const WIN_END = "2026-05-06T21:00:00Z";

const BASE_STATION = {
  id: "test",
  name: "Test Station",
  lat: 42.0,
  lng: -71.0,
  products: [],
} as const;

const OK = { status: "ok" as const };
const UNAVAIL = (reason: string) => ({ status: "unavailable" as const, reason });

/** A calm forecast: 5 mph wind, no gusts, no precip. */
function calmForecast(hours = 8): HourlyForecastPoint[] {
  return Array.from({ length: hours }, (_, i) => {
    const d = new Date(WIN_START);
    d.setHours(d.getHours() + i);
    return {
      t: d.toISOString(),
      windMph: 5,
      windDir: 180,
      pop: 0,
      shortForecast: "Clear",
    };
  });
}

/** A gale-force forecast: 45 mph wind sustained. */
function galeForecast(hours = 6): HourlyForecastPoint[] {
  return Array.from({ length: hours }, (_, i) => {
    const d = new Date(WIN_START);
    d.setHours(d.getHours() + i);
    return {
      t: d.toISOString(),
      windMph: 45,
      gustMph: 55,
      windDir: 270,
      pop: 40,
      shortForecast: "Windy",
    };
  });
}

function makeTides(range = 4) {
  // Two points: low and high, simple ramp.
  return [
    { t: WIN_START, v: 0.5 },
    { t: WIN_END, v: 0.5 + range },
  ];
}

/** A warning-level alert overlapping the window. */
function makeAlert(severity: NwsAlert["severity"] = "Severe"): NwsAlert {
  return {
    id: "test-alert-1",
    event: "Gale Warning",
    severity,
    effective: WIN_START,
    expires: WIN_END,
    headline: "Gale Warning in effect.",
  };
}

/** Build a complete bundle with overridable slices. */
function bundle(overrides: Partial<ConditionsBundle> = {}): ConditionsBundle {
  return {
    station: BASE_STATION,
    windowStart: WIN_START,
    windowEnd: WIN_END,
    tides: { points: makeTides(4), status: OK },
    currents: { points: [], status: UNAVAIL("no currents") },
    waterLevels: { points: [], status: UNAVAIL("no observations") },
    forecast: { points: calmForecast(), status: OK },
    alerts: { items: [], status: OK },
    sun: {
      info: {
        sunrise: "2026-05-06T09:30:00Z",
        sunset: "2026-05-06T23:00:00Z",
        civilTwilightBegin: "2026-05-06T09:00:00Z",
        civilTwilightEnd: "2026-05-06T23:30:00Z",
      },
      status: OK,
    },
    ...overrides,
  };
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe("scoreConditions", () => {
  it("returns low overall with calm forecast and no alerts", () => {
    const report = scoreConditions(bundle());
    expect(report.overall).toBe("low");
    expect(report.score).toBeLessThan(35);
  });

  it("returns high overall with gale-force wind", () => {
    const report = scoreConditions(
      bundle({ forecast: { points: galeForecast(), status: OK } }),
    );
    expect(report.overall).toBe("high");
    const wind = report.factors.find((f) => f.key === "wind")!;
    expect(wind.level).toBe("high");
    expect(wind.score).toBe(85);
  });

  it("hard-escalates to high when a warning alert is present", () => {
    const report = scoreConditions(
      bundle({ alerts: { items: [makeAlert("Severe")], status: OK } }),
    );
    expect(report.overall).toBe("high");
    const a = report.factors.find((f) => f.key === "alerts")!;
    expect(a.level).toBe("high");
  });

  it("stays low overall when only a moderate advisory is present", () => {
    const modAlert: NwsAlert = {
      ...makeAlert("Moderate"),
      event: "Small Craft Advisory",
      severity: "Moderate",
    };
    const report = scoreConditions(
      bundle({ alerts: { items: [modAlert], status: OK } }),
    );
    // advisory pushes alerts to medium, not to high (no warning keyword)
    const a = report.factors.find((f) => f.key === "alerts")!;
    expect(a.level).toBe("medium");
    // wind is still calm, so overall should not be high unless escalation kicks in
    expect(report.overall).not.toBe("high");
  });

  it("identifies surge anomaly as high when > anomalyFt.medMax", () => {
    const lastTs = new Date(WIN_START);
    const report = scoreConditions(
      bundle({
        waterLevels: {
          points: [{ t: lastTs.toISOString(), v: 3.5, s: 0.05 }],
          status: OK,
        },
        // Tides predict 1.0 ft at same time → 2.5 ft anomaly
        tides: {
          points: [{ t: lastTs.toISOString(), v: 1.0 }],
          status: OK,
        },
      }),
    );
    const wl = report.factors.find((f) => f.key === "waterLevel")!;
    expect(wl.level).toBe("high");
    expect(report.factors.find((f) => f.key === "waterLevel")!.score).toBe(85);
  });

  it("marks all sources unavailable without crashing", () => {
    const bare = bundle({
      tides: { points: [], status: UNAVAIL("no data") },
      forecast: { points: [], status: UNAVAIL("no data") },
      waterLevels: { points: [], status: UNAVAIL("no data") },
      alerts: { items: [], status: UNAVAIL("no data") },
      sun: { info: null, status: UNAVAIL("no data") },
    });
    const report = scoreConditions(bare);
    expect(report.overall).toBeDefined();
    expect(report.factors).toHaveLength(7);
  });

  it("produces advice strings for non-low factors", () => {
    const report = scoreConditions(
      bundle({ forecast: { points: galeForecast(), status: OK } }),
    );
    expect(report.advice.length).toBeGreaterThan(0);
    expect(report.advice.some((a) => /wind|postponing/i.test(a))).toBe(true);
  });

  it("topReasons contains only non-low factor labels", () => {
    const report = scoreConditions(
      bundle({ forecast: { points: galeForecast(), status: OK } }),
    );
    const nonLowLabels = report.factors
      .filter((f) => f.level !== "low")
      .map((f) => f.label);
    for (const reason of report.topReasons) {
      expect(nonLowLabels.some((l) => reason.startsWith(l))).toBe(true);
    }
  });

  it("nighttime window elevates visibility factor", () => {
    // Window entirely at night relative to sunrise/sunset
    const nightStart = "2026-05-06T02:00:00Z";
    const nightEnd = "2026-05-06T06:00:00Z";
    const nightBundle = bundle({
      windowStart: nightStart,
      windowEnd: nightEnd,
      forecast: {
        points: Array.from({ length: 4 }, (_, i) => {
          const d = new Date(nightStart);
          d.setHours(d.getHours() + i);
          return { t: d.toISOString(), windMph: 5, windDir: 180, pop: 0 };
        }),
        status: OK,
      },
    });
    const report = scoreConditions(nightBundle);
    const vis = report.factors.find((f) => f.key === "visibility")!;
    expect(vis.level).not.toBe("low");
  });

  it("fog in forecast pushes visibility to high", () => {
    const fogForecast = calmForecast(6).map((p) => ({
      ...p,
      shortForecast: "Dense Fog",
    }));
    const report = scoreConditions(
      bundle({ forecast: { points: fogForecast, status: OK } }),
    );
    const vis = report.factors.find((f) => f.key === "visibility")!;
    expect(vis.level).toBe("high");
  });
});
