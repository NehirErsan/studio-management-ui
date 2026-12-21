// (EKLENDİ) Silme gibi geri alınamayan işlemlerden önce onay ister.
// onConfirm bir Promise döndürür: istek sürerken düğmeler kilitlenir; API hata verirse
// (ör. 409 "salona bağlı oturum var") pencere kapanmaz ve mesaj pencerenin içinde gösterilir.
import { useEffect, useRef, useState } from 'react';
import { ErrorMessage } from './Feedback.jsx';

export default function ConfirmDialog({ title, message, confirmLabel = 'Sil', tone = 'danger', onConfirm, onClose, children }) {
  const dialogRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal?.();
    return () => dialog?.close?.();
  }, []);

  async function confirm() {
    setBusy(true); setError(null);
    try { await onConfirm(); onClose(true); }
    catch (failure) { setError(failure); setBusy(false); }
  }

  return <dialog ref={dialogRef} className="confirm-dialog" aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); if (!busy) onClose(false); }}>
    <h2 id="confirm-title">{title}</h2>
    <div className="confirm-message">{message}</div>
    <ErrorMessage error={error} />
    {error && children?.(error, () => onClose(true))}
    <div className="form-actions">
      <button type="button" className={`button ${tone === 'danger' ? 'danger' : 'primary'}`} onClick={confirm} disabled={busy}>{busy ? 'İşleniyor…' : confirmLabel}</button>
      <button type="button" className="button secondary" onClick={() => onClose(false)} disabled={busy}>Vazgeç</button>
    </div>
  </dialog>;
}
