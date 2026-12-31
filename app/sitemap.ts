import type { MetadataRoute } from "next";
import { STATIC_ROUTES, siteUrl } from "@/lib/routes";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  /* The Ironwright demo is a sub-page of a listed one. It stays out of ROUTES
     because that list also numbers the pages in the footer. */
  return [...STATIC_ROUTES, "/projects/ironwright/demo"].filter((route) => !route.includes("[")).map((route) => ({
    url: new URL(route, siteUrl()).toString(),
    lastModified: new Date("2026-04-25"),
    changeFrequency: route === "/" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : 0.7,
  }));
}
