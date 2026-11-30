import api from "./api";

const requestConfig = (data) => data instanceof FormData
  ? { headers: { "Content-Type": "multipart/form-data" } }
  : undefined;

export const createHotel = async (hotelData) => {
  const { data } = await api.post("/hotels", hotelData, requestConfig(hotelData));
  return data;
};

export const getHotels = async (params = {}, signal) => {
  const { data } = await api.get("/hotels", { params, signal });
  return data;
};

export const getHotelById = async (id) => {
  const { data } = await api.get(`/hotels/${encodeURIComponent(id)}`);
  return data;
};

export const updateHotel = async (id, hotelData) => {
  const { data } = await api.patch(`/hotels/${encodeURIComponent(id)}`, hotelData, requestConfig(hotelData));
  return data;
};

export const deleteHotel = async (id) => {
  const { data } = await api.delete(`/hotels/${encodeURIComponent(id)}`);
  return data;
};
