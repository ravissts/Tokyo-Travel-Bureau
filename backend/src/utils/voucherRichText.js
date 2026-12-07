const cleanRichText = require("./cleanRichText");

const richFields = ["hotelRemarksHtml", "specialRequestsHtml", "termsHtml"];
const maxRichTextLength = 450_000;
const escape = (value) => value.replace(/[&<>]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character]);
const paragraph = (value) => value ? "<p>" + escape(value).replace(/\r?\n/g, "<br>") + "</p>" : "";

function voucherRichText(voucher) {
  const policy = voucher.policy ?? {};
  const roomRemarks = voucher.rooms?.map((room, index) =>
    paragraph(room.remarks ? `Room ${index + 1} :- ${room.remarks}` : "") + paragraph(policy.taxNote)
  ).join("") ?? "";
  const legacyTerms = [
    ["", policy.terms],
    ["Passenger Comments/Complaints", policy.complaints],
    ["Cancellation/Refunds", policy.cancellation],
    ["Responsibility", policy.responsibility],
    ["", policy.declaration],
  ].map(([label, value]) => value ? (label ? "<h3>" + label + "</h3>" : "") + paragraph(value) : "").join("");
  return {
    hotelRemarksHtml: voucher.hotelRemarksHtml ?? paragraph(voucher.remarks) + roomRemarks,
    specialRequestsHtml: voucher.specialRequestsHtml ?? paragraph(voucher.specialRequests) + paragraph(policy.extras),
    termsHtml: voucher.termsHtml ?? legacyTerms,
  };
}

function voucherResponse(voucher) {
  const { policy, remarks, specialRequests, rooms, ...record } = voucher;
  return {
    ...record,
    ...voucherRichText(voucher),
    rooms: rooms.map(({ remarks: _remarks, ...room }) => room),
  };
}

// Accept plain text as well as the HTML produced by the shared rich-text editor.
const sanitizeVoucherText = (value) => value.includes("<") ? cleanRichText(value) : paragraph(value);

module.exports = { richFields, maxRichTextLength, voucherRichText, voucherResponse, sanitizeVoucherText };
