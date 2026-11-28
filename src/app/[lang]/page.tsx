import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PortalKampungSapen from "./home-client";
import { dictionaries, isLocale } from "@/lib/i18n";
import { getPublicNews, SITE_URL } from "@/lib/public-seo";
import { site } from "@/config/site";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { lang: string } }): Promise<Metadata> {
  if (!isLocale(params.lang)) return {};
  const locale = params.lang;
  const dictionary = dictionaries[locale];
  const title = dictionary.title;
  const description = dictionary.description;
  const path = `/${locale}`;
  return { title, description, alternates: { canonical: path, languages: { id: "/id", en: "/en", "x-default": "/id" } }, openGraph: { type: "website", title, description, url: path, siteName: "Kampung Sapen", locale: locale === "id" ? "id_ID" : "en_US", images: ["/images/sapen-logo-2x.png"] }, twitter: { card: "summary_large_image", title, description, images: ["/images/sapen-logo-2x.png"] } };
}

export default async function HomePage({ params }: { params: { lang: string } }) {
  if (!isLocale(params.lang)) notFound();
  const news = await getPublicNews(params.lang);
  const structuredData = [
    { "@context": "https://schema.org", "@type": ["Organization", "Place"], name: "Kampung Sapen", url: SITE_URL, email: site.contacts.email, telephone: site.contacts.phone, logo: `${SITE_URL}/images/sapen-logo-2x.png`, address: { "@type": "PostalAddress", addressLocality: "Demangan, Gondokusuman", addressRegion: "Yogyakarta", addressCountry: "ID" } },
    { "@context": "https://schema.org", "@type": "WebSite", name: "Kampung Sapen", url: SITE_URL, inLanguage: ["id", "en"] },
  ];
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} /><PortalKampungSapen initialNews={news} /></>;
}
