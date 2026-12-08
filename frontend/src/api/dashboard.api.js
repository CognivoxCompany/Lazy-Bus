import { apiRequest } from './axios';

export const dashboardApi = {
  get: (range = 'month') => apiRequest(`/admin/dashboard?range=${encodeURIComponent(range)}`),
};
