/**
 * Risk thresholds. Defaults loosely follow USCG / NWS Small Craft Advisory
 * heuristics for a *small recreational vessel*. Operators with bigger boats
 * can lower; kayak/PWC operators should raise sensitivity.
 *
 * References (informational, not endorsements):
 *  - NWS Small Craft Advisory: sustained winds 18–33 kt OR seas threshold per zone
 *  - NWS Gale Warning: sustained winds 34–47 kt
 *  - USCG safe boating guidance: avoid wind-against-tide on swift currents
 */
export const RISK_CONFIG = {
  weights: {
    wind: 1.0,
    waveProxy: 0.6,
    tide: 0.4,
    current: 0.7,
    waterLevel: 0.4,
    alerts: 1.4,
    visibility: 0.5,
  },
  windKt: {
    /** Sustained wind thresholds in knots */
    lowMax: 12,
    medMax: 18,
    /** Anything above triggers high. */
  },
  gustKt: {
    medMax: 22,
    /** Above this trips overall a tier higher than sustained-only would. */
  },
  currentKt: {
    lowMax: 1.5,
    medMax: 3.0,
  },
  /** Within this many minutes of departure for tide to count as "near slack". */
  slackWindowMin: 45,
  /** Anomaly = abs(observed - predicted recent), feet. */
  anomalyFt: {
    lowMax: 0.4,
    medMax: 0.9,
  },
};

export type RiskConfig = typeof RISK_CONFIG;
