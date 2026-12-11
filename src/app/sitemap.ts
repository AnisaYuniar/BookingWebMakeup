import type { MetadataRoute } from "next";
import { lookbookItems } from "@/data/lookbook";
import { site } from "@/data/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseRoutes = ["/", "/lookbook", "/packages", "/about", "/find-me", "/book", "/login"].map(
    (route) => ({
      url: `${site.url}${route}`,
      lastModified: new Date("2026-12-01"),
      changeFrequency: "weekly" as const,
      priority: route === "/" ? 1 : 0.8,
    }),
  );

  const lookRoutes = lookbookItems.map((item) => ({
    url: `${site.url}/lookbook/${item.slug}`,
    lastModified: new Date("2026-12-01"),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...baseRoutes, ...lookRoutes];
}
