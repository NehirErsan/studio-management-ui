// (EKLENDİ) Üye paneli istekleri. Adreste üye numarası YOKTUR: API üyeyi oturum çerezinden tanır.
import { request } from '../api.js';

export const getMySummary = (options) => request('/api/me/getSummary', options);
export function getMySchedule({ from, to } = {}, options) {
  const query = new URLSearchParams();
  if (from) query.set('from', from);
  if (to) query.set('to', to);
  return request(`/api/me/getSchedule${query.size ? `?${query}` : ''}`, options);
}
export const getMyBookings = (options) => request('/api/me/getBookings', options);
export const bookSession = (sessionId) => request(`/api/me/bookSession/${sessionId}`, { method: 'POST' });
export const cancelBooking = (sessionId) => request(`/api/me/cancelBooking/${sessionId}`, { method: 'DELETE' });
export const joinWaitlist = (sessionId) => request(`/api/me/joinWaitlist/${sessionId}`, { method: 'POST' });
export const leaveWaitlist = (sessionId) => request(`/api/me/leaveWaitlist/${sessionId}`, { method: 'DELETE' });
export const getMyPayments = (options) => request('/api/me/getPayments', options);
export const getMyNotifications = (options) => request('/api/me/getNotifications', options);
export const markNotificationRead = (id) => request(`/api/me/markNotificationRead/${id}`, { method: 'PATCH' });
export const markAllNotificationsRead = () => request('/api/me/markAllNotificationsRead', { method: 'PATCH' });
export const getMyJourney = (options) => request('/api/me/getJourney', options);
export const changeMyPassword = ({ currentPassword, newPassword }) =>
  request('/api/me/changePassword', { method: 'PUT', body: { currentPassword, newPassword } });
