import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  return [
    {
      url: siteUrl.toString(),
      lastModified: new Date("2026-11-25T00:00:00.000Z"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
