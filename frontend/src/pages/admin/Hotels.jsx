import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Hotel, Pencil, Plus, Search, Trash2 } from "lucide-react";

import AdminSidebar from "../../components/layout/AdminSidebar";
import AdminHeader from "../../components/layout/AdminHeader";
import { deleteHotel, getHotels } from "../../services/hotelService";
import { hotelCategories } from "./AddHotel";

const filterClass =
  "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3! py-2.5! text-base text-slate-700 outline-none focus:border-[#063d54] sm:text-sm";
const actionClass =
  "inline-flex size-10 items-center justify-center rounded-lg text-[#063d54] hover:bg-[#E9F6F9]";

function Hotels() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState("");
  const [destinationCity, setDestinationCity] = useState("");
  const [category, setCategory] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchHotels = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getHotels({
          search: search.trim(),
          destinationCity: destinationCity.trim(),
          category,
        }, controller.signal);

        if (!controller.signal.aborted) setHotels(response.hotels);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || "Failed to fetch hotels.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchHotels();
    return () => controller.abort();
  }, [search, destinationCity, category, refresh]);

  const handleDeleteHotel = async (hotel) => {
    if (!window.confirm(`Are you sure you want to delete ${hotel.hotelName}?`)) return;

    try {
      setDeletingId(hotel._id);
      const response = await deleteHotel(hotel._id);
      alert(response.message || "Hotel deleted successfully!");
      setRefresh((value) => value + 1);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete hotel. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-dvh bg-[#f3f7f9] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid w-full max-w-7xl gap-5 px-4! py-5! sm:gap-6 sm:px-6! sm:py-8! lg:px-8!">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#063d54] sm:text-3xl">Hotels</h2>
            <Link to="/admin/hotels/add" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#063d54] px-4! py-2.5! text-sm font-semibold text-white hover:bg-[#0d546a]">
              <Plus size={17} aria-hidden="true" />
              Add Hotel
            </Link>
          </div>

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="grid gap-3 px-4! py-4! sm:grid-cols-3 sm:px-6!">
              <div className="relative">
                <Search size={18} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="search" aria-label="Search hotels by name" placeholder="Search by hotel name" value={search} onChange={(e) => setSearch(e.target.value)} className={`${filterClass} pl-10!`} />
              </div>
              <input type="search" aria-label="Filter by destination city" placeholder="Destination city" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} className={filterClass} />
              <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className={filterClass}>
                <option value="">All Categories</option>
                {hotelCategories.map((value) => <option key={value}>{value}</option>)}
              </select>
            </div>

            <div className="min-w-0 overflow-x-auto">
              <table aria-label="Hotel records" className="w-full min-w-[42rem] text-left">
                <thead className="bg-[#E9F6F9]">
                  <tr className="text-xs uppercase tracking-wide text-gray-500">
                    {["Hotel", "Location", "Category", "Star Rating", "Actions"].map((label) => (
                      <th scope="col" key={label} className="px-3! py-3! font-semibold">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-sm text-slate-700">
                  {loading || error || hotels.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4! py-9! text-center">
                        {loading ? (
                          <p role="status">Loading hotels...</p>
                        ) : error ? (
                          <>
                            <p role="alert" className="text-red-700">{error}</p>
                            <button type="button" onClick={() => setRefresh((value) => value + 1)} className="mt-3! font-semibold text-[#063d54] underline">Try Again</button>
                          </>
                        ) : <p>No hotels found.</p>}
                      </td>
                    </tr>
                  ) : hotels.map((hotel) => (
                    <tr key={hotel._id} className="hover:bg-slate-50">
                      <td className="px-3! py-3!">
                        <div className="flex items-center gap-3">
                          <div className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#E9F6F9] text-[#063d54]">
                            <Hotel size={18} aria-hidden="true" />
                            {hotel.images?.[0] && <img src={hotel.images[0]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" onError={(e) => { e.currentTarget.hidden = true; }} />}
                          </div>
                          <span className="max-w-48 wrap-anywhere font-semibold text-[#063d54]">{hotel.hotelName}</span>
                        </div>
                      </td>
                      <td className="px-3! py-3!">{hotel.location || hotel.destinationCity || "—"}</td>
                      <td className="px-3! py-3!">{hotel.category || "—"}</td>
                      <td className="px-3! py-3!">{hotel.starRating ? `${hotel.starRating} / 5` : "—"}</td>
                      <td className="px-3! py-3!">
                        <div className="flex items-center gap-1">
                          <Link to={`/admin/hotels/${hotel._id}`} aria-label={`View ${hotel.hotelName}`} className={actionClass}><Eye size={17} aria-hidden="true" /></Link>
                          <Link to={`/admin/hotels/${hotel._id}/edit`} aria-label={`Edit ${hotel.hotelName}`} className={actionClass}><Pencil size={17} aria-hidden="true" /></Link>
                          <button type="button" disabled={deletingId !== null} onClick={() => handleDeleteHotel(hotel)} aria-label={`Delete ${hotel.hotelName}`} className="inline-flex size-10 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 disabled:opacity-60"><Trash2 size={17} aria-hidden="true" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default Hotels;
