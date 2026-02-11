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
