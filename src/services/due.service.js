// (EKLENDİ) Aidat takibi ekranının istekleri.
import { request } from '../api.js';

// status: 'paid' | 'pending' | 'overdue' (EKLENDİ: gecikti) | '' (tümü)
export function getDues({ period, status, memberId } = {}, options) {
  const query = new URLSearchParams();
  if (period) query.set('period', period);
  if (status) query.set('status', status);
  if (memberId) query.set('memberId', memberId);
  const suffix = query.size ? `?${query}` : '';
  return request(`/api/dues/getDues${suffix}`, options);
}

export function createDue({ memberId, period, amount, isPaid, paymentMethod }) {
  return request('/api/dues/createDue', {
    method: 'POST',
    body: { memberId: Number(memberId), period, amount: Number(amount), isPaid: Boolean(isPaid), ...(isPaid && paymentMethod ? { paymentMethod } : {}) },
  });
}

// Ödendi ↔ Bekliyor geçişi. Ödendi yapılınca API ödeme tarihini kaydeder.
// (DEĞİŞTİ) paymentMethod: nakit | kart | havale (yalnızca ödendi yapılırken gönderilir)
export function updateDueStatus(memberId, period, isPaid, paymentMethod) {
  return request(`/api/dues/updateDueStatus/${memberId}/${period}`, { method: 'PATCH', body: { isPaid, ...(isPaid && paymentMethod ? { paymentMethod } : {}) } });
}

export function deleteDue(memberId, period) {
  return request(`/api/dues/deleteDue/${memberId}/${period}`, { method: 'DELETE' });
}
