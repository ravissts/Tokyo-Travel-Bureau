const express = require("express");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const {
  createPackageDetails,
  getAllPackageDetails,
  getPackageDetailsById,
  updatePackageDetails,
  deletePackageDetails,
} = require("../controllers/packageDetailsController");

const router = express.Router();
router.use(protect, authorizeRoles("ADMIN"));
router.post("/", createPackageDetails);
router.get("/", getAllPackageDetails);
router.get("/:id", getPackageDetailsById);
router.patch("/:id", updatePackageDetails);
router.delete("/:id", deletePackageDetails);

module.exports = router;
