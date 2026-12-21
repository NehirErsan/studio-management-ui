// Servislerin ortak istek adresini, JSON yanıtını ve hata mesajlarını yönetir.
export const API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:5050').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    // API'nin ana adresini servisten gelen yolla birleştirip isteği göndeririz.
    response = await fetch(`${API_URL}${path}`, {
      method,
      // (EKLENDİ) Oturum çerezi (HttpOnly) her istekte API'ye gider; JavaScript çerezi okuyamaz.
      credentials: 'include',
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
      headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(method === 'GET'
      ? 'API’ye ulaşılamadı. API kapalı olabilir; bağlantıyı ve CORS ayarını kontrol edin.'
      : 'API yanıtı alınamadı. İşlem kaydedilmiş olabilir; yeniden göndermeden önce listeyi yenileyerek kontrol edin.');
  }
  // (EKLENDİ) Silme işlemleri başarılı olunca 204 No Content döner; gövde yoktur.
  if (response.status === 204) return null;
  // API'nin JSON yanıtını JavaScript'te kullanabileceğimiz veriye dönüştürürüz.
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // (EKLENDİ) Oturum süresi doldu / kapatıldı → uygulama giriş ekranına döner.
    if (response.status === 401 && !path.startsWith('/api/auth/') && typeof window !== 'undefined') window.dispatchEvent(new Event('studio:unauthorized'));
    const details = data?.errors ? Object.values(data.errors).flat() : [];
    throw new ApiError(data?.detail || data?.title || ({ 401: 'Oturumunuz kapanmış. Lütfen yeniden giriş yapın.', 403: 'Bu işlem için yetkiniz yok.', 404: 'Kayıt veya endpoint bulunamadı.', 429: 'Çok fazla deneme yapıldı. Bir dakika sonra tekrar deneyin.', 409: 'İşlem iş kuralı nedeniyle yapılamadı.', 503: 'Veritabanına şu anda erişilemiyor.' }[response.status]) || 'API isteği tamamlanamadı.', response.status, details);
  }
  if (data === null) throw new ApiError('API beklenen JSON yanıtını döndürmedi.', response.status);
  return data;
}

// Bugünün tarihi, tarayıcının konumundan bağımsız olarak İstanbul saatine göre hesaplanır.
export function studioDate() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const value = (key) => parts.find((part) => part.type === key).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

// (EKLENDİ) yyyy-MM-dd tarihine gün ekler; saat dilimi kaymasını önlemek için UTC öğlen kullanılır.
export function addDays(date, days) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
// (EKLENDİ) Haftanın pazartesi günü
export function startOfWeek(date) {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}

export const money = (value) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(value);
export const dateLabel = (date) => new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'Europe/Istanbul' }).format(new Date(`${date}T12:00:00+03:00`));
export const shortDateLabel = (date) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', weekday: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(`${date}T12:00:00+03:00`));
export const periodLabel = (period) => new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }).format(new Date(`${period}-15T12:00:00+03:00`));
export const dateTimeLabel = (value) => value ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(value)) : '—';

// (EKLENDİ) Yardımcılar
export const timeAgo = (value) => {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'az önce';
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} sa önce`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days} gün önce` : dateTimeLabel(value);
};
export const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('tr-TR') || '').join('');
export const firstName = (name = '') => name.trim().split(/\s+/)[0] || name;
export const monthLabel = (period) => new Intl.DateTimeFormat('tr-TR', { month: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(`${period}-15T12:00:00+03:00`));
