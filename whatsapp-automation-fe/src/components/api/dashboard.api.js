import api from "../../api/axios";

/**
 * Dashboard campaign stats
 * GET /dashboard/campaign/:tenantId
 */
export const getCampaignDashboard = async (tenantId) => {
  const res = await api.get(`/dashboard/campaign/${tenantId}`);
  return res?.data; // { success, data }
};
