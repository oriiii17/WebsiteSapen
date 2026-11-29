import { getSupabase } from "@/lib/supabase";
import { INITIAL_BERITA } from "@/data/beritaData";
import type { BeritaItem } from "@/data/beritaData";

export const SITE_URL = "https://sapen.my.id";

function fallbackNews(locale: "id" | "en") {
  return locale === "en" ? INITIAL_BERITA.map((item) => ({ ...item, translationFallback: true })) : INITIAL_BERITA;
}

export async function getPublicNews(locale: "id" | "en" = "id"): Promise<BeritaItem[]> {
  try {
    const { data, error } = await getSupabase().from("berita").select("*").order("created_at", { ascending: false });
    if (error || !data?.length) return fallbackNews(locale);
    return data.map((item: any) => ({ ...item,
      title: locale === "en" ? item.title_en || item.title : item.title,
      excerpt: locale === "en" ? item.excerpt_en || item.excerpt : item.excerpt,
      content: locale === "en" && item.content_en?.length ? item.content_en : item.content,
      caption: locale === "en" ? item.caption_en || item.caption : item.caption,
      translationFallback: locale === "en" && (!item.title_en || !item.excerpt_en || !item.content_en?.length || (Boolean(item.caption) && !item.caption_en)),
    })) as BeritaItem[];
  } catch { return fallbackNews(locale); }
}

export async function getPublicNewsById(id: string, locale: "id" | "en" = "id"): Promise<BeritaItem | null> {
  try {
    const { data, error } = await getSupabase().from("berita").select("*").eq("id", id).maybeSingle();
    if (!error && data) return {
      ...data,
      title: locale === "en" ? data.title_en || data.title : data.title,
      excerpt: locale === "en" ? data.excerpt_en || data.excerpt : data.excerpt,
      content: locale === "en" && data.content_en?.length ? data.content_en : data.content,
      caption: locale === "en" ? data.caption_en || data.caption : data.caption,
      translationFallback: locale === "en" && (!data.title_en || !data.excerpt_en || !data.content_en?.length || (Boolean(data.caption) && !data.caption_en)),
    } as BeritaItem;
  } catch { /* Fall through to bundled news fallback. */ }
  const fallback = INITIAL_BERITA.find((item) => String(item.id) === id);
  return fallback ? { ...fallback, translationFallback: locale === "en" } : null;
}

export function dateToIso(value?: string) {
  if (!value) return new Date().toISOString();
  const match = value.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (match) {
    const months: Record<string, number> = { januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5, juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11 };
    const month = months[match[2].toLowerCase()];
    if (month !== undefined) return new Date(Date.UTC(Number(match[3]), month, Number(match[1]))).toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}
