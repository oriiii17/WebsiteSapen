"use client";

import "./admin-berita.css";
import { useSiteFeedback } from "../../../components/site-feedback";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import NextImage from "next/image";
import { WaveDivider } from "../../../components/wave-divider";
import { getSupabase } from "@/lib/supabase";
import { RichTextEditor } from "@/components/RichTextEditor";
import { 
  Plus, 
  Edit3, 
  Trash2, 
  Save, 
  ArrowLeft, 
  RefreshCw,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  BookOpen,
  X,
  Loader2,
  ListFilter
} from "lucide-react";

interface BeritaItem {
  id: number | string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  author: string;
  read_time?: string;
  views?: number;
  image: string;
  gallery?: string[];
  caption: string;
  content: string[];
  title_en?: string;
  excerpt_en?: string;
  content_en?: string[];
  caption_en?: string;
}

const DEFAULT_FALLBACK_IMAGE = "https://images.unsplash.com/photo-1544027993-37dbfe43562a?q=80&w=1000&auto=format&fit=crop";

function editorHtml(value: string | string[] | undefined) {
  const blocks = Array.isArray(value) ? value : (value || "").split("\n\n").filter(Boolean);
  return blocks.map((block) => /^\s*<(p|strong|b|em|i|u|a|br)\b/i.test(block) ? block : `<p>${block.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`).join("");
}

function editorParagraphs(value: string) {
  const parsed = new DOMParser().parseFromString(value, "text/html");
  return Array.from(parsed.body.children).map((element) => element.outerHTML).filter(Boolean);
}

// 👉 FUNGSI SAKTI: MENGOMPRESI FOTO KE FORMAT RINGAN & PASTI TAMPIL 👈
const compressImageFile = (file: File): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_SIDE = 1600;
        let width = img.width;
        let height = img.height;
        if (Math.max(width, height) > MAX_SIDE) {
          const ratio = MAX_SIDE / Math.max(width, height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);

        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Foto tidak dapat dikompresi.")), "image/jpeg", 0.85);
      };
      img.onerror = () => {
        reject(new Error("Foto tidak dapat dibaca."));
      };
    };
    reader.onerror = () => {
      reject(new Error("Foto tidak dapat dibaca."));
    };
  });
};

