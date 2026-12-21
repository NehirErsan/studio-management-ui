// (EKLENDİ) Yönetici paneli: üye profili, hafıza haritası, radar, bildirim, ayarlar ve genel bakış istekleri.
import { request } from '../api.js';

// Formdaki boş alanlar API'ye null olarak gider (ör. boş ders hakkı = sınırsız paket).
function toProfileBody(values) {
  const text = (value) => (value ?? '').toString().trim() || null;
  return {
    name: values.name.trim(),
    email: text(values.email),
    phone: text(values.phone),
    isActive: Boolean(values.isActive),
    membershipStart: text(values.membershipStart),
    membershipEnd: text(values.membershipEnd),
    lessonCredits: values.lessonCredits === '' || values.lessonCredits === null || values.lessonCredits === undefined ? null : Number(values.lessonCredits),
    password: values.password ? values.password : null,
  };
}

export const getProfiles = (options) => request('/api/member-profiles/getProfiles', options);
export const getProfile = (id, options) => request(`/api/member-profiles/getProfile/${id}`, options);
export const createMemberProfile = (values) => request('/api/member-profiles/createMember', { method: 'POST', body: toProfileBody(values) });
export const updateMemberProfile = (id, values) => request(`/api/member-profiles/updateProfile/${id}`, { method: 'PUT', body: toProfileBody(values) });
export const setMemberActive = (id, isActive) => request(`/api/member-profiles/setActive/${id}`, { method: 'PATCH', body: { isActive } });
export const setMemberPassword = (id, password) => request(`/api/member-profiles/setPassword/${id}`, { method: 'PUT', body: { password } });

export const getJourney = (memberId, options) => request(`/api/journey/getJourney/${memberId}`, options);
export const addGoal = (memberId, { title, targetLessons }) =>
  request(`/api/journey/addGoal/${memberId}`, { method: 'POST', body: { title: title.trim(), targetLessons: targetLessons ? Number(targetLessons) : null } });
export const setGoalCompleted = (goalId, completed) => request(`/api/journey/setGoalCompleted/${goalId}`, { method: 'PATCH', body: { completed } });
export const deleteGoal = (goalId) => request(`/api/journey/deleteGoal/${goalId}`, { method: 'DELETE' });
export const addNote = (memberId, { trainerId, note }) =>
  request(`/api/journey/addNote/${memberId}`, { method: 'POST', body: { trainerId: trainerId ? Number(trainerId) : null, note: note.trim() } });
export const deleteNote = (noteId) => request(`/api/journey/deleteNote/${noteId}`, { method: 'DELETE' });

export const getRadar = (options) => request('/api/radar/getRadar', options);
export const sendReminders = ({ memberIds, title, message }) =>
  request('/api/radar/sendReminders', { method: 'POST', body: { memberIds, title: title.trim(), message: message.trim() } });

export const getNotifications = (options) => request('/api/notifications/getNotifications', options);
export const sendNotification = ({ memberIds, allMembers, title, body }) =>
  request('/api/notifications/sendNotification', { method: 'POST', body: { memberIds: allMembers ? null : memberIds, allMembers, title: title.trim(), body: body.trim() } });
export const runReminders = () => request('/api/notifications/runReminders', { method: 'POST' });
export const getEmailStatus = (options) => request('/api/notifications/getEmailStatus', options);

export const getSettings = (options) => request('/api/settings/getSettings', options);
export const updateSettings = (values) => request('/api/settings/updateSettings', {
  method: 'PUT',
  body: {
    studioName: values.studioName.trim(), phone: values.phone?.trim() || '', email: values.email?.trim() || '', address: values.address?.trim() || '',
    dueDay: Number(values.dueDay), reminderDays: Number(values.reminderDays), inactiveDays: Number(values.inactiveDays),
    cancelThreshold: Number(values.cancelThreshold), cancelWindowHours: Number(values.cancelWindowHours),
  },
});

export const getOverview = (options) => request('/api/overview/getOverview', options);
