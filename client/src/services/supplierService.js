import api from './api.js';

export const listSuppliers = async () => {
  const res = await api.get('/suppliers');
  return res.data;
};

export const getSupplier = async (id) => {
  const res = await api.get(`/suppliers/${id}`);
  return res.data;
};

export const createSupplier = async (payload) => {
  const res = await api.post('/suppliers', payload);
  return res.data;
};

export const updateSupplier = async (id, payload) => {
  const res = await api.put(`/suppliers/${id}`, payload);
  return res.data;
};

export const deleteSupplier = async (id) => {
  const res = await api.delete(`/suppliers/${id}`);
  return res.data;
};
