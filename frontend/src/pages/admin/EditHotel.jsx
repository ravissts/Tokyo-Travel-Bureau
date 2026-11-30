import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import AdminSidebar from "../../components/layout/AdminSidebar";
import AdminHeader from "../../components/layout/AdminHeader";
import { getHotelById, updateHotel } from "../../services/hotelService";
import { HotelForm } from "./AddHotel";

function EditHotel() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [refresh, setRefresh] = useState(0);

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

  return (
    <div className="min-h-dvh bg-[#f3f7f9] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid w-full max-w-5xl gap-5 px-4! py-5! sm:gap-6 sm:px-6! sm:py-8! lg:px-8!">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#063d54] sm:text-3xl">Edit Hotel</h2>
            <Link to="/admin/hotels" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4! py-2.5! text-sm font-semibold text-[#063d54] hover:bg-[#E9F6F9]">
              <ArrowLeft size={17} aria-hidden="true" />
              Back to Hotels
            </Link>
          </div>
          {!current ? (
            <p role="status" className="rounded-2xl border border-slate-200 bg-white py-10! text-center text-sm text-slate-600">Loading hotel details...</p>
          ) : current.error ? (
            <div className="rounded-2xl border border-red-200 bg-white px-4! py-8! text-center shadow-sm">
              <p role="alert" className="text-sm font-medium text-red-700">{current.error}</p>
              <button type="button" onClick={() => setRefresh((value) => value + 1)} className="mt-3! text-sm font-semibold text-[#063d54] underline">Try Again</button>
            </div>
          ) : (
            <HotelForm key={id} hotel={current.hotel} onSave={(hotelData) => updateHotel(id, hotelData)} />
          )}
        </main>
      </div>
    </div>
  );
}

export default EditHotel;
