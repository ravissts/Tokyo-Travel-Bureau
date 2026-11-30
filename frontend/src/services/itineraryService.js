import api from "./api";

const requestConfig = (body) => body instanceof FormData
  ? { headers: { "Content-Type": "multipart/form-data" } }
  : undefined;

export const createItinerary = async (body) => {
  const { data } = await api.post("/itineraries", body, requestConfig(body));
  return data;
};

export const updateItinerary = async (id, body) => {
  const { data } = await api.patch(`/itineraries/${encodeURIComponent(id)}`, body, requestConfig(body));
  return data;
};

export const getItineraries = async (params = {}) => {
  const { data } = await api.get("/itineraries", { params });
  return data;
};

export const deleteItinerary = async (id) => {
  const { data } = await api.delete(`/itineraries/${encodeURIComponent(id)}`);
  return data;
};

export const getItineraryById = async (id) => {
  const { data } = await api.get(`/itineraries/${encodeURIComponent(id)}`);
  return data;
};
