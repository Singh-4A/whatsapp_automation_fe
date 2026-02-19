import api from "../../api/axios";

/**
 * LOGIN API
 */
export const loginApi = async (payload) => {
  const response = await api.post("/auth/login", payload);
  return response.data;
};

/**
 * SIGNUP API
 */
export const signupApi = async (payload) => {

  const response = await api.post("/auth/register", payload);
  return response.data;
};
export const getPermissionByUser = async (userId) => {
  console.log("Fetching permissions for userId:", userId);
  const response = await api.get(`/user-permissions/${userId}`);
  return response.data;
};
