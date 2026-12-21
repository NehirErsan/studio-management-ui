// (EKLENDİ) Tahsilat raporu. Toplamlar API'de (veritabanında) hesaplanır; arayüz yalnızca gösterir.
import { request } from '../api.js';

export function getFinanceReport(date, options) {
  const suffix = date ? `?date=${encodeURIComponent(date)}` : '';
  return request(`/api/reports/getFinanceReport${suffix}`, options);
}
