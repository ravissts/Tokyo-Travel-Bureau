
import api from "./api";

// Get All Admin Users
export const getAllAdmins = async () => {
  const { data } = await api.get("/users/admins");
  return data;
};
