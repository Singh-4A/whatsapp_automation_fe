import api from "../../api/axios";

export const createTemplateApi = async (payload) => {
  // backend: POST /api/templates/create
  const res = await api.post("/templates/create", payload);
  return res?.data;
};


export const uploadTemplateMediaApi = async (payload) => {
  // backend: POST /api/templates/upload-media
  const res = await api.post("/templates/upload-media", payload);
  return res?.data;
};



export async function getTemplatesApi() {
  const res = await api.get(`/templates`);
  return res.data;
}


export async function getTemplateByIdApi(id) {
  const res = await api.get(`/templates/${id}`);
  return res.data;
}


export async function updateTemplateApi(id, payload) {
  const res = await api.put(`/templates/${id}`, payload);
  return res.data;
}

export async function deleteTemplateApi(id) {
  const res = await api.delete(`/templates/${id}?syncMeta=true`);
  return res.data;
}