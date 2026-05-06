import { z } from "zod";

const schema = z.object({
  NWS_USER_AGENT: z
    .string()
    .min(3)
    .default("marina-risk-checker (portfolio-demo, contact@example.com)"),
  MAPTILER_KEY: z.string().optional(),
});

export const env = schema.parse({
  NWS_USER_AGENT: process.env.NWS_USER_AGENT,
  MAPTILER_KEY: process.env.MAPTILER_KEY,
});

export const PUBLIC_MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY;
