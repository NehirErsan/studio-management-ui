// Alan tanımlarından form üretir; neyin kaydedileceğini sayfanın verdiği onSave belirler.
// (DEĞİŞTİ) Her alanın kendi doğrulama kuralı (validate) olabilir; hata, alanın hemen altında
// gösterilir ve form API'ye gönderilmez. API'den gelen 400/409 mesajı da formun altında görünür.
import { useState } from 'react';
import { ApiError } from '../api.js';
import { ErrorMessage } from './Feedback.jsx';
import { validateMoney, validateName } from '../utils/validation.js';

export default function EditForm({ initial, fields, onSave, label = 'Değişiklikleri kaydet', onCancel, successText = 'Değişiklikler kaydedildi.' }) {
  const [values, setValues] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const change = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setFieldErrors((e) => ({ ...e, [name]: '' }));
    setSuccess(false); setError(null);
  };

  async function submit(event) {
    event.preventDefault();
    setError(null); setSuccess(false);
    // 1) Arayüz doğrulaması: hatalı alan varsa istek hiç gönderilmez.
    const errors = Object.fromEntries(fields
      .map((field) => [field.name, field.validate?.(values[field.name], values) || ''])
      .filter(([, message]) => message));
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError(new ApiError(`Formda ${Object.keys(errors).length} alan düzeltilmeli.`, 400, Object.values(errors)));
      event.currentTarget.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    if (!event.currentTarget.checkValidity()) {
      setError(new ApiError('Zorunlu alanları doldurun; tarih, saat ve tutar aralıklarını kontrol edin.', 400));
      event.currentTarget.querySelector(':invalid')?.focus();
      return;
    }
    // 2) API isteği: API de aynı kuralları uygular; reddederse mesajı formun altında gösteririz.
    setBusy(true);
    try { await onSave(values); setSuccess(true); }
    catch (failure) { setError(failure); }
    finally { setBusy(false); }
  }

  return <form className="edit-form" onSubmit={submit} noValidate>
    <fieldset disabled={busy}>
      <div className="form-grid">{fields.map((field) => {
        const { name, label: fieldLabel, type = 'text', options = [], help, validate: _validate, ...rest } = field;
        const message = fieldErrors[name];
        const describedBy = message ? `${name}-error` : undefined;
        const errorText = message && <small id={`${name}-error`} className="field-error">{message}</small>;
        if (type === 'checks') return <fieldset key={name} className="checks"><legend>{fieldLabel}</legend>{options.map((option) => <label key={option.id} className="check-label"><input type="checkbox" checked={values[name].includes(option.id)} onChange={(e) => change(name, e.target.checked ? [...values[name], option.id] : values[name].filter((id) => id !== option.id))}/>{option.name}</label>)}{help && <small>{help}</small>}{errorText}</fieldset>;
        if (type === 'checkbox') return <label key={name} className="check-label"><input type="checkbox" checked={values[name]} onChange={(e) => change(name, e.target.checked)}/>{fieldLabel}</label>;
        const common = { value: values[name], onChange: (e) => change(name, e.target.value), 'aria-invalid': message ? 'true' : undefined, 'aria-describedby': describedBy, ...rest };
        return <label key={name} className={`field ${message ? 'has-error' : ''}`}><span>{fieldLabel}</span>{type === 'select'
          ? <select {...common}><option value="">Seçiniz</option>{options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select>
          : <input type={type} {...common}/>}{errorText}{!message && help && <small>{help}</small>}</label>;
      })}</div>
      <ErrorMessage error={error} />
      {success && <p className="success" role="status">{successText}</p>}
      <div className="form-actions"><button className="button primary" type="submit">{busy ? 'Kaydediliyor…' : label}</button>{onCancel && <button className="button secondary" type="button" onClick={onCancel}>Vazgeç</button>}</div>
    </fieldset>
  </form>;
}

export const nameField = { name: 'name', label: 'Üye adı', required: true, maxLength: 100, autoComplete: 'off', validate: (v) => validateName(v, 'Üye adı') };
export const amountField = (name, label, options) => ({ name, label, type: 'number', min: 0, max: 1000000, step: '0.01', required: true, inputMode: 'decimal', help: 'Türk lirası · En fazla iki ondalık basamak', validate: (v) => validateMoney(v, label.replace(/\s*\(₺\)/, ''), options) });
