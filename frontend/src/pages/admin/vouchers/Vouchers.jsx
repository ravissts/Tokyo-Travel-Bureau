import { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Search } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { getVouchers } from "../../../services/voucherService";
import { buttonClass, inputClass, primaryClass } from "../itinerary/ItineraryFields";
import VoucherPage, { voucherPath } from "./VoucherPage";
import { formatDate } from "./voucherContent";
import VoucherDownload from "./VoucherDownload";

export default function Vouchers() {
  const { state } = useLocation();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState(null);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getVouchers({ page, search }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ page, search, refresh, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ page, search, refresh, error: error.response?.data?.message || "Unable to load vouchers." });
      });
    return () => controller.abort();
  }, [page, search, refresh]);

  const current = result?.page === page && result.search === search && result.refresh === refresh ? result : null;
  const data = current?.data;
  return (
    <VoucherPage title="E-Vouchers" action={<Link to={voucherPath + "/add"} className={primaryClass}><Plus size={17} aria-hidden="true" /> Add E-Voucher</Link>}>
      {state?.message && <p role="status" className="text-sm text-emerald-700">{state.message}</p>}
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="px-4! py-4! sm:px-6!">
          <div className="relative max-w-md">
            <Search size={18} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="search" aria-label="Search vouchers" placeholder="Voucher, hotel, guest or booking reference" maxLength={250}
              value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className={inputClass + " pl-10!"} />
          </div>
        </div>
        {downloadError && <p role="alert" className="px-4! pb-4! text-sm text-red-700">{downloadError}</p>}
        <div className="overflow-x-auto">
          <table aria-label="E-Voucher records" className="w-full min-w-[55rem] text-left">
            <thead className="bg-[#E9F6F9]">
              <tr className="text-xs uppercase tracking-wide text-gray-500">
                {["Voucher", "Hotel", "Booking Reference", "Lead Guest", "Stay Dates", "Actions"].map((label) => (
                  <th key={label} scope="col" className="px-3! py-3! font-semibold">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {!data?.vouchers.length && (
                <tr><td colSpan={6} className="px-4! py-9! text-center">
                  {!current ? <p role="status">Loading vouchers...</p> : current.error ? (
                    <>
                      <p role="alert" className="text-red-700">{current.error}</p>
                      <button type="button" onClick={() => setRefresh(refresh + 1)} className="mt-3! font-semibold text-[#063d54] underline">Try Again</button>
                    </>
                  ) : <p>No vouchers found.</p>}
                </td></tr>
              )}
              {data?.vouchers.map((voucher) => {
                const path = voucherPath + "/" + voucher._id;
                return (
                  <tr key={voucher._id} className="hover:bg-slate-50">
                    <td className="max-w-36 wrap-anywhere px-3! py-3! font-semibold text-[#063d54]">{voucher.voucherNumber}</td>
                    <td className="max-w-48 wrap-anywhere px-3! py-3!">{voucher.hotelName}</td>
                    <td className="max-w-40 wrap-anywhere px-3! py-3!">{voucher.bookingReference}</td>
                    <td className="max-w-48 wrap-anywhere px-3! py-3!">{voucher.leadGuest}</td>
                    <td className="whitespace-nowrap px-3! py-3!">{formatDate(voucher.checkIn)} – {formatDate(voucher.checkOut)}</td>
                    <td className="px-3! py-3!">
                      <div className="flex items-center gap-1">
                        <Link to={path} className={buttonClass}><Eye size={16} aria-hidden="true" /> View</Link>
                        <Link to={path + "/edit"} className={buttonClass}><Pencil size={16} aria-hidden="true" /> Edit</Link>
                        <VoucherDownload id={voucher._id} onError={setDownloadError} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {data && data.total > data.pageSize && (
          <nav aria-label="Voucher pages" className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 p-4! text-sm">
            <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {Math.ceil(data.total / data.pageSize)}</span>
            <button type="button" className={buttonClass} disabled={page * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>Next</button>
          </nav>
        )}
      </section>
    </VoucherPage>
  );
}
