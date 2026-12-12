import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-origin";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/sudo", "/api", "/login", "/signup", "/reset-password", "/forgot-password"] }],
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
