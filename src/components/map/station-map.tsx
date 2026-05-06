"use client";

import * as React from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useRouter } from "next/navigation";
import { FEATURED_STATIONS } from "@/data/featured-stations";

const STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const STYLE_LIGHT = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

export function StationMap({ theme = "dark" }: { theme?: "dark" | "light" }) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const router = useRouter();

  React.useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: theme === "dark" ? STYLE_URL : STYLE_LIGHT,
      center: [-95, 37],
      zoom: 3.2,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(
      new maplibregl.GeolocateControl({ trackUserLocation: false }),
      "top-right",
    );

    map.on("load", () => {
      for (const s of FEATURED_STATIONS) {
        const el = document.createElement("button");
        el.className =
          "group relative block h-3 w-3 rounded-full bg-sky-400 ring-2 ring-sky-200/40 shadow-[0_0_0_4px_rgba(56,189,248,0.15)] hover:scale-125 hover:ring-sky-200 transition";
        el.setAttribute("aria-label", `Open ${s.name}`);
        el.addEventListener("click", () => {
          router.push(`/station/${s.id}`);
        });
        new maplibregl.Marker({ element: el })
          .setLngLat([s.lng, s.lat])
          .setPopup(
            new maplibregl.Popup({ offset: 14, closeButton: false }).setHTML(
              `<div style="font-family:var(--font-sans);font-size:13px;font-weight:600">${s.name}</div>
               <div style="color:#64748b;font-size:11px">#${s.id}${s.state ? " · " + s.state : ""}</div>`,
            ),
          )
          .addTo(map);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [theme, router]);

  return (
    <div
      ref={ref}
      className="h-[440px] w-full overflow-hidden rounded-2xl border border-border/60"
    />
  );
}
