import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/favicon.ico", "/icon.png", "/apple-icon.png", "/sitemap.xml", "/robots.txt"],
      disallow: ["/admin", "/api"],
    },
    sitemap: "https://sapen.my.id/sitemap.xml",
  };
}
