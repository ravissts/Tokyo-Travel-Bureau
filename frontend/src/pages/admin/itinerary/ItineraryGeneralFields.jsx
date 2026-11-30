import { ClipboardList } from "lucide-react";
import { cardClass, Field, gridClass, RichDescription } from "./ItineraryFields";

export default function ItineraryGeneralFields({ form, setField }) {
  return (
    <section aria-labelledby="itinerary-basic-title" className={cardClass + " grid gap-5"}>
      <h2 id="itinerary-basic-title" className="flex items-center gap-2 text-lg font-semibold text-[#073F52]">
        <ClipboardList size={20} aria-hidden="true" /> Basic Itinerary Details
      </h2>
      <div className={gridClass}>
        <Field label="Itinerary Name" required value={form.itineraryName} onChange={(value) => setField("itineraryName", value)} />
        <Field label="Destination" required value={form.destination} onChange={(value) => setField("destination", value)} />
      </div>
      <RichDescription label="Tour Description" value={form.tourDescription} onChange={(value) => setField("tourDescription", value)} />
    </section>
  );
}
