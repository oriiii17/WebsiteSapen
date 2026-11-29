type NewsFields = { title: string; excerpt: string; caption: string; content: string[] };
type TranslatedNewsFields = NewsFields;

export async function translateNewsFields(fields: NewsFields): Promise<TranslatedNewsFields> {
  const apiKey = process.env.DEEPL_API_KEY?.trim();
  if (!apiKey) throw new Error("DEEPL_API_KEY belum dikonfigurasi.");

  const translations: TranslatedNewsFields = { title: "", excerpt: "", caption: "", content: [] };
  const items: { field: "title" | "excerpt" | "caption" | "content"; index?: number; text: string }[] = [
    { field: "title", text: fields.title },
    { field: "excerpt", text: fields.excerpt },
    ...(fields.caption ? [{ field: "caption" as const, text: fields.caption }] : []),
    ...fields.content.map((text, index) => ({ field: "content" as const, index, text })),
  ];
  const endpoint = apiKey.endsWith(":fx") ? "https://api-free.deepl.com/v2/translate" : "https://api.deepl.com/v2/translate";
  const translatedItems: string[] = [];
  for (let offset = 0; offset < items.length; offset += 50) {
    const batch = items.slice(offset, offset + 50);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ source_lang: "ID", target_lang: "EN", tag_handling: "html", text: batch.map((item) => item.text) }),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`DeepL mengembalikan status ${response.status}.`);
    const result = await response.json();
    if (!Array.isArray(result.translations) || result.translations.length !== batch.length) throw new Error("Respons terjemahan DeepL tidak lengkap.");
    translatedItems.push(...result.translations.map((translation: { text?: string }) => String(translation.text || "")));
  }

  items.forEach((item, index) => {
    const translated = translatedItems[index];
    if (item.field === "content") translations.content[item.index!] = translated;
    else translations[item.field] = translated;
  });
  return translations;
}
