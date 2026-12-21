// (EKLENDİ) Giriş / çıkış istekleri. Başarılı girişte API HttpOnly bir oturum çerezi yazar.
import { request } from '../api.js';

export const getSetupStatus = (options) => request('/api/auth/getSetupStatus', options);
export const getMe = (options) => request('/api/auth/me', options);
export const setupAdmin = ({ username, fullName, email, password }) =>
  request('/api/auth/setupAdmin', { method: 'POST', body: { username: username.trim(), fullName: fullName.trim(), email: email?.trim() || null, password } });
export const adminLogin = ({ username, password }) =>
  request('/api/auth/adminLogin', { method: 'POST', body: { username: username.trim(), password } });
export const memberLogin = ({ name, password }) =>
  request('/api/auth/memberLogin', { method: 'POST', body: { name: name.trim(), password } });
export const logout = () => request('/api/auth/logout', { method: 'POST' });
export const forgotPassword = (username) => request('/api/auth/forgotPassword', { method: 'POST', body: { username: username.trim() } });
export const resetPassword = ({ username, code, newPassword }) =>
  request('/api/auth/resetPassword', { method: 'POST', body: { username: username.trim(), code: code.trim(), newPassword } });
