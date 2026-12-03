import { Plane } from "lucide-react";

function FlightAirport({ label, airport, date, time, arrival = false }) {
  return (
    <div className={`min-w-0 ${arrival ? "text-right" : "text-left"}`}>
      <p className="type-copy font-semibold text-travel-navy">{label}</p>
      {(date || time) && (
        <div className={`travel-meta ${arrival ? "justify-end" : ""}`}>
          {date && (
            <p className="type-heading text-travel-card-title text-travel-navy">
              {new Date(date).toLocaleDateString("en-IN")}
            </p>
          )}
          {time && <p className="text-travel-emphasis tabular-nums text-slate-700">{time}</p>}
        </div>
      )}
      <p className="mt-1 wrap-break-word type-copy text-slate-700">
        {airport || "\u2014"}
      </p>
    </div>
  );
}

function ArrivalDeparture({ flights = [] }) {
  if (!flights.length) return null;

  return (
    <div className="space-y-2.5">
      {flights.map((flight, index) => {
        return (
          <article
            key={flight._id || index}
            className="print-keep-card grid grid-cols-2 items-start gap-3 rounded-2xl border border-white/70 bg-white/85 p-3 shadow-travel-card sm:p-4 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.65fr)_minmax(0,1fr)] lg:items-center lg:gap-5 print:border-slate-200 print:bg-white"
          >
            <span aria-hidden="true" className="hidden size-13 place-items-center rounded-full bg-travel-navy text-white lg:grid">
              <Plane size={25} />
            </span>
            <FlightAirport
              label="Departure"
              airport={flight.departureAirport}
              date={flight.departureDate}
              time={flight.departureTime}
            />
            <div className="col-span-2 row-start-2 min-w-0 text-center lg:col-span-1 lg:row-auto">
              <div aria-hidden="true" className="mx-auto flex max-w-md items-center gap-2 px-2 text-travel-navy">
                <span className="h-px flex-1 bg-travel-navy/30" />
                <Plane size={23} className="shrink-0 rotate-45" />
                <span className="relative h-px flex-1 bg-travel-navy/70">
                  <span className="absolute right-0 top-1/2 size-2 -translate-y-1/2 rounded-full bg-travel-navy" />
                </span>
              </div>
              <h4 className="mt-0.5 wrap-anywhere type-heading text-travel-card-title text-travel-navy">
                {flight.flightNumber ? `Flight: ${flight.flightNumber}` : flight.airlineName || "Flight Details"}
              </h4>
              {flight.flightNumber && flight.airlineName && (
                <p className="wrap-anywhere type-copy text-travel-navy">{flight.airlineName}</p>
              )}
              {flight.type && <p className="type-label text-slate-600">Type: {flight.type}</p>}
            </div>
            <FlightAirport
              label="Arrival"
              airport={flight.arrivalAirport}
              date={flight.arrivalDate}
              time={flight.arrivalTime}
              arrival
            />
          </article>
        );
      })}
    </div>
  );
}

export default ArrivalDeparture;
