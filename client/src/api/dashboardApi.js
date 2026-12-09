import { axiosInstance } from './axiosInstance.js';

export async function getDashboardStatsApi() {
  const res = await axiosInstance.get('/dashboard/stats');
  return res.data;
}

