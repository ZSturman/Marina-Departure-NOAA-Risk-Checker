import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Marina Departure NOAA Risk Checker";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0a0f1e 0%, #0d1f3c 60%, #0c2a4a 100%)",
          fontFamily: "system-ui, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Decorative wave shapes */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 180,
            background:
              "radial-gradient(ellipse 120% 80% at 50% 120%, rgba(14,165,233,0.18) 0%, transparent 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 180,
            background:
              "radial-gradient(ellipse 80% 60% at 10% 0%, rgba(56,189,248,0.08) 0%, transparent 70%)",
          }}
        />

        {/* Anchor icon */}
        <svg
          width="72"
          height="72"
          viewBox="0 0 24 24"
          fill="none"
          stroke="rgba(56,189,248,0.9)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ marginBottom: 28 }}
        >
          <circle cx="12" cy="5" r="2" />
          <path d="M12 7v14" />
          <path d="M5 14H2a10 10 0 0 0 20 0h-3" />
          <path d="M5 10h14" />
        </svg>

        {/* Title */}
        <div
          style={{
            fontSize: 52,
            fontWeight: 700,
            color: "#f0f9ff",
            letterSpacing: "-1px",
            textAlign: "center",
            lineHeight: 1.1,
            maxWidth: 840,
          }}
        >
          Marina Departure
          <br />
          <span style={{ color: "rgba(56,189,248,0.95)" }}>NOAA Risk Checker</span>
        </div>

        {/* Tagline */}
        <div
          style={{
            marginTop: 28,
            fontSize: 24,
            color: "rgba(186,230,253,0.75)",
            textAlign: "center",
            maxWidth: 680,
            lineHeight: 1.5,
          }}
        >
          Real-time tides · currents · NWS alerts · sunrise windows
        </div>

        {/* Pill badges */}
        <div
          style={{
            marginTop: 44,
            display: "flex",
            gap: 16,
          }}
        >
          {(["Low risk", "Medium risk", "High risk"] as const).map((label) => {
            const color =
              label === "Low risk"
                ? { bg: "rgba(22,163,74,0.2)", border: "rgba(22,163,74,0.5)", text: "#86efac" }
                : label === "Medium risk"
                ? { bg: "rgba(202,138,4,0.2)", border: "rgba(202,138,4,0.5)", text: "#fde68a" }
                : { bg: "rgba(220,38,38,0.2)", border: "rgba(220,38,38,0.5)", text: "#fca5a5" };
            return (
              <div
                key={label}
                style={{
                  padding: "8px 20px",
                  borderRadius: 9999,
                  background: color.bg,
                  border: `1.5px solid ${color.border}`,
                  color: color.text,
                  fontSize: 17,
                  fontWeight: 600,
                  letterSpacing: "0.02em",
                }}
              >
                {label}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div
          style={{
            position: "absolute",
            bottom: 32,
            fontSize: 14,
            color: "rgba(148,163,184,0.5)",
            letterSpacing: "0.04em",
            textTransform: "uppercase",
          }}
        >
          NOAA CO-OPS · NWS · sunrise-sunset.org
        </div>
      </div>
    ),
    { ...size },
  );
}
