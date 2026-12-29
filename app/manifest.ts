import type { MetadataRoute } from "next";
import { SITE_NAME, SITE_DESCRIPTION } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Kekar Jaya",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0f1f33",
    icons: [
      {
        src: "/favicon.png",
        sizes: "225x225",
        type: "image/png",
      },
      {
        src: "/images/logo.png",
        sizes: "225x225",
        type: "image/png",
      },
    ],
  };
}
