import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "Kampung Sapen Yogyakarta", short_name: "Kampung Sapen", description: "Warta dan informasi warga Kampung Sapen", start_url: "/id", display: "standalone", background_color: "#ffffff", theme_color: "#166534", icons: [{ src: "/sapen-logo.png", sizes: "any", type: "image/png" }] };
}
