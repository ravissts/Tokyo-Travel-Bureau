import { useState } from "react";
import DOMPurify from "dompurify";
import { Bus, ChevronLeft, ChevronRight, Utensils } from "lucide-react";

const arrowStyles = "pointer-events-auto grid size-10 cursor-pointer place-items-center rounded-full border border-white/40 bg-[#063d54]/85 text-white shadow-sm transition-colors hover:bg-[#063d54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function DayImageCarousel({ images, dayNumber }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const availableImages = images.filter((url) => !failedUrls.has(url));
  const count = availableImages.length;
  if (count === 0) return null;

  const activeIndex = selectedIndex % count;
  const move = (offset) => {
    setSelectedIndex((current) => (current % count + offset + count) % count);
  };

  return (
    <div role="group" aria-label={`Day ${dayNumber} photos`} className="min-w-0 self-start">
      <div className="travel-photo relative overflow-hidden ring-1 ring-slate-200">
        {availableImages.map((url, index) => (
          <img
            key={`${url}-${index}`}
            src={url}
            alt={`Day ${dayNumber}, photo ${index + 1} of ${count}`}
            aria-hidden={index !== activeIndex}
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrls((failed) => new Set(failed).add(url))}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${index === activeIndex ? "opacity-100" : "pointer-events-none opacity-0"}`}
          />
        ))}

        {count > 1 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-3 print:hidden">
            <button type="button" aria-label="Previous photo" className={arrowStyles} onClick={() => move(-1)}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Next photo" className={arrowStyles} onClick={() => move(1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {count > 1 && (
        <div className="mt-2 flex flex-wrap justify-center print:hidden">
          <span className="sr-only" aria-live="polite">Photo {activeIndex + 1} of {count}</span>
          {availableImages.map((url, index) => (
            <button
              key={`${url}-${index}`}
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => setSelectedIndex(index)}
              className="group grid size-8 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[#063d54]"
            >
              <span className={`size-2 rounded-full ring-1 ring-[#063d54] transition-colors group-hover:bg-[#063d54] ${index === activeIndex ? "bg-[#063d54]" : "bg-white"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ItineraryDay({ day, dayId }) {
  if (!day) return null;

  const dayNumber = day.dayNumber;
  const images = (day.images || [])
    .map((image) => typeof image === "string" ? image : image?.url || image?.secure_url)
    .filter((url) => typeof url === "string" && url.trim())
    .map((url) => url.trim());

  const formatDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <article
      id={dayId}
      className="scroll-mt-36"
    >
      <h4 className="mb-3 flex flex-wrap items-baseline gap-x-2 font-serif text-xl font-semibold text-travel-navy sm:text-2xl">
        {day.date && (
          <>
            <span>{formatDate(day.date)}</span>
            <span aria-hidden="true" className="text-slate-400">|</span>
          </>
        )}
        <span>Day {dayNumber}</span>
      </h4>

      <div className="travel-card grid gap-5 lg:gap-8 lg:has-[>[role=group]]:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] print:block">
        <div className="min-w-0 space-y-4">
          {day.dayTitle && (
            <header>
              <p className="mb-1.5 type-label font-semibold tracking-wider text-slate-600 uppercase">Day Summary</p>
              <h5 className="wrap-break-word type-heading text-[#063d54]">
                {day.dayTitle}
              </h5>
            </header>
          )}

          {day.description && (
            <div
              className="travel-rich-text type-copy text-slate-600 [&_p+p]:mt-4 [&_strong]:font-semibold [&_strong]:text-slate-800 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-2"
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(day.description),
              }}
            />
          )}

          {(day.transferType || day.meal) && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 border-y border-slate-200 py-2 type-copy text-slate-700 sm:gap-x-12">
              {day.transferType && (
                <p className="flex items-start gap-2">
                  <Bus size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-[#063d54]" />
                  <span><strong className="text-[#063d54]">Transfer Type:</strong> {day.transferType}</span>
                </p>
              )}

              {day.meal && (
                <p className="flex items-start gap-2">
                  <Utensils size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-[#063d54]" />
                  <span><strong className="text-[#063d54]">Meal:</strong> {day.meal}</span>
                </p>
              )}
            </div>
          )}

          {day.remarks && (
            <div>
              <h5 className="mb-0.5 type-copy font-semibold text-[#063d54]">
                Remarks:
              </h5>

              <div
                className="travel-rich-text type-copy text-slate-600 [&_strong]:font-semibold"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(day.remarks),
                }}
              />
            </div>
          )}

        </div>
        {images.length > 0 && <DayImageCarousel images={images} dayNumber={dayNumber} />}
      </div>
    </article>
  );
}

export default ItineraryDay;
