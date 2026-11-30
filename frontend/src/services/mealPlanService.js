import api from "./api";

export const getMealPlans = async (params = {}, signal) => {
  const { data } = await api.get("/meal-plans", { params, signal });
  return data;
};

export const getMealPlanById = async (id) => {
  const { data } = await api.get(`/meal-plans/${encodeURIComponent(id)}`);
  return data;
};

export const createMealPlan = async (mealPlanData) => {
  const { data } = await api.post("/meal-plans", mealPlanData);
  return data;
};

export const updateMealPlan = async (id, mealPlanData) => {
  const { data } = await api.patch(`/meal-plans/${encodeURIComponent(id)}`, mealPlanData);
  return data;
};
