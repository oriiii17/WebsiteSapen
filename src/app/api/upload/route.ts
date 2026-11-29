import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { hasAdminRequest } from "@/lib/admin-auth";

export async function POST(req: Request) {
  try {
    if (!hasAdminRequest(req)) {
      return NextResponse.json({ success: false, message: "Akses admin diperlukan." }, { status: 401 });
    }
    const body = await req.json();
    const contentType = typeof body.contentType === "string" ? body.contentType : "image/jpeg";
    if (!contentType.startsWith("image/")) return NextResponse.json({ success: false, message: "Format foto tidak valid." }, { status: 400 });
    const extension = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
    const cleanFileName = `berita-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${extension}`;
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.storage
      .from("sapen-assets")
      .createSignedUploadUrl(cleanFileName, { upsert: true });

    if (error) {
      console.error("Supabase Storage Error:", error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    const { data: urlData } = supabaseAdmin.storage
      .from("sapen-assets")
      .getPublicUrl(cleanFileName);

    return NextResponse.json({
      success: true,
      path: data.path,
      signedUrl: data.signedUrl,
      publicUrl: urlData.publicUrl,
      message: "URL unggahan foto siap.",
    });
  } catch (err: any) {
    console.error("Upload Error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal mengunggah foto." },
      { status: 500 }
    );
  }
}
