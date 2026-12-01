import api from "./api";

const resource = "/package-details";
const recordUrl = (id) => resource + "/" + encodeURIComponent(id);

export const getPackageDetails = async () => (await api.get(resource)).data;
export const getPackageDetailsById = async (id) => (await api.get(recordUrl(id))).data;
export const createPackageDetails = async (fields) => (await api.post(resource, fields)).data;
export const updatePackageDetails = async (id, fields) => (await api.patch(recordUrl(id), fields)).data;
export const deletePackageDetails = async (id) => (await api.delete(recordUrl(id))).data;
