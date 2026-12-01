import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import AdminSidebar from "../../components/layout/AdminSidebar";
import AdminHeader from "../../components/layout/AdminHeader";
import { deletePackageDetails, getPackageDetails } from "../../services/packageDetailsService";
import { buttonClass, cardClass, primaryClass, RichDescription } from "./itinerary/ItineraryFields";

const listPath = "/admin/package-details";
const fields = [["inclusions", "Inclusions"], ["exclusions", "Exclusions"], ["importantPoints", "Important Points"]];

const preview = (value = "") => {
  const template = document.createElement("template");
  template.innerHTML = value.replace(/<\/?(?:p|h[1-3]|li|ol|ul|br|blockquote|pre|hr)\b[^>]*>/gi, " ");
  const text = (template.content.textContent ?? "").replace(/\s+/g, " ").trim();
  return text.length > 125 ? text.slice(0, 122).trimEnd() + "…" : text || "—";
};

export default function PackageDetails({ customDetails, onSaveAssigned, saving = false }) {
  const { state } = useLocation();
  const [records, setRecords] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState(onSaveAssigned ? "" : state?.message ?? "");
  const [deletingId, setDeletingId] = useState(null);
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState(null);
  const hasCustomDetails = Boolean(customDetails);

  useEffect(() => {
    if (hasCustomDetails) return;
    let active = true;
    getPackageDetails().then(({ data }) => {
      if (active) setRecords(data);
    }).catch((error) => {
      if (active) setLoadError(error.response?.data?.message || "Unable to load package details.");
    });
    return () => { active = false; };
  }, [hasCustomDetails, retry]);

  const remove = async (id) => {
    if (deletingId || !window.confirm("Delete this package details record?")) return;
    setDeletingId(id);
    setActionError("");
    setMessage("");
    try {
      await deletePackageDetails(id);
      setRecords((current) => current.filter((record) => record._id !== id));
      setMessage("Package details deleted.");
    } catch (error) {
      setActionError(error.response?.data?.message || "Unable to delete package details.");
    } finally {
      setDeletingId(null);
    }
  };

  const editAssigned = (record = {}) => {
    setActionError("");
    setMessage("");
    setDraft(Object.fromEntries(fields.map(([key]) => [key, record[key] ?? ""])));
  };

  const saveAssigned = async () => {
    setActionError("");
    try {
      await onSaveAssigned(draft);
      setDraft(null);
      setMessage("Package details saved for this itinerary.");
    } catch (error) {
      setActionError(error.response?.data?.message || "Unable to save package details.");
    }
  };

  const displayedRecords = customDetails ? [customDetails] : records;
  const recordsContent = (
    <>
      {loadError && !hasCustomDetails ? (
        <div className={cardClass + " grid gap-3"}>
          <p role="alert" className="text-sm text-red-700">{loadError}</p>
          <button type="button" className={buttonClass + " justify-self-start"} onClick={() => {
            setLoadError("");
            setRetry((value) => value + 1);
          }}>Try Again</button>
        </div>
      ) : displayedRecords === null ? <p role="status" className={cardClass}>Loading package details...</p> : displayedRecords.length === 0 ? (
        <p className={cardClass + " text-sm text-slate-600"}>No package details saved yet.</p>
      ) : onSaveAssigned ? (
        <ul className="grid min-w-0 gap-4">
          {displayedRecords.map((record) => (
            <li key={record._id ?? "assigned"} className="grid min-w-0 gap-4 rounded-xl border border-slate-200 p-4!">
              {fields.map(([key, label]) => <RichDescription key={key} label={label} value={record[key]} />)}
              {fields.every(([key]) => !record[key]) && <p className="text-sm text-slate-600">No package details entered.</p>}
              <button type="button" className={buttonClass + " justify-self-start"} onClick={() => editAssigned(record)}>
                <Pencil size={15} aria-hidden="true" /> Edit
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={cardClass + " overflow-x-auto"} role="region" aria-label="Saved package details" tabIndex={0}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#E9F6F9] text-[#063d54]">
              <tr>
                {fields.map(([key, label]) => <th key={key} scope="col" className="w-1/4 px-3! py-3!">{label}</th>)}
                <th scope="col" className="px-3! py-3!">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {records.map((record) => (
                <tr key={record._id}>
                  {fields.map(([key]) => <td key={key} className="wrap-anywhere px-3! py-3! align-top text-slate-700">{preview(record[key])}</td>)}
                  <td className="px-3! py-3! align-top">
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <Link className={buttonClass} to={listPath + "/" + encodeURIComponent(record._id) + "/edit"}>
                        <Pencil size={15} aria-hidden="true" /> Edit
                      </Link>
                      <button type="button" className={buttonClass + " text-red-700"} disabled={Boolean(deletingId)} onClick={() => remove(record._id)}>
                        <Trash2 size={15} aria-hidden="true" /> {deletingId === record._id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  if (onSaveAssigned) {
    return (
      <section aria-labelledby="assigned-package-details-title" className={cardClass + " grid gap-4"}>
        <h2 id="assigned-package-details-title" className="text-lg font-semibold text-[#073F52]">Package Details</h2>
        {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
        {actionError && <p role="alert" className="text-sm text-red-700">{actionError}</p>}
        {draft ? (
          <div className="grid min-w-0 gap-4" inert={saving ? true : undefined}>
            {fields.map(([key, label]) => (
              <RichDescription key={key} label={label} value={draft[key]}
                onChange={(value) => setDraft((current) => ({ ...current, [key]: value }))} />
            ))}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className={buttonClass} onClick={() => { setDraft(null); setActionError(""); }}>Cancel</button>
              <button type="button" className={primaryClass} onClick={saveAssigned}>{saving ? "Saving..." : "Save Package Details"}</button>
            </div>
          </div>
        ) : recordsContent}
        {!draft && !loadError && displayedRecords?.length === 0 && (
          <button type="button" className={buttonClass + " justify-self-start"} onClick={() => editAssigned()}>
            <Pencil size={15} aria-hidden="true" /> Edit
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="min-h-dvh bg-[#f3f7f9] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid w-full max-w-6xl gap-5 px-4! py-6! sm:px-6! lg:px-8!">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#063d54] sm:text-3xl">Package Details</h1>
            <Link to={listPath + "/add"} className={primaryClass}><Plus size={17} aria-hidden="true" /> Add Package Details</Link>
          </header>
          {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3! text-sm font-medium text-emerald-800">{message}</p>}
          {actionError && <p role="alert" className="text-sm text-red-700">{actionError}</p>}
          {recordsContent}
        </main>
      </div>
    </div>
  );
}
