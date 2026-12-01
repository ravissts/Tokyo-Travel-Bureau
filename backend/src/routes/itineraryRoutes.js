const express = require("express");
const itineraryImages = require("../middleware/itineraryImages");
const {
  createItinerary,
  getAllItineraries,
  getItineraryById,
  updateItinerary,
  deleteItinerary,
} = require("../controllers/itineraryController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();
const parseImages = itineraryImages();

const admin = [protect, authorizeRoles("ADMIN")];
router.get("/", admin, getAllItineraries);
router.post("/", admin, parseImages, createItinerary);
router.get("/:id", admin, getItineraryById);
router.patch("/:id", admin, parseImages, updateItinerary);
router.delete("/:id", admin, deleteItinerary);

module.exports = router;
