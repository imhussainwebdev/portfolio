import type { MetadataRoute } from "next";
import { DEFAULT_SEO_DESCRIPTION, OG_BANNER_PNG } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hussain Ahmed — Full-Stack Web Developer & Software Engineer",
    short_name: "Hussain Ahmed",
    description: DEFAULT_SEO_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#0b0d10",
    theme_color: "#ff5a1f",
    orientation: "portrait-primary",
    lang: "en-US",
    categories: ["portfolio", "developer", "technology", "software"],
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
      {
        src: OG_BANNER_PNG,
        sizes: "1200x630",
        type: "image/png",
      },
    ],
  };
}
