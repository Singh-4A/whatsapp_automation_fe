import api from "../../api/axios";

// ✅ Get all campaigns for logged-in user (no businessId needed)
export const getAllCampaigns = async ({ page = 1, limit = 10, q = "", status = "" }) => {
  const res = await api.get(`/campaigns/list`, {
    params: { page, limit, q, status: status || undefined },
  });
  return res?.data;
};

// ✅ (optional) Delete campaign (only if you have backend)
export const deleteCampaignById = async (id) => {
  const res = await api.delete(`/campaigns/${id}`);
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