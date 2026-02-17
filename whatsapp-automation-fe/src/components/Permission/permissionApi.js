// src/pages/Permission/permissionApi.js
import api from "../../api/axios";


export const listPermissionsApi = async () => {
  const res = await api.get(`/user-permissions`);
  return res?.data; // {success:true, data:[{id,key,name,module}]}
};

export const listUsersForPermissionApi = async ({ page = 1, limit = 50, search = "" }) => {
  const res = await api.get(`/user-management`, { params: { page, limit, search } });
  return res?.data;
};

export const getUserPermissionsApi = async (userId) => {
  const res = await api.get(`/user-permissions/${userId}`);
  return res?.data; // {success:true,data:[keys]}
};

export const saveUserPermissionsApi = async (userId, permissionKeys) => {
  const res = await api.put(`/user-permissions/${userId}`, { permissionKeys });
  return res?.data;
};
