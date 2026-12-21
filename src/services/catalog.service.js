// Salon ve ders türü isteklerini bir araya getirir.
// (EKLENDİ) Ekleme, güncelleme, silme ve salondaki oturumları taşıma.
import { request } from '../api.js';

// ---------------- Salonlar ----------------
export function getRooms(options) {
  return request('/api/rooms/getRooms', options);
}

export function createRoom(name) {
  return request('/api/rooms/createRoom', { method: 'POST', body: { name: name.trim() } });
}

export function updateRoom(roomId, name) {
  return request(`/api/rooms/updateRoom/${roomId}`, { method: 'PUT', body: { name: name.trim() } });
}

// Salona bağlı oturum varsa API 409 döner; mesaj kullanıcıya gösterilir.
export function deleteRoom(roomId) {
  return request(`/api/rooms/deleteRoom/${roomId}`, { method: 'DELETE' });
}

export function moveRoomSessions(roomId, targetRoomId) {
  return request(`/api/rooms/moveRoomSessions/${roomId}`, { method: 'PUT', body: { targetRoomId: Number(targetRoomId) } });
}

// ---------------- Ders türleri ----------------
export function getLessonTypes(options) {
  return request('/api/lesson-types/getLessonTypes', options);
}

export function createLessonType(name) {
  return request('/api/lesson-types/createLessonType', { method: 'POST', body: { name: name.trim() } });
}

export function updateLessonType(lessonTypeId, name) {
  return request(`/api/lesson-types/updateLessonType/${lessonTypeId}`, { method: 'PUT', body: { name: name.trim() } });
}

export function deleteLessonType(lessonTypeId) {
  return request(`/api/lesson-types/deleteLessonType/${lessonTypeId}`, { method: 'DELETE' });
}
