const express = require("express");
const router = express.Router();
const multer = require("multer");

const {
  createHotel,
  getHotels,
  getHotelById,
  updateHotel,
  deleteHotel,
} = require("../controllers/hotelController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { files: 10, fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      return callback(new Error("Only image files are allowed"));
    }
    callback(null, true);
  },
}).array("images", 10);

const parseImages = (req, res, next) => {
  uploadImages(req, res, (error) => {
    if (error) return res.status(400).json({ success: false, message: error.message });
    next();
  });
};

router.use(protect, authorizeRoles("ADMIN"));
router.get("/", getHotels);
router.post("/", parseImages, createHotel);
router.get("/:id", getHotelById);
router.patch("/:id", parseImages, updateHotel);
router.delete("/:id", deleteHotel);

module.exports = router;
