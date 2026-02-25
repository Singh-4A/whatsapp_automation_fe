// import api from "../../api/axios";

import api from "../../api/axios";

// export const getWhatsAppByBusiness = async (businessId) => {
//   const res = await api.get(`/whatsapp/all`, { params: { businessId, page: 1, limit: 1 } });
//   return res?.data;
// };


// ✅ Create WhatsApp account
export const createWhatsAppAccount = async (payload) => {
  const res = await api.post(`/whatsapp/add`, payload);
  return res?.data;
};

// // ✅ Send Campaign API (YOU SAID YOU HAVE THIS)
// export const sendWhatsAppCampaign = async (payload) => {
//   const res = await api.post(`/whatsapp/campaign/send`, payload);
//   return res?.data;
// };

// // OPTIONAL (if you already have)
// export const getApprovedTemplates = async ({ businessId, whatsappAccountId }) => {
//   const res = await api.get(`/whatsapp/templates`, {
//     params: { businessId, whatsappAccountId, status: "APPROVED", page: 1, limit: 200 },
//   });
//   return res?.data;
// };

// export const getContacts = async ({ businessId, search = "" }) => {
//   const res = await api.get(`/contacts`, {
//     params: { businessId, search, page: 1, limit: 200 },
//   });
//   return res?.data;
// };

export const deleteCampaign = async (id) => {
  const res = await axios.delete(`/campaigns/${id}`);
  return res.data;
};

export const createWhatsAppCampaign = async (payload) => {
  // payload: { businessId, name, templateId, contactIds }
  const res = await api.post(`/campaigns/create`, payload);
  return res.data;
};


// ✅ Businesses list (with search q)
export const getBusinesses = async ({ page = 1, limit = 10, q = "" }) => {
  const res = await api.get(`/business`, { params: { page, limit, q } });
  return res?.data;
};

// ✅ Get WhatsApp accounts by business
export const getWhatsAppByBusiness = async (businessId) => {
  const res = await api.get(`/whatsapp/all`, {
    params: {  page: 1, limit: 50 },
  });
  return res?.data;
};

export const getWhatsAppByBusinessId = async (businessId) => {
  const res = await api.get(`/whatsapp/${businessId}`);
  return res?.data;
};

export const getApprovedTemplates = async ({
  businessId,
  status = "APPROVED",
  page = 1,
  limit = 200,
  q = "",
}) => {
  const res = await api.get(`/templates/all`, {
    params: { businessId, status, page, limit, q },
  });
  return res?.data;
};

// ✅ Contacts list by business
export const getContacts = async ({ businessId, search = "", page = 1, limit = 200 }) => {
  const res = await api.get(`/contacts/list`, {
    params: { businessId, search, page, limit },
  });
  return res?.data;
};


// ✅ Send Campaign
export const sendWhatsAppCampaign = async (payload) => {
  const res = await api.post(`/messages/send`, payload);

  return res?.data;
};

export const createWhatsAppCampaignWithFlow = (payload) => {
  return api.post("/campaigns/create-with-flow", payload);
};

export const updateChatbotNode = (nodeId, payload) => {
  return api.patch(`/chatbot-node/node/${nodeId}`, payload);
};