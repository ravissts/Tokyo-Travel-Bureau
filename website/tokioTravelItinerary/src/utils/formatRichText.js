import DOMPurify from "dompurify";

export default function formatRichText(html) {
  const root = DOMPurify.sanitize(html, { RETURN_DOM: true });

  // Editors can save blank paragraphs containing only line breaks or formatting.
  for (const block of Array.from(root.querySelectorAll("p, div")).reverse()) {
    if (
      !block.closest("pre") &&
      !block.id &&
      !block.textContent.replace(/[\u200B\uFEFF]/g, "").trim() &&
      !block.querySelector(":not(br, span, strong, b, em, i, u, s)")
    ) {
      block.remove();
    }
  }

  return root.innerHTML;
}
