
const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getAllAdmins,
} = require("../controllers/userController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Register User
router.post("/register", registerUser);

// Login User
router.post("/login", loginUser);
router.get("/admins", protect, authorizeRoles("ADMIN"), getAllAdmins);

module.exports = router;
