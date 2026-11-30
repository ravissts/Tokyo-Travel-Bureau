import { useEffect, useState } from "react";

import { getClients } from "../../../services/clientService";
import { getHotels } from "../../../services/hotelService";
import { getMealPlans } from "../../../services/mealPlanService";
import { getTransportations } from "../../../services/transportationService";
import { buttonClass, inputClass } from "./ItineraryFields";

const pageSize = 10;
const sources = {
  client: {
    load: async (search, page) => {
      const response = await getClients({ search, page, limit: pageSize });
      return { items: response.clients, pages: response.totalPages, page: response.currentPage };
    },
    label: (item) => [item.fullName, item.clientId].filter(Boolean).join(" · "),
  },
  hotel: {
    load: async (search, page, signal) => ({ items: (await getHotels({ search }, signal)).hotels, pages: 1 }),
    label: (item) => [item.hotelName, item.location || item.destinationCity].filter(Boolean).join(" · "),
  },
  meal: {
    load: async (search, page, signal) => ({ items: (await getMealPlans({ search, status: "active" }, signal)).mealPlans, pages: 1 }),
    label: (item) => [item.code, item.name].filter(Boolean).join(" · "),
  },
  transportation: {
    load: async (search, page, signal, type) => {
      const result = await getTransportations({ search, type, status: "active", page, limit: pageSize }, signal);
      return { items: result.data, pages: result.totalPages, page: result.currentPage };
    },
    label: ({ type, details }) => [
      type, details.airlineName || details.operatorName || details.transferType,
      details.flightNumber || details.serviceNumber,
      details.departureAirport || details.departurePoint || details.pickupLocation,
      details.arrivalAirport || details.arrivalPoint || details.dropOffLocation,
    ].filter(Boolean).join(" · "),
  },
};

export default function ItineraryMasterPicker({ source, label, selected, selectedLabel, onSelect, onClear, type }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [requestPage, setRequestPage] = useState(1);
  const [result, setResult] = useState(null);
  const config = sources[source];

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const data = await config.load(search.trim(), requestPage, controller.signal, type);
        if (!controller.signal.aborted) setResult({ ...data, search, requestPage, type });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ error: error.response?.data?.message || "Unable to load records.", search, requestPage, type });
      }
    }, 200);
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [config, open, requestPage, search, type]);

  const current = result?.search === search && result.requestPage === requestPage && result.type === type ? result : null;
  const page = current?.page ?? requestPage;

  return (
    <div className="grid min-w-0 gap-2">
      <p className="text-sm font-semibold text-slate-800">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        {selected && <span className="wrap-anywhere text-sm text-slate-700">{selectedLabel || "Saved master selection"}</span>}
        <button type="button" className={buttonClass} aria-expanded={open} onClick={() => {
          setOpen(!open);
          setResult(null);
          setSearch("");
          setRequestPage(1);
        }}>{open ? "Close search" : selected ? "Change selection" : "Select " + label.toLowerCase()}</button>
        {selected && onClear && <button type="button" className={buttonClass} onClick={onClear}>Clear selection</button>}
      </div>
      {open && (
        <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3!">
          <input type="search" aria-label={"Search " + label} className={inputClass} placeholder="Search records" value={search} onChange={(event) => { setSearch(event.target.value); setRequestPage(1); }} />
          {!current ? <p role="status" className="text-sm text-slate-600">Loading records...</p> : current.error ? (
            <p role="alert" className="text-sm text-red-700">{current.error}</p>
          ) : current.items?.length ? (
            <ul className="max-h-52 divide-y divide-slate-200 overflow-auto">
              {current.items.map((item) => (
                <li key={item._id}><button type="button" className="min-h-10 w-full wrap-anywhere px-2! text-left text-sm text-[#073F52] hover:bg-[#E9F6F9]" onClick={() => { onSelect(item); setOpen(false); }}>{config.label(item)}</button></li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-600">No matching records.</p>}
          {current?.pages > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => setRequestPage(page - 1)}>Previous</button>
              <span className="text-sm">Page {page} of {current.pages}</span>
              <button type="button" className={buttonClass} disabled={page >= current.pages} onClick={() => setRequestPage(page + 1)}>Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
