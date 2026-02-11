import api from "./axios";

export const loginApi = (payload) => api.post("/auth/login", payload);
export const signupApi = (payload) => api.post("/auth/register", payload);
