import { ChevronRight } from "lucide-react";

function FlightAirport({ airport, date, time }) {
  return (
    <div className="min-w-0 text-center">
      {date && (
        <p className="type-heading text-travel-navy">
          {new Date(date).toLocaleDateString("en-IN")}
        </p>
      )}
      {time && <p className="mt-2 text-lg tabular-nums text-slate-700">{time}</p>}
      <p className="mt-2 wrap-break-word type-copy text-slate-700 sm:mt-3">
        {airport || "\u2014"}
      </p>
    </div>
  );
}

function ArrivalDeparture({ flights = [] }) {
  if (!flights.length) return null;

  return (
    <div className="space-y-4 sm:space-y-5">
      {flights.map((flight, index) => {
        return (
          <article
            key={flight._id || index}
            className="travel-card grid items-center gap-5 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:gap-8"
          >
            <div className="min-w-0 border-b border-slate-200 pb-4 text-center lg:border-r lg:border-b-0 lg:py-2 lg:pr-6">
              <h4 className="wrap-break-word type-heading text-travel-navy">
                {flight.airlineName || flight.flightNumber || "Flight Details"}
                {flight.airlineName && flight.flightNumber && (
                  <span className="block">{flight.flightNumber}</span>
                )}
              </h4>
              {flight.type && <p className="mt-2 type-label text-slate-600">Type: {flight.type}</p>}
            </div>

            <div className="grid min-w-0 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(3rem,0.4fr)_minmax(0,1fr)] sm:gap-5">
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
