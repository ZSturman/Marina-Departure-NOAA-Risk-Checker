import type {
  ConditionsBundle,
  RiskFactor,
  RiskLevel,
  RiskReport,
} from "@/lib/types";
import { RISK_CONFIG } from "./config";
import { knots, compassFromDeg } from "@/lib/format";

function within(t: string, start: number, end: number) {
  const ts = new Date(t).getTime();
  return ts >= start && ts <= end;
}

function levelFromScore(score: number): RiskLevel {
  if (score >= 70) return "high";
  if (score >= 35) return "medium";
  return "low";
}

function tierToScore(tier: 0 | 1 | 2): number {
  return [15, 50, 85][tier];
}

function clampLevel(level: RiskLevel, min: RiskLevel): RiskLevel {
  const order: RiskLevel[] = ["low", "medium", "high"];
  return order[Math.max(order.indexOf(level), order.indexOf(min))];
}

function windFactor(b: ConditionsBundle): RiskFactor {
  const start = new Date(b.windowStart).getTime();
  const end = new Date(b.windowEnd).getTime();
  const inWindow = b.forecast.points.filter((p) => within(p.t, start, end));
  if (b.forecast.status.status !== "ok" || inWindow.length === 0) {
    return {
      key: "wind",
      label: "Wind",
      score: 25,
      level: "low",
      reason: "No NWS hourly forecast in window — assuming calm.",
      estimated: true,
    };
  }
  const peakSus = Math.max(...inWindow.map((p) => p.windMph));
  const peakGust = Math.max(
    ...inWindow.map((p) => p.gustMph ?? p.windMph),
  );
  const peakSusKt = knots(peakSus);
  const peakGustKt = knots(peakGust);
  const dirAtPeak = inWindow.find((p) => p.windMph === peakSus)?.windDir ?? 0;
  const { lowMax, medMax } = RISK_CONFIG.windKt;
  let tier: 0 | 1 | 2 = 0;
  if (peakSusKt > medMax) tier = 2;
  else if (peakSusKt > lowMax) tier = 1;
  if (peakGustKt > RISK_CONFIG.gustKt.medMax && tier < 2)
    tier = (tier + 1) as 0 | 1 | 2;
  const score = tierToScore(tier);
  const reason = `Peak sustained ${peakSusKt.toFixed(0)} kt${
    Number.isFinite(peakGustKt) && peakGustKt > peakSusKt
      ? `, gust ${peakGustKt.toFixed(0)} kt`
      : ""
  } from ${compassFromDeg(dirAtPeak)}.`;
  return {
    key: "wind",
    label: "Wind",
    score,
    level: levelFromScore(score),
    reason,
    evidence: { peakSusKt, peakGustKt, dirAtPeak },
  };
}

function waveProxyFactor(b: ConditionsBundle): RiskFactor {
  // Estimate fetch-limited wave growth via wind speed sustained over duration.
  const start = new Date(b.windowStart).getTime();
  const end = new Date(b.windowEnd).getTime();
  const inWindow = b.forecast.points.filter((p) => within(p.t, start, end));
  if (inWindow.length === 0) {
    return {
      key: "waveProxy",
      label: "Sea state (est.)",
      score: 20,
      level: "low",
      reason: "No forecast available for sea-state estimate.",
      estimated: true,
    };
  }
  const avgKt = knots(
    inWindow.reduce((s, p) => s + p.windMph, 0) / inWindow.length,
  );
  // Heuristic: >18 kt sustained for 3+ hrs → choppy/rough.
  const durationHrs = (end - start) / 3_600_000;
  let tier: 0 | 1 | 2 = 0;
  if (avgKt > 18 && durationHrs >= 2) tier = 2;
  else if (avgKt > 12) tier = 1;
  const score = tierToScore(tier);
  return {
    key: "waveProxy",
    label: "Sea state (est.)",
    score,
    level: levelFromScore(score),
    reason: `Estimated from sustained ~${avgKt.toFixed(0)} kt over window.`,
    estimated: true,
    evidence: { avgKt, durationHrs },
  };
}

