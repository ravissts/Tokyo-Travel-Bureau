import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { getHotels } from "../../../services/hotelService";
import { getMealPlans } from "../../../services/mealPlanService";
import { buttonClass, cardClass, Field, gridClass, inputClass, isImageUrl, RichDescription } from "./ItineraryFields";

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });
const formatDate = (date) => dateFormat.format(new Date(date));

export default function ItineraryAccommodation({ hotelId, nights, startDate, endDate, scheduled, onChangeLegacy, onChangeNight }) {
  const [result, setResult] = useState(null);
  const [mealResult, setMealResult] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getHotels({}, controller.signal).then(({ hotels }) => {
      if (!controller.signal.aborted) setResult({ hotels });
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setResult({ error: error.response?.data?.message || "Unable to load hotels." });
      }
    });
    getMealPlans({}, controller.signal).then(({ mealPlans }) => {
      if (!controller.signal.aborted) setMealResult({ mealPlans });
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setMealResult({ error: error.response?.data?.message || "Unable to load meal plans." });
      }
    });
    return () => controller.abort();
  }, [retry]);

  const hotels = result?.hotels ?? [];
  return (
    <section aria-labelledby="itinerary-accommodation-title" className={cardClass + " grid gap-4"}>
      <h2 id="itinerary-accommodation-title" className="text-lg font-semibold text-[#073F52]">Accommodation</h2>
      {!result && <p role="status" className="text-sm text-slate-600">Loading hotels...</p>}
      {result?.hotels && hotels.length === 0 && <p className="text-sm text-slate-600">No hotels available.</p>}
      {result?.error && (
        <div className="grid justify-items-start gap-2">
          <p role="alert" className="text-sm text-red-700">{result.error}</p>
          <button type="button" className={buttonClass}
            onClick={() => { setResult(null); setRetry((value) => value + 1); }}>Try Again</button>
        </div>
      )}
      {mealResult?.error && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-red-700">{mealResult.error}</p>
          <button type="button" className={buttonClass}
            onClick={() => { setMealResult(null); setRetry((value) => value + 1); }}>Retry Meal Plans</button>
        </div>
      )}
      {!scheduled ? (
        <>
          <p className="text-sm text-slate-600">
            {startDate && endDate ? "Correct the travel date range to assign hotels by night." : "Select a travel date range to assign hotels by night."}
          </p>
          {hotelId && <HotelSelection hotelId={hotelId} hotels={hotels} loaded={Boolean(result?.hotels)} onChange={onChangeLegacy} />}
        </>
      ) : (
        <ol className="grid gap-3">
          {nights.map(({ date, hotelId, rooming }, index) => (
            <li key={date} className="grid gap-3 rounded-xl border border-slate-200 p-3!">
              <h3 className="text-sm font-semibold text-[#073F52]">
                Night {index + 1}
              </h3>
              <HotelSelection hotelId={hotelId} hotels={hotels} loaded={Boolean(result?.hotels)}
                onChange={(value) => onChangeNight({
                  date, hotelId: value, rooming: { checkInDate: date, checkOutDate: nights[index + 1]?.date ?? endDate },
                })} />
              {hotelId && (
                <RoomingDetails rooming={rooming} startDate={startDate} endDate={endDate} mealResult={mealResult}
                  onMealChange={(mealPlanId) => {
                    const { mealPlan, ...details } = rooming;
                    onChangeNight({ date, hotelId, rooming: { ...details, mealPlanId } });
                  }}
                  onChange={(field, value) => onChangeNight({ date, hotelId, rooming: { ...rooming, [field]: value } })} />
              )}
            </li>
          ))}
          <li className="rounded-xl border border-slate-200 p-3! text-sm text-slate-600">
            Day {nights.length + 1} · {formatDate(endDate)} · No Overnight Stay
          </li>
        </ol>
      )}
    </section>
  );
}

