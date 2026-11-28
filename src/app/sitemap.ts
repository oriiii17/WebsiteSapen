import type { MetadataRoute } from "next";
import { getPublicNews, dateToIso, SITE_URL } from "@/lib/public-seo";

const siteUrl = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    ...["id", "en"].flatMap((locale) => [
      { url: `${siteUrl}/${locale}`, changeFrequency: "daily" as const, priority: 1 },
      { url: `${siteUrl}/${locale}/berita`, changeFrequency: "daily" as const, priority: 0.8 },
      { url: `${siteUrl}/${locale}/wayang-uwuh`, changeFrequency: "weekly" as const, priority: 0.7 },
    ]),
  ];

  const stories = await getPublicNews("id");
  for (const article of stories) for (const locale of ["id", "en"]) pages.push({ url: `${siteUrl}/${locale}/berita/${encodeURIComponent(String(article.id))}`, lastModified: dateToIso(article.date), changeFrequency: "weekly", priority: 0.7 });

  return pages;
}