function tideFactor(b: ConditionsBundle): RiskFactor {
  if (b.tides.status.status !== "ok" || b.tides.points.length === 0) {
    return {
      key: "tide",
      label: "Tide",
      score: 15,
      level: "low",
      reason: "Tide predictions unavailable.",
      estimated: true,
    };
  }
  const start = new Date(b.windowStart).getTime();
  const end = new Date(b.windowEnd).getTime();
  // Find closest H/L event to window start.
  const events = b.tides.points.filter((p) => p.type === "H" || p.type === "L");
  let nearestMin = Infinity;
  let nearestType: "H" | "L" | undefined;
  for (const ev of events) {
    const ts = new Date(ev.t).getTime();
    if (ts >= start - 6 * 3_600_000 && ts <= end + 6 * 3_600_000) {
      const dMin = Math.abs(ts - start) / 60_000;
      if (dMin < nearestMin) {
        nearestMin = dMin;
        nearestType = ev.type;
      }
    }
  }
  // Tide range over the day for context
  const heights = b.tides.points.map((p) => p.v);
  const range = Math.max(...heights) - Math.min(...heights);

  let tier: 0 | 1 | 2 = 0;
  let reason = "Tide conditions look benign in window.";
  if (nearestType === "L" && nearestMin < 90) {
    tier = 1;
    reason = `Low tide within ${Math.round(nearestMin)} min — watch shallow draft / bars.`;
  } else if (range > 6) {
    tier = 1;
    reason = `Large tidal range today (${range.toFixed(1)} ft) — strong currents possible.`;
  } else if (range > 9) {
    tier = 2;
    reason = `Very large tidal range (${range.toFixed(1)} ft).`;
  }
  const score = tierToScore(tier);
  return {
    key: "tide",
    label: "Tide",
    score,
    level: levelFromScore(score),
    reason,
    evidence: { range, nearestType, nearestMin },
  };
}

function currentFactor(b: ConditionsBundle): RiskFactor {
  if (b.currents.status.status !== "ok" || b.currents.points.length === 0) {
    return {
      key: "current",
      label: "Current",
      score: 10,
      level: "low",
      reason: "No current predictions for this station.",
      estimated: true,
    };
  }
  const start = new Date(b.windowStart).getTime();
  const end = new Date(b.windowEnd).getTime();
  // CO-OPS MAX_SLACK series: take peak |v| inside window.
  const inWindow = b.currents.points.filter((p) => within(p.t, start, end));
  const considered = inWindow.length ? inWindow : b.currents.points;
  const peak = considered.reduce(
    (m, p) => (Math.abs(p.v) > Math.abs(m.v) ? p : m),
    considered[0],
  );
  const peakKt = Math.abs(peak.v);
  const { lowMax, medMax } = RISK_CONFIG.currentKt;
  let tier: 0 | 1 | 2 = 0;
  if (peakKt > medMax) tier = 2;
  else if (peakKt > lowMax) tier = 1;

  // Wind-against-tide check
  const peakWind = b.forecast.points
    .filter((p) => within(p.t, start, end))
    .sort((a, b2) => b2.windMph - a.windMph)[0];
  let against = false;
  if (peak.dir !== undefined && peakWind) {
    const diff = Math.abs(((peakWind.windDir - peak.dir + 540) % 360) - 180);
    if (diff < 45 && peakKt > 1.0 && knots(peakWind.windMph) > 10) {
      tier = (Math.min(2, tier + 1) as 0 | 1 | 2);
      against = true;
    }
  }
  const score = tierToScore(tier);
  return {
    key: "current",
    label: "Current",
    score,
    level: levelFromScore(score),
    reason: `Peak current ${peakKt.toFixed(1)} kt${against ? " — wind opposing tide" : ""}.`,
    evidence: { peakKt, dir: peak.dir, windAgainst: against },
  };
}

