import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Marina Departure Risk — NOAA-powered go/no-go for small vessels",
  description:
    "Decide whether your departure window is safe. Combines NOAA tides, currents, water levels, NWS wind forecasts, and active marine alerts into one clear risk score.",
  metadataBase: new URL("https://marina-risk.example.com"),
  openGraph: {
    title: "Marina Departure Risk",
    description:
      "NOAA-powered go/no-go decision support for recreational boaters, charters, and marinas.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh bg-background font-sans antialiased">
        <Providers>
          <SiteHeader />
          <main className="pb-24">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
