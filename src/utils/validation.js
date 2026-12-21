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

// ---------------- (EKLENDİ) Denge Studio ----------------
export function validateEmail(value, { required = false } = {}) {
  const text = (value ?? '').trim();
  if (!text) return required ? 'E-posta zorunludur.' : '';
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text) ? '' : 'Geçerli bir e-posta girin; örnek: ad@ornek.com.';
}
export function validatePhone(value) {
  const text = (value ?? '').trim();
  return !text || /^[0-9 +()-]{7,20}$/.test(text) ? '' : 'Telefon 7-20 karakter olmalı; rakam, boşluk, +, -, ( ) kullanılabilir.';
}
export function validatePassword(value, { min = 6, required = true, label = 'Şifre' } = {}) {
  if (!value) return required ? `${label} zorunludur.` : '';
  if (value.length < min) return `${label} en az ${min} karakter olmalıdır.`;
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(value) || !/\d/.test(value)) return `${label} en az bir harf ve bir rakam içermelidir.`;
  return '';
}
export function validateUsername(value) {
  return /^[a-z0-9._-]{3,40}$/.test((value ?? '').trim().toLowerCase()) ? '' : 'Kullanıcı adı 3-40 karakter; küçük harf, rakam, nokta, tire veya alt çizgi.';
}
export function validateIntRange(value, min, max, label, { optional = false } = {}) {
  if (value === '' || value === null || value === undefined) return optional ? '' : `${label} zorunludur.`;
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? '' : `${label} ${min}-${max} arasında tam sayı olmalıdır.`;
}
export function validateDateRange(start, end) {
  return start && end && end < start ? 'Bitiş tarihi başlangıçtan önce olamaz.' : '';
}
