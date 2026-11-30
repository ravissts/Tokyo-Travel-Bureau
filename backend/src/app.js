
const express = require("express");
const cors = require("cors");

const userRoutes = require("./routes/userRoutes");
const clientRoutes = require("./routes/clientRoutes");
const itineraryRoutes = require("./routes/itineraryRoutes");
const hotelRoutes = require("./routes/hotelRoutes");
const mealPlanRoutes = require("./routes/mealPlanRoutes");
const transportationRoutes = require("./routes/transportationRoutes");

const app = express();

// Middleware
app.use(cors());
app.use("/api/itineraries", express.json({ limit: "8mb" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// Routes
app.use("/api/users", userRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/itineraries", itineraryRoutes);
app.use("/api/hotels", hotelRoutes);
app.use("/api/meal-plans", mealPlanRoutes);
app.use("/api/transportations", transportationRoutes);

// Home Route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Tokio Travel API is running",
  });
});

module.exports = app;
