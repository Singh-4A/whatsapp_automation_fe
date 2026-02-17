import api from "../../api/axios";

const pickList = (resp) => {
  const list = resp?.data?.data ?? resp?.data ?? resp ?? [];
  return Array.isArray(list) ? list : [];
};

export const getBusinesses = async ({ page = 1, limit = 50, q = "" }) => {
  const res = await api.get(`/business`, { params: { page, limit, q } });
  // expected backend: {success:true,data:[...]}
  return pickList(res?.data);
};

export const getWhatsAppByBusiness = async (businessId) => {
  const res = await api.get(`/whatsapp/all`, {
    params: { businessId, page: 1, limit: 50 },
  });
  return pickList(res?.data);
};

export const listUsersApi = async ({ page = 1, limit = 20, search = "" }) => {
  const res = await api.get(`/user-management`, { params: { page, limit, search } });
  return res?.data; // expected: {success:true,data:{items,total,page,limit}}
};

export const createUserApi = async ({
  name,
  email,
  password,
  role,
  businessId,
  whatsappAccountId,
  avatarFile,
}) => {
  const fd = new FormData();
  fd.append("name", name);
  fd.append("email", email);
  fd.append("password", password);
  fd.append("role", role);

  // ✅ these 2 are REQUIRED
  fd.append("businessId", businessId);
  fd.append("whatsappAccountId", whatsappAccountId);

  // ✅ image
  if (avatarFile) fd.append("avatar", avatarFile);

  const res = await api.post(`/user-management`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return res?.data;
};

/**
 * ✅ UPDATE USER
 * - Edit mode me email disabled hai, isliye email yaha optional rakha hai
 * - password bhi optional (tumne FE me hide kiya hai, so usually empty rahega)
 * - same multipart flow for avatar update
 */
export const updateUserApi = async (
  userId,
  {
    name,
    // email optional (agar backend allow kare tabhi bhejna)
    email,
    // password optional
    password,
    role,
    businessId,
    whatsappAccountId,
    avatarFile,
  }
) => {
  if (!userId) throw new Error("userId is required for update");

  const fd = new FormData();

  if (name != null) fd.append("name", name);
  if (role != null) fd.append("role", role);

  if (businessId != null) fd.append("businessId", businessId);
  if (whatsappAccountId != null) fd.append("whatsappAccountId", whatsappAccountId);

  // ✅ optional fields
  if (email != null && String(email).trim()) fd.append("email", email);
  if (password != null && String(password).trim()) fd.append("password", password);

  // ✅ optional image update
  if (avatarFile) fd.append("avatar", avatarFile);

  // ✅ most common REST update
  const res = await api.patch(`/user-management/${userId}`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return res?.data;
};

/**
 * ✅ DELETE USER
 */
export const deleteUserApi = async (userId) => {
  if (!userId) throw new Error("userId is required for delete");
  const res = await api.delete(`/user-management/${userId}`);
  return res?.data;
};