function RoomingDetails({ rooming, startDate, endDate, mealResult, onMealChange, onChange }) {
  const nights = (Date.parse(rooming.checkOutDate) - Date.parse(rooming.checkInDate)) / 86_400_000;
  const paxCount = rooming.paxCount ?? 1;
  const mealPlans = mealResult?.mealPlans ?? [];
  const selectedMeal = mealPlans.find(({ _id }) => _id === rooming.mealPlanId);
  const legacyMeal = mealPlans.find(({ code }) => code === rooming.mealPlan);
  const countField = (field, label, min) => (
    <label className="block min-w-0">
      <span className="mb-1.5! block text-sm font-semibold text-slate-800">{label}</span>
      <input className={inputClass} type="number" min={min} max={Number.MAX_SAFE_INTEGER} step="1"
        value={rooming[field] ?? ""} onChange={(event) => {
          const { value, valueAsNumber } = event.target;
          onChange(field, value === "" ? undefined : valueAsNumber);
        }} />
    </label>
  );

  return (
    <fieldset className="grid min-w-0 gap-3 rounded-xl border border-slate-200 px-3! pb-3!">
      <legend className="px-1! text-sm font-semibold text-[#073F52]">Rooming Details</legend>
      <p role="status" className="text-sm font-semibold text-slate-700">
        Total Nights: {nights > 0 ? `${nights} ${nights === 1 ? "night" : "nights"}` : "—"}
      </p>
      <div className={gridClass}>
        {[["checkInDate", "Check-in Date"], ["checkOutDate", "Check-out Date"]].map(([dateField, dateLabel]) => (
          <label key={dateField} className="block min-w-0">
            <span className="mb-1.5! block text-sm font-semibold text-slate-800">{dateLabel}</span>
            <input className={inputClass} type="date" min={startDate} max={endDate} required
              value={rooming[dateField]} onChange={(event) => onChange(dateField, event.target.value)} />
          </label>
        ))}
      </div>
      {nights <= 0 && <p role="alert" className="text-sm text-red-700">Check-out must be later than check-in.</p>}
      <div className={gridClass}>
        {countField("rooms", "Number of Rooms", 1)}
        <Field label="Room Type" value={rooming.roomType} onChange={(value) => onChange("roomType", value)} />
      </div>
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
        <label className="block min-w-0">
          <span className="mb-1.5! block text-sm font-semibold text-slate-800">Meal Plan</span>
          <select className={inputClass} disabled={!mealResult?.mealPlans}
            value={rooming.mealPlanId || (rooming.mealPlan ? "legacy" : "")}
            onChange={(event) => onMealChange(event.target.value)}>
            <option value="">{mealResult ? "Select a meal plan" : "Loading meal plans..."}</option>
            {rooming.mealPlanId && !selectedMeal && (
              <option value={rooming.mealPlanId} disabled>Saved meal plan</option>
            )}
            {!rooming.mealPlanId && rooming.mealPlan && (
              <option value="legacy" disabled>{legacyMeal?.name ?? rooming.mealPlan} (previous selection)</option>
            )}
            {mealPlans.filter(({ _id, isActive }) => isActive || _id === rooming.mealPlanId).map(({ _id, name, isActive }) => (
              <option key={_id} value={_id} disabled={!isActive}>{name}{!isActive && " (inactive)"}</option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1.5! block text-sm font-semibold text-slate-800">PAX Details</span>
          <input className={inputClass} type="number" min={1} max={Number.MAX_SAFE_INTEGER} step="1" required
            value={paxCount} onChange={(event) => {
              const { value, valueAsNumber } = event.target;
              onChange("paxCount", value === "" ? "" : valueAsNumber);
            }} />
        </label>
      </div>
    </fieldset>
  );
}

function HotelSelection({ hotelId, hotels, loaded, onChange }) {
  const selectRef = useRef(null);
  const hotel = hotels.find(({ _id }) => _id === hotelId);
  const details = hotel ? [
    ["Address", hotel.address],
    ["Destination City", hotel.destinationCity],
    ["Location", hotel.location],
    ["Country", hotel.country],
    ["Category", hotel.category],
    ["Star Rating", hotel.starRating ? `${hotel.starRating} / 5` : ""],
    ["Contact Number", hotel.contactNumber],
    ["Email", hotel.email],
    ["Google Maps", isImageUrl(hotel.googleMapsUrl) ? (
      <a href={hotel.googleMapsUrl} target="_blank" rel="noreferrer" className="text-[#063d54] underline">Open in Google Maps</a>
    ) : hotel.googleMapsUrl],
  ].filter(([, value]) => value) : [];
  const images = hotel?.images?.filter(isImageUrl) ?? [];

  const editHotel = () => {
    const select = selectRef.current;
    select.focus();
    try {
      select.showPicker?.();
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
    }
  };

  return (
    <>
      <div className="flex items-end gap-2">
        <label className="block min-w-0 flex-1">
          <span className="mb-1.5! block text-sm font-semibold text-slate-800">Hotel</span>
          <select ref={selectRef} value={hotelId} onChange={(event) => onChange(event.target.value)}
            disabled={!loaded} className={inputClass}>
            <option value="">No hotel selected</option>
            {hotelId && !hotel && <option value={hotelId} disabled>
              {loaded ? "Assigned hotel is unavailable" : "Assigned hotel"}
            </option>}
            {hotels.map(({ _id, hotelName, destinationCity }) => (
              <option key={_id} value={_id}>{hotelName}{destinationCity ? " — " + destinationCity : ""}</option>
            ))}
          </select>
        </label>
        {hotelId && (
          <>
            <button type="button" aria-label="Edit Hotel" title="Edit Hotel" onClick={editHotel}
              disabled={!loaded} className={buttonClass + " w-11 shrink-0 px-0!"}>
              <Pencil size={15} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onChange("")} className={buttonClass + " shrink-0"}>Remove Hotel</button>
          </>
        )}
      </div>
      {hotel && (
        <details key={hotel._id}>
          <summary className="cursor-pointer text-sm font-semibold text-[#073F52]">Hotel details</summary>
          <div className="mt-3! grid gap-3">
          <dl className={gridClass + " text-sm"}>
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0 wrap-anywhere">
                <dt className="font-semibold text-slate-800">{label}</dt>
                <dd className="text-slate-600">{value}</dd>
              </div>
            ))}
          </dl>
          {hotel.description && <RichDescription key={hotel._id} label="Hotel Description" value={hotel.description} />}
          {images.length > 0 && (
            <div className={gridClass}>
              {images.map((url, index) => (
                <img key={index} src={url} alt={hotel.hotelName + ", image " + (index + 1)} loading="lazy"
                  className="aspect-video w-full rounded-xl bg-[#E9F6F9] object-cover" />
              ))}
            </div>
          )}
          </div>
        </details>
      )}
    </>
  );
}
