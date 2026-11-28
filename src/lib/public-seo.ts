import { getSupabase } from "@/lib/supabase";
import { INITIAL_BERITA } from "@/data/beritaData";
import type { BeritaItem } from "@/data/beritaData";

export const SITE_URL = "https://sapen.my.id";

export async function getPublicNews(locale: "id" | "en" = "id"): Promise<BeritaItem[]> {
  try {
    const { data, error } = await getSupabase().from("berita").select("*").order("id", { ascending: false });
    if (error || !data?.length) return INITIAL_BERITA;
    return data.map((item: any) => ({ ...item,
      title: locale === "en" ? item.title_en || item.title : item.title,
      excerpt: locale === "en" ? item.excerpt_en || item.excerpt : item.excerpt,
      content: locale === "en" && item.content_en?.length ? item.content_en : item.content,
      caption: locale === "en" ? item.caption_en || item.caption : item.caption,
    })) as BeritaItem[];
  } catch { return INITIAL_BERITA; }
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
