import api from "./api";

export const getTransportations = async (params, signal) => {
  const { data } = await api.get("/transportations", { params, signal });
  return data;
};

export const getTransportationById = async (id, signal) => {
  const { data } = await api.get("/transportations/" + encodeURIComponent(id), { signal });
  return data;
};

const requestConfig = (body) => body instanceof FormData
  ? { headers: { "Content-Type": "multipart/form-data" } }
  : undefined;

export const createTransportation = async (body) => {
  const { data } = await api.post("/transportations", body, requestConfig(body));
  return data;
};

export const updateTransportation = async (id, body) => {
  const { data } = await api.patch("/transportations/" + encodeURIComponent(id), body, requestConfig(body));
  return data;
};
