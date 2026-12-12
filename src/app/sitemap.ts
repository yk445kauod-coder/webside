import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-origin";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteOrigin();
  return ["", "/pricing", "/terms", "/privacy"].map((p) => ({ url: `${base}${p}`, changeFrequency: p ? "monthly" : "weekly", priority: p ? 0.6 : 1 }));
}
