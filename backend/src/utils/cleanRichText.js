const sanitizeHtml = require("sanitize-html");

const cleanRichText = (value = "") => value?.includes("<") ? sanitizeHtml(value, {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "h1", "h2", "h3", "ul", "ol", "li", "a", "blockquote", "code", "pre", "hr"],
  allowedAttributes: { a: ["href"], p: ["style"], h1: ["style"], h2: ["style"], h3: ["style"], ol: ["start"] },
  allowedStyles: { "*": { "text-align": [/^(left|center|right|justify)$/] } },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
}) : (value ?? "");

module.exports = cleanRichText;
