import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search } from "lucide-react";

import { getTransportations, updateTransportation } from "../../services/transportationService";
import { bookingStatuses, inputClass, primaryClass, secondaryClass, TransportationPage, transportationPath, transportationTypes } from "./AddTransportation";
import { recordTitle } from "./TransportationDetails";

const actionClass = "inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-[#073F52] hover:bg-[#E9F6F9]";

export default function Transportations() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await getTransportations({
          search: search.trim() || undefined,
          type: type || undefined,
          bookingStatus: bookingStatus || undefined,
          status: status || undefined,
          page,
        }, controller.signal);
        if (!controller.signal.aborted) setResult(response);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.response?.data?.message || "Failed to load transportation records.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [search, type, bookingStatus, status, page, refresh]);

  const changeFilter = (setter, value) => {
    setter(value);
    setPage(1);
    setUpdateError("");
  };

  const toggleActive = async (record) => {
    setUpdatingId(record._id);
    setUpdateError("");
    try {
      await updateTransportation(record._id, { isActive: !record.isActive });
      setLoading(true);
      setRefresh((value) => value + 1);
    } catch (err) {
      setUpdateError(err.response?.data?.message || "Failed to update active status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const records = result?.data ?? [];
  const currentPage = result?.currentPage ?? 1;
  const totalPages = result?.totalPages ?? 0;

  return (
    <TransportationPage wide title="Flights & Transportation" action={
      <Link to={transportationPath + "/add"} className={primaryClass}><Plus size={17} aria-hidden="true" /> Add Transportation</Link>
    }>
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 p-4! sm:grid-cols-2 sm:px-6! xl:grid-cols-4">
          <div className="relative">
            <Search size={18} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input type="search" aria-label="Search transportation" placeholder="Search transportation" value={search} onChange={(event) => changeFilter(setSearch, event.target.value)} className={inputClass + " pl-10!"} />
          </div>
          <select aria-label="Transportation type" className={inputClass} value={type} onChange={(event) => {
            const nextType = event.target.value;
            changeFilter(setType, nextType);
            if (nextType === "Transfer") setBookingStatus("");
          }}>
            <option value="">All Types</option>
            {transportationTypes.map((item) => <option key={item}>{item}</option>)}
          </select>
          <select aria-label="Booking status" className={inputClass} disabled={type === "Transfer"} value={bookingStatus} onChange={(event) => changeFilter(setBookingStatus, event.target.value)}>
            <option value="">All Booking Statuses</option>
            {Object.entries(bookingStatuses).map(([key, item]) => <option key={key} value={key}>{item}</option>)}
          </select>
          <select aria-label="Active status" className={inputClass} value={status} onChange={(event) => changeFilter(setStatus, event.target.value)}>
            <option value="">All Active Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {updateError && <p role="alert" className="px-4! pb-4! text-sm text-red-700 sm:px-6!">{updateError}</p>}
        <div className="overflow-x-auto">
          <table aria-label="Transportation records" className="w-full min-w-[48rem] text-left">
            <thead className="bg-[#E9F6F9]">
              <tr className="text-xs uppercase tracking-wide text-slate-600">
                {["Transportation", "Type", "Departure / Pickup", "Booking Status", "Active Status", "Actions"].map((label) => (
                  <th key={label} scope="col" className="px-3! py-3! font-semibold">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {loading || error || !records.length ? (
                <tr>
                  <td colSpan={6} className="px-4! py-9! text-center">
                    {loading ? <p role="status">Loading transportation records...</p> : error ? (
                      <>
                        <p role="alert" className="text-red-700">{error}</p>
                        <button type="button" onClick={() => setRefresh((value) => value + 1)} className="mt-3! font-semibold text-[#073F52] underline">Try again</button>
                      </>
                    ) : <p>No transportation records found.</p>}
                  </td>
                </tr>
              ) : records.map((record) => {
                const { details } = record;
                const title = recordTitle(record);
                const path = transportationPath + "/" + record._id;
                const departure = record.type === "Flight" ? details.departureAirport
                  : record.type === "Transfer" ? details.transferDate + " " + details.pickupTime
                  : [details.departureLocal.replace("T", " "), details.departureTimeZone].filter(Boolean).join(" ");
                return (
                  <tr key={record._id} className="hover:bg-slate-50">
                    <th scope="row" className="max-w-52 wrap-anywhere px-3! py-3! font-semibold text-[#073F52]">{title}</th>
                    <td className="px-3! py-3!">{record.type}</td>
                    <td className="px-3! py-3!">{departure}</td>
                    <td className="px-3! py-3!">{bookingStatuses[details.bookingStatus] ?? "—"}</td>
                    <td className="px-3! py-3!">
                      <span className={"inline-flex rounded-full px-2.5! py-1! text-xs font-semibold " + (record.isActive ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700")}>{record.isActive ? "Active" : "Inactive"}</span>
                    </td>
                    <td className="px-3! py-3!">
                      <div className="flex items-center gap-1">
                        <Link to={path} aria-label={"View " + title} title="View" className={actionClass}><Eye size={17} aria-hidden="true" /></Link>
                        <Link to={path + "/edit"} aria-label={"Edit " + title} title="Edit" className={actionClass}><Pencil size={17} aria-hidden="true" /></Link>
                        <button type="button" disabled={updatingId !== null} onClick={() => toggleActive(record)} className="min-h-10 rounded-lg px-2! font-semibold text-[#073F52] hover:bg-[#E9F6F9] disabled:opacity-60">
                          {updatingId === record._id ? "Updating..." : record.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!loading && !error && totalPages > 1 && (
          <nav aria-label="Transportation pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4! sm:px-6!">
            <p className="text-sm text-slate-600">Page {currentPage} of {totalPages} · {result.total} records</p>
            <div className="flex gap-2">
              <button type="button" className={secondaryClass + " disabled:opacity-50"} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={17} aria-hidden="true" /> Previous</button>
              <button type="button" className={secondaryClass + " disabled:opacity-50"} disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next <ChevronRight size={17} aria-hidden="true" /></button>
            </div>
          </nav>
        )}
      </section>
    </TransportationPage>
  );
}
