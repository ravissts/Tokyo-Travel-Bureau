import { useEffect, useRef, useState } from "react";

export default function PhotoCarousel({ images, label, overlayDots = false }) {
  const touchStart = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const availableImages = images.filter((url) => !failedUrls.has(url));
  const count = availableImages.length;
  useEffect(() => {
    if (count < 2) return;

    const timer = window.setTimeout(() => {
      setSelectedIndex((selectedIndex + 1) % count);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [count, selectedIndex]);

  if (count === 0) return null;

  const activeIndex = selectedIndex % count;
  const move = (offset) => {
    setSelectedIndex((current) => (current % count + offset + count) % count);
  };

  const handleTouchStart = (event) => {
    touchStart.current = event.touches.length === 1 ? event.touches[0] : null;
  };

  const handleTouchEnd = (event) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || event.touches.length > 0) return;

    const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === start.identifier);
    if (!touch) return;

    const horizontal = touch.clientX - start.clientX;
    const vertical = touch.clientY - start.clientY;
    if (Math.abs(horizontal) >= 40 && Math.abs(horizontal) > Math.abs(vertical)) {
      move(horizontal < 0 ? 1 : -1);
    }
  };

  return (
    <div role="group" aria-label={`${label} photos`} className="relative min-w-0 self-start">
      <div
        className={`travel-photo relative overflow-hidden ring-1 ring-slate-200 ${count > 1 ? "touch-pan-y touch-pinch-zoom" : ""}`}
        onTouchStart={count > 1 ? handleTouchStart : undefined}
        onTouchEnd={count > 1 ? handleTouchEnd : undefined}
        onTouchCancel={() => { touchStart.current = null; }}
      >
        {availableImages.map((url, index) => (
          <img
            key={`${url}-${index}`}
            src={url}
            alt={count === 1 ? label : `${label}, photo ${index + 1} of ${count}`}
            aria-hidden={index !== activeIndex}
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrls((failed) => new Set(failed).add(url))}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${index === activeIndex ? "opacity-100" : "pointer-events-none opacity-0"}`}
          />
        ))}
      </div>

      {count > 1 && (
        <div className={`flex flex-wrap justify-center print:hidden ${overlayDots ? "absolute inset-x-2 bottom-2 pointer-events-none" : "mt-1"}`}>
          <span className="sr-only">Photo {activeIndex + 1} of {count}</span>
          {availableImages.map((url, index) => (
            <button
              key={`${url}-${index}`}
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => setSelectedIndex(index)}
              className="pointer-events-auto group grid size-8 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[#063d54]"
            >
              <span className={`size-2 rounded-full ring-1 transition-colors group-hover:bg-travel-navy ${index === activeIndex ? "bg-travel-navy ring-white" : "bg-white ring-travel-navy"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
