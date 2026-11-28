import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/favicon.ico", "/icon.png", "/icon-192.png", "/icon-96.png", "/apple-icon.png", "/_next/static/", "/sitemap.xml", "/robots.txt"],
      disallow: ["/admin", "/api"],
    },
    sitemap: "https://sapen.my.id/sitemap.xml",
  };
}
