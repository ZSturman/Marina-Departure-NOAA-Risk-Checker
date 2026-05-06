# Marina Departure NOAA Risk Checker

> **"Is this a good time to leave the marina?"**
>
> A polished, portfolio-grade web app that combines real-time NOAA CO-OPS tides & currents, NWS marine forecasts & alerts, and astronomical sunrise/sunset data to produce a transparent, weighted risk score for any US coastal departure window.

---

## Live demo

Deep-link examples (no account required — all data from public government APIs):

| Station | URL |
|---|---|
| Boston, MA | `/station/8443970` |
| San Francisco (The Embarcadero) | `/station/9414290` |
| Seattle, WA | `/station/9447130` |
| Charleston Harbor currents | `/station/ACT6651` |

Add `?start=2026-06-01T12:00:00Z&end=2026-06-01T18:00:00Z` to any station URL to share a specific departure window.

---

## Features

- **Risk verdict** — Low / Medium / High with an animated score gauge.
- **Seven scored factors**: wind, sea state (proxy), tide, current, water level anomaly, NWS alerts, visibility & daylight.
- **Transparent engine** — every factor shows its score, tier, plain-English reason, and raw evidence JSON.
- **Departure window picker** — dual-thumb slider (0–48 h), shareable via URL query params (`nuqs`).
- **Hourly forecast strip** — wind speed/direction, gust, POP per hour.
- **Interactive charts** — tide AreaChart, current BarChart, wind ComposedChart (sustained + gust, SCA/Gale reference lines).
- **Active alerts panel** — NWS alerts with severity badges and full instructions.
- **Sun card** — sunrise/sunset, civil twilight, daylight percentage bar.
- **Station search** — ⌘K command palette with debounced CO-OPS station search and localStorage favorites.
- **Dark/light theme** — dark default, respects system preference, no flash.
- **Map** — MapLibre GL + CARTO (no token required) with all 27 featured stations.
- **OG image** — dynamic `/opengraph-image` edge route for social sharing previews.

---

## Architecture

```
src/
├── app/
│   ├── layout.tsx               # Root layout: fonts, providers, header
│   ├── page.tsx                 # Landing: hero, map, featured grid
│   ├── station/[id]/page.tsx    # Server component: station lookup → StationView
│   ├── api/
│   │   ├── conditions/route.ts  # GET ?station&start&end → ConditionsBundle + RiskReport
│   │   └── stations/route.ts    # GET ?q&limit → Station[] (search)
│   └── opengraph-image.tsx      # Edge OG image
├── components/
│   ├── cards/                   # HourlyStrip, AlertsPanel, SunCard
│   ├── charts/                  # TideChart, CurrentChart, WindChart (Recharts)
│   ├── map/                     # StationMap (MapLibre GL)
│   ├── risk/                    # RiskHero, FactorsBreakdown, AdviceCard
│   ├── search/                  # StationCommand (cmdk + Radix Dialog)
│   ├── station/                 # StationView (React Query + nuqs)
│   ├── ui/                      # Button, Card, Badge, Skeleton
│   ├── window/                  # DepartureWindowPicker (Radix Slider)
│   ├── providers.tsx            # TanStack Query + next-themes + NuqsAdapter
│   └── site-header.tsx          # Sticky glass header
├── data/
│   └── featured-stations.ts     # 27 US coastal stations with lat/lng + products
└── lib/
    ├── aggregate/conditions.ts  # getDepartureConditions — parallel API fan-out
    ├── noaa/
    │   ├── coops-datagetter.ts  # Tide predictions, current predictions, water levels
    │   └── coops-metadata.ts   # Station list + single-station lookup
    ├── nws/client.ts            # NWS point, hourly forecast, active alerts
    ├── risk/
    │   ├── config.ts            # RISK_CONFIG — weights + thresholds
    │   ├── engine.ts            # scoreConditions — 7 factor scorers + advice
    │   └── __tests__/
    │       └── engine.test.ts   # Vitest unit tests
    ├── sun/sunrise-sunset.ts    # getSunInfo — sunrise-sunset.org
    ├── env.ts                   # Zod-parsed env vars
    ├── format.ts                # knots(), compassFromDeg(), formatWind*
    ├── types.ts                 # All shared TypeScript types
    └── utils.ts                 # cn() clsx + tailwind-merge
```

### Data flow