function waterLevelFactor(b: ConditionsBundle): RiskFactor {
  if (b.waterLevels.status.status !== "ok" || b.waterLevels.points.length === 0) {
    return {
      key: "waterLevel",
      label: "Water level",
      score: 10,
      level: "low",
      reason: "No recent observations.",
      estimated: true,
    };
  }
  // Compare last observed water level to nearest predicted tide of same time.
  const last = b.waterLevels.points[b.waterLevels.points.length - 1];
  const lastTs = new Date(last.t).getTime();
  let nearestTide = b.tides.points[0];
  let nearestDiff = Infinity;
  for (const p of b.tides.points) {
    const d = Math.abs(new Date(p.t).getTime() - lastTs);
    if (d < nearestDiff) {
      nearestDiff = d;
      nearestTide = p;
    }
  }
  if (!nearestTide) {
    return {
      key: "waterLevel",
      label: "Water level",
      score: 10,
      level: "low",
      reason: "Unable to compare observed vs predicted.",
      estimated: true,
    };
  }
  const anomaly = last.v - nearestTide.v;
  const abs = Math.abs(anomaly);
  let tier: 0 | 1 | 2 = 0;
  if (abs > RISK_CONFIG.anomalyFt.medMax) tier = 2;
  else if (abs > RISK_CONFIG.anomalyFt.lowMax) tier = 1;
  const score = tierToScore(tier);
  return {
    key: "waterLevel",
    label: "Water level",
    score,
    level: levelFromScore(score),
    reason:
      abs < 0.2
        ? "Observed matches predicted — no surge/setdown."
        : `${anomaly > 0 ? "Surge" : "Setdown"} of ${abs.toFixed(1)} ft vs prediction.`,
    evidence: { anomaly },
  };
}

function alertsFactor(b: ConditionsBundle): RiskFactor {
  const start = new Date(b.windowStart).getTime();
  const end = new Date(b.windowEnd).getTime();
  const overlapping = b.alerts.items.filter((a) => {
    const aS = new Date(a.effective).getTime();
    const aE = new Date(a.expires).getTime();
    return aE >= start && aS <= end;
  });
  if (overlapping.length === 0) {
    return {
      key: "alerts",
      label: "Active alerts",
      score: 0,
      level: "low",
      reason: "No active NWS alerts overlap the window.",
    };
  }
  let tier: 0 | 1 | 2 = 0;
  let topEvent = overlapping[0].event;
  for (const a of overlapping) {
    const ev = a.event.toLowerCase();
    if (
      ev.includes("warning") ||
      a.severity === "Severe" ||
      a.severity === "Extreme"
    ) {
      tier = 2;
      topEvent = a.event;
      break;
    }
    if (
      ev.includes("advisory") ||
      ev.includes("watch") ||
      a.severity === "Moderate"
    ) {
      if (tier < 1) {
        tier = 1;
        topEvent = a.event;
      }
    }
  }
  const score = tierToScore(tier);
  return {
    key: "alerts",
    label: "Active alerts",
    score,
    level: levelFromScore(score),
    reason: `${overlapping.length} active alert${overlapping.length > 1 ? "s" : ""} — top: ${topEvent}.`,
    evidence: { count: overlapping.length, top: topEvent },
  };
}

