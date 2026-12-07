export const guestTypes = { adults: "Adults", children: "Children", infants: "Infants" };
export const guestTypeLabels = { adult: "Adult", child: "Child", infant: "Infant" };
const guestTypeCountKeys = { adult: "adults", child: "children", infant: "infants" };

export function countGuests(guests) {
  const totals = { adults: 0, children: 0, infants: 0 };
  for (const { type } of guests) {
    const key = guestTypeCountKeys[type];
    if (key) totals[key]++;
  }
  return totals;
}

export const guestLabel = (guest) => `${guest.fullName} (${guestTypeLabels[guest.type]})`;
export const richSections = [
  ["hotelRemarksHtml", "Hotel Remarks", "Remarks:"],
  ["specialRequestsHtml", "Special Service Requests / Remarks", "Special Service Requests/Remarks:"],
  ["termsHtml", "Terms & Conditions"],
];

export const formatDate = (date) => date?.split("-").reverse().join("/") ?? "";
export const nightsBetween = (start, end) => (Date.parse(end) - Date.parse(start)) / 86_400_000;
export const guestSummary = (record) => Object.entries(guestTypes)
  .filter(([key]) => record[key] > 0)
  .map(([key, label]) => `${label}: ${String(record[key]).padStart(2, "0")}`).join("  ");

export const roomGuestLabel = (room, guests) => {
  if (room.guestIds?.length && guests) {
    return room.guestIds.map((id) => guests.get(id)).filter(Boolean).map(guestLabel).join(", ");
  }
  const occupancy = Object.entries(guestTypes).filter(([key]) => room[key] > 0)
    .map(([key, label]) => {
      const singular = { adults: "Adult", children: "Child", infants: "Infant" };
      return `${room[key]} ${room[key] === 1 ? singular[key] : label}`;
    }).join(", ");
  return `${room.guestNames.join(", ")} (${occupancy})`;
};

export const roomCategoryLabel = (room) => `${room.category} with ${room.mealType}`;
export const voucherCompanyName = "Tokyo Travel Bureau";

