import api from "../../api/axios";

// ✅ nodes list by flow
export const getFlowNodes = async (flowId) => {
  const res = await api.get(`/chatbot-node/flows/${flowId}/nodes`);
  return res?.data?.data || res?.data || [];
};

// ✅ get template by id (for hover preview)
export const getTemplateById = async (templateId) => {
  const res = await api.get(`/templates/${templateId}`);
  return res?.data?.data || res?.data || null;
};


export const createChatbotNode = async (payload) => {
  // ✅ your backend endpoint
  const res = await api.post(`/chatbot-node/create`, payload);
  return res?.data?.data || res?.data || null;
};

// ✅ YOUR GIVEN function (exact)
export const updateChatbotNode = async (nodeId, payload) => {
  const res = await api.patch(`/chatbot-node/node/${nodeId}`, payload);
  return res?.data?.data || res?.data || null;
};

export const deleteChatbotNode = async (nodeId) => {
  const { data } = await api.delete(`/chatbot-node/node/${nodeId}`);
  return data?.data || data;
};

