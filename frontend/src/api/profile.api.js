import { apiRequest } from './axios';

export const profileApi = {
  get: () => apiRequest('/admin/profile'),
  update: (body) => apiRequest('/admin/profile', { method: 'PATCH', body }),
  uploadPhoto: (file) => {
    const form = new FormData();
    form.append('photo', file);
    return apiRequest('/admin/profile/photo', { method: 'POST', body: form });
  },
  removePhoto: () => apiRequest('/admin/profile/photo', { method: 'DELETE' }),
  sendEmailOtp: (email) => apiRequest('/admin/profile/email/send-otp', { method: 'POST', body: { email } }),
  verifyEmail: (email, otp) => apiRequest('/admin/profile/email/verify', { method: 'POST', body: { email, otp } }),
  changePhone: (idToken) => apiRequest('/admin/profile/phone', { method: 'POST', body: { idToken } }),
};
