import { BedDouble, CalendarDays, CalendarCheck, DoorOpen, MapPin, Star, Users, Utensils } from "lucide-react";

function formatDate(date) {
  if (!date || (typeof date === "string" && !date.trim())) return null;

  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? date
    : parsedDate.toLocaleDateString("en-IN");
}

function hasValue(value) {
  return typeof value === "number" || (typeof value === "string" && Boolean(value.trim()));
}

function StayDetailRow({ details, columns }) {
  if (!details.length) return null;

  return (
    <dl className={`grid grid-cols-2 gap-x-3 gap-y-3 ${columns}`}>
      {details.map(({ label, icon: Icon, value }) => (
        <div key={label} className="min-w-0">
          <dt className="flex items-center gap-1.5 type-label font-medium text-slate-600">
            <Icon size={16} aria-hidden="true" className="shrink-0 text-travel-navy" />
            {label}
          </dt>
          <dd className="mt-0.5 wrap-break-word pl-[22px] type-copy font-semibold text-travel-navy">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function StaySection({ hotelNights = [] }) {
  if (!hotelNights.length) return null;

  return (
    <div className="space-y-5">
      {hotelNights.map((night, index) => {
        const hotel =
          night.hotelId && typeof night.hotelId === "object"
            ? night.hotelId
            : null;
        const rooming = night.rooming || {};
        const mealPlan = typeof rooming.mealPlan === "object"
          ? rooming.mealPlan?.name
          : rooming.mealPlan;
        const mealPlans = [...new Set([mealPlan, rooming.mealPlanId?.name].filter(hasValue))];
        const imageUrl = hotel?.images?.find(hasValue);
        const starRating = Number(hotel?.starRating);

        const stayDates = [
          { label: "Stay Date", icon: CalendarDays, value: formatDate(night.date) },
          { label: "Check In", icon: CalendarDays, value: formatDate(rooming.checkInDate) },
          { label: "Check Out", icon: CalendarCheck, value: formatDate(rooming.checkOutDate) },
        ].filter(({ value }) => hasValue(value));

        const roomDetails = [
          { label: "Room Type", icon: BedDouble, value: rooming.roomType },
          { label: "Rooms", icon: DoorOpen, value: rooming.rooms },
          { label: "Guests", icon: Users, value: rooming.paxCount },
          { label: "Meal Plan", icon: Utensils, value: mealPlans.join(", ") },
        ].filter(({ value }) => hasValue(value));

        return (
          <article
            key={night._id || index}
            className="travel-card"
          >
            <div className="grid gap-5 lg:gap-8 lg:has-[>img]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] print:block">
              <div className="min-w-0">
                <h4 className="wrap-break-word type-heading text-[#063d54]">
                  {hotel?.hotelName?.trim() || "Hotel Details"}
                </h4>

                {hasValue(hotel?.destinationCity) && (
                  <p className="mt-2 type-copy font-medium text-slate-700">{hotel.destinationCity}</p>
                )}
                {hasValue(hotel?.address) && (
                  <p className="mt-1 type-copy text-slate-600">{hotel.address}</p>
                )}
                {Number.isInteger(starRating) && starRating > 0 && starRating <= 5 && (
                  <div role="img" aria-label={`Hotel rating: ${starRating} out of 5 stars`} className="mt-3 inline-flex gap-1 rounded-full bg-travel-mist px-3 py-1.5 text-amber-600">
                    {Array.from({ length: starRating }, (_, starIndex) => (
                      <Star key={starIndex} size={16} fill="currentColor" aria-hidden="true" />
                    ))}
                  </div>
                )}

                {(stayDates.length > 0 || roomDetails.length > 0) && (
                  <section className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                    <h5 className="font-serif text-xl font-semibold text-travel-navy">Rooming Details</h5>
                    <StayDetailRow details={stayDates} columns="sm:grid-cols-3" />
                    {roomDetails.length > 0 && (
                      <div className={stayDates.length > 0 ? "border-t border-slate-200 pt-3" : undefined}>
                        <StayDetailRow details={roomDetails} columns="lg:grid-cols-4" />
                      </div>
                    )}
                  </section>
                )}
              </div>

              {imageUrl && (
                <img
                  src={imageUrl}
                  alt={hotel?.hotelName || "Hotel"}
                  loading="lazy"
                  className="travel-photo object-cover ring-1 ring-slate-200"
                />
              )}
            </div>

            {hasValue(hotel?.googleMapsUrl) && (
              <div className="mt-5 flex justify-center">
                <a
                  href={hotel.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-travel-navy/15 bg-travel-mist px-4 py-2.5 type-label font-semibold text-[#063d54] transition-colors hover:bg-[#063d54] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#063d54]"
                >
                  <MapPin size={16} aria-hidden="true" />
                  View Hotel Location
                </a>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default StaySection;
