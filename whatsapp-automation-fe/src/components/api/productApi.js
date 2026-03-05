import api from "../../api/axios";


export const fetchProducts = (businessId, page = 1, limit = 10) =>
  api.get(`/products?businessId=${businessId}&page=${page}&limit=${limit}`);

export const createProductApi = (data) =>
  api.post("/products", data);

export const updateProductApi = (id, data) =>
  api.put(`/products/${id}`, data);

export const deleteProductApi = (id) =>
  api.delete(`/products/${id}`);