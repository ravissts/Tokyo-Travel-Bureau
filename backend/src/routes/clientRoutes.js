
const express = require("express");
const itineraryImages = require("../middleware/itineraryImages");

const {
  getClientItinerary,
  updateClientItinerary,
} = require("../controllers/clientItineraryController");


const {
  getClientReport,
  createClientShare,
  getSharedClient,
  getPublicClientReport,
} = require("../controllers/clientShareController");

const {
  createClient,
  getClients,
  getClientById,
  updateClient,
  deleteClient,
  assignItinerary,
} = require("../controllers/clientController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public share route: token verification happens inside getSharedClient
router.get("/shared", getSharedClient);

router.get("/public/:clientCode", getPublicClientReport);

// Admin protected routes
router.use(protect, authorizeRoles("ADMIN"));

router.get("/", getClients);
router.post("/", createClient);

router.get("/:id/report", getClientReport);
router.post("/:id/share", createClientShare);

router.post("/:id/itineraries", assignItinerary);

router.get("/:id/itineraries/:assignmentId", getClientItinerary);
router.patch(
  "/:id/itineraries/:assignmentId",
  itineraryImages("revision"),
  updateClientItinerary
);

router.get("/:id", getClientById);
router.patch("/:id", updateClient);
router.delete("/:id", deleteClient);

module.exports = router;
