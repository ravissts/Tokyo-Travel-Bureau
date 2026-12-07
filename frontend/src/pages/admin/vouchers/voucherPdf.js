import { jsPDF } from "jspdf";
import { formatDate, guestSummary, nightsBetween, richSections, roomCategoryLabel, roomGuestLabel, voucherCompanyName } from "./voucherContent.js";

const margin = 36;
const pageBorderInset = 16;
const pad = 10;
const lineHeight = 14;
const textSize = 10;
const primary = "#073F52";
const ink = "#063D54";
const secondary = "#0D546A";
const border = "#CCE3E9";
const pale = "#E9F6F9";
const white = "#FFFFFF";
const needsCanvas = (text) => /[^\x20-\x7E\xA0-\xFF\u2018\u2019\u201C\u201D\u2013\u2014\u2022\r\n]/.test(text);

function pdfColor(value) {
  if (/^#[\da-f]{6}$/i.test(value ?? "")) return value;
  if (/^#[\da-f]{3}$/i.test(value ?? "")) return "#" + [...value.slice(1)].map((digit) => digit.repeat(2)).join("");
  const rgb = /^rgb\(\s*(\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})\s*\)$/i.exec(value ?? "");
  return rgb && rgb.slice(1).every((channel) => Number(channel) <= 255)
    ? "#" + rgb.slice(1).map((channel) => Number(channel).toString(16).padStart(2, "0")).join("")
    : undefined;
}

export function buildVoucherPdf(voucher, logo) {
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true, precision: 8 });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const width = pageWidth - 2 * margin;
  const right = margin + width;
  const top = 108;
  const bottom = pageHeight - 62;
  let y = top;
  let canvas;
  pdf.setProperties({ title: `E-Voucher | ${voucherCompanyName}`, author: voucherCompanyName });

  function font(bold, size = textSize, color = ink, italic = false, fixed = false) {
    const style = (bold ? "bold" : "") + (italic ? "italic" : "");
    pdf.setFont(fixed ? "courier" : "helvetica", style || "normal").setFontSize(size).setTextColor(color);
  }
  function context(bold, size, italic, fixed) {
    canvas ??= document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    ctx.font = `${italic ? "italic " : ""}${bold ? "bold " : ""}${size}px ${fixed ? "monospace" : 'Arial, "Noto Sans", sans-serif'}`;
    return ctx;
  }
  function wrap(value, available, bold = false, size = textSize) {
    font(bold, size);
    if (!needsCanvas(value)) return pdf.splitTextToSize(value, available);
    const ctx = context(bold, size);
    return value.split(/\r?\n/).flatMap((paragraph) => {
      const lines = [];
      let line = "";
      for (const character of paragraph) {
        if (line && ctx.measureText(line + character).width > available) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
      lines.push(line);
      return lines;
    });
  }
  function draw(value, x, baseline, bold = false, size = textSize, color = ink, align = "left", italic = false, fixed = false) {
    font(bold, size, color, italic, fixed);
    if (!needsCanvas(value)) {
      pdf.text(value, x, baseline, { align });
      return;
    }
    const scale = 3;
    const textWidth = Math.ceil(context(bold, size, italic, fixed).measureText(value).width) + 2;
    canvas.width = textWidth * scale;
    canvas.height = Math.ceil(size * 1.65 * scale);
    const ctx = context(bold, size, italic, fixed);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.fillText(value, 0, size);
    const left = align === "right" ? x - textWidth : x;
    pdf.addImage(canvas, "PNG", left, baseline - size, textWidth, canvas.height / scale);
  }
  function nextPage() {
    pdf.addPage();
    y = top;
  }
  function ensure(space) {
    if (y + space > bottom) nextPage();
  }
  function richText(body) {
    const blockTags = new Set(["P", "H1", "H2", "H3", "UL", "OL", "BLOCKQUOTE", "PRE", "HR"]);
    const measure = (text, style, size) => {
      const { bold, italic, fixed } = style;
      if (needsCanvas(text)) return context(bold, size, italic, fixed).measureText(text).width;
      font(bold, size, ink, italic, fixed);
      return pdf.getTextWidth(text);
    };

    function inline(node, style, tokens) {
      if (node.nodeType === 3) {
        tokens.push({ text: node.nodeValue, style });
        return;
      }
      const tag = node.tagName;
      if (tag === "BR") {
        tokens.push({ text: "\n", style });
        return;
      }
      const href = tag === "A" ? node.getAttribute("href") : style.href;
      const nextStyle = {
        bold: style.bold || tag === "B" || tag === "STRONG",
        italic: style.italic || tag === "I" || tag === "EM",
        underline: style.underline || tag === "U" || tag === "A",
        strike: style.strike || tag === "S",
        fixed: style.fixed || tag === "CODE",
        color: pdfColor(node.style?.color) ?? pdfColor(tag === "FONT" ? node.getAttribute("color") : undefined) ?? style.color,
        highlight: pdfColor(node.style?.backgroundColor) ?? (tag === "MARK" ? pale : style.highlight),
        href: href && /^(https?:|mailto:|tel:)/i.test(href) ? href : undefined,
      };
      node.childNodes.forEach((child) => inline(child, nextStyle, tokens));
    }

    function block(nodes, x, { size = textSize, bold = false, align = "left", fixed = false } = {}) {
      const available = right - pad - x - 2;
      const leading = Math.max(lineHeight, size * 1.2);
      const tokens = [];
      nodes.forEach((node) => inline(node, { bold, fixed }, tokens));
      let line = [];
      let used = 0;
      let space;
      function flush(final = false) {
        ensure(leading + pad);
        let cursor = x + (align === "right" ? available - used : align === "center" ? (available - used) / 2 : 0);
        const spaces = line.filter(({ text }) => text === " ").length;
        const extra = align === "justify" && !final && spaces ? (available - used) / spaces : 0;
        const baseline = y + size;
        for (const { text, style, width: partWidth } of line) {
          const color = style.color ?? (style.href ? secondary : ink);
          const advance = partWidth + (text === " " ? extra : 0);
          if (style.highlight) pdf.setFillColor(style.highlight).rect(cursor, y, advance, leading, "F");
          draw(text, cursor, baseline, style.bold, size, color, "left", style.italic, style.fixed);
          pdf.setDrawColor(color).setLineWidth(0.45);
          if (style.underline) pdf.line(cursor, baseline + 1, cursor + partWidth, baseline + 1);
          if (style.strike) pdf.line(cursor, baseline - size * 0.3, cursor + partWidth, baseline - size * 0.3);
          if (style.href) pdf.link(cursor, y, partWidth, leading, { url: style.href });
          cursor += advance;
        }
        y += leading;
        line = [];
        used = 0;
        space = undefined;
      }
      function append(text, style, partWidth) {
        line.push({ text, style, width: partWidth });
        used += partWidth;
      }
      for (const { text, style } of tokens) {
        for (const word of text.match(/\r?\n|[^\S\r\n]+|\S+/g) ?? []) {
          if (word.includes("\n")) {
            flush(true);
          } else if (!word.trim() && !fixed) {
            if (line.length) space = { style, width: measure(" ", style, size) };
          } else {
            const wordWidth = measure(word, style, size);
            if (used && used + (space?.width ?? 0) + wordWidth > available) flush();
            if (space) {
              append(" ", space.style, space.width);
              space = undefined;
            }
            if (wordWidth <= available) append(word, style, wordWidth);
            else {
              for (const character of word) {
                const characterWidth = measure(character, style, size);
                if (used && used + characterWidth > available) flush();
                append(character, style, characterWidth);
              }
            }
          }
        }
      }
      flush(true);
    }

    function render(node, x = margin + pad) {
      const tag = node.tagName;
      if (tag === "UL" || tag === "OL") {
        let index = Number(node.getAttribute("start")) || 1;
        const contentX = Math.min(x + 26, margin + width / 2);
        for (const item of node.children) {
          const marker = tag === "OL" ? `${index++}.` : "•";
          const children = [...item.childNodes];
          const first = children.shift();
          ensure(lineHeight + pad);
          draw(marker, contentX - 24, y + textSize);
          if (first?.tagName === "P") block([...first.childNodes], contentX, { align: first.style.textAlign });
          else block(first ? [first] : [], contentX);
          children.filter((child) => child.nodeType !== 3 || child.nodeValue.trim()).forEach((child) => render(child, contentX));
        }
      } else if (tag === "BLOCKQUOTE") {
        node.childNodes.forEach((child) => render(child, Math.min(x + 14, margin + width / 2)));
      } else if (tag === "HR") {
        ensure(2 * pad);
        pdf.setDrawColor(border).setLineWidth(0.5).line(x, y + pad, right - pad, y + pad);
        y += 2 * pad;
      } else if (blockTags.has(tag)) {
        const heading = { H1: 16, H2: 14, H3: 12 }[tag];
        if (heading) ensure(heading * 1.2 + lineHeight + 2 * pad);
        block([node], x, { size: heading, bold: Boolean(heading), align: node.style.textAlign, fixed: tag === "PRE" });
        y += 3;
      } else if (node.nodeType !== 3 || node.nodeValue.trim()) {
        block([node], x);
      }
    }

    body.childNodes.forEach((node) => render(node));
  }
  const image = pdf.getImageProperties(logo);
  const logoScale = Math.min(170 / image.width, 36 / image.height);
  const logoWidth = image.width * logoScale;
  const logoHeight = image.height * logoScale;

  function drawHeader() {
    pdf.addImage(logo, "PNG", margin, 30, logoWidth, logoHeight, "voucher-logo");
    draw(voucherCompanyName, margin, 78, true, 11, primary);
    draw("E-VOUCHER", right, 61, true, 27, primary, "right");
    pdf.setDrawColor(border).setLineWidth(0.8).line(margin, 92, right, 92);
  }

  function drawFooter(page, total) {
    pdf.setDrawColor(border).setLineWidth(0.8).line(margin, pageHeight - 47, right, pageHeight - 47);
    draw(voucherCompanyName, margin, pageHeight - 30, true, 9, primary);
    const website = "tokyotravelbureau.com";
    const websiteX = margin + width / 2;
    draw(website, websiteX, pageHeight - 30, false, 9, secondary, "center");
    const websiteWidth = pdf.getTextWidth(website);
    pdf.link(websiteX - websiteWidth / 2, pageHeight - 40, websiteWidth, 13, { url: "https://tokyotravelbureau.com/" });
    draw(`Page ${page} of ${total}`, right, pageHeight - 30, false, 9, ink, "right");
  }

  function sectionHeading(label, followingHeight = lineHeight) {
    const height = 27;
    ensure(height + followingHeight + pad);
    pdf.setFillColor(pale).roundedRect(margin, y, width, height, 5, 5, "F");
    draw(label, margin + pad, y + 18, true, 11, primary);
    y += height + pad;
  }

  // Keep values together where possible and split exceptionally long cards into bounded page segments.
  function cards(entries, { highlighted = false, keepTogether = true } = {}) {
    const gap = 8;
    const cardWidth = (width - gap * (entries.length - 1)) / entries.length;
    const columns = entries.map(({ label, blocks }) => ({
      label,
      lines: blocks.flatMap(({ value, size = textSize, bold = false }) =>
        wrap(String(value ?? ""), cardWidth - 2 * pad - 2, bold, size).map((line) =>
          ({ line, size, bold, height: Math.max(lineHeight, size + 5) }))),
      offset: 0,
    }));
    const chrome = 2 * pad + (entries.some(({ label }) => label) ? 13 : 0);
    const maxHeight = bottom - top;
    const needed = Math.max(...columns.map(({ lines }) => lines.reduce((sum, line) => sum + line.height, 0))) + chrome;
    ensure(keepTogether ? Math.min(needed, maxHeight) : chrome + Math.max(...columns.map(({ lines }) => lines[0].height)));
    while (columns.some(({ lines, offset }) => offset < lines.length)) {
      const available = bottom - y - chrome;
      const segments = columns.map(({ lines, offset }) => {
        let height = 0;
        let end = offset;
        while (end < lines.length && height + lines[end].height <= available) {
          height += lines[end++].height;
        }
        return { height, end, lines: lines.slice(offset, end) };
      });
      const height = chrome + Math.max(...segments.map((segment) => segment.height));
      columns.forEach((column, index) => {
        const segment = segments[index];
        if (!segment.lines.length) return;
        const x = margin + index * (cardWidth + gap);
        pdf.setFillColor(highlighted ? pale : white).setDrawColor(border).setLineWidth(0.6)
          .roundedRect(x, y, cardWidth, height, 5, 5, "FD");
        let cursor = y + pad;
        if (column.label) {
          draw(column.label, x + pad, cursor + 8, true, 8, secondary);
          cursor += 13;
        }
        for (const { line, size, bold, height: lineBox } of segment.lines) {
          draw(line, x + pad, cursor + size, bold, size, bold ? primary : ink);
          cursor += lineBox;
        }
        column.offset = segment.end;
      });
      y += height + 8;
      if (columns.some(({ lines, offset }) => offset < lines.length)) nextPage();
    }
  }
  const metric = (label, value) => ({ label, blocks: [{ value, bold: true, size: 12 }] });

  drawHeader();
  cards([
    metric("VOUCHER NUMBER", voucher.voucherNumber),
    metric("BOOKING REFERENCE", voucher.bookingReference),
  ], { highlighted: true });

  sectionHeading("ACCOMMODATION DETAILS", 40);
  const hotelBlocks = [
    { value: voucher.hotelName, size: 14, bold: true },
    { value: voucher.hotelAddress },
    { value: "Tel: " + voucher.hotelPhone },
  ];
  if (voucher.hotelEmail) hotelBlocks.push({ value: voucher.hotelEmail });
  cards([{ blocks: hotelBlocks }], { keepTogether: false });

  cards([
    metric("LEAD GUEST NAME", voucher.leadGuest),
    metric("NUMBER OF GUESTS", guestSummary(voucher)),
  ]);
  cards([
    metric("CHECK-IN DATE", formatDate(voucher.checkIn)),
    metric("CHECK-OUT DATE", formatDate(voucher.checkOut)),
    metric("NO. OF NIGHTS", String(nightsBetween(voucher.checkIn, voucher.checkOut)).padStart(2, "0")),
    metric("NO. OF ROOMS", String(voucher.rooms.length)),
  ], { highlighted: true });

  const columns = [width * 0.12, width * 0.48, width * 0.40];
  const columnsX = [margin, margin + columns[0], right - columns[2]];
  const headerHeight = 27;
  function tableHeader() {
    pdf.setFillColor(primary).roundedRect(margin, y, width, headerHeight, 4, 4, "F");
    ["Room", "Guest Name", "Room Category & Meal Type"].forEach((label, index) => {
      draw(label, columnsX[index] + pad, y + 17, true, 10, white);
    });
    y += headerHeight;
  }

  const minimumRow = lineHeight + 2 * pad;
  const guestsById = new Map(voucher.guests?.map((guest) => [guest.id, guest]));
  let tableStarted = false;
  for (const [index, room] of voucher.rooms.entries()) {
    const cells = [String(index + 1), roomGuestLabel(room, guestsById), roomCategoryLabel(room)]
      .map((value, column) => wrap(value, columns[column] - 2 * pad - 2, column === 0));
    const lines = Math.max(...cells.map((cell) => cell.length));
    const rowHeight = lines * lineHeight + 2 * pad;
    const available = bottom - y - (tableStarted ? 0 : headerHeight);
    if (available < minimumRow || (rowHeight > available && rowHeight <= bottom - top - headerHeight)) {
      nextPage();
      tableStarted = false;
    }
    if (!tableStarted) {
      tableHeader();
      tableStarted = true;
    }
    let offset = 0;
    while (offset < lines) {
      if (y + minimumRow > bottom) {
        nextPage();
        tableHeader();
      }
      const count = Math.min(lines - offset, Math.floor((bottom - y - 2 * pad) / lineHeight));
      const height = count * lineHeight + 2 * pad;
      pdf.setFillColor(index % 2 ? pale : white).setDrawColor(border).setLineWidth(0.5)
        .rect(margin, y, width, height, "FD");
      cells.forEach((cell, column) => {
        const portion = offset && column === 0 ? cell : cell.slice(offset, offset + count);
        portion.forEach((line, row) => {
          draw(line, columnsX[column] + pad, y + pad + textSize + row * lineHeight, column === 0);
        });
      });
      y += height;
      offset += count;
    }
  }
  y += 12;

  for (const [key, label, heading = label] of richSections) {
    if (!voucher[key]) continue;
    const body = new DOMParser().parseFromString(voucher[key], "text/html").body;
    if (!body.textContent.trim() && !body.querySelector("hr")) continue;
    sectionHeading(heading, 34);
    richText(body);
    y += 12;
  }

  const total = pdf.getNumberOfPages();
  for (let page = 1; page <= total; page++) {
    pdf.setPage(page);
    drawFooter(page, total);
    pdf.setDrawColor(primary).setLineWidth(0.5).rect(
      pageBorderInset, pageBorderInset,
      pageWidth - 2 * pageBorderInset, pageHeight - 2 * pageBorderInset,
      "S",
    );
  }
  return pdf;
}
