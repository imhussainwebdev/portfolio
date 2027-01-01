import type { MetadataRoute } from "next";
import { readPortfolioStore } from "@/lib/db";
import { OG_BANNER_JPG, OG_BANNER_WEBP, absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  let projectImages: string[] = [];
  let cvUrl = "/cv/Hussain_Ahmed_CV.pdf";

  try {
    const { projects, settings } = await readPortfolioStore();
    projectImages = projects
      .map((p) => p.image)
      .filter((img): img is string => Boolean(img))
      .map((img) => absoluteUrl(img));
    if (settings.cvPdfUrl) {
      cvUrl = settings.cvPdfUrl;
    }
  } catch {
    // Fall back to static routes if store is unavailable during static analysis.
  }

  const primaryImages = [absoluteUrl(OG_BANNER_JPG), absoluteUrl(OG_BANNER_WEBP)];

  return [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
      images: Array.from(new Set([...primaryImages, ...projectImages])),
    },
    {
      url: absoluteUrl("/portfolio"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      images: Array.from(new Set([...primaryImages, ...projectImages])),
    },
    {
      url: absoluteUrl("/about"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
      images: primaryImages,
    },
    {
      url: absoluteUrl("/contact"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
      images: primaryImages,
    },
    {
      url: absoluteUrl(cvUrl),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/llms.txt"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/llms-full.txt"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];
}
