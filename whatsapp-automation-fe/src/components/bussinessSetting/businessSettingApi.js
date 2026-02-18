import api from "../../api/axios";

const pickList = (resp) => {
  const list = resp?.data?.data ?? resp?.data ?? resp ?? [];
  return Array.isArray(list) ? list : [];
};

export const getBusinesses = async ({ page = 1, limit = 50, q = "" }) => {
  const res = await api.get(`/business`, { params: { page, limit, q } });
  return pickList(res?.data);
};

export const getWhatsAppByBusiness = async (businessId) => {
  const res = await api.get(`/whatsapp/all`, {
    params: { businessId, page: 1, limit: 50 },
  });
  return pickList(res?.data);
};

// ✅ save timing
export const updateBusinessTimingApi = async (businessId, payload) => {
  const res = await api.put(`/business-settings/business/${businessId}/timing`, payload);
  return res?.data;
};

// ✅ get business detail (optional, for loading saved settings)
export const getBusinessById = async (businessId) => {
  const res = await api.get(`/business/${businessId}`);
  return res?.data;
};
