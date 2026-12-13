import api from "../../api/axios";

/**
 * LOGIN API
 */
// export const loginApi = async (payload) => {
//   const response = await api.post("/auth/login", payload);
//   return response.data;
// };

export const loginApi = async (payload) => {
  const { data } = await api.post("/auth/login", payload);

  if (data.token) localStorage.setItem("token", data.token);

  if (data.user?.role === "AGENT" && data.businessId) {
    localStorage.setItem("businessId", data.businessId);
  } else {
    localStorage.removeItem("businessId"); // purane user ki id na rahe
  }

  return data;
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
