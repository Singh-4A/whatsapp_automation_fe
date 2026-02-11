import api from "../../api/axios";

export const getBusinesses = async ({ page = 1, limit = 10, q = "" } = {}) => {
  const res = await api.get(`/business`, {
    params: { page, limit, q },
  });
  return res?.data;
};


export const getActiveBusiness = async () => {
  const res = await api.get(`/business/active`);
  return res?.data;
};


export const setActiveBusinessApi = async (businessId) => {
  const res = await api.patch(`/business/${businessId}/active`);
  return res?.data;
};

export const createBusinessApi = async (payload) => {
  // POST /api/business/create
  const res = await api.post(`/business/create`, payload);
  return res?.data;
};


export const getBusinessById = async (id) => {
  const res = await api.get(`/business/${id}`);
  return res?.data;
};
