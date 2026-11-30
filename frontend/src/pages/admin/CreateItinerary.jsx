import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";

import AdminHeader from "../../components/layout/AdminHeader";
import AdminSidebar from "../../components/layout/AdminSidebar";
import { createItinerary, getItineraryById, updateItinerary } from "../../services/itineraryService";
import ItineraryGeneralFields from "./itinerary/ItineraryGeneralFields";
import ItineraryDayBuilder from "./itinerary/ItineraryDayBuilder";
import { buttonClass, cardClass, isImageUrl, maxImageFiles, primaryClass } from "./itinerary/ItineraryFields";

const dateText = (value) => value?.slice(0, 10) ?? "";
const imageUrls = (images, cover, gallery = []) =>
  (images ?? [cover, ...(gallery ?? []).map((image) => image?.url)]).filter(isImageUrl);

const hydrate = (record) => ({
  itineraryName: record?.itineraryName ?? record?.title ?? "",
  destination: record?.destination ?? [
    ...(record?.destinations?.cities ?? []),
    ...(record?.destinations?.countries ?? []),
  ].join(", "),
  tourDescription: record?.tourDescription ?? record?.overview ?? "",
  days: (record?.days ?? []).map((day, index) => ({
    key: crypto.randomUUID(),
    previousDayNumber: index + 1,
    date: dateText(day.date),
    dayTitle: day.dayTitle ?? day.title ?? "",
    description: day.description ?? "",
    transferType: day.transferType ?? "",
    meal: day.meal ?? "",
    remarks: day.remarks ?? day.notes ?? "",
    images: imageUrls(day.images, day.coverImage, day.galleryImages),
  })),
});

const requestBody = (form, saved, fileCount) => {
  const { itineraryName, destination, tourDescription } = form;
  const fields = { itineraryName: itineraryName.trim(), destination: destination.trim(), tourDescription };
  const days = form.days.map(({ key, files, ...day }, index) => ({ ...day, dayNumber: index + 1 }));
  if (!fileCount) return { ...fields, days, __v: saved?.__v };

  const multipart = new FormData();
  Object.entries(fields).forEach(([name, value]) => multipart.append(name, value));
  multipart.append("days", JSON.stringify(days));
  if (saved?.__v !== undefined) multipart.append("__v", JSON.stringify(saved.__v));
  form.days.forEach(({ files }, index) => {
    files?.forEach((file) => multipart.append("days[" + (index + 1) + "][images]", file));
  });
  return multipart;
};

function ItineraryForm({ initial, notice, focusedDay }) {
  const navigate = useNavigate();
  const [saved, setSaved] = useState(initial);
  const [revision, setRevision] = useState(0);
  const [form, setForm] = useState(() => hydrate(initial));
  const [error, setError] = useState("");
  const [message, setMessage] = useState(notice ?? "");
  const [saving, setSaving] = useState(false);

  const fileCount = form.days.reduce((count, day) => count + (day.files?.length ?? 0), 0);
  const remainingFiles = Math.max(0, maxImageFiles - fileCount);

  const setField = (name, value) => {
    setMessage("");
    setForm((current) => ({ ...current, [name]: value }));
  };

  const updateDay = (key, name, value) => {
    setMessage("");
    setForm((current) => ({
      ...current,
      days: current.days.map((day) => day.key === key ? { ...day, [name]: value } : day),
    }));
  };

  const addDay = () => {
    const day = { key: crypto.randomUUID(), dayTitle: "", description: "", transferType: "", meal: "", remarks: "", images: [] };
    setMessage("");
    setForm((current) => ({ ...current, days: [...current.days, day] }));
  };

  const removeDay = (key) => {
    setMessage("");
    setForm((current) => ({ ...current, days: current.days.filter((day) => day.key !== key) }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!form.itineraryName.trim() || !form.destination.trim()) {
      setError("Enter the itinerary name and destination.");
      return;
    }
    if (fileCount > maxImageFiles) {
      setError("Remove images to leave at most 10 new files per save.");
      return;
    }
    try {
      setSaving(true);
      const body = requestBody(form, saved, fileCount);
      const { data } = saved ? await updateItinerary(saved._id, body) : await createItinerary(body);
      const confirmation = saved ? "Itinerary updated." : "Itinerary created.";
      if (saved) {
        setSaved(data);
        setForm(hydrate(data));
        setRevision((value) => value + 1);
        setMessage(confirmation);
      } else {
        navigate("/admin/itineraries/" + data._id + "/edit", { replace: true, state: { message: confirmation } });
      }
    } catch (requestError) {
      setError(requestError.response?.status === 413 ? "The itinerary exceeds the request size limit." :
        requestError.response?.data?.message || "Unable to save the itinerary.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="grid min-w-0 gap-5" onSubmit={submit}>
      {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3! text-sm font-medium text-emerald-800">{message}</p>}
      <fieldset disabled={saving} className="grid min-w-0 gap-5">
        <ItineraryGeneralFields key={revision} form={form} setField={setField} />
        <ItineraryDayBuilder days={form.days} onChange={updateDay} onAdd={addDay} onRemove={removeDay} remainingFiles={remainingFiles} focusedDay={focusedDay} />
        <div className={cardClass + " grid gap-3"}>
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            {saved && <Link to={"/admin/itineraries/" + saved._id} className={buttonClass}>View Itinerary</Link>}
            <button type="submit" className={primaryClass}>
              <Save size={17} aria-hidden="true" /> {saving ? "Saving..." : "Save Itinerary"}
            </button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}

export default function CreateItinerary() {
  const { id } = useParams();
  const { state } = useLocation();
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);
  const loadKey = (id ?? "new") + ":" + retry;

  useEffect(() => {
    if (!id) return;
    let active = true;
    getItineraryById(id).then(({ data }) => {
      if (active) setResult({ key: loadKey, record: data });
    }).catch((error) => {
      if (active) setResult({ key: loadKey, error: error.response?.data?.message || "Unable to load saved details." });
    });
    return () => { active = false; };
  }, [id, loadKey]);

  const current = result?.key === loadKey ? result : null;
  const selectedDay = id ? state?.selectedDay : undefined;
  const focusedDay = selectedDay?.version === current?.record?.__v ? selectedDay?.position : undefined;
  return (
    <div className="min-h-dvh bg-[#F5F7FA] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid w-full max-w-6xl gap-5 px-4! pt-5! pb-20! sm:px-6! lg:px-8!">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#073F52] sm:text-3xl">{id ? "Edit Itinerary" : "Add Itinerary"}</h1>
            <Link to="/admin/itineraries" className={buttonClass}><ArrowLeft size={17} aria-hidden="true" /> Back to Itineraries</Link>
          </header>
          {id && !current ? <p role="status">Loading itinerary details...</p> : current?.error ? (
            <div className={cardClass + " grid gap-3"}>
              <p role="alert" className="text-red-700">{current.error}</p>
              <button type="button" className={buttonClass + " justify-self-start"} onClick={() => setRetry((value) => value + 1)}>Try Again</button>
            </div>
          ) : (
            <>
              {selectedDay && !focusedDay && <p role="status" className="text-sm text-slate-700">The itinerary changed. Return to the day table to select the day again.</p>}
              <ItineraryForm key={loadKey} initial={current?.record} notice={state?.message} focusedDay={focusedDay} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