function visibilityFactor(b: ConditionsBundle): RiskFactor {
  const start = new Date(b.windowStart).getTime();
  const end = new Date(b.windowEnd).getTime();
  let darkPct = 0;
  if (b.sun.info) {
    const sunrise = new Date(b.sun.info.sunrise).getTime();
    const sunset = new Date(b.sun.info.sunset).getTime();
    const total = end - start;
    let darkMs = 0;
    // Sample minute-by-minute? Just use overlap math.
    const dayStart = Math.max(start, sunrise);
    const dayEnd = Math.min(end, sunset);
    const lightMs = Math.max(0, dayEnd - dayStart);
    darkMs = Math.max(0, total - lightMs);
    darkPct = total > 0 ? (darkMs / total) * 100 : 0;
  }
  const inWindow = b.forecast.points.filter((p) => within(p.t, start, end));
  const fogMentions = inWindow.filter((p) =>
    /fog|mist/i.test(p.shortForecast ?? ""),
  ).length;
  const popMax = inWindow.reduce((m, p) => Math.max(m, p.pop ?? 0), 0);

  let tier: 0 | 1 | 2 = 0;
  const reasons: string[] = [];
  if (darkPct > 50) {
    tier = 2;
    reasons.push(`${Math.round(darkPct)}% of window after dark`);
  } else if (darkPct > 10) {
    tier = Math.max(tier, 1) as 0 | 1 | 2;
    reasons.push(`${Math.round(darkPct)}% of window in low light`);
  }
  if (fogMentions > 0) {
    tier = 2;
    reasons.push("fog in forecast");
  }
  if (popMax >= 60) {
    tier = Math.max(tier, 1) as 0 | 1 | 2;
    reasons.push(`${popMax}% precip chance`);
  }
  const score = tierToScore(tier);
  return {
    key: "visibility",
    label: "Visibility & daylight",
    score,
    level: levelFromScore(score),
    reason: reasons.length ? reasons.join("; ") : "Daylight, no fog in forecast.",
    evidence: { darkPct, fogMentions, popMax },
  };
}

function buildAdvice(factors: RiskFactor[]): string[] {
  const advice: string[] = [];
  for (const f of factors) {
    if (f.level === "low") continue;
    switch (f.key) {
      case "wind":
        advice.push(
          f.level === "high"
            ? "Consider postponing — winds exceed comfortable small-vessel limits."
            : "Reef early; expect chop in exposed water.",
        );
        break;
      case "current":
        if ((f.evidence as { windAgainst?: boolean })?.windAgainst)
          advice.push(
            "Wind opposes tide — expect short, steep waves; depart near slack.",
          );
        else if (f.level === "high")
          advice.push("Plan transit timing around max ebb/flood.");
        break;
      case "tide":
        advice.push("Verify draft clearance at low tide along your route.");
        break;
      case "alerts":
        advice.push("Read the active NWS alert(s) carefully before departing.");
        break;
      case "visibility":
        advice.push("Carry/charge nav lights; consider radar reflector for fog.");
        break;
      case "waterLevel":
        advice.push("Observed water level diverges from prediction — investigate before departing.");
        break;
    }
  }
  return Array.from(new Set(advice));
}

export function scoreConditions(b: ConditionsBundle): RiskReport {
  const factors: RiskFactor[] = [
    windFactor(b),
    waveProxyFactor(b),
    tideFactor(b),
    currentFactor(b),
    waterLevelFactor(b),
    alertsFactor(b),
    visibilityFactor(b),
  ];

  const w = RISK_CONFIG.weights;
  const totalWeight =
    w.wind +
    w.waveProxy +
    w.tide +
    w.current +
    w.waterLevel +
    w.alerts +
    w.visibility;
  const weighted =
    factors.reduce(
      (sum, f) => sum + f.score * (w[f.key as keyof typeof w] ?? 0),
      0,
    ) / totalWeight;

  let overall = levelFromScore(weighted);

  // Hard escalations: any "warning" alert always forces high.
  const alerts = factors.find((f) => f.key === "alerts");
  if (alerts?.level === "high") overall = "high";

  // If wind alone is high, overall ≥ medium-high.
  const wind = factors.find((f) => f.key === "wind");
  if (wind?.level === "high") overall = clampLevel(overall, "high");

  return {
    overall,
    score: Math.round(weighted),
    factors,
    topReasons: factors
      .filter((f) => f.level !== "low")
      .sort((a, b2) => b2.score - a.score)
      .slice(0, 3)
      .map((f) => `${f.label}: ${f.reason}`),
    advice: buildAdvice(factors),
  };
}
