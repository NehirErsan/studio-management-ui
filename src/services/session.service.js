// Ders oturumlarını okur, oluşturur, günceller ve siler; program filtrelerini API’ye iletir.
import { request } from '../api.js';

export function getTodaySessions(options) {
  return request('/api/sessions/getTodaySessions', options);
}

// date: tek gün, from/to: haftalık takvim aralığı (to hariç), roomId: salon filtresi
export function getSessions({ date, roomId, from, to } = {}, options) {
  // Tarih veya salon seçilmişse adrese filtre olarak eklenir.
  const query = new URLSearchParams();
  if (date) query.set('date', date);
  if (roomId) query.set('roomId', roomId);
  if (from) query.set('from', from);
  if (to) query.set('to', to);
  const suffix = query.size ? `?${query}` : '';
  return request(`/api/sessions/getSessions${suffix}`, options);
}

export function getSessionById(id, options) {
  return request(`/api/sessions/getSessionById/${id}`, options);
}

// Formdaki saati ve numaraları API’nin beklediği biçime çevirir.
function toSessionBody(values) {
  return {
    date: values.date,
    time: values.time.replace(':', '.'),
    lessonTypeId: Number(values.lessonTypeId),
    roomId: Number(values.roomId),
    trainerId: Number(values.trainerId),
    capacity: Number(values.capacity ?? 10),
  };
}

export function createSession(values) {
  return request('/api/sessions/createSession', { method: 'POST', body: toSessionBody(values) });
}

export function updateSession(id, values) {
  return request(`/api/sessions/updateSession/${id}`, { method: 'PUT', body: toSessionBody(values) });
}

// (EKLENDİ) Oturumu siler; yalnızca bu oturuma ait üye kayıtları da kalkar.
export function deleteSession(id) {
  return request(`/api/sessions/deleteSession/${id}`, { method: 'DELETE' });
}

// (EKLENDİ) Üye–oturum kayıtları
export function getSessionMembers(id, options) {
  return request(`/api/sessions/getSessionMembers/${id}`, options);
}

export function addSessionMember(id, memberId) {
  return request(`/api/sessions/addSessionMember/${id}`, { method: 'POST', body: { memberId: Number(memberId) } });
}

// Yanlış kaydı kaldırır; üye ve oturum silinmez.
export function removeSessionMember(id, memberId) {
  return request(`/api/sessions/removeSessionMember/${id}/${memberId}`, { method: 'DELETE' });
}

// (EKLENDİ) Katılım: true = katıldı, false = gelmedi, null = işaretlenmedi
export function setAttendance(id, memberId, attended) {
  return request(`/api/sessions/setAttendance/${id}/${memberId}`, { method: 'PATCH', body: { attended } });
}
// (EKLENDİ) Bekleme listesi
export function getWaitlist(id, options) {
  return request(`/api/sessions/getWaitlist/${id}`, options);
}
export function addToWaitlist(id, memberId) {
  return request(`/api/sessions/addToWaitlist/${id}`, { method: 'POST', body: { memberId: Number(memberId) } });
}
export function removeFromWaitlist(id, memberId) {
  return request(`/api/sessions/removeFromWaitlist/${id}/${memberId}`, { method: 'DELETE' });
}
