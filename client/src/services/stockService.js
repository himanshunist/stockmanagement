import api from './api.js';

export const stockIn = async (payload) => {
  const res = await api.post('/stock/in', payload);
  return res.data;
};

export const stockOut = async (payload) => {
  const res = await api.post('/stock/out', payload);
  return res.data;
};

export const listMovements = async (params = {}) => {
  const res = await api.get('/stock/movements', { params });
  return res.data;
};
