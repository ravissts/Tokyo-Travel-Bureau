import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowRight, Pencil } from "lucide-react";

import { getTransportationById } from "../../services/transportationService";
import { bookingStatuses, cardClass, getTransportationFields, primaryClass, TransportationPage, transportationPath } from "./AddTransportation";

export function TransportationRecord({ id, children }) {
  const [result, setResult] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const { transportation } = await getTransportationById(id, controller.signal);
        if (!controller.signal.aborted) setResult({ id, refresh, transportation });
      } catch (err) {
        if (!controller.signal.aborted) {
          setResult({ id, refresh, error: err.response?.data?.message || "Failed to load transportation." });
        }
      }
    };
    load();
    return () => controller.abort();
  }, [id, refresh]);

  const current = result?.id === id && result.refresh === refresh ? result : null;
  if (!current) return <p role="status" className={cardClass + " text-center text-slate-600"}>Loading transportation...</p>;
  if (current.error) {
    return (
      <div className={cardClass + " text-center"}>
        <p role="alert" className="text-sm font-medium text-red-700">{current.error}</p>
        <button type="button" onClick={() => setRefresh((value) => value + 1)} className="mt-3! text-sm font-semibold text-[#073F52] underline">Try again</button>
      </div>
    );
  }
  return children(current.transportation);
}

export const recordTitle = ({ type, details }) => {
  if (type === "Flight") return [details.airlineName, details.flightNumber].filter(Boolean).join(" ");
  if (type === "Transfer") return details.transferType + " transfer";
  return [details.operatorName, details.serviceNumber].filter(Boolean).join(" ");
};

const formatDetail = (value, kind) => {
  if (kind === "status") return bookingStatuses[value];
  if (kind === "names") return value?.join("\n");
  if (kind === "datetime-local") return value?.replace("T", " ");
  return value;
};

function FlightDetails({ details, id }) {
  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[#073F52]">Arrival and Departure</h3>
          <p className="mt-2! wrap-anywhere font-semibold text-slate-800">{details.airlineName} <span className="text-[#073F52]">{details.flightNumber}</span></p>
          <p className="mt-1! text-sm text-slate-600">Type: Flight</p>
        </div>
        <Link to={transportationPath + "/" + id + "/edit"} className={primaryClass}><Pencil size={17} aria-hidden="true" /> Edit Transportation</Link>
      </div>
      <div className="mt-5! grid gap-4 border-t border-slate-200 pt-5! sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
        <div>
          <h4 className="font-semibold text-[#073F52]">Departure Airport</h4>
          <p className="mt-2! wrap-anywhere text-sm text-slate-700">{details.departureAirport}</p>
        </div>
        <ArrowRight size={28} aria-hidden="true" className="rotate-90 text-[#F47721] sm:rotate-0" />
        <div>
          <h4 className="font-semibold text-[#073F52]">Arrival Airport</h4>
          <p className="mt-2! wrap-anywhere text-sm text-slate-700">{details.arrivalAirport}</p>
        </div>
      </div>
    </section>
  );
}

export default function TransportationDetails() {
  const { id } = useParams();
  const { state } = useLocation();

  return (
    <TransportationPage title="Transportation Details">
      {state?.message && <p role="status" className="rounded-xl bg-emerald-50 p-3! text-sm text-emerald-800">{state.message}</p>}
      <TransportationRecord id={id}>
        {(record) => {
          const { type, details, isActive } = record;
          if (type === "Flight") return <FlightDetails details={details} id={id} />;
          const fields = getTransportationFields(type).map(([name, label, kind]) =>
            [label, formatDetail(details[name], kind)]
          );
          if (type !== "Transfer") fields.push(["Travel Duration", details.durationMinutes + " min"]);

          return (
            <>
              <section className={cardClass + " flex flex-wrap items-center justify-between gap-4"}>
                <div>
                  <h3 className="wrap-anywhere text-xl font-bold text-[#073F52]">{recordTitle(record)}</h3>
                  <p className="mt-1! text-sm text-slate-600">{type} · {isActive ? "Active" : "Inactive"}</p>
                </div>
                <Link to={transportationPath + "/" + id + "/edit"} className={primaryClass}><Pencil size={17} aria-hidden="true" /> Edit Transportation</Link>
              </section>
              <section className={cardClass}>
                <h3 className="mb-4! font-semibold text-[#073F52]">{type} Information</h3>
                <dl className="grid gap-4 sm:grid-cols-2">
                  {fields.map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs font-medium text-slate-600">{label}</dt>
                      <dd className="mt-1! wrap-anywhere whitespace-pre-wrap text-sm font-semibold text-slate-800">{value || value === 0 ? value : "Not provided"}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              {type === "Transfer" && details.vehicleImage && (
                <section className={cardClass}>
                  <h3 className="mb-4! font-semibold text-[#073F52]">Vehicle Image</h3>
                  <img src={details.vehicleImage} alt="Transfer vehicle" className="aspect-video w-full max-w-md rounded-xl bg-slate-100 object-cover" />
                </section>
              )}
            </>
          );
        }}
      </TransportationRecord>
    </TransportationPage>
  );
}
