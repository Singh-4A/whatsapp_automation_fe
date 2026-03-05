import api from "../../api/axios";

export const fetchCategories = (businessId) =>
  api.get(`/categories?businessId=${businessId}`);

export const createCategoryApi = (data) =>
  api.post("/categories", data);

export const updateCategoryApi = (id, data) =>
  api.put(`/categories/${id}`, data);

export const deleteCategoryApi = (id) =>
  api.delete(`/categories/${id}`);