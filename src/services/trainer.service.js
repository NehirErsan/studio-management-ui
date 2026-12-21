// Eğitmen listesini, eğitmen kayıtlarını ve ücret işlemlerini API’ye bağlar.
import { request } from '../api.js';

export function getTrainers(options) {
  return request('/api/trainers/getTrainers', options);
}

// (EKLENDİ)
export function createTrainer({ name, hourlyFee }) {
  return request('/api/trainers/createTrainer', { method: 'POST', body: { name: name.trim(), hourlyFee: Number(hourlyFee) } });
}

// (EKLENDİ)
export function updateTrainer(trainerId, { name, hourlyFee }) {
  return request(`/api/trainers/updateTrainer/${trainerId}`, { method: 'PUT', body: { name: name.trim(), hourlyFee: Number(hourlyFee) } });
}

// (EKLENDİ) Programda oturumu olan eğitmen için API 409 döner.
export function deleteTrainer(trainerId) {
  return request(`/api/trainers/deleteTrainer/${trainerId}`, { method: 'DELETE' });
}

export function getTrainerFee(trainerId, options) {
  return request(`/api/trainers/getTrainerFee/${trainerId}`, options);
}

export function updateTrainerFee(trainerId, hourlyFee) {
  return request(`/api/trainers/updateTrainerFee/${trainerId}`, {
    method: 'PUT',
    body: { hourlyFee: Number(hourlyFee) },
  });
}
