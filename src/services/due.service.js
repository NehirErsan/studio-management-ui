// (EKLENDİ) Aidat takibi ekranının istekleri.
import { request } from '../api.js';

// status: 'paid' | 'pending' | '' (tümü)
export function getDues({ period, status, memberId } = {}, options) {
  const query = new URLSearchParams();
  if (period) query.set('period', period);
  if (status) query.set('status', status);
  if (memberId) query.set('memberId', memberId);
  const suffix = query.size ? `?${query}` : '';
  return request(`/api/dues/getDues${suffix}`, options);
}

export function createDue({ memberId, period, amount, isPaid }) {
  return request('/api/dues/createDue', {
    method: 'POST',
    body: { memberId: Number(memberId), period, amount: Number(amount), isPaid: Boolean(isPaid) },
  });
}

// Ödendi ↔ Bekliyor geçişi. Ödendi yapılınca API ödeme tarihini kaydeder.
export function updateDueStatus(memberId, period, isPaid) {
  return request(`/api/dues/updateDueStatus/${memberId}/${period}`, { method: 'PATCH', body: { isPaid } });
}

export function deleteDue(memberId, period) {
  return request(`/api/dues/deleteDue/${memberId}/${period}`, { method: 'DELETE' });
}