export default function AdminBeritaPastiGantiFoto() {
  const [activeTab, setActiveTab] = useState<"form" | "list">("form");
  const [beritaList, setBeritaList] = useState<BeritaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { notify, askConfirmation } = useSiteFeedback();

  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<number | string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Berita Warga");
  const [author, setAuthor] = useState("Admin Kampung Sapen");
  const [caption, setCaption] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [activeLanguage, setActiveLanguage] = useState<"id" | "en">("id");
  const [titleEn, setTitleEn] = useState("");
  const [excerptEn, setExcerptEn] = useState("");
  const [contentEn, setContentEn] = useState("");
  const [captionEn, setCaptionEn] = useState("");

  // Foto State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [galleryPhotos, setGalleryPhotos] = useState<{ src: string; file?: File }[]>([]);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Ambil Data Berita dari Database Supabase
  const fetchBerita = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/berita", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal memuat berita.");
      setBeritaList(result.data || []);
    } catch (e: any) {
      console.error("Gagal mengambil data:", e.message);
      notify("Gagal memuat daftar berita. Periksa koneksi lalu coba lagi.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBerita();
  }, []);

  const resetForm = () => {
    setIsEditing(false);
    setEditId(null);
    setTitle("");
    setCategory("Berita Warga");
    setAuthor("Admin Kampung Sapen");
    setCaption("");
    setExcerpt("");
    setContent("");
    setActiveLanguage("id");
    setTitleEn("");
    setExcerptEn("");
    setContentEn("");
    setCaptionEn("");
    setSelectedFile(null);
    setImagePreview("");
    setGalleryPhotos([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setImagePreview(URL.createObjectURL(file)); // Pratinjau langsung
    }
  };

  const handleGalleryFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const additions = Array.from(event.target.files || []).map((file) => ({ src: URL.createObjectURL(file), file }));
    setGalleryPhotos((current) => [...current, ...additions]);
    event.target.value = "";
  };

  const handleEditClick = (item: BeritaItem) => {
    setIsEditing(true);
    setEditId(item.id);
    setTitle(item.title);
    setCategory(item.category === "Berita Utama" ? "Berita Warga" : item.category);
    setAuthor(item.author);
    setImagePreview(item.image || DEFAULT_FALLBACK_IMAGE);
    setGalleryPhotos((item.gallery || []).map((src) => ({ src })));
    setSelectedFile(null);
    setCaption(item.caption || "");
    setExcerpt(item.excerpt || "");
    setContent(editorHtml(item.content));
    setTitleEn(item.title_en || "");
    setExcerptEn(item.excerpt_en || "");
    setContentEn(editorHtml(item.content_en));
    setCaptionEn(item.caption_en || "");
    setActiveLanguage("id");
    setActiveTab("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // PROSES SIMPAN / UPDATE BERITA DENGAN FOTO BARU
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !excerpt.trim() || !content.replace(/<[^>]*>/g, "").trim()) {
      notify("Judul, ringkasan, dan isi berita perlu diisi sebelum disimpan.", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const uploadPhoto = async (file: File) => {
        const compressedPhoto = await compressImageFile(file);
        const signedResponse = await fetch("/api/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contentType: compressedPhoto.type }) });
        const signedResult = await signedResponse.json();
        if (!signedResponse.ok || !signedResult.success) throw new Error(signedResult.message || "Gagal menyiapkan unggahan foto.");
        const { error: uploadError } = await getSupabase().storage.from("sapen-assets").uploadToSignedUrl(signedResult.path, signedResult.token, compressedPhoto, { contentType: compressedPhoto.type });
        if (uploadError) throw new Error(uploadError.message);
        return signedResult.imageUrl as string;
      };
      let finalPhotoData = imagePreview || DEFAULT_FALLBACK_IMAGE;

      // JIKA MEMILIH FILE BARU -> KOMPRESI LANGSUNG
      if (selectedFile) {
        finalPhotoData = await uploadPhoto(selectedFile);
      }

      const galleryUrls = await Promise.all(galleryPhotos.map((photo) => photo.file ? uploadPhoto(photo.file) : photo.src));
      const paragrafArray = editorParagraphs(content);
      const paragrafArrayEn = editorParagraphs(contentEn);

      if (isEditing && editId) {
        // Update baris di database Supabase
        const response = await fetch("/api/berita", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editId,
            title,
            category,
            author: author || "Admin Kampung Sapen",
            image: finalPhotoData, // Foto baru yang sudah dikompresi
            gallery: galleryUrls,
            caption: caption || "Dokumentasi kegiatan Kampung Sapen.",
            excerpt,
            content: paragrafArray,
            title_en: titleEn,
            excerpt_en: excerptEn,
            content_en: paragrafArrayEn,
            caption_en: captionEn,
          }),
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || "Gagal memperbarui berita.");

        // Langsung ubah tampilan lokal seketika
        setBeritaList((prev) =>
          prev.map((b) => (b.id === editId ? { ...b, title, image: finalPhotoData, gallery: galleryUrls, category, excerpt, title_en: titleEn, excerpt_en: excerptEn, content_en: paragrafArrayEn, caption_en: captionEn } : b))
        );

        notify("Berita berhasil diperbarui.", "success");
      } else {
        // Buat Berita Baru
        const response = await fetch("/api/berita", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              title,
              category,
              author: author || "Admin Kampung Sapen",
              image: finalPhotoData,
              gallery: galleryUrls,
              caption: caption || "Dokumentasi kegiatan Kampung Sapen.",
              excerpt,
              content: paragrafArray,
              title_en: titleEn,
              excerpt_en: excerptEn,
              content_en: paragrafArrayEn,
              caption_en: captionEn,
              views: 1,
              read_time: "2 min",
              date: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }),
          }),
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || "Gagal menyimpan berita.");
        notify("Berita berhasil diterbitkan.", "success");
      }

      resetForm();
      await fetchBerita();
      setActiveTab("list");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Gagal menyimpan berita.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number | string, title: string) => {
    const accepted = await askConfirmation({
      title: `Hapus berita '${title}'?`,
      description: "Tindakan ini tidak bisa dibatalkan.",
      confirmLabel: "Hapus berita",
      danger: true,
    });
    if (!accepted) return;
    try {
      const response = await fetch(`/api/berita?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal menghapus berita.");
      setBeritaList((prev) => prev.filter((b) => b.id !== id));
      notify("Berita berhasil dihapus.", "success");
    } catch {
      notify("Gagal menghapus berita. Periksa koneksi lalu coba lagi.", "error");
    }
  };

  const cleanList = Array.isArray(beritaList) ? beritaList : [];

  return (
    <div className="admin-news-page">
      
      {/* HEADER DASBOR */}
      <header className="admin-news-header">
        <div className="admin-news-header__identity">
          <div className="admin-news-header__mark">
            <NextImage src="/images/sapen-logo-2x.png" width={225} height={88} alt="Logo Kampung Sapen" priority />
          </div>
          <div>
            <h1>Kelola berita warga</h1>
            <p>Pusat redaksi dan publikasi Kampung Sapen</p>
          </div>
        </div>

        <Link 
          href="/" 
          className="admin-news-header__back"
        >
          <ArrowLeft aria-hidden="true" size={17} /> Kembali ke portal
        </Link>
      </header>

      <WaveDivider className="admin-news-wave" />

      {/* CONTAINER FORMULIR LEBAR */}
      <main className="admin-news-main">
        
        {/* TAB PILIHAN */}
        <div className="admin-news-tabs" role="tablist" aria-label="Bagian pengelolaan berita">
          <button
            onClick={() => setActiveTab("form")}
            className={`admin-news-tab${activeTab === "form" ? " is-active" : ""}`}
            role="tab"
            aria-selected={activeTab === "form"}
          >
            <Plus aria-hidden="true" size={18} />
            <span>{isEditing ? "Mode edit berita" : "Tulis berita baru"}</span>
          </button>

          <button
            onClick={() => setActiveTab("list")}
            className={`admin-news-tab${activeTab === "list" ? " is-active" : ""}`}
            role="tab"
            aria-selected={activeTab === "list"}
          >
            <ListFilter aria-hidden="true" size={18} />
            <span>Daftar berita ({cleanList.length})</span>
          </button>
        </div>

        {/* TAB 1: FORMULIR TULIS / EDIT BERITA */}
        {activeTab === "form" && (
          <section className="admin-news-panel">
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #f1f5f9", paddingBottom: "16px", marginBottom: "28px" }}>
              <div>
                <span className={`admin-news-mode${isEditing ? " is-editing" : ""}`}>
                  {isEditing ? "MODE EDIT BERITA" : "FORMULIR BERITA BARU"}
                </span>
                <h2>
                  {isEditing ? "Ubah Data & Ganti Foto Berita" : "Tulis Berita Baru untuk Warga Kampung Sapen"}
                </h2>
              </div>

              {isEditing && (
                <button
                  onClick={resetForm}
                  className="admin-news-cancel"
                >
                  <X style={{ width: 14, height: 14 }} /> Batal Mengedit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <div className="admin-news-tabs admin-news-language-tabs" role="tablist" aria-label="Bahasa konten berita">
                <button type="button" role="tab" aria-selected={activeLanguage === "id"} onClick={() => setActiveLanguage("id")} className={`admin-news-tab${activeLanguage === "id" ? " is-active" : ""}`}>
                  <span>Indonesia · Wajib</span>
                </button>
                <button type="button" role="tab" aria-selected={activeLanguage === "en"} onClick={() => setActiveLanguage("en")} className={`admin-news-tab${activeLanguage === "en" ? " is-active" : ""}`}>
                  <span>English · Opsional</span>
                </button>
              </div>
              
              {/* SEKSI 1: INFORMASI UTAMA */}
              <section className="admin-news-section">
                <h3>
                  <FileText style={{ width: 18, height: 18 }} />
                  <span>Judul dan penulis berita</span>
                </h3>

                <div style={{ marginBottom: "18px" }}>
                  <label style={{ display: "block", fontSize: "13.5px", fontWeight: 800, color: "#1e293b", marginBottom: "8px" }}>
                      {activeLanguage === "id" ? "Judul Lengkap Berita *" : "Judul Berita (English, opsional)"}
                  </label>
                  <input
                    type="text"
                    placeholder={activeLanguage === "id" ? "Contoh: Kerja Bakti Saluran Air RT 01-03 Sapen..." : "Example: Community Clean-up in Kampung Sapen..."}
                    value={activeLanguage === "id" ? title : titleEn}
                    onChange={(e) => activeLanguage === "id" ? setTitle(e.target.value) : setTitleEn(e.target.value)}
                    className="admin-news-field"
                    required={activeLanguage === "id"}
                    lang={activeLanguage}
                    spellCheck
                  />
                </div>

                <div className="admin-news-field-grid">
                  <div>
                    <label style={{ display: "block", fontSize: "13.5px", fontWeight: 800, color: "#1e293b", marginBottom: "8px" }}>
                      Kategori Berita
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="admin-news-field"
                    >
                      <option value="Berita Warga">Berita Warga</option>
                      <option value="Pengumuman">Pengumuman</option>
                      <option value="Kepemudaan">Kepemudaan</option>
                      <option value="Olahraga">Olahraga</option>
                      <option value="Pemberdayaan">Pemberdayaan</option>
                    </select>
                    <small className="admin-news-help">Berita Warga (kegiatan dan peristiwa warga), Pengumuman (informasi resmi dan penting), Kepemudaan (karang taruna, remaja, KKN), Olahraga (pertandingan dan lomba), Pemberdayaan (usaha warga, bank sampah, pelatihan, lingkungan).</small>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13.5px", fontWeight: 800, color: "#1e293b", marginBottom: "8px" }}>
                      Penulis / Redaksi
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Admin Kampung Sapen"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      className="admin-news-field"
                    />
                  </div>
                </div>
              </section>

              {/* Foto sampul dan dokumentasi */}
              <section className="admin-news-section">
                <h3>
                  <ImageIcon style={{ width: 18, height: 18 }} />
                  <span>Foto berita</span>
                </h3>
                <div className="admin-news-photo-columns">
                  <div>
                    <strong>Foto Sampul</strong>
                    <small className="admin-news-help">Satu foto untuk kartu berita dan slider.</small>
                    <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFileChange} className="admin-news-file-input" />
                    {imagePreview ? <div className="admin-news-preview"><img src={imagePreview} alt="Preview foto sampul" className="admin-news-preview__image" /><button type="button" className="admin-news-remove-photo" onClick={() => { setSelectedFile(null); setImagePreview(""); if (fileInputRef.current) fileInputRef.current.value = ""; }}><X size={16} /> Hapus foto sampul</button></div> : <button type="button" onClick={() => fileInputRef.current?.click()} className="admin-news-upload"><UploadCloud size={30} /><strong>Pilih Foto Sampul</strong></button>}
                  </div>
                  <div>
                    <strong>Foto Dokumentasi</strong>
                    <small className="admin-news-help">Bisa pilih beberapa foto. Geser urutannya dengan tombol panah.</small>
                    <input type="file" ref={galleryInputRef} accept="image/*" multiple onChange={handleGalleryFiles} className="admin-news-file-input" />
                    <button type="button" onClick={() => galleryInputRef.current?.click()} className="admin-news-upload"><UploadCloud size={30} /><strong>Tambah Foto Dokumentasi</strong></button>
                    <div className="admin-news-gallery-previews">{galleryPhotos.map((photo, index) => <div className="admin-news-gallery-preview" key={`${photo.src}-${index}`}><img src={photo.src} alt={`Foto dokumentasi ${index + 1}`} /><div><button type="button" aria-label="Pindah ke kiri" disabled={index === 0} onClick={() => setGalleryPhotos((current) => { const next = [...current]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; return next; })}>←</button><button type="button" aria-label="Pindah ke kanan" disabled={index === galleryPhotos.length - 1} onClick={() => setGalleryPhotos((current) => { const next = [...current]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; return next; })}>→</button><button type="button" aria-label="Hapus foto" onClick={() => setGalleryPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))}>Hapus</button></div></div>)}</div>
                  </div>
                </div>

                <div style={{ marginTop: "16px" }}>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                    {activeLanguage === "id" ? "Keterangan Foto (Caption)" : "Keterangan Foto (English, opsional)"}
                  </label>
                  <input
                    type="text"
                    placeholder={activeLanguage === "id" ? "Contoh: Dokumentasi kegiatan warga Kampung Sapen." : "Example: Documentation of a community activity in Kampung Sapen."}
                    value={activeLanguage === "id" ? caption : captionEn}
                    onChange={(e) => activeLanguage === "id" ? setCaption(e.target.value) : setCaptionEn(e.target.value)}
                    className="admin-news-field"
                  />
                </div>
              </section>

              {/* SEKSI 3: ISI ARTIKEL */}
              <section className="admin-news-section">
                <h3>
                  <BookOpen style={{ width: 18, height: 18 }} />
                  <span>Isi artikel</span>
                </h3>

                <div style={{ marginBottom: "18px" }}>
                  <label style={{ display: "block", fontSize: "13.5px", fontWeight: 800, color: "#1e293b", marginBottom: "8px" }}>
                    {activeLanguage === "id" ? "Ringkasan Singkat (Tampil di Halaman Depan) *" : "Ringkasan Berita (English, opsional)"}
                  </label>
                  <textarea
                    rows={2}
                    placeholder={activeLanguage === "id" ? "Tulis 1-2 kalimat ringkasan pengantar..." : "Write a short English summary..."}
                    value={activeLanguage === "id" ? excerpt : excerptEn}
                    onChange={(e) => activeLanguage === "id" ? setExcerpt(e.target.value) : setExcerptEn(e.target.value)}
                    className="admin-news-field admin-news-field--multiline"
                    required={activeLanguage === "id"}
                    lang={activeLanguage}
                    spellCheck
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13.5px", fontWeight: 800, color: "#1e293b", marginBottom: "8px" }}>
                    {activeLanguage === "id" ? "Isi Berita Lengkap * (Enter 2x untuk Paragraf Baru)" : "Isi Berita Lengkap (English, opsional)"}
                  </label>
                  <RichTextEditor key={activeLanguage} value={activeLanguage === "id" ? content : contentEn} onChange={activeLanguage === "id" ? setContent : setContentEn} lang={activeLanguage} />
                </div>
              </section>

              {/* TOMBOL SIMPAN */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`admin-news-submit${isEditing ? " is-editing" : ""}`}
              >
                {isSubmitting ? (
                  <>
            <Loader2 className="animate-spin" aria-hidden="true" size={20} />
                    <span>Sedang Menyimpan Foto & Berita ke Supabase...</span>
                  </>
                ) : (
                  <>
                    <Save aria-hidden="true" size={20} />
                    <span>{isEditing ? "Simpan Perubahan ke Database" : "Terbitkan Berita Baru ke Website"}</span>
                  </>
                )}
              </button>

            </form>
          </section>
        )}

        {/* TAB 2: DAFTAR BERITA DATABASE */}
        {activeTab === "list" && (
          <section className="admin-news-panel admin-news-list-panel">
            <div className="admin-news-list-heading">
              <div>
                <h2>Daftar berita aktif</h2>
                <p>Artikel yang saat ini terbit di portal warga.</p>
              </div>

              <button
                onClick={fetchBerita}
                className="admin-news-refresh"
              >
                <RefreshCw aria-hidden="true" size={16} /> Segarkan daftar
              </button>
            </div>

            {loading ? (
              <div className="admin-news-empty"><Loader2 aria-hidden="true" size={20} /> Memuat daftar berita…</div>
            ) : cleanList.length === 0 ? (
              <div className="admin-news-empty">Belum ada berita. Tulis berita pertama untuk warga.</div>
            ) : (
              <div className="admin-news-list">
                {cleanList.map((item) => (
                  <div
                    key={item.id}
                    className="admin-news-item"
                  >
                    <div className="admin-news-item__story">
                      <img
                        key={item.image}
                        src={item.image || DEFAULT_FALLBACK_IMAGE}
                        alt=""
                        className="admin-news-item__image"
                      />
                      <div className="admin-news-item__copy">
                        <span className="admin-news-item__category">{item.category}</span>
                        <h3>
                          {item.title}
                        </h3>
                        <span className="admin-news-item__date">{item.date} • Oleh {item.author}</span>
                      </div>
                    </div>

                    <div className="admin-news-item__actions">
                      <button
                        onClick={() => handleEditClick(item)}
                        className="admin-news-action"
                      >
                        <Edit3 aria-hidden="true" size={16} /> Edit berita
                      </button>

                      <button
                        onClick={() => handleDelete(item.id, item.title)}
                        className="admin-news-action is-delete"
                      >
                        <Trash2 aria-hidden="true" size={16} /> Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

      </main>
    </div>
  );
}
