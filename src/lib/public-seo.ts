import { getSupabase } from "@/lib/supabase";
import { INITIAL_BERITA } from "@/data/beritaData";
import type { BeritaItem } from "@/data/beritaData";

export const SITE_URL = "https://sapen.my.id";

export async function getPublicNews(locale: "id" | "en" = "id"): Promise<BeritaItem[]> {
  try {
    const { data, error } = await getSupabase().from("berita").select("*").order("created_at", { ascending: false });
    if (error || !data?.length) return INITIAL_BERITA;
    return data.map((item: any) => ({ ...item,
      title: locale === "en" ? item.title_en || item.title : item.title,
      excerpt: locale === "en" ? item.excerpt_en || item.excerpt : item.excerpt,
      content: locale === "en" && item.content_en?.length ? item.content_en : item.content,
      caption: locale === "en" ? item.caption_en || item.caption : item.caption,
    })) as BeritaItem[];
  } catch { return INITIAL_BERITA; }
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
    } as BeritaItem;
  } catch { /* Fall through to bundled news fallback. */ }
  return INITIAL_BERITA.find((item) => String(item.id) === id) || null;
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
