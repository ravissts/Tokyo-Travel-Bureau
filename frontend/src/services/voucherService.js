import api from "./api";

const path = "/vouchers";
const recordPath = (id) => `${path}/${encodeURIComponent(id)}`;

export const getVouchers = async (params, signal) => (await api.get(path, { params, signal })).data;
export const getVoucher = async (id, signal) => (await api.get(recordPath(id), { signal })).data;
export const createVoucher = async (voucher) => (await api.post(path, voucher)).data;
export const updateVoucher = async (id, voucher) => (await api.patch(recordPath(id), voucher)).data;
