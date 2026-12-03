
import api from "./api";

// Create Itinerary
export const createItinerary = async (itineraryData) => {
  const { data } = await api.post("/itineraries", itineraryData);
  return data;
};

// Get All Itineraries
export const getItineraries = async (params = {}) => {
  const { data } = await api.get("/itineraries", { params });
  return data;
};

// Get Single Itinerary
export const getItineraryById = async (id) => {
  const { data } = await api.get(`/itineraries/${id}`);
  return data;
};

// Update Itinerary
export const updateItinerary = async (id, itineraryData) => {
  const { data } = await api.patch(`/itineraries/${id}`, itineraryData);
  return data;
};

// Delete Itinerary
export const deleteItinerary = async (id) => {
  const { data } = await api.delete(`/itineraries/${id}`);
  return data;
};
