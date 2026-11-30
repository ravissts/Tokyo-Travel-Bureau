const express = require("express");
const router = express.Router();

const {
  createMealPlan,
  getMealPlans,
  getMealPlanById,
  updateMealPlan,
} = require("../controllers/mealPlanController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("ADMIN"));
router.get("/", getMealPlans);
router.post("/", createMealPlan);
router.get("/:id", getMealPlanById);
router.patch("/:id", updateMealPlan);

module.exports = router;
