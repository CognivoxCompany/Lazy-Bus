import { apiRequest } from './axios';

/** Customer website: data shown without login, plus the signed-in customer's own profile. */
export const publicApi = {
  settings: () => apiRequest('/settings/public', { auth: false }),
  content: () => apiRequest('/content/public', { auth: false }),
  page: (slug) => apiRequest(`/content/pages/${encodeURIComponent(slug)}`, { auth: false }),
  cities: () => apiRequest('/public/cities', { auth: false }),
  popularRoutes: () => apiRequest('/public/popular-routes', { auth: false }),
};

export const customerApi = {
  profile: () => apiRequest('/customer/profile'),
  updateProfile: (body) => apiRequest('/customer/profile', { method: 'PATCH', body }),
};
