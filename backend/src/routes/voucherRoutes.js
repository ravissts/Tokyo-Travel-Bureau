const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { getVouchers, createVoucher, getVoucher, updateVoucher } = require("../controllers/voucherController");

router.use(protect, authorizeRoles("ADMIN"));
router.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
router.use(express.json({ limit: "5mb" }));
router.get("/", getVouchers);
router.post("/", createVoucher);
router.get("/:id", getVoucher);
router.patch("/:id", updateVoucher);

module.exports = router;
