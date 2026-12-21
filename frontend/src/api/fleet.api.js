import { apiRequest } from './axios';

const qs = (params = {}) => {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null);
  return p.length ? `?${new URLSearchParams(p).toString()}` : '';
};

const crud = (path) => ({
  list: (params) => apiRequest(`/admin/${path}${qs(params)}`),
  get: (id) => apiRequest(`/admin/${path}/${id}`),
  create: (body) => apiRequest(`/admin/${path}`, { method: 'POST', body }),
  update: (id, body) => apiRequest(`/admin/${path}/${id}`, { method: 'PATCH', body }),
  remove: (id) => apiRequest(`/admin/${path}/${id}`, { method: 'DELETE' }),
});

export const operatorsApi = crud('operators');
export const busesApi = {
  ...crud('buses'),
  meta: () => apiRequest('/admin/buses/meta'),
  uploadImage: (id, file) => {
    const form = new FormData();
    form.append('image', file);
    return apiRequest(`/admin/buses/${id}/image`, { method: 'POST', body: form });
  },
  removeImage: (id) => apiRequest(`/admin/buses/${id}/image`, { method: 'DELETE' }),
};
export const routesApi = { ...crud('routes'), stops: (params) => apiRequest(`/admin/routes/stops${qs(params)}`) };
export const schedulesApi = {
  ...crud('schedules'),
  seats: (id, date, stops = {}) => apiRequest(`/admin/schedules/${id}/seats${qs({ date, ...stops })}`),
  busCheck: (params) => apiRequest(`/admin/schedules/bus-check${qs(params)}`),
};
export const bookingsApi = {
  list: (params) => apiRequest(`/admin/bookings${qs(params)}`),
  get: (id) => apiRequest(`/admin/bookings/${id}`),
  create: (body) => apiRequest('/admin/bookings', { method: 'POST', body }),
  quote: (body) => apiRequest('/admin/bookings/quote', { method: 'POST', body }),
  cancel: (id, body) => apiRequest(`/admin/bookings/${id}/cancel`, { method: 'POST', body }),
  reschedule: (id, body) => apiRequest(`/admin/bookings/${id}/reschedule`, { method: 'POST', body }),
  cancelRequests: (params) => apiRequest(`/admin/cancel-requests${qs(params)}`),
  approveCancel: (id, body) => apiRequest(`/admin/cancel-requests/${id}/approve`, { method: 'POST', body }),
  rejectCancel: (id, body) => apiRequest(`/admin/cancel-requests/${id}/reject`, { method: 'POST', body }),
};
export const tripsApi = { search: (params) => apiRequest(`/admin/trips${qs(params)}`) };
export const paymentsApi = { list: (params) => apiRequest(`/admin/payments${qs(params)}`) };
export const usersApi = {
  list: (params) => apiRequest(`/admin/users${qs(params)}`),
  get: (id) => apiRequest(`/admin/users/${id}`),
  setStatus: (id, status) => apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: { status } }),
};
export const driversApi = crud('drivers');
export const conductorsApi = crud('conductors');
export const fareRulesApi = crud('fare-rules');
export const notificationsApi = {
  list: (params) => apiRequest(`/admin/notifications${qs(params)}`),
  markRead: (body) => apiRequest('/admin/notifications/read', { method: 'POST', body }),
  remove: (id) => apiRequest(`/admin/notifications/${id}`, { method: 'DELETE' }),
  audience: (params) => apiRequest(`/admin/notifications/audience${qs(params)}`),
  broadcast: (body) => apiRequest('/admin/notifications/broadcast', { method: 'POST', body }),
};
export const searchApi = (q) => apiRequest(`/admin/search${qs({ q })}`);
export const contentApi = {
  banners: {
    ...crud('content/banners'),
    uploadImage: (id, file) => {
      const form = new FormData();
      form.append('image', file);
      return apiRequest(`/admin/content/banners/${id}/image`, { method: 'POST', body: form });
    },
    removeImage: (id) => apiRequest(`/admin/content/banners/${id}/image`, { method: 'DELETE' }),
  },
  faqs: crud('content/faqs'),
  pages: () => apiRequest('/admin/content/pages'),
  savePage: (slug, body) => apiRequest(`/admin/content/pages/${slug}`, { method: 'PUT', body }),
};
export const reportsApi = { get: (params) => apiRequest(`/admin/reports${qs(params)}`) };
export const couponsApi = { ...crud('coupons'), report: (params) => apiRequest(`/admin/coupons/report${qs(params)}`) };
export const pricingApi = {
  preview: (params) => apiRequest(`/admin/pricing/preview${qs(params)}`),
  bulkAdjust: (body) => apiRequest('/admin/pricing/bulk-adjust', { method: 'POST', body }),
  history: (params) => apiRequest(`/admin/pricing/history${qs(params)}`),
  getDynamic: () => apiRequest('/admin/pricing/dynamic'),
  setDynamic: (body) => apiRequest('/admin/pricing/dynamic', { method: 'PUT', body }),
};

// Customer support inbox (requests + feedback) and trip review moderation.
export const supportApi = {
  list: (params) => apiRequest(`/admin/support${qs(params)}`),
  get: (id) => apiRequest(`/admin/support/${id}`),
  reply: (id, body) => apiRequest(`/admin/support/${id}/reply`, { method: 'POST', body }),
  setStatus: (id, status) => apiRequest(`/admin/support/${id}`, { method: 'PATCH', body: { status } }),
};
export const ratingsApi = {
  list: (params) => apiRequest(`/admin/ratings${qs(params)}`),
  setStatus: (id, status) => apiRequest(`/admin/ratings/${id}`, { method: 'PATCH', body: { status } }),
};

export const referralApi = {
  program: () => apiRequest('/admin/referral-program'),
  saveProgram: (body) => apiRequest('/admin/referral-program', { method: 'PUT', body }),
  referrals: (params) => apiRequest(`/admin/referrals${qs(params)}`),
  cancel: (id, reason) => apiRequest(`/admin/referrals/${id}/cancel`, { method: 'POST', body: { reason } }),
  codes: crud('referral-codes'),
};

// One trip on one date: passenger chart, cancel, delay, seat blocks, crew, boarding check.
const T = (id, date) => `/admin/trip-ops/${id}/${date}`;
export const tripOpsApi = {
  list: (date) => apiRequest(`/admin/trip-ops${qs({ date })}`),
  manifest: (id, date) => apiRequest(T(id, date)),
  cancel: (id, date, reason) => apiRequest(`${T(id, date)}/cancel`, { method: 'POST', body: { reason } }),
  reopen: (id, date) => apiRequest(`${T(id, date)}/reopen`, { method: 'POST' }),
  delay: (id, date, body) => apiRequest(`${T(id, date)}/delay`, { method: 'POST', body: body }),
  block: (id, date, body) => apiRequest(`${T(id, date)}/blocks`, { method: 'POST', body: body }),
  unblock: (id, date, blockId) => apiRequest(`${T(id, date)}/blocks/${blockId}`, { method: 'DELETE' }),
  crew: (id, date, body) => apiRequest(`${T(id, date)}/crew`, { method: 'PUT', body: body }),
  boarding: (id, date, body) => apiRequest(`${T(id, date)}/boarding`, { method: 'POST', body: body }),
};
