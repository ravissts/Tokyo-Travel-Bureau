const express = require("express");
const multer = require("multer");
const router = express.Router();

const {
  createTransportation,
  getTransportations,
  getTransportationById,
  updateTransportation,
} = require("../controllers/transportationController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) return callback(new Error("Select an image file"));
    callback(null, true);
  },
}).single("vehicleImage");

const parseImage = (req, res, next) => {
  uploadImage(req, res, (error) => {
    if (error) return res.status(400).json({ success: false, message: error.message });
    next();
  });
};

router.use(protect, authorizeRoles("ADMIN"));
router.get("/", getTransportations);
router.get("/:id", getTransportationById);
router.post("/", parseImage, createTransportation);
router.patch("/:id", parseImage, updateTransportation);

module.exports = router;
