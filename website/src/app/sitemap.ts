import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/site";

// Required for `output: "export"`: generate the file once at build time.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 }];
}
