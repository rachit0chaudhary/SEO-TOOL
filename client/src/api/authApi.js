import { axiosInstance } from './axiosInstance.js';

export async function registerApi({ username, email, password }) {
  const res = await axiosInstance.post('/auth/register', { username, email, password });
  return res.data;
}

export async function loginApi({ username, password }) {
  const res = await axiosInstance.post('/auth/login', { username, password });
  return res.data;
}

export async function getMeApi() {
  const res = await axiosInstance.get('/auth/me');
  return res.data;
}

