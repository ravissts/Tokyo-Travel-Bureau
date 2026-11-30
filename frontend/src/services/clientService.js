


import api from "./api";

// Create Client
export const createClient = async (clientData) => {
  const { data } = await api.post("/clients", clientData);
  return data;
};

// Get All Clients
export const getClients = async (params = {}) => {
  const { data } = await api.get("/clients", { params });
  return data;
};

// Get Single Client
export const getClientById = async (id) => {
  const { data } = await api.get(`/clients/${id}`);
  return data;
};

// Update Client
export const updateClient = async (id, clientData) => {
  const { data } = await api.patch(`/clients/${id}`, clientData);
  return data;
};

// Delete Client
export const deleteClient = async (id) => {
  const { data } = await api.delete(`/clients/${id}`);
  return data;
};
