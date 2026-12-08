import { apiRequest } from './axios';

export const settingsApi = {
  get: () => apiRequest('/admin/settings'),
  update: (changes) => apiRequest('/admin/settings', { method: 'PATCH', body: changes }),
  getPublic: () => apiRequest('/settings/public', { auth: false }),
};
