// (EKLENDİ) Arayüz tarafı form doğrulama kuralları.
// Aynı kurallar API'de de (DTO + Service) uygulanır; arayüz kullanıcıya anında neden gösterir,
// API ise Swagger veya başka bir istemciden gelen geçersiz isteği yine de reddeder.

export function validateName(value, label = 'Ad') {
  const text = (value ?? '').trim();
  if (!text) return `${label} boş bırakılamaz.`;
  if (text.length < 2) return `${label} en az 2 karakter olmalıdır.`;
  if (text.length > 100) return `${label} en fazla 100 karakter olabilir.`;
  return '';
}

export function validateMoney(value, label = 'Tutar', { positive = false } = {}) {
  if (value === '' || value === null || value === undefined) return `${label} zorunludur.`;
  const amount = Number(value);
  if (!Number.isFinite(amount)) return `${label} sayı olmalıdır.`;
  if (positive ? amount <= 0 : amount < 0) return positive ? `${label} 0'dan büyük olmalıdır.` : `${label} negatif olamaz.`;
  if (amount > 1000000) return `${label} en fazla 1.000.000 olabilir.`;
  if (Math.round(amount * 100) !== amount * 100) return `${label} en fazla iki ondalık basamak içerebilir.`;
  return '';
}

export function validateRequired(value, label) {
  return value === '' || value === null || value === undefined ? `${label} seçilmelidir.` : '';
}

export function validatePeriod(value) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value ?? '') && Number(value.slice(0, 4)) > 0 ? '' : 'Dönem yyyy-aa biçiminde seçilmelidir.';
}

export function validateCapacity(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 100 ? '' : 'Kapasite 1 ile 100 arasında tam sayı olmalıdır.';
}

export function validateDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') ? '' : 'Geçerli bir tarih seçin.';
}

export function validateTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value ?? '') ? '' : 'Saat SS:DD biçiminde olmalıdır.';
}
