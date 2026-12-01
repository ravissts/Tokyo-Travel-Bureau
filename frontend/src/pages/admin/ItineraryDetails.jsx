import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, Pencil } from "lucide-react";

import AdminHeader from "../../components/layout/AdminHeader";
import AdminSidebar from "../../components/layout/AdminSidebar";
import { getItineraryById } from "../../services/itineraryService";
import { buttonClass, cardClass, isImageUrl, primaryClass, RichDescription } from "./itinerary/ItineraryFields";
import { dayTypes, mealTypes } from "./itinerary/ItineraryDayCard";

const dateFormatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });
const formatDate = (date) => date && Number.isFinite(Date.parse(date)) ? dateFormatter.format(new Date(date)) : "";
const text = (value) => value == null || value === "" ? "—" : value;
const locationName = (location) => [location?.name, location?.address, location?.city, location?.country].filter(Boolean).join(", ");
const formattedType = (type) => type?.toLowerCase().split("_").map((word) => word[0]?.toUpperCase() + word.slice(1)).join(" ");
const mapLink = (url) => isImageUrl(url) ? <a className="text-[#073F52] underline" href={url} target="_blank" rel="noreferrer">Open map</a> : "";

export function Values({ entries }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {entries.filter(([, value]) => value !== undefined && value !== null && value !== "").map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-slate-600">{label}</dt>
          <dd className="wrap-anywhere whitespace-pre-wrap font-medium text-slate-800">{text(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Images({ items, label }) {
  const images = items.filter((item) => isImageUrl(item?.url));
  if (!images.length) return null;
  return (
    <div className="grid gap-2">
      <h4 className="font-semibold text-[#073F52]">{label}</h4>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map(({ url, caption, _id }, index) => (
          <figure key={_id ?? url + index}>
            <img src={url} alt={caption || label} loading="lazy" className="aspect-video w-full rounded-lg bg-slate-100 object-cover" />
            {caption && <figcaption className="wrap-anywhere text-sm text-slate-600">{caption}</figcaption>}
          </figure>
        ))}
      </div>
    </div>
  );
}

function EntryGroup({ title, items, children }) {
  if (!items.length) return null;
  return (
    <section className="grid gap-3">
      <h4 className="font-semibold text-[#073F52]">{title}</h4>
      {items.map((item, index) => (
        <div key={item._id ?? index} className="grid gap-3 rounded-xl border border-slate-200 p-3!">{children(item)}</div>
      ))}
    </section>
  );
}

export function DayDetails({ day, legacy, selected }) {
  const detail = useRef(null);
  useEffect(() => {
    if (!selected || !detail.current) return;
    detail.current.open = true;
    detail.current.scrollIntoView({ block: "start" });
    detail.current.querySelector("summary")?.focus({ preventScroll: true });
  }, [selected]);
  const { activities = [], hotelStays = [], mealEntries = [], transportEntries = [], galleryImages = [] } = day;
  const meals = mealEntries.length ? mealEntries : mealTypes.filter(([key]) => day.meals?.[key.toLowerCase()]).map(([mealType]) => ({ mealType }));
  const overnight = day.overnightStay;
  return (
    <details ref={detail} className={cardClass + " scroll-mt-24"}>
      <summary className="cursor-pointer font-semibold text-[#073F52]">
        Day {day.dayNumber}{(day.dayTitle ?? day.title) && " · " + (day.dayTitle ?? day.title)} · {formatDate(day.date)}
        {legacy && " · " + (dayTypes.find(([key]) => key === day.dayType)?.[1] ?? "Regular Day")}
      </summary>
      <div className="mt-4! grid gap-5">
        <RichDescription label="Day Description" value={day.description} />
        <Values entries={[["Transfer Type", day.transferType], ["Meal", day.meal],
          ["Destination", day.destination], ["Destination City", day.destinationCity], ["Special Instructions", day.specialInstructions]]} />
        <RichDescription label="Remarks" value={day.remarks ?? day.notes} />
        <EntryGroup title="Activities and Sightseeing" items={activities}>
          {(activity) => (
            <>
              <Values entries={[
                ["Activity", activity.title], ["Type", formattedType(activity.blockType)], ["Optional", activity.isOptional ? "Yes" : "No"],
                ["Location", locationName(activity.location)], ["Google Maps", mapLink(activity.location?.googleMapsLink)], ["Description", activity.description],
                ["Start Time", activity.startTime], ["End Time", activity.endTime], ["Duration (minutes)", activity.durationMinutes],
                ["Distance (km)", activity.distanceKm], ["Estimated Travel Time", activity.estimatedTravelTime],
                ["Notes", activity.notes], ["Special Instructions", activity.specialInstructions],
              ]} />
              <Images items={activity.images ?? []} label="Activity Images" />
            </>
          )}
        </EntryGroup>
        <EntryGroup title="Hotel Details" items={hotelStays}>
          {(stay) => <Values entries={[["Hotel", stay.hotelName], ["Address", stay.address], ["Location", stay.location], ["Category", stay.category],
            ["Contact", stay.contactNumber], ["Email", stay.email], ["Google Maps", mapLink(stay.googleMapsUrl)],
            ["Check-in", [stay.checkInDate, stay.checkInTime].filter(Boolean).join(" ")],
            ["Check-out", [stay.checkOutDate, stay.checkOutTime].filter(Boolean).join(" ")], ["Notes", stay.notes]]} />}
        </EntryGroup>
        {overnight?.hotelName && <EntryGroup title="Existing Overnight Stay" items={[overnight]}>
          {(stay) => <Values entries={[["Hotel", stay.hotelName], ["Address", stay.address], ["Check-in", stay.checkIn], ["Check-out", stay.checkOut]]} />}
        </EntryGroup>}
        <EntryGroup title="Meal Plans" items={meals}>
          {(meal) => <Values entries={[["Meal", formattedType(meal.mealType)], ["Plan", [meal.planCode, meal.planName].filter(Boolean).join(" · ")], ["Instructions", meal.notes]]} />}
        </EntryGroup>
        <EntryGroup title="Transportation and Transfers" items={transportEntries}>
          {(item) => <Values entries={[
            ["Type", item.type], ["Operator", item.masterName], ["Service Number", item.serviceNumber],
            ["Master Route", [item.masterDeparture, item.masterArrival].filter(Boolean).join(" → ")],
            ["Departure / Pickup", [item.departureLocation, item.departureDate, item.departureTime, item.departureTimeZone].filter(Boolean).join(" · ")],
            ["Arrival / Drop-off", [item.arrivalLocation, item.arrivalDate, item.arrivalTime, item.arrivalTimeZone].filter(Boolean).join(" · ")],
            ["Vehicle Type", item.vehicleType], ["Driver", item.driverName], ["Driver Contact", item.driverContactNumber],
            ["Booking Reference", item.bookingReference], ["Journey Notes", item.notes],
          ]} />}
        </EntryGroup>
        <Images items={day.images?.map((url) => ({ url })) ?? [{ url: day.coverImage, caption: "Day cover" }, ...galleryImages]} label="Day Images" />
      </div>
    </details>
  );
}

export default function ItineraryDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    getItineraryById(id).then(({ data }) => {
      if (active) setResult({ id, itinerary: data });
    }).catch((error) => {
      if (active) setResult({ id, error: error.response?.data?.message || "Unable to load itinerary." });
    });
    return () => { active = false; };
  }, [id]);

  const current = result?.id === id ? result : null;
  const itinerary = current?.itinerary;
  const selectedDay = state?.selectedDay;
  const focusedDay = selectedDay?.version === itinerary?.__v ? selectedDay?.position : undefined;

  return (
    <div className="min-h-dvh bg-[#F5F7FA] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid max-w-5xl gap-5 p-4! sm:p-6!">
          <div className="flex flex-wrap justify-between gap-3">
            <Link to="/admin/itineraries" className={buttonClass}><ArrowLeft size={17} aria-hidden="true" /> Back to Itineraries</Link>
            {itinerary && <Link to={"/admin/itineraries/" + id + "/edit"} className={primaryClass}><Pencil size={17} aria-hidden="true" /> Edit Itinerary</Link>}
          </div>
          {current?.error && <p role="alert" className="text-red-700">{current.error}</p>}
          {!current && <p role="status">Loading itinerary...</p>}
          {itinerary && (
            <>
              <section className={cardClass + " grid gap-4"}>
                <header>
                  <p className="text-sm text-slate-600">{itinerary.itineraryId}</p>
                  <h1 className="wrap-anywhere text-2xl font-bold text-[#073F52]">{itinerary.itineraryName ?? itinerary.title}</h1>
                </header>
                <Values entries={[
                  ["Client", itinerary.client?.fullName], ["Email", itinerary.client?.email], ["Mobile", itinerary.client?.mobileNumber], ["Alternate Number", itinerary.client?.alternateNumber],
                  ["Destination", itinerary.destination], ["Destination Countries", itinerary.destinations?.countries?.join(", ")], ["Destination Cities", itinerary.destinations?.cities?.join(", ")],
                  ["Start Date", formatDate(itinerary.startDate)], ["End Date", formatDate(itinerary.endDate)],
                  ["Total Days", itinerary.totalDays], ["Total Nights", itinerary.totalNights],
                  ["Adults", itinerary.travelers?.adults], ["Children", itinerary.travelers?.children], ["Infants", itinerary.travelers?.infants],
                  ["Tour Type", formattedType(itinerary.tourType)], ["Status", formattedType(itinerary.status)],
                ]} />
                <RichDescription label="Tour Description" value={itinerary.tourDescription ?? itinerary.overview} />
                <EntryGroup title="Travel Locations" items={itinerary.destinations?.locations ?? []}>
                  {(location) => <Values entries={[["Location", locationName(location)], ["Google Maps", mapLink(location.googleMapsLink)]]} />}
                </EntryGroup>
                <Images items={itinerary.images?.map((url) => ({ url })) ?? [{ url: itinerary.coverImage, caption: "Cover image" }, ...(itinerary.destinationGallery ?? [])]} label="Tour Images" />
              </section>
              <h2 className="text-lg font-bold text-[#073F52]">Day-wise Itinerary</h2>
              {selectedDay && !focusedDay && <p role="status" className="text-sm text-slate-700">The itinerary changed. Return to the day table to select the day again.</p>}
              {itinerary.days?.map((day, index) => <DayDetails key={day._id ?? index} day={day} legacy={Boolean(day.dayType)} selected={focusedDay === index + 1} />)}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
