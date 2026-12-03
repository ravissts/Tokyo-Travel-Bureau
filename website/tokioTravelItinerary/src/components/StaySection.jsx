import { BedDouble, CalendarDays, CalendarCheck, DoorOpen, MapPin, Star, Users, Utensils } from "lucide-react";
import PhotoCarousel from "./PhotoCarousel";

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

function StayDetailRow({ details, inline = false }) {
  if (!details.length) return null;

  return (
    <dl className={`grid grid-cols-2 gap-x-2 gap-y-2 type-label ${inline ? "max-sm:text-xs max-sm:tracking-tight sm:gap-x-4" : ""}`}>
      {details.map(({ label, icon: Icon, value }) => (
        <div
          key={label}
          className={inline
            ? "flex min-w-0 items-start gap-0.5 sm:gap-1.5"
            : "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-1 sm:gap-x-1.5"}
        >
          <dt className="inline-flex shrink-0 items-center gap-1 font-medium text-slate-600">
            <Icon size={14} aria-hidden="true" className={`shrink-0 text-travel-navy ${inline ? "hidden sm:block" : ""}`} />
            {inline ? `${label}:` : label}
          </dt>
          <dd className={`min-w-0 wrap-anywhere font-semibold text-travel-navy ${inline ? "tabular-nums" : ""}`}>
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
    <div className="space-y-2.5 sm:space-y-3">
      {hotelNights.map((night, index) => {
        const hotel =
          night.hotelId && typeof night.hotelId === "object"
            ? night.hotelId
            : null;
        const rooming = night.rooming || {};
        const legacyMealPlan = typeof rooming.mealPlan === "object"
          ? rooming.mealPlan?.name
          : rooming.mealPlan;
        const mealPlan = [rooming.mealPlanId?.name, legacyMealPlan].find(hasValue);
        const images = (hotel?.images || [])
          .filter((url) => typeof url === "string" && url.trim())
          .map((url) => url.trim());
        const starRating = Number(hotel?.starRating);

        const stayDates = [
          { label: "Check-in", icon: CalendarDays, value: formatDate(rooming.checkInDate) },
          { label: "Check-out", icon: CalendarCheck, value: formatDate(rooming.checkOutDate) },
        ].filter(({ value }) => hasValue(value));

        const roomDetails = [
          { label: "No. of Room", icon: DoorOpen, value: rooming.rooms },
          { label: "Room Type", icon: BedDouble, value: rooming.roomType },
          { label: "Meal Plan", icon: Utensils, value: mealPlan },
          { label: "PAX Details", icon: Users, value: rooming.paxCount },
        ].map((detail) => ({ ...detail, value: hasValue(detail.value) ? detail.value : "—" }));

        return (
          <article
            key={night._id || index}
            className="travel-card"
          >
            <div className="grid gap-3 lg:gap-5 lg:has-[>[role=group]]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] print:block">
              <div className="min-w-0">
                <h4 className="wrap-break-word type-heading text-travel-card-title text-[#063d54]">
                  {hotel?.hotelName?.trim() || "Hotel Details"}
                </h4>

                {hasValue(hotel?.destinationCity) && (
                  <p className="mt-1 type-copy font-medium text-slate-700">{hotel.destinationCity}</p>
                )}
                {hasValue(hotel?.address) && (
                  <p className="mt-1 type-copy text-slate-600">{hotel.address}</p>
                )}
                {Number.isInteger(starRating) && starRating > 0 && starRating <= 5 && (
                  <div role="img" aria-label={`Hotel rating: ${starRating} out of 5 stars`} className="mt-2 inline-flex gap-1 rounded-full bg-travel-mist px-2.5 py-1 text-amber-600">
                    {Array.from({ length: starRating }, (_, starIndex) => (
                      <Star key={starIndex} size={16} fill="currentColor" aria-hidden="true" />
                    ))}
                  </div>
                )}

                {hasValue(hotel?.googleMapsUrl) && (
                  <div className="mt-2 print:hidden">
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

                <section className="mt-2.5 space-y-1.5 border-t border-slate-200 pt-2">
                  <h5 className="type-heading text-base text-travel-navy">Rooming Details</h5>
                  <StayDetailRow details={stayDates} inline />
                  <div className={stayDates.length > 0 ? "border-t border-slate-200 pt-1.5" : undefined}>
                    <StayDetailRow details={roomDetails} />
                  </div>
                </section>
              </div>

              {images.length > 0 && (
                <PhotoCarousel images={images} label={hotel?.hotelName || "Hotel"} overlayDots />
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default StaySection;
