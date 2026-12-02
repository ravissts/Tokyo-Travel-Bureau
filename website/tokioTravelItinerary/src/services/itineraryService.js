
import axios from "axios";

const API_URL = "http://localhost:5000/api";

export const fetchSharedClient = async (clientCode) => {
  const response = await axios.get(
    `${API_URL}/clients/public/${encodeURIComponent(clientCode)}`
  );

  return response.data;
};
