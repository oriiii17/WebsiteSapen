"use client";

import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";

export function RichTextEditor({ value, onChange, lang }: { value: string; onChange: (html: string) => void; lang: "id" | "en" }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState("");
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ link: false, underline: false }), Underline, Link.configure({ openOnClick: false, autolink: false, HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" } })],
    content: value,
    onUpdate: ({ editor: activeEditor }) => onChange(activeEditor.getHTML()),
    editorProps: { attributes: { class: "admin-news-richtext__content", lang, spellcheck: "true", "aria-label": lang === "id" ? "Isi berita" : "Article body" } },
  });

  useEffect(() => {
    if (editor && editor.getHTML() !== (value || "")) editor.commands.setContent(value || "");
  }, [editor, value]);

  const applyLink = () => {
    if (!editor) return;
    try {
      const parsed = new URL(url.trim());
      if (!["http:", "https:", "mailto:", "tel:"].includes(parsed.protocol)) return;
      editor.chain().focus().setLink({ href: parsed.href, target: "_blank", rel: "noopener noreferrer" }).run();
      setLinkOpen(false);
      setUrl("");
    } catch { /* Invalid URLs are left unapplied. */ }
  };

  return (
    <div className="admin-news-richtext">
      <div className="admin-news-richtext__toolbar" role="toolbar" aria-label={lang === "id" ? "Pemformatan isi berita" : "Article formatting"}>
        <button type="button" aria-pressed={editor?.isActive("bold")} onClick={() => editor?.chain().focus().toggleBold().run()}>Tebal</button>
        <button type="button" aria-pressed={editor?.isActive("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()}>Miring</button>
        <button type="button" aria-pressed={editor?.isActive("underline")} onClick={() => editor?.chain().focus().toggleUnderline().run()}>Garis bawah</button>
        <button type="button" onClick={() => { setUrl(editor?.getAttributes("link").href || ""); setLinkOpen((open) => !open); }}>Tautan</button>
        {linkOpen && <span className="admin-news-richtext__linkbox"><input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://, mailto:, tel:" aria-label="URL tautan" /><button type="button" onClick={applyLink}>Pasang</button><button type="button" onClick={() => { editor?.chain().focus().unsetLink().run(); setLinkOpen(false); }}>Hapus tautan</button></span>}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
