import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Search } from "lucide-react";

import AdminSidebar from "../../components/layout/AdminSidebar";
import AdminHeader from "../../components/layout/AdminHeader";
import { getMealPlans, updateMealPlan } from "../../services/mealPlanService";

const filterClass =
  "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3! py-2.5! text-base text-slate-700 outline-none focus:border-[#063d54] sm:text-sm";

function MealPlans() {
  const [mealPlans, setMealPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchMealPlans = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getMealPlans({
          search: search.trim(),
          status: status || undefined,
        }, controller.signal);

        if (!controller.signal.aborted) setMealPlans(response.mealPlans);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || "Failed to fetch meal plans.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchMealPlans();
    return () => controller.abort();
  }, [search, status, refresh]);

  const handleToggleStatus = async (mealPlan) => {
    setUpdatingId(mealPlan._id);
    setUpdateError("");

    try {
      await updateMealPlan(mealPlan._id, { isActive: !mealPlan.isActive });
      setLoading(true);
      setRefresh((value) => value + 1);
    } catch (err) {
      setUpdateError(err.response?.data?.message || "Failed to update meal plan status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-dvh bg-[#f3f7f9] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid w-full max-w-7xl gap-5 px-4! py-5! sm:gap-6 sm:px-6! sm:py-8! lg:px-8!">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#063d54] sm:text-3xl">Meal Plans</h2>
            <Link to="/admin/meal-plans/add" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#063d54] px-4! py-2.5! text-sm font-semibold text-white hover:bg-[#0d546a]">
              <Plus size={17} aria-hidden="true" />
              Add Meal Plan
            </Link>
          </div>

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="grid gap-3 px-4! py-4! sm:grid-cols-3 sm:px-6!">
              <div className="relative sm:col-span-2">
                <Search size={18} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="search" aria-label="Search meal plans by code or name" placeholder="Search by code or name" value={search} onChange={(e) => setSearch(e.target.value)} className={`${filterClass} pl-10!`} />
              </div>
              <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={filterClass}>
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {updateError && <p role="alert" className="px-4! pb-4! text-sm text-red-700 sm:px-6!">{updateError}</p>}
            <div className="min-w-0 overflow-x-auto">
              <table aria-label="Meal plan records" className="w-full min-w-[30rem] text-left">
                <thead className="bg-[#E9F6F9]">
                  <tr className="text-xs uppercase tracking-wide text-gray-500">
                    {["Code", "Meal Plan", "Status", "Actions"].map((label) => (
                      <th scope="col" key={label} className="px-3! py-3! font-semibold">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-sm text-slate-700">
                  {loading || error || mealPlans.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4! py-9! text-center">
                        {loading ? (
                          <p role="status">Loading meal plans...</p>
                        ) : error ? (
                          <>
                            <p role="alert" className="text-red-700">{error}</p>
                            <button type="button" onClick={() => setRefresh((value) => value + 1)} className="mt-3! font-semibold text-[#063d54] underline">Try Again</button>
                          </>
                        ) : <p>No meal plans found.</p>}
                      </td>
                    </tr>
                  ) : mealPlans.map((mealPlan) => (
                    <tr key={mealPlan._id} className="hover:bg-slate-50">
                      <td className="max-w-32 wrap-anywhere px-3! py-3! font-semibold text-[#063d54]">{mealPlan.code}</td>
                      <td className="max-w-64 wrap-anywhere px-3! py-3!">{mealPlan.name}</td>
                      <td className="px-3! py-3!">
                        <span className={`inline-flex rounded-full px-2.5! py-1! text-xs font-semibold ${mealPlan.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {mealPlan.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-3! py-3!">
                        <div className="flex items-center gap-1">
                          <Link to={`/admin/meal-plans/${mealPlan._id}/edit`} aria-label={`Edit ${mealPlan.name}`} title="Edit" className="inline-flex size-10 items-center justify-center rounded-lg text-[#063d54] hover:bg-[#E9F6F9]">
                            <Pencil size={17} aria-hidden="true" />
                          </Link>
                          <button type="button" disabled={updatingId !== null} onClick={() => handleToggleStatus(mealPlan)} className="min-h-10 rounded-lg px-2! font-semibold text-[#063d54] hover:bg-[#E9F6F9] disabled:opacity-60">
                            {updatingId === mealPlan._id ? "Updating..." : mealPlan.isActive ? "Deactivate" : "Activate"}
                          </button>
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

export default MealPlans;
