import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";

import AdminSidebar from "../../components/layout/AdminSidebar";
import AdminHeader from "../../components/layout/AdminHeader";
import { deleteHotel, getHotelById } from "../../services/hotelService";
import "./hotelDescription.css";

const cardClass = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4! shadow-sm sm:p-6!";
const formatDate = (date) => date ? new Date(date).toLocaleDateString("en-IN") : "Not provided";

function HotelDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    const fetchHotel = async () => {
      try {
        const { hotel } = await getHotelById(id);
        if (active) setResult({ id, refresh, hotel });
      } catch (err) {
        if (active) {
          setResult({ id, refresh, error: err.response?.data?.message || "Failed to load hotel details." });
        }
      }
    };

    fetchHotel();
    return () => { active = false; };
  }, [id, refresh]);

  const current = result?.id === id && result.refresh === refresh ? result : null;
  const hotel = current?.hotel;

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${hotel.hotelName}?`)) return;

    try {
      setDeleting(true);
      const response = await deleteHotel(id);
      alert(response.message || "Hotel deleted successfully!");
      navigate("/admin/hotels", { replace: true });
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete hotel. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#f3f7f9] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid w-full max-w-5xl gap-5 px-4! py-5! sm:gap-6 sm:px-6! sm:py-8! lg:px-8!">
          <Link to="/admin/hotels" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg text-sm font-semibold text-[#063d54] hover:underline">
            <ArrowLeft size={17} aria-hidden="true" />
            Back to Hotels
          </Link>

          {!current ? (
            <p role="status" className={`${cardClass} py-10! text-center text-sm text-slate-600`}>Loading hotel details...</p>
          ) : current.error ? (
            <div className="rounded-2xl border border-red-200 bg-white px-4! py-8! text-center shadow-sm">
              <p role="alert" className="text-sm font-medium text-red-700">{current.error}</p>
              <button type="button" onClick={() => setRefresh((value) => value + 1)} className="mt-3! text-sm font-semibold text-[#063d54] underline">Try Again</button>
            </div>
          ) : (
            <>
              <section className={`${cardClass} flex flex-wrap items-center justify-between gap-4`}>
                <h2 className="min-w-0 wrap-anywhere text-2xl font-bold tracking-tight text-[#063d54] sm:text-3xl">{hotel.hotelName}</h2>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/admin/hotels/${id}/edit`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#063d54] px-4! py-2.5! text-sm font-semibold text-white hover:bg-[#0d546a]">
                    <Pencil size={17} aria-hidden="true" /> Edit Hotel
                  </Link>
                  <button type="button" onClick={handleDelete} disabled={deleting} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-200 px-4! py-2.5! text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
                    <Trash2 size={17} aria-hidden="true" /> {deleting ? "Deleting..." : "Delete Hotel"}
                  </button>
                </div>
              </section>

              <section className={cardClass}>
                <h3 className="mb-4! text-lg font-semibold text-[#063d54]">Hotel Information</h3>
                <dl className="grid gap-4 sm:grid-cols-2">
                  {[
                    ["Address", hotel.address],
                    ["Contact Number", hotel.contactNumber],
                    ["Email", hotel.email],
                    ["Category", hotel.category],
                    ["Star Rating", hotel.starRating ? `${hotel.starRating} / 5` : ""],
                    ["Destination City", hotel.destinationCity],
                    ["Location", hotel.location],
                    ["Google Maps", /^https?:\/\//i.test(hotel.googleMapsUrl) ? (
                      <a href={hotel.googleMapsUrl} target="_blank" rel="noreferrer" className="text-[#063d54] underline">Open in Google Maps</a>
                    ) : hotel.googleMapsUrl],
                    ["Created Date", formatDate(hotel.createdAt)],
                    ["Last Updated", formatDate(hotel.updatedAt)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs font-medium text-slate-600">{label}</dt>
                      <dd className="mt-1! wrap-anywhere whitespace-pre-wrap text-sm font-semibold text-slate-800">{value || "Not provided"}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5!">
                  <h4 className="mb-2! text-xs font-medium text-slate-600">Description</h4>
                  {hotel.description ? (
                    <div className="hotel-description text-sm text-slate-800" dangerouslySetInnerHTML={{ __html: hotel.description }} />
                  ) : <p className="text-sm text-slate-800">Not provided</p>}
                </div>
              </section>

              <section className={cardClass}>
                <h3 className="mb-4! text-lg font-semibold text-[#063d54]">Hotel Images</h3>
                {hotel.images?.length ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {hotel.images.map((url, index) => (
                      <img key={`${index}-${url}`} src={url} alt={`${hotel.hotelName}, image ${index + 1}`} loading="lazy" className="aspect-video w-full rounded-xl bg-[#E9F6F9] object-cover" />
                    ))}
                  </div>
                ) : <p className="text-sm text-slate-600">No images added.</p>}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default HotelDetails;
