import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSupabase, getSupabaseAdmin } from "@/lib/supabase";
import { hasAdminRequest } from "@/lib/admin-auth";
import { INITIAL_BERITA } from "@/data/beritaData";
import { sanitizeNewsParagraphs } from "@/lib/sanitize-news-content";
import { translateNewsFields } from "@/lib/deepl-translate";

// 1. WAJIB HURUF BESAR: GET (Untuk mengambil daftar berita)
function localizeArticles(items: any[], locale: string) {
  if (locale !== "en") return items;
  return items.map((item) => {
    const title = typeof item.title_en === "string" ? item.title_en.trim() : "";
    const excerpt = typeof item.excerpt_en === "string" ? item.excerpt_en.trim() : "";
    const contentEn = Array.isArray(item.content_en) ? item.content_en.filter((part: unknown) => typeof part === "string" && part.trim()) : [];
    const caption = typeof item.caption_en === "string" ? item.caption_en.trim() : "";
    const hasIndonesianCaption = typeof item.caption === "string" && item.caption.trim();
    return {
      ...item,
      title: title || item.title,
      excerpt: excerpt || item.excerpt,
      content: contentEn.length ? contentEn : item.content,
      caption: caption || item.caption,
      translationFallback: !title || !excerpt || !contentEn.length || (Boolean(hasIndonesianCaption) && !caption),
    };
  });
}

function asParagraphs(value: unknown): string[] {
  return sanitizeNewsParagraphs(value);
}

function asGalleryUrls(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => {
    if (typeof item !== "string") return false;
    if (item.startsWith("/") && !item.startsWith("//")) return true;
    try { return ["http:", "https:"].includes(new URL(item).protocol); } catch { return false; }
  });
}

function refreshNewsPages(id?: string | number) {
  for (const locale of ["id", "en"]) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/berita`);
    if (id) revalidatePath(`/${locale}/berita/${id}`);
  }
}

async function translateOrFallback(fields: { title: string; excerpt: string; caption: string; content: string[] }) {
  try {
    const translated = await translateNewsFields(fields);
    return { title_en: translated.title, excerpt_en: translated.excerpt, caption_en: translated.caption, content_en: asParagraphs(translated.content), translationWarning: false };
  } catch (error) {
    console.warn("Terjemahan berita gagal; berita Indonesia tetap disimpan.", error instanceof Error ? error.message : "Unknown error");
    return { title_en: "", excerpt_en: "", caption_en: "", content_en: [] as string[], translationWarning: true };
  }
}

export async function GET(req: Request) {
  const locale = new URL(req.url).searchParams.get("lang") || "id";
  try {
    const { data, error } = await getSupabase()
      .from("berita")
      .select("*")
      .order("created_at", { ascending: false });

    // Jika Supabase belum ada data, gunakan data cadangan lokal
    if (error || !data || data.length === 0) {
      return NextResponse.json({ success: true, data: localizeArticles(INITIAL_BERITA || [], locale) });
    }

    return NextResponse.json({ success: true, data: localizeArticles(data, locale) });
  } catch (err) {
    return NextResponse.json({ success: true, data: localizeArticles(INITIAL_BERITA || [], locale) });
  }
}

// 2. WAJIB HURUF BESAR: POST (Untuk menyimpan berita baru ke Supabase)
export async function POST(req: Request) {
  try {
    if (!hasAdminRequest(req)) return NextResponse.json({ success: false, message: "Akses admin diperlukan." }, { status: 401 });
    const body = await req.json();

    if (!body.title || !body.excerpt) {
      return NextResponse.json(
        { success: false, message: "Judul dan ringkasan wajib diisi." },
        { status: 400 }
      );
    }

    const contentArray = asParagraphs(body.content);
    const caption = String(body.caption || "Dokumentasi kegiatan Kampung Sapen Yogyakarta.");
    const english = await translateOrFallback({ title: String(body.title), excerpt: String(body.excerpt), caption, content: contentArray });

    const { data, error } = await getSupabaseAdmin()
      .from("berita")
      .insert([
        {
          title: body.title,
          excerpt: body.excerpt,
          content: contentArray,
          title_en: english.title_en,
          excerpt_en: english.excerpt_en,
          content_en: english.content_en,
          caption_en: english.caption_en,
          category: body.category || "Berita Warga",
          author: body.author || "Admin Kampung Sapen",
          read_time: body.read_time || body.readTime || "2 min",
          date: body.date || new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }),
          image: body.image || "",
          gallery: asGalleryUrls(body.gallery),
          caption,
          views: 1,
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
    refreshNewsPages(data.id);

    return NextResponse.json({
      success: true,
      message: "Berita & foto berhasil tersimpan di Database Supabase!",
      translationWarning: english.translationWarning,
      data,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    if (!hasAdminRequest(req)) return NextResponse.json({ success: false, message: "Akses admin diperlukan." }, { status: 401 });
    const body = await req.json();
    const id = typeof body.id === "string" || typeof body.id === "number" ? String(body.id).trim() : "";
    if (!id || !body.title || !body.excerpt) {
      return NextResponse.json({ success: false, message: "Data berita tidak lengkap." }, { status: 400 });
    }
    const content = asParagraphs(body.content);
    const caption = String(body.caption || "Dokumentasi kegiatan Kampung Sapen Yogyakarta.");
    const english = await translateOrFallback({ title: String(body.title), excerpt: String(body.excerpt), caption, content });
    const { data, error } = await getSupabaseAdmin().from("berita").update({
      title: body.title,
      excerpt: body.excerpt,
      content,
      title_en: english.title_en,
      excerpt_en: english.excerpt_en,
      content_en: english.content_en,
      caption_en: english.caption_en,
      category: body.category || "Berita Warga",
      author: body.author || "Admin Kampung Sapen",
      read_time: body.read_time || body.readTime || "2 min",
      image: body.image || "",
      gallery: asGalleryUrls(body.gallery),
      caption,
    }).eq("id", id).select().single();
    if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    refreshNewsPages(id);
    return NextResponse.json({ success: true, data, translationWarning: english.translationWarning });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || "Terjadi kesalahan server." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    if (!hasAdminRequest(req)) return NextResponse.json({ success: false, message: "Akses admin diperlukan." }, { status: 401 });
    const id = new URL(req.url).searchParams.get("id")?.trim();
    if (!id) return NextResponse.json({ success: false, message: "ID berita tidak valid." }, { status: 400 });
    const { error } = await getSupabaseAdmin().from("berita").delete().eq("id", id);
    if (error) {
      console.error("Gagal menghapus berita di Supabase:", error.message);
      return NextResponse.json({ success: false, message: "Gagal menghapus berita." }, { status: 500 });
    }
    refreshNewsPages(id);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, message: "Terjadi kesalahan server." }, { status: 500 });
  }
}
