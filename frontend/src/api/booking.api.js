import { apiRequest } from './axios';

const qs = (params = {}) => {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null);
  return p.length ? `?${new URLSearchParams(p).toString()}` : '';
};

export const bookingApi = {
  quote: (body) => apiRequest('/customer/bookings/quote', { method: 'POST', body }),
  createCheckout: (body) => apiRequest('/customer/checkouts', { method: 'POST', body }),
  getCheckout: (id) => apiRequest(`/customer/checkouts/${encodeURIComponent(id)}`),
  abandonCheckout: (id) => apiRequest(`/customer/checkouts/${encodeURIComponent(id)}/abandon`, { method: 'POST' }),
  verifyPayment: (id, body) => apiRequest(`/customer/checkouts/${encodeURIComponent(id)}/verify-payment`, { method: 'POST', body }),
  list: (params) => apiRequest(`/customer/bookings${qs(params)}`),
  get: (id) => apiRequest(`/customer/bookings/${encodeURIComponent(id)}`),
  cancel: (id, body) => apiRequest(`/customer/bookings/${encodeURIComponent(id)}/cancel`, { method: 'POST', body }),
  getRating: (id) => apiRequest(`/customer/bookings/${encodeURIComponent(id)}/rating`),
  rate: (id, body) => apiRequest(`/customer/bookings/${encodeURIComponent(id)}/rating`, { method: 'POST', body }),
  payments: (params) => apiRequest(`/customer/payments${qs(params)}`),
};
