import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const aiAndSearchAgents = [
    "Googlebot",
    "Googlebot-Image",
    "Google-Extended",
    "Bingbot",
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "PerplexityBot",
    "ClaudeBot",
    "Claude-Web",
    "anthropic-ai",
    "Applebot",
    "Applebot-Extended",
    "DuckDuckBot",
    "Yandex",
    "LinkedInBot",
    "Twitterbot",
    "facebookexternalhit",
    "WhatsApp",
    "*",
  ];

  return {
    rules: aiAndSearchAgents.map((userAgent) => ({
      userAgent,
      allow: ["/", "/api/media/", "/images/", "/uploads/", "/cv/", "/llms.txt", "/llms-full.txt"],
      disallow: ["/admin", "/admin/", "/api/admin/", "/api/contact"],
    })),
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
