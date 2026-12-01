const cloudinary = require("../config/cloudinary");
const cleanDescription = require("./cleanRichText");

const basicFields = ["itineraryName", "destination", "tourDescription"];
const packageFields = ["inclusions", "exclusions", "importantPoints"];
const dayFields = ["dayTitle", "description", "transferType", "meal", "remarks", "images"];
const invalid = (message) => new SyntaxError(message);
const pick = (source, fields) => Object.fromEntries(
  fields.filter((field) => Object.hasOwn(source, field)).map((field) => [field, source[field]])
);

const calendarDate = (value, label) => {
  const text = value instanceof Date ? value.toISOString() : value;
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(text) ||
      !Number.isFinite(Date.parse(text))) {
    throw invalid(label + " must be a valid date");
  }
  const day = text.slice(0, 10);
  const timestamp = Date.parse(day + "T00:00:00.000Z");
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== day) {
    throw invalid(label + " must be a valid date");
  }
  return timestamp;
};

const readFields = (source, fields) => {
  const result = pick(source, fields);
  for (const [field, value] of Object.entries(result)) {
    const valid = field === "images"
      ? Array.isArray(value) && Array.from(value).every((url) => typeof url === "string")
      : typeof value === "string";
    if (!valid) throw invalid(field + (field === "images" ? " must be an array of URLs" : " must be text"));
  }
  return result;
};

const legacyImages = (cover, gallery) => [cover, ...(gallery ?? []).map((image) => image?.url)].filter(Boolean);
const richTextPrefix = /^\s*<(?:p|h[1-3]|ul|ol|blockquote|pre|hr|a|strong|em|u|br)(?=[\s/>])/i;

const packageContent = (record) => Object.fromEntries(packageFields.map((field) => {
  const value = record?.[field];
  // Read legacy arrays before the String schema can apply its empty default.
  if (Array.isArray(value)) {
    const items = value.filter((item) => typeof item === "string" && item.trim()).map((item) =>
      "<li><p>" + item.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</p></li>"
    );
    return [field, items.length ? "<ul>" + items.join("") + "</ul>" : ""];
  }
  return [field, typeof value === "string" ? cleanDescription(value) : ""];
}));

const buildItinerary = (body, previous) => {
  const savedDays = previous?.days ?? [];
  const replacingDays = Object.hasOwn(body, "days");
  const submitted = replacingDays ? body.days : savedDays;
  if (!Array.isArray(submitted)) throw invalid("days must be an array");

  const used = new Set();
  const originals = [];
  const days = submitted.map((day, index) => {
    if (!day || typeof day !== "object" || Array.isArray(day)) throw invalid("Each day must be an object");
    const prior = replacingDays ? day.previousDayNumber : index + 1;
    if (prior !== undefined && (!Number.isInteger(prior) || !savedDays[prior - 1] || used.has(prior))) {
      throw invalid("Each existing day can be used only once");
    }
    if (prior !== undefined) used.add(prior);
    const old = savedDays[prior - 1] ?? {};
    originals.push(old);
    const { date, ...fields } = {
      date: old.date,
      dayTitle: old.title,
      remarks: old.notes,
      images: legacyImages(old.coverImage, old.galleryImages),
      ...pick(old, dayFields),
      ...readFields(day, dayFields),
      ...pick(day, ["date"]),
    };
    return {
      ...fields,
      description: cleanDescription(fields.description),
      // Preserve unchanged legacy plain text, including literal angle brackets.
      remarks: fields.remarks === (old.remarks ?? old.notes) && !richTextPrefix.test(fields.remarks ?? "")
        ? (fields.remarks ?? "") : cleanDescription(fields.remarks),
      dayNumber: index + 1,
      ...(date == null || date === "" ? {} : { date: new Date(calendarDate(date, "Day " + (index + 1) + " date")) }),
    };
  });

  const basics = {
    itineraryName: previous?.title,
    destination: [...(previous?.destinations?.cities ?? []), ...(previous?.destinations?.countries ?? [])].join(", "),
    tourDescription: previous?.overview,
    ...pick(previous ?? {}, basicFields),
    ...readFields(body, basicFields),
  };

  return { content: {
    ...basics,
    ...packageContent({ ...pick(previous ?? {}, packageFields), ...readFields(body, packageFields) }),
    tourDescription: cleanDescription(basics.tourDescription), totalDays: days.length, days,
  }, originals };
};

const imageUploadError = (error, label) => {
  const code = Number(error.http_code ?? error.error?.http_code);
  const reason = error.message ?? error.error?.message ?? "";
  let status = 502;
  let message = "The image service could not upload " + label + ". Try again.";

  if (code === 401 || code === 403) {
    status = 503;
    message = "Image uploads are unavailable. Check the Cloudinary credentials and upload permissions.";
  } else if ([415, 422].includes(code) || (code === 400 && /invalid image|unsupported|file format|invalid file|image format|failed to decode/i.test(reason))) {
    status = 400;
    message = label + " is unreadable or uses an unsupported format. Export it as JPEG, PNG, or WebP and try again.";
  } else if (code === 413 || /file size too large|maximum file size/i.test(reason)) {
    status = 400;
    message = label + " exceeds the image service's size limit. Choose a smaller image.";
  } else if (code === 429 || code === 420) {
    status = 503;
    message = "The image service is temporarily rate-limiting uploads. Try again shortly.";
  }

  console.warn("Itinerary image upload failed", { image: label, providerStatus: Number.isFinite(code) ? code : undefined, category: status });
  return Object.assign(new Error(message), { status });
};

const uploadImages = async (files, itinerary, uploaded) => {
  const targets = files.map((file) => {
    const dayNumber = Number(file.fieldname.match(/\d+/)[0]);
    const day = itinerary.days[dayNumber - 1];
    if (!day) throw invalid("An image refers to a day outside the itinerary");
    return { dayNumber, images: day.images };
  });

  if (!files.length) return;
  const config = cloudinary.config();
  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    throw Object.assign(new Error("Itinerary file uploads require Cloudinary configuration"), { status: 503 });
  }

  const counts = new Map();
  for (const [index, file] of files.entries()) {
    const { dayNumber, images } = targets[index];
    const imageNumber = (counts.get(dayNumber) ?? 0) + 1;
    counts.set(dayNumber, imageNumber);
    const label = "Day " + dayNumber + " image " + imageNumber;
    const asset = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder: "itineraries", resource_type: "image" }, (error, result) => {
        if (error) reject(imageUploadError(error, label));
        else if (!result?.secure_url || !result?.public_id) reject(imageUploadError({}, label));
        else resolve(result);
      });
      stream.once("error", (error) => reject(imageUploadError(error, label)));
      stream.end(file.buffer);
    });
    uploaded.push(asset.public_id);
    images.push(asset.secure_url);
  }
};

const cleanupUploads = (uploaded) => Promise.allSettled(uploaded.map((id) => cloudinary.uploader.destroy(id)));

module.exports = { buildItinerary, uploadImages, cleanupUploads, legacyImages, packageFields, packageContent, calendarDate };
