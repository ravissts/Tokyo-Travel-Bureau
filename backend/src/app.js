
const express = require("express");
const cors = require("cors");
const { existsSync } = require("node:fs");
const path = require("node:path");

const userRoutes = require("./routes/userRoutes");
const clientRoutes = require("./routes/clientRoutes");
const itineraryRoutes = require("./routes/itineraryRoutes");
const hotelRoutes = require("./routes/hotelRoutes");
const mealPlanRoutes = require("./routes/mealPlanRoutes");
const transportationRoutes = require("./routes/transportationRoutes");
const packageDetailsRoutes = require("./routes/packageDetailsRoutes");
const { getSharedClient } = require("./controllers/clientShareController");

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
app.use("/api/package-details", packageDetailsRoutes);
app.get("/api/client-share", getSharedClient);

const apiHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: "Tokio Travel API is running",
  });
};

app.get("/api/health", apiHealth);

const itinerarySite = path.resolve(__dirname, "../public-itinerary");
const itineraryEntry = path.join(itinerarySite, "index.html");
if (existsSync(itineraryEntry)) {
  app.use("/tokiotravel", express.static(itinerarySite, { index: false }));
  app.get(["/tokiotravel", "/tokiotravel/:name/:clientCode"], (_req, res) => res.set({
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
  }).sendFile(itineraryEntry));
}

const frontend = path.resolve(__dirname, "../dist");
const frontendEntry = path.join(frontend, "index.html");
if (existsSync(frontendEntry)) {
  app.use(express.static(frontend, { index: false }));
  app.get(["/", "/admin", "/admin/*path"], (req, res) => res.sendFile(frontendEntry));
  app.get("/share/client", (req, res) => res.set({
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
  }).sendFile(frontendEntry));
} else {
  app.get("/", apiHealth);
}

module.exports = app;
