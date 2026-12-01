import { useId, useState } from "react";
import { ArrowRight, Pencil, Plane, Plus, Trash2 } from "lucide-react";
import { buttonClass, cardClass, Field, gridClass, primaryClass } from "./ItineraryFields";

const fieldGroups = [
  [["airlineName", "Airline Name"], ["flightNumber", "Flight Number"]],
  [["departureAirport", "Departure Airport"], ["departureDate", "Departure Date", "date"], ["departureTime", "Departure Time", "time"]],
  [["arrivalAirport", "Arrival Airport"], ["arrivalDate", "Arrival Date", "date"], ["arrivalTime", "Arrival Time", "time"]],
];
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

export default function ItineraryFlights({ flights, onSave }) {
  const titleId = useId();
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const edit = (flight) => {
    setError("");
    setNotice("");
    setDraft(flight);
  };

  const persist = async (next, message) => {
    setError("");
    setNotice("");
    try {
      await onSave(next);
      setDraft(null);
      setNotice(message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save flight changes.");
    }
  };

  const saveFlight = () => {
    if (fieldGroups.flat().some(([name]) => !draft[name]?.trim())) {
      setError("Complete all flight fields.");
      return;
    }
    if (draft.arrivalDate + draft.arrivalTime < draft.departureDate + draft.departureTime) {
      setError("Arrival date and time cannot be earlier than departure.");
      return;
    }
    const next = draft._id ? flights.map((flight) => flight._id === draft._id ? draft : flight) : [...flights, draft];
    void persist(next, "Flight saved.");
  };

  return (
    <section aria-labelledby={titleId} className={cardClass + " grid gap-4"}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={titleId} className="text-lg font-semibold text-[#073F52]">Arrival and Departure</h2>
        {onSave && <button type="button" className={buttonClass} disabled={Boolean(draft)} onClick={() => edit({ type: "Flight" })}>
          <Plus size={16} aria-hidden="true" /> Add Flight
        </button>}
      </header>
      {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {draft && (
        <fieldset className="grid min-w-0 gap-4 rounded-xl border border-slate-200 p-3!"
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.target.tagName === "INPUT") {
              event.preventDefault();
              saveFlight();
            }
          }}>
          <legend className="px-1! text-sm font-semibold text-[#073F52]">{draft._id ? "Edit Flight" : "Add Flight"}</legend>
          {fieldGroups.map((group, index) => (
            <div key={group[0][0]} className={gridClass + " lg:grid-cols-3"}>
              {group.map(([name, label, type]) => (
                <Field key={name} label={label} type={type} value={draft[name]}
                  onChange={(value) => setDraft((current) => ({ ...current, [name]: value }))} />
              ))}
              {index === 0 && <Field label="Transport Type" value={draft.type} readOnly />}
            </div>
          ))}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={buttonClass} onClick={() => edit(null)}>Cancel</button>
            <button type="button" className={primaryClass} onClick={saveFlight}>Save Flight</button>
          </div>
        </fieldset>
      )}
      {flights.length === 0 && !draft && <p className="text-sm text-slate-600">No flights added.</p>}
      {flights.map((flight) => (
        <article key={flight._id} className="grid min-w-0 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3! lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] lg:items-center">
          <div className="min-w-0 wrap-anywhere">
            <h3 className="font-semibold text-[#073F52]">{flight.airlineName} · {flight.flightNumber}</h3>
            <p className="flex items-center gap-1.5 text-sm text-slate-600"><Plane size={15} aria-hidden="true" /> {flight.type}</p>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
            {["departure", "arrival"].map((leg) => (
              <div key={leg} className={leg === "arrival" ? "contents" : "min-w-0"}>
                {leg === "arrival" && <ArrowRight size={18} aria-hidden="true" className="text-[#073F52]" />}
                <div className="min-w-0 wrap-anywhere text-sm text-slate-700">
                  <p className="font-semibold capitalize text-[#073F52]">{leg}</p>
                  <p>{dateFormat.format(new Date(flight[leg + "Date"]))} · {flight[leg + "Time"]}</p>
                  <p>{flight[leg + "Airport"]}</p>
                </div>
              </div>
            ))}
          </div>
          {onSave && <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} disabled={Boolean(draft)} onClick={() => edit(flight)}
              aria-label={"Edit flight " + flight.flightNumber}><Pencil size={15} aria-hidden="true" /> Edit</button>
            <button type="button" className={buttonClass} disabled={Boolean(draft)} aria-label={"Delete flight " + flight.flightNumber}
              onClick={() => {
                if (window.confirm("Delete flight " + flight.flightNumber + "?")) {
                  void persist(flights.filter(({ _id }) => _id !== flight._id), "Flight deleted.");
                }
              }}><Trash2 size={15} aria-hidden="true" /> Delete</button>
          </div>}
        </article>
      ))}
    </section>
  );
}
