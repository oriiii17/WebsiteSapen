import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HalamanBacaBeritaWarga from "./article-client";
import { isLocale } from "@/lib/i18n";
import { dateToIso, getPublicNews, getPublicNewsById, SITE_URL } from "@/lib/public-seo";
import { sanitizeNewsParagraphs } from "@/lib/sanitize-news-content";
import "../../wayang-uwuh/wayang-uwuh.css";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateMetadata({ params }: { params: { lang: string; id: string } }): Promise<Metadata> {
  if (!isLocale(params.lang)) return {};
  const story = await getPublicNewsById(params.id, params.lang);
  if (!story) return { title: "Berita tidak ditemukan | Kampung Sapen", robots: { index: false, follow: false } };
  const path = `/${params.lang}/berita/${encodeURIComponent(params.id)}`;
  const title = `${story.title} | Kampung Sapen`;
  const description = story.excerpt || story.title;
  const image = story.image || "/images/sapen-logo-2x.png";
  return { title, description, alternates: { canonical: path, languages: { id: `/id/berita/${params.id}`, en: `/en/berita/${params.id}`, "x-default": `/id/berita/${params.id}` } }, openGraph: { type: "article", title, description, url: path, siteName: "Kampung Sapen", locale: params.lang === "id" ? "id_ID" : "en_US", images: [image], publishedTime: dateToIso(story.date) }, twitter: { card: "summary_large_image", title, description, images: [image] } };
}

export default async function NewsArticlePage({ params }: { params: { lang: string; id: string } }) {
  if (!isLocale(params.lang)) notFound();
  const [article, stories] = await Promise.all([getPublicNewsById(params.id, params.lang), getPublicNews(params.lang)]);
  if (!article) notFound();
  const safeArticle = { ...article, content: sanitizeNewsParagraphs(article.content) };
  const jsonLd = { "@context": "https://schema.org", "@type": "NewsArticle", headline: article.title, datePublished: dateToIso(article.date), image: [article.image || `${SITE_URL}/images/sapen-logo-2x.png`], author: { "@type": "Person", name: article.author || "Redaksi Kampung Sapen" }, description: article.excerpt, mainEntityOfPage: `${SITE_URL}/${params.lang}/berita/${params.id}` };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /><HalamanBacaBeritaWarga initialArticle={safeArticle} initialRelated={stories.filter((item) => String(item.id) !== params.id).slice(0, 3)} /></>;
}
