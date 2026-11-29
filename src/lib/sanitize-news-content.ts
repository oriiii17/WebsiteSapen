import sanitizeHtml from "sanitize-html";

export const NEWS_HTML_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "a"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  transformTags: { a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }, true) },
};

export function sanitizeNewsParagraphs(value: unknown): string[] {
  const paragraphs = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : typeof value === "string" ? value.split("\n\n") : [];
  return paragraphs.map((paragraph) => {
    const hasRichMarkup = /<\/?(?:p|br|strong|b|em|i|u|a)\b/i.test(paragraph);
    const cleaned = hasRichMarkup
      ? sanitizeHtml(paragraph, NEWS_HTML_OPTIONS)
      : paragraph.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return cleaned.trim();
  }).filter(Boolean);
}
