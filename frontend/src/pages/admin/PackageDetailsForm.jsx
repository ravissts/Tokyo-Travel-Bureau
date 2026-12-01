import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import AdminSidebar from "../../components/layout/AdminSidebar";
import AdminHeader from "../../components/layout/AdminHeader";
import { createPackageDetails, getPackageDetailsById, updatePackageDetails } from "../../services/packageDetailsService";
import { buttonClass, cardClass, primaryClass, RichDescription } from "./itinerary/ItineraryFields";

const fields = [["inclusions", "Inclusions"], ["exclusions", "Exclusions"], ["importantPoints", "Important Points"]];
const listPath = "/admin/package-details";

function ContentForm({ id, initial }) {
  const navigate = useNavigate();
  const [content, setContent] = useState(() => Object.fromEntries(fields.map(([key]) => [key, initial?.[key] ?? ""])));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      if (id) await updatePackageDetails(id, content);
      else await createPackageDetails(content);
      navigate(listPath, { state: { message: id ? "Package details updated." : "Package details added." } });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save package details.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save}>
      <fieldset disabled={saving} aria-busy={saving} className="grid min-w-0 gap-4 disabled:[&_.tiptap]:pointer-events-none sm:gap-5">
        {fields.map(([key, label]) => (
          <section key={key} className={cardClass} inert={saving ? true : undefined}>
            <RichDescription label={label} value={content[key]} onChange={(value) => setContent((current) => ({ ...current, [key]: value }))} />
          </section>
        ))}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Link to={listPath} className={buttonClass}>Cancel</Link>
          <button type="submit" className={primaryClass}><Save size={17} aria-hidden="true" />{saving ? "Saving..." : "Save Package Details"}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default function PackageDetailsForm() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);
  const loadKey = (id ?? "new") + ":" + retry;

  useEffect(() => {
    if (!id) return;
    let active = true;
    getPackageDetailsById(id).then(({ data }) => {
      if (active) setResult({ key: loadKey, data });
    }).catch((error) => {
      if (active) setResult({ key: loadKey, error: error.response?.data?.message || "Unable to load package details." });
    });
    return () => { active = false; };
  }, [id, loadKey]);

  const current = result?.key === loadKey ? result : null;
  return (
    <div className="min-h-dvh bg-[#f3f7f9] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid w-full max-w-5xl gap-5 px-4! py-6! sm:px-6! lg:px-8!">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#063d54] sm:text-3xl">{id ? "Edit Package Details" : "Add Package Details"}</h1>
            <Link to={listPath} className={buttonClass}><ArrowLeft size={17} aria-hidden="true" /> Back to Package Details</Link>
          </header>
          {id && !current ? <p role="status" className={cardClass}>Loading package details...</p> : current?.error ? (
            <div className={cardClass + " grid gap-3"}>
              <p role="alert" className="text-sm text-red-700">{current.error}</p>
              <button type="button" className={buttonClass + " justify-self-start"} onClick={() => setRetry((value) => value + 1)}>Try Again</button>
            </div>
          ) : <ContentForm key={loadKey} id={id} initial={current?.data} />}
        </main>
      </div>
    </div>
  );
}
