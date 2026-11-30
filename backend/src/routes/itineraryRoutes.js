const express = require("express");
const multer = require("multer");
const {
  createItinerary,
  getAllItineraries,
  getItineraryById,
  updateItinerary,
  deleteItinerary,
} = require("../controllers/itineraryController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();
const imageField = /^days\[[1-9]\d*\]\[images\]$/;
const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { files: 10, fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!imageField.test(file.fieldname) || !file.mimetype.startsWith("image/")) {
      return callback(new Error("Use image files in days[dayNumber][images]"));
    }
    callback(null, true);
  },
}).any();

const parseImages = (req, res, next) => {
  if (!req.is("multipart/form-data")) return next();

  uploadImages(req, res, (error) => {
    if (error) return res.status(400).json({ success: false, message: error.message });
    try {
      if (req.body.days !== undefined) req.body.days = JSON.parse(req.body.days);
      if (req.body.__v !== undefined) req.body.__v = JSON.parse(req.body.__v);
      next();
    } catch {
      res.status(400).json({ success: false, message: "Invalid multipart itinerary data" });
    }
  });
};

const admin = [protect, authorizeRoles("ADMIN")];
router.get("/", admin, getAllItineraries);
router.post("/", admin, parseImages, createItinerary);
router.get("/:id", admin, getItineraryById);
router.patch("/:id", admin, parseImages, updateItinerary);
router.delete("/:id", admin, deleteItinerary);

module.exports = router;
