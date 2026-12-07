import { Pencil } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import logo from "../../../assets/images/tokyo-travel-bureau-logo.png";
import { buttonClass, cardClass, RichDescription } from "../itinerary/ItineraryFields";
import VoucherPage, { voucherPath } from "./VoucherPage";
import VoucherRecord from "./VoucherRecord";
import VoucherDownload from "./VoucherDownload";
import { formatDate, guestLabel, guestSummary, nightsBetween, richSections, roomCategoryLabel, roomGuestLabel, voucherCompanyName } from "./voucherContent";

function VoucherDocument({ voucher }) {
  const { rooms, guests } = voucher;
  const guestsById = new Map(guests?.map((guest) => [guest.id, guest]));
  return (
    <article className={cardClass + " grid gap-5 text-sm text-slate-800 wrap-anywhere"}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-xl font-bold text-[#063d54]">E-Voucher</h3>
        <img className="w-48 max-w-full" src={logo} alt={voucherCompanyName} />
      </header>
      <section className="grid gap-3">
        <h4 className="rounded-lg bg-[#073F52] px-3! py-2! font-semibold text-white">ACCOMMODATION DETAILS</h4>
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <p className="font-bold">{voucher.hotelName}</p>
            <p>{voucher.hotelAddress}</p>
            <p>Tel: {voucher.hotelPhone}</p>
            {voucher.hotelEmail && <p>{voucher.hotelEmail}</p>}
          </div>
          <div><p className="font-semibold">Booking Reference</p><p>{voucher.bookingReference}</p></div>
        </div>
        <div>
          <p><strong>Lead Guest Name:</strong> {voucher.leadGuest}</p>
          <p><strong>Number of Guests:</strong> {guestSummary(voucher)}</p>
        </div>
        {guests?.length > 0 && (
          <div>
            <h5 className="font-semibold">Guest Details</h5>
            <ul className="grid gap-1 sm:grid-cols-2">
              {guests.map((guest) => <li key={guest.id}>{guestLabel(guest)}</li>)}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap gap-x-5 gap-y-1 border-y border-slate-200 py-2!">
          <p><strong>Check in Date:</strong> {formatDate(voucher.checkIn)}</p>
          <p><strong>Check out Date:</strong> {formatDate(voucher.checkOut)}</p>
          <p><strong>No of Nights:</strong> {String(nightsBetween(voucher.checkIn, voucher.checkOut)).padStart(2, "0")}</p>
          <p><strong>No of Rooms:</strong> {rooms.length}</p>
        </div>
        <div className="overflow-x-auto">
          <table aria-label="Room allocation" className="w-full min-w-[32rem] table-fixed text-left">
            <thead className="bg-[#E9F6F9]">
              <tr>
                <th scope="col" className="w-16 p-2!">Room</th>
                <th scope="col" className="p-2!">Guest Name</th>
                <th scope="col" className="p-2!">Room Category &amp; Meal Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rooms.map((room, index) => (
                <tr key={index}>
                  <td className="p-2! align-top">{index + 1}</td>
                  <td className="p-2! align-top">{roomGuestLabel(room, guestsById)}</td>
                  <td className="p-2! align-top">{roomCategoryLabel(room)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {richSections.map(([key, label]) => (
        <section key={key} className="grid gap-2 border-t border-slate-200 pt-3!">
          {voucher[key] ? <RichDescription label={label} value={voucher[key]} /> : <h4 className="font-bold">{label}</h4>}
        </section>
      ))}
    </article>
  );
}

export default function VoucherDetails() {
  const { id } = useParams();
  return (
    <VoucherPage title="View E-Voucher">
      <VoucherRecord id={id}>{({ voucher }) => (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[#063d54]">{voucher.voucherNumber}</p>
            <div className="flex flex-wrap gap-2">
              <Link className={buttonClass} to={voucherPath + "/" + id + "/edit"}><Pencil size={16} aria-hidden="true" /> Edit</Link>
              <VoucherDownload id={id} />
            </div>
          </div>
          <VoucherDocument voucher={voucher} />
        </>
      )}</VoucherRecord>
    </VoucherPage>
  );
}
