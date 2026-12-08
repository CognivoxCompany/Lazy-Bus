import { apiRequest } from './axios';

const qs = (params = {}) => {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null);
  return p.length ? `?${new URLSearchParams(p).toString()}` : '';
};

/** Customer website: data shown without login, plus the signed-in customer's own account endpoints. */
export const publicApi = {
  settings: () => apiRequest('/settings/public', { auth: false }),
  content: () => apiRequest('/content/public', { auth: false }),
  page: (slug) => apiRequest(`/content/pages/${encodeURIComponent(slug)}`, { auth: false }),
  cities: () => apiRequest('/public/cities', { auth: false }),
  popularRoutes: () => apiRequest('/public/popular-routes', { auth: false }),
  home: () => apiRequest('/public/home', { auth: false }),
  offers: () => apiRequest('/public/offers', { auth: false }),
  trips: (params) => apiRequest(`/public/trips${qs(params)}`, { auth: false }),
  tripDetails: (scheduleId, date) => apiRequest(`/public/trips/${encodeURIComponent(scheduleId)}${qs({ date })}`, { auth: false }),
  tripReviews: (scheduleId, params) => apiRequest(`/public/trips/${encodeURIComponent(scheduleId)}/reviews${qs(params)}`, { auth: false }),
  tripSeats: (scheduleId, date) => apiRequest(`/public/trips/${encodeURIComponent(scheduleId)}/seats${qs({ date })}`),
};

export const customerApi = {
  profile: () => apiRequest('/customer/profile'),
  summary: () => apiRequest('/customer/profile/summary'),
  updateProfile: (body) => apiRequest('/customer/profile', { method: 'PATCH', body }),
  uploadPhoto: (file) => {
    const form = new FormData();
    form.append('photo', file);
    return apiRequest('/customer/profile/photo', { method: 'POST', body: form });
  },
  removePhoto: () => apiRequest('/customer/profile/photo', { method: 'DELETE' }),
  sendEmailOtp: (email) => apiRequest('/customer/profile/email/send-otp', { method: 'POST', body: { email } }),
  verifyEmail: (email, otp) => apiRequest('/customer/profile/email/verify', { method: 'POST', body: { email, otp } }),

  preferences: () => apiRequest('/customer/preferences'),
  updatePreferences: (body) => apiRequest('/customer/preferences', { method: 'PATCH', body }),

  sessions: () => apiRequest('/customer/sessions'),
  revokeSession: (id) => apiRequest(`/customer/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  revokeOtherSessions: () => apiRequest('/customer/sessions/revoke-others', { method: 'POST' }),

  passengers: () => apiRequest('/customer/passengers'),
  createPassenger: (body) => apiRequest('/customer/passengers', { method: 'POST', body }),
  updatePassenger: (id, body) => apiRequest(`/customer/passengers/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  removePassenger: (id) => apiRequest(`/customer/passengers/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addresses: () => apiRequest('/customer/addresses'),
  createAddress: (body) => apiRequest('/customer/addresses', { method: 'POST', body }),
  updateAddress: (id, body) => apiRequest(`/customer/addresses/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  removeAddress: (id) => apiRequest(`/customer/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  notifications: (params) => apiRequest(`/customer/notifications${qs(params)}`),
  markNotificationsRead: (body) => apiRequest('/customer/notifications/read', { method: 'POST', body }),

  sendFeedback: (body) => apiRequest('/customer/feedback', { method: 'POST', body }),
  supportRequests: (params) => apiRequest(`/customer/support-requests${qs(params)}`),
  createSupportRequest: (body) => apiRequest('/customer/support-requests', { method: 'POST', body }),
  supportRequest: (id) => apiRequest(`/customer/support-requests/${encodeURIComponent(id)}`),
  replySupportRequest: (id, message) => apiRequest(`/customer/support-requests/${encodeURIComponent(id)}/reply`, { method: 'POST', body: { message } }),

  referral: () => apiRequest('/customer/referral'),
  applyReferral: (code) => apiRequest('/customer/referral/apply', { method: 'POST', body: { code } }),

  payments: (params) => apiRequest(`/customer/payments${qs(params)}`),
};
