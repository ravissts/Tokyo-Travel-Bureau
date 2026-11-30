import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { getMealPlanById, updateMealPlan } from "../../services/mealPlanService";
import { MealPlanForm, MealPlanPage } from "./AddMealPlan";

function EditMealPlan() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    const fetchMealPlan = async () => {
      try {
        const { mealPlan } = await getMealPlanById(id);
        if (active) setResult({ id, refresh, mealPlan });
      } catch (err) {
        if (active) {
          setResult({ id, refresh, error: err.response?.data?.message || "Failed to load meal plan." });
        }
      }
    };

    fetchMealPlan();
    return () => { active = false; };
  }, [id, refresh]);

  const current = result?.id === id && result.refresh === refresh ? result : null;

  return (
    <MealPlanPage title="Edit Meal Plan">
      {!current ? (
        <p role="status" className="rounded-2xl border border-slate-200 bg-white py-10! text-center text-sm text-slate-600">Loading meal plan...</p>
      ) : current.error ? (
        <div className="rounded-2xl border border-red-200 bg-white px-4! py-8! text-center shadow-sm">
          <p role="alert" className="text-sm font-medium text-red-700">{current.error}</p>
          <button type="button" onClick={() => setRefresh((value) => value + 1)} className="mt-3! text-sm font-semibold text-[#063d54] underline">Try Again</button>
        </div>
      ) : (
        <MealPlanForm key={id} mealPlan={current.mealPlan} onSave={(mealPlanData) => updateMealPlan(id, mealPlanData)} />
      )}
    </MealPlanPage>
  );
}

export default EditMealPlan;
