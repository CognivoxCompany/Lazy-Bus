import { apiRequest } from './axios';

export const couponApi = {
  offers: () => apiRequest('/public/offers', { auth: false }),
  customerOffers: () => apiRequest('/customer/coupons'),
  validate: (body) => apiRequest('/customer/coupons/validate', { method: 'POST', body }),
};
