import { CalendarDays, Trash2 } from "lucide-react";
import { cardClass, Field, gridClass, ImageFields, RichDescription } from "./ItineraryFields";

// Existing itineraries still use these labels in the details view.
export const dayTypes = [["REGULAR", "Regular Day"], ["LEISURE", "Leisure Day"], ["FREE_DAY", "Free Day"]];
export const mealTypes = [["BREAKFAST", "Breakfast"], ["LUNCH", "Lunch"], ["DINNER", "Dinner"]];

export default function ItineraryDayCard({ day, update, remove, number, remainingFiles }) {
  return (
    <section aria-labelledby={"itinerary-day-" + day.key} className={cardClass + " grid gap-4"}>
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 pb-3!">
        <span className="grid size-9 place-items-center rounded-lg bg-[#E9F6F9] text-[#073F52]">
          <CalendarDays size={18} aria-hidden="true" />
        </span>
        <h3 id={"itinerary-day-" + day.key} className="font-semibold text-[#073F52]">Day {number}</h3>
        <button type="button" onClick={remove} aria-label={"Remove Day " + number}
          className="ml-auto! inline-flex min-h-10 items-center gap-1 rounded-lg px-2! text-sm font-semibold text-red-700 hover:bg-red-50">
          <Trash2 size={16} aria-hidden="true" /> Remove Day
        </button>
      </header>
      <Field label="Day Summary" value={day.dayTitle} onChange={(value) => update("dayTitle", value)} />
      <RichDescription label="Day Description" value={day.description} onChange={(value) => update("description", value)} />
      <div className={gridClass}>
        <Field label="Transfer Type" value={day.transferType} onChange={(value) => update("transferType", value)} />
        <Field label="Meal" value={day.meal} onChange={(value) => update("meal", value)} />
      </div>
      <Field label="Remarks" type="textarea" value={day.remarks} onChange={(value) => update("remarks", value)} />
      <ImageFields label="Day Images" images={day.images} files={day.files} remainingFiles={remainingFiles}
        setImages={(value) => update("images", value)} setFiles={(value) => update("files", value)} />
    </section>
  );
}