```
Browser
  └─ StationView (React Query)
       └─ GET /api/conditions?station=…&start=…&end=…
            ├─ NOAA CO-OPS datagetter  → TidePredictions, CurrentPredictions, WaterLevels
            ├─ NWS API                 → HourlyForecast, ActiveAlerts
            └─ sunrise-sunset.org      → SunInfo
                 ↓
            scoreConditions()  (server-side, pure function)
                 ↓
            { conditions: ConditionsBundle, risk: RiskReport }
```

### Risk engine

Each factor produces a `score` (0–100) and a `level` (low/medium/high). The overall score is a **weighted average** of the seven factors. Hard escalation rules override the weighted result:

| Condition | Effect |
|---|---|
| Any `alerts` factor = **high** (warning keyword or Severe/Extreme) | Force overall = **high** |
| `wind` factor = **high** | Clamp overall ≥ **high** |

Default weights (configurable in `src/lib/risk/config.ts`):

| Factor | Weight | Key thresholds |
|---|---|---|
| Wind | 1.0 | SCA: 18 kt, Gale: 34 kt |
| Sea state (proxy) | 0.6 | Est. from sustained wind × duration |
| Tide | 0.4 | Low-tide proximity, range >6 ft |
| Current | 0.7 | 1.5/3.0 kt thresholds + wind-against-tide |
| Water level anomaly | 0.4 | Surge/setdown >0.4/0.9 ft |
| NWS alerts | 1.4 | Advisory→medium, Warning→high |
| Visibility / daylight | 0.5 | Dark%, fog mentions, POP ≥60% |

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 App Router (TypeScript) |
| Styling | Tailwind CSS 3.4, custom HSL design tokens |
| State | TanStack React Query (server), nuqs (URL), localStorage (favorites) |
| UI primitives | Radix UI (Dialog, Accordion, Slider, Slot) |
| Charts | Recharts 3 |
| Map | MapLibre GL + CARTO tiles (no token) |
| Animation | Framer Motion |
| Validation | Zod |
| Theme | next-themes |
| Fonts | Inter + JetBrains Mono (next/font) |
| Testing | Vitest |

---

## Getting started

### Prerequisites

- Node.js 20+ and pnpm

```bash
npm install -g pnpm
```

### Install & run

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

### Run tests

```bash
pnpm vitest run   # unit tests (no network)
pnpm vitest       # watch mode
```

### Build for production

```bash
pnpm build
pnpm start
```

### Optional env vars

| Variable | Default | Notes |
|---|---|---|
| `NWS_USER_AGENT` | `marina-risk-checker (portfolio-demo, contact@example.com)` | Required by NWS API; customize to your email |
| `MAPTILER_KEY` | _(none)_ | Unlocks MapTiler vector tiles if desired; CARTO is used by default |

Create `.env.local` at the project root:

```bash
NWS_USER_AGENT="marina-risk-checker (yourapp, your@email.com)"
```

---

## Data sources

All data is sourced from **free, public US government APIs** — no API keys required for core functionality.

| Source | Data |
|---|---|
| [NOAA CO-OPS Tides & Currents](https://tidesandcurrents.noaa.gov/api-helper/url-builder.html) | Tide predictions, current predictions, water level observations |
| [NWS Weather API](https://www.weather.gov/documentation/services-web-api) | Hourly forecasts, active marine alerts |
| [sunrise-sunset.org](https://sunrise-sunset.org/api) | Astronomical sunrise/sunset, civil twilight |

> **Disclaimer**: This tool is for informational purposes only. Always consult official NOAA and NWS products before making a departure decision. The risk score is a heuristic aid, not a substitute for mariner judgment.

---

## Design decisions

**Why a proxy wave-height factor?**
NOAA's wave model data (WAVEWATCH III) isn't available through the CO-OPS API used here. Instead, the engine uses sustained wind speed × duration as a fetch-limited proxy — clearly labeled "est." in the UI so users understand its limitations.

**Why weighted rules instead of ML?**
Transparency matters for safety-adjacent tools. Every factor shows its score, threshold, and evidence. Boaters can audit the logic, and the weights are in a single editable config file.

**Why MapLibre over Mapbox?**
MapLibre GL is fully open-source. CARTO's `dark-matter` and `positron` styles are available without authentication, keeping the demo zero-dependency on external keys.


## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
