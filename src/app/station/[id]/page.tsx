import { notFound } from "next/navigation";
import { StationView } from "@/components/station/station-view";
import { FEATURED_STATIONS } from "@/data/featured-stations";
import { fetchStation, fetchStations } from "@/lib/noaa/coops-metadata";

export const revalidate = 3600;

async function findStation(id: string) {
  const featured = FEATURED_STATIONS.find((s) => s.id === id);
  if (featured) return featured;
  try {
    const all = await fetchStations();
    const hit = all.find((s) => s.id === id);
    if (hit) return hit;
  } catch {}
  return await fetchStation(id);
}

export default async function StationPage({
  params,
}: {
  params: { id: string };
}) {
  const station = await findStation(params.id);
  if (!station) notFound();
  return <StationView initialStation={station} />;
}

export async function generateMetadata({ params }: { params: { id: string } }) {
  const s = await findStation(params.id);
  if (!s) return { title: "Station not found" };
  return {
    title: `${s.name} — Departure Risk`,
    description: `NOAA-powered departure risk read for ${s.name}.`,
  };
}
