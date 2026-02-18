import api from "../../api/axios";

// ✅ Get all campaigns for logged-in user (no businessId needed)
export const getAllCampaigns = async ({ page = 1, limit = 10, q = "", status = "" }) => {
  const res = await api.get(`/campaigns/list`, {
    params: { page, limit, q, status: status || undefined },
  });
  return res?.data;
};

export const configureCampaign = async (id, payload) => {
  const res = await api.put(`/campaigns/${id}/configure`, payload);
  return res?.data;
};

export const runCampaign = async (id, payload) => {
  const res = await api.post(`/campaigns/${id}/run`, payload);
  return res?.data;
};

export const deleteCampaign = async (campaignId) => {
  const res = await api.delete(`/campaigns/${campaignId}`);
  return res?.data;
};

export const getCampaignById = async (campaignId) => {
  const res = await api.get(`/campaigns/${campaignId}`);
  return res.data;
};

// ✅ NEW: Active/Inactive toggle
// Backend expected: PATCH /campaigns/:id/active  body: { isActive: true/false }
export const toggleCampaignActive = async (campaignId, isActive) => {
  const res = await api.patch(`/campaigns/${campaignId}/active`, { isActive });
  return res?.data;
};
