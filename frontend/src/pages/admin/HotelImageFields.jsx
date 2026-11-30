import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

export const isHotelImageUrl = (value) => /^https?:\/\//i.test(value) && URL.canParse(value);

function FilePreview({ file }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const preview = URL.createObjectURL(file);
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [file]);

  return url && <img src={url} alt={file.name} className="aspect-video w-full rounded-lg object-cover" />;
}

export default function HotelImageFields({ images, setImages, files, setFiles, imageUrl, setImageUrl }) {
  const [error, setError] = useState("");

  const addUrl = () => {
    const url = imageUrl.trim();
    if (!url) return;
    if (!isHotelImageUrl(url)) {
      setError("Enter a valid HTTP or HTTPS image URL.");
      return;
    }
    setError("");
    if (!images.includes(url)) setImages([...images, url]);
    setImageUrl("");
  };

  const addFiles = (event) => {
    const selected = Array.from(event.target.files);
    event.target.value = "";
    if (files.length + selected.length > 10 || selected.some((file) => !file.type.startsWith("image/") || file.size > 5 * 1024 * 1024)) {
      setError("Select up to 10 image files, with a maximum of 5 MB per file.");
      return;
    }
    setError("");
    setFiles([...files, ...selected]);
  };

  return (
    <div className="grid gap-4">
      <div>
        <label htmlFor="hotel-image-url" className="mb-2! block text-sm font-semibold text-slate-800">Image URL</label>
        <div className="flex flex-wrap gap-2">
          <input id="hotel-image-url" inputMode="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addUrl(); } }} className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 px-3! text-sm focus:border-[#073F52]" placeholder="https://" />
          <button type="button" onClick={addUrl} className="rounded-xl border border-slate-300 px-4! py-2! text-sm font-semibold text-[#073F52] hover:bg-[#E9F6F9]">Add URL</button>
        </div>
      </div>
      <div>
        <label htmlFor="hotel-image-files" className="mb-2! block text-sm font-semibold text-slate-800">Upload images</label>
        <input id="hotel-image-files" type="file" accept="image/*" multiple onChange={addFiles} aria-describedby="hotel-image-limit" className="w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E9F6F9] file:px-3 file:py-2 file:font-semibold file:text-[#073F52]" />
        <p id="hotel-image-limit" className="mt-1! text-sm text-slate-600">Up to 10 files, 5 MB each.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {(images.length > 0 || files.length > 0) && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((url, index) => (
            <div key={`${index}-${url}`} className="min-w-0 rounded-xl border border-slate-200 p-2!">
              <img src={url} alt={`Hotel image ${index + 1}`} className="aspect-video w-full rounded-lg bg-slate-100 object-cover" />
              <button type="button" aria-label={`Remove hotel image ${index + 1}`} onClick={() => setImages(images.filter((_, position) => position !== index))} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-red-700 hover:underline"><Trash2 size={15} aria-hidden="true" /> Remove</button>
            </div>
          ))}
          {files.map((file, index) => (
            <div key={`${index}-${file.name}`} className="min-w-0 rounded-xl border border-slate-200 p-2!">
              <FilePreview file={file} />
              <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles(files.filter((_, position) => position !== index))} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-red-700 hover:underline"><Trash2 size={15} aria-hidden="true" /> Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
