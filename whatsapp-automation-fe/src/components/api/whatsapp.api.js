import api from "../../api/axios";

export const getWhatsAppByBusiness = async (businessId) => {
  const res = await api.get(`/whatsapp/all`, { params: { businessId, page: 1, limit: 1 } });
  return res?.data;
};


// ✅ Create WhatsApp account
export const createWhatsAppAccount = async (payload) => {
  const res = await api.post(`/whatsapp`, payload);
  return res?.data;
};