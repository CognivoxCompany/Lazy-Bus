import { apiRequest } from './axios';

const qs = (params = {}) => {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null);
  return p.length ? `?${new URLSearchParams(p).toString()}` : '';
};

export const busApi = {
  search: (params) => apiRequest(`/public/trips${qs(params)}`, { auth: false }),
  details: (scheduleId, date) => apiRequest(`/public/trips/${encodeURIComponent(scheduleId)}${qs({ date })}`, { auth: false }),
  reviews: (scheduleId, params) => apiRequest(`/public/trips/${encodeURIComponent(scheduleId)}/reviews${qs(params)}`, { auth: false }),
  seats: (scheduleId, date) => apiRequest(`/public/trips/${encodeURIComponent(scheduleId)}/seats${qs({ date })}`),
  holdSeats: (body) => apiRequest('/customer/seat-holds', { method: 'POST', body }),
  myHold: (scheduleId, travelDate) => apiRequest(`/customer/seat-holds${qs({ scheduleId, travelDate })}`),
  releaseHold: (scheduleId, travelDate) => apiRequest(`/customer/seat-holds${qs({ scheduleId, travelDate })}`, { method: 'DELETE' }),
};
