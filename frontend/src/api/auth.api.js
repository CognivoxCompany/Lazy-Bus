import { apiRequest } from './axios';

export const authApi = {
  firebaseLogin: (idToken) => apiRequest('/auth/firebase', { method: 'POST', body: { idToken }, auth: false }),
  sendEmailOtp: (email) => apiRequest('/auth/email-otp/send', { method: 'POST', body: { email }, auth: false }),
  verifyEmailOtp: (email, otp) => apiRequest('/auth/email-otp/verify', { method: 'POST', body: { email, otp }, auth: false }),
  me: () => apiRequest('/auth/me'),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  adminAccess: () => apiRequest('/admin/dashboard-access'),
};
