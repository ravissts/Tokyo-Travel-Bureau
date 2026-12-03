function DayNavigation({ days = [], itineraryId }) {
  if (!days.length) return null;

  const scrollToDay = (dayId) => {
    document
      .getElementById(dayId)
      ?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      });
  };

  return (
    <nav aria-labelledby={`${itineraryId}-days`} className="mx-auto mt-2 flex max-w-4xl flex-wrap justify-center gap-x-2 gap-y-2 sm:gap-x-3">
      {days.map((day, index) => {
        const dayNumber = day.dayNumber ?? index + 1;
        const dayId = `${itineraryId}-day-${index + 1}`;

        return (
          <button
            key={dayId}
            type="button"
            aria-controls={dayId}
            onClick={() => scrollToDay(dayId)}
            className="group flex shrink-0 cursor-pointer flex-col items-center gap-0.5 rounded-lg font-semibold text-[#063d54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#063d54]"
          >
            <span className="type-label">Day</span>
            <span className="grid size-11 place-items-center rounded-full border border-travel-navy/25 bg-white font-serif text-travel-emphasis leading-none shadow-sm transition-colors group-hover:bg-[#063d54] group-hover:text-white motion-reduce:transition-none">{dayNumber}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default DayNavigation;
