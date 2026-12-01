import { jsPDF } from "jspdf";

const label = (field) => field.replace(/([a-z\d])([A-Z])/g, "$1 $2")
  .replace(/[_-]+/g, " ").trim().replace(/^./, (initial) => initial.toUpperCase())
  .replace(/\b(id|pax|url)\b/gi, (word) => word.toUpperCase());
const imageUrl = (value) => typeof value === "string" && /^https?:\/\//i.test(value) && URL.canParse(value);
const nightsBetween = (start, end) => {
  if (typeof start !== "string" || typeof end !== "string") return undefined;
  const nights = (Date.parse(end.slice(0, 10)) - Date.parse(start.slice(0, 10))) / 86_400_000;
  return nights >= 0 ? nights : undefined;
};

function displayText(value) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (!/<\/?[a-z][^>]*>/i.test(value)) return String(value);
  const template = document.createElement("template");
  template.innerHTML = value;
  template.content.querySelectorAll("script,style").forEach((node) => node.remove());
  template.content.querySelectorAll("br,p,li,div,h1,h2,h3,h4,blockquote").forEach((node) => node.after("\n"));
  template.content.querySelectorAll("li").forEach((node) => node.prepend("- "));
  template.content.querySelectorAll("a").forEach((node) => {
    if (imageUrl(node.getAttribute("href"))) node.append(" (" + node.getAttribute("href") + ")");
  });
  return template.content.textContent.trim();
}

export async function buildClientPdf({ client, itineraries }) {
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 44;
  const footer = height - 52;
  const sheetWidth = width - margin * 2;
  const images = new Map();
  let y = 0;

  const pageHeader = () => {
    pdf.setFont("helvetica", "bold").setFontSize(10).setTextColor("#073F52");
    pdf.text("TOKIO TRAVEL BUREAU", margin, 38);
    pdf.setDrawColor("#C8DEE5").line(margin, 48, width - margin, 48);
    y = 68;
  };
  const ensureRoom = (space) => {
    if (y + space <= footer) return;
    pdf.addPage();
    pageHeader();
  };
  const writeText = (value, { depth = 0, size = 10, bold = false, color = "#243447", link } = {}) => {
    const left = margin + Math.min(depth, 7) * 12;
    const lineWidth = width - margin - left;
    const lineHeight = size * 1.4;
    const text = String(value);
    pdf.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
    if (/[^\x20-\x7e\r\n]/.test(text)) {
      const canvas = document.createElement("canvas");
      const scale = 2;
      canvas.width = Math.ceil(lineWidth * scale);
      canvas.height = Math.ceil(lineHeight * scale);
      const context = canvas.getContext("2d");
      context.scale(scale, scale);
      context.font = `${bold ? "bold" : "normal"} ${size}px Arial, "Noto Sans", sans-serif`;
      context.fillStyle = color;
      for (const paragraph of text.split(/\r?\n/)) {
        let line = "";
        const draw = () => {
          ensureRoom(lineHeight);
          context.clearRect(0, 0, lineWidth, lineHeight);
          context.fillText(line, 0, size);
          pdf.addImage(canvas, "PNG", left, y - size, lineWidth, lineHeight);
          if (link) pdf.link(left, y - size, lineWidth, lineHeight, { url: link });
          y += lineHeight;
        };
        for (const character of paragraph) {
          if (line && context.measureText(line + character).width > lineWidth) {
            draw();
            line = "";
          }
          line += character;
        }
        draw();
      }
      return;
    }
    for (const line of pdf.splitTextToSize(text, lineWidth)) {
      ensureRoom(lineHeight);
      pdf.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size).setTextColor(color);
      pdf.text(line, left, y);
      if (link) pdf.link(left, y - size, lineWidth, lineHeight, { url: link });
      y += lineHeight;
    }
  };

  const loadImage = async (url) => {
    try {
      const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(5000) });
      if (!response.ok) return null;
      const bitmap = await createImageBitmap(await response.blob());
      try {
        const factor = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * factor));
        canvas.height = Math.max(1, Math.round(bitmap.height * factor));
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        return { data: canvas.toDataURL("image/jpeg", 0.85), width: canvas.width, height: canvas.height };
      } finally {
        bitmap.close();
      }
    } catch {
      return null;
    }
  };

  const writeValue = async (name, value, depth, isImage = false) => {
    if (value == null || value === "" || (Array.isArray(value) && !value.length)) return;
    if (imageUrl(value) && isImage) {
      if (!images.has(value)) images.set(value, loadImage(value));
      const image = await images.get(value);
      if (image) {
        const left = margin + Math.min(depth, 7) * 12;
        const scale = Math.min((width - margin - left) / image.width, 220 / image.height, 1);
        const displayHeight = image.height * scale;
        ensureRoom(displayHeight + 32);
        writeText(name, { depth, bold: true });
        pdf.addImage(image.data, "JPEG", left, y, image.width * scale, displayHeight);
        y += displayHeight + 18;
      }
      writeText((image ? "Image source" : name) + ": " + value, { depth, size: 8, link: value });
      return;
    }
    if (typeof value === "object") {
      ensureRoom(54);
      writeText(name, { depth, bold: true, color: "#073F52" });
      if (Array.isArray(value)) {
        for (const [index, item] of value.entries()) await writeValue(String(index + 1), item, depth + 1, isImage);
      } else {
        for (const [field, item] of Object.entries(value)) {
          await writeValue(label(field), item, depth + 1, /images?|gallery|photos?/i.test(field) || (isImage && field === "url"));
        }
      }
      return;
    }
    const text = displayText(value);
    if (text) writeText(name + ": " + text, { depth });
  };

  pageHeader();
  writeText("Client itinerary report", { size: 21, bold: true, color: "#073F52" });
  writeText(client.fullName, { size: 14, bold: true });
  for (const [field, value] of Object.entries(client)) {
    if (field !== "_id" && field !== "fullName") await writeValue(label(field), value, 0);
  }
  y += 18;
  writeText("Assigned itineraries", { size: 16, bold: true, color: "#073F52" });
  if (!itineraries.length) writeText("No itineraries assigned to this client yet.");
  for (const [index, itinerary] of itineraries.entries()) {
    y += 12;
    ensureRoom(44);
    writeText(`${index + 1}. ${itinerary.itineraryName || itinerary.title || "Untitled itinerary"}`, { size: 13, bold: true, color: "#073F52" });
    const { totalDays, totalNights, ...savedDetails } = itinerary;
    const details = {
      totalDays: totalDays ?? itinerary.days?.length ?? 0,
      totalNights: totalNights ?? nightsBetween(itinerary.startDate, itinerary.endDate),
      ...savedDetails,
    };
    for (const [field, value] of Object.entries(details)) {
      if (field !== "itineraryName") await writeValue(field === "_id" ? "Assignment ID" : label(field), value, 0);
    }
  }
  for (let page = 1; page <= pdf.getNumberOfPages(); page += 1) {
    pdf.setPage(page);
    pdf.setDrawColor("#C8DEE5").line(margin, height - 40, margin + sheetWidth, height - 40);
    pdf.setFont("helvetica", "normal").setTextColor("#516475").setFontSize(9);
    pdf.text(`Page ${page} of ${pdf.getNumberOfPages()}`, width - margin, height - 26, { align: "right" });
  }
  return pdf;
}

export async function downloadClientPdf(report) {
  const pdf = await buildClientPdf(report);
  const clientId = String(report.client.clientId || report.client._id).replace(/[^a-z\d_-]/gi, "-");
  pdf.save(`client-${clientId}-itineraries.pdf`);
}
