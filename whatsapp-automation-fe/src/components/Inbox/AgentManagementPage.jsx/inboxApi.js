import api from "../../../api/axios";

// ✅ Businesses list (with search q)
export const getBusinesses = async ({ page = 1, limit = 10, q = "" }) => {
  const res = await api.get(`/business`, { params: { page, limit, q } });
  return res?.data;
};

// ✅ Get WhatsApp accounts by business
export const getWhatsAppByBusiness = async (businessId) => {
  const res = await api.get(`/whatsapp/all`, {
    params: { businessId, page: 1, limit: 50 },
  });
  return res?.data;
};

// ✅ Existing agents for business (use your endpoint, if different change URL)
export const fetchBusinessAgents = async (businessId) => {
  const res = await api.get(`/chat/agents`, { params: { businessId } });
  return res?.data;
};

// ✅ Create agent (multipart) with whatsappAccountId
export const createAgentApi = async ({
  businessId,
  whatsappAccountId,
  name,
  email,
  password,
  displayName,
  maxConcurrent = 50,
  avatarFile,
}) => {
  const fd = new FormData();
  fd.append("businessId", businessId);
  fd.append("whatsappAccountId", whatsappAccountId);
  fd.append("name", name);
  fd.append("email", email);
  fd.append("password", password);
  if (displayName) fd.append("displayName", displayName);
  fd.append("maxConcurrent", String(maxConcurrent || 50));
  if (avatarFile) fd.append("avatar", avatarFile);

  const res = await api.post(`/agents`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res?.data;
};

export const updateAgentApi = async ({
  agentId,
  name,
  displayName,
  avatarFile,
}) => {
  const fd = new FormData();
  if (name !== undefined) fd.append("name", name);
  if (displayName !== undefined) fd.append("displayName", displayName);
  if (avatarFile) fd.append("avatar", avatarFile);

  const res = await api.patch(`/agents/${agentId}`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res?.data;
};

// ✅ disable for business
export const disableBusinessAgentApi = async ({ businessId, agentId }) => {
  const res = await api.patch(`/agents/disable`, { businessId, agentId });
  return res?.data;
};

// ✅ soft delete agent
export const deleteAgentApi = async (agentId) => {
  const res = await api.delete(`/agents/${agentId}`);
  return res?.data;
};
