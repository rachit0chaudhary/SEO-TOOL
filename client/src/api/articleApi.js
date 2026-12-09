import { axiosInstance } from './axiosInstance.js';

export async function generateArticleApi(payload) {
  const res = await axiosInstance.post('/articles/generate', payload);
  return res.data;
}

export async function customGenerateArticleApi(payload) {
  const res = await axiosInstance.post('/articles/custom-generate', payload);
  return res.data;
}

export async function listArticlesApi() {
  const res = await axiosInstance.get('/articles');
  return res.data;
}

export async function getArticleApi(id) {
  const res = await axiosInstance.get(`/articles/${id}`);
  return res.data;
}

export async function editArticleApi(id, payload) {
  const res = await axiosInstance.put(`/articles/${id}/edit`, payload);
  return res.data;
}

export async function deleteArticleApi(id) {
  const res = await axiosInstance.delete(`/articles/${id}`);
  return res.data;
}

export async function humaniseArticleApi(id, tier = 'beginner', tone) {
  const res = await axiosInstance.post(`/articles/${id}/humanise`, { tier, tone });
  return res.data;
}

export async function detectArticleApi(id, tier = 'beginner', tone) {
  const res = await axiosInstance.post(`/articles/${id}/detect`, { tier, tone });
  return res.data;
}

