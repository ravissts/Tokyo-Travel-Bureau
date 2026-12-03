import { ChevronRight } from "lucide-react";

function FlightAirport({ airport, date, time }) {
  return (
    <div className="min-w-0 text-center">
      {(date || time) && (
        <div className="travel-meta justify-center">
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
    <div className="space-y-2.5 sm:space-y-3">
      {flights.map((flight, index) => {
        return (
          <article
            key={flight._id || index}
            className="travel-card grid items-center gap-3 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:gap-5"
          >
            <div className="min-w-0 border-b border-slate-200 pb-2 text-center lg:border-r lg:border-b-0 lg:py-1 lg:pr-4">
              <h4 className="travel-meta justify-center type-heading text-travel-card-title text-travel-navy">
                {flight.airlineName || flight.flightNumber || "Flight Details"}
                {flight.airlineName && flight.flightNumber && (
                  <span>{flight.flightNumber}</span>
                )}
              </h4>
              {flight.type && <p className="mt-1 type-label text-slate-600">Type: {flight.type}</p>}
            </div>

            <div className="grid min-w-0 items-center gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(3rem,0.4fr)_minmax(0,1fr)] sm:gap-3">
              <FlightAirport
                airport={flight.departureAirport}
                date={flight.departureDate}
                time={flight.departureTime}
              />
              <span aria-hidden="true" className="mx-auto flex h-8 w-8 rotate-90 items-center text-travel-navy sm:w-full sm:max-w-32 sm:rotate-0">
                <span className="h-1 flex-1 rounded-full bg-current" />
                <ChevronRight size={27} strokeWidth={3} className="-ml-3 shrink-0" />
              </span>
              <FlightAirport
                airport={flight.arrivalAirport}
                date={flight.arrivalDate}
                time={flight.arrivalTime}
              />
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default ArrivalDeparture;
