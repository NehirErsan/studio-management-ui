// (EKLENDİ) Uygulama genelinde paylaşılan durum: giriş yapan kullanıcı ve kısa bildirimler (toast).
// Veri isteği yapmaz; oturum bilgisi App.jsx'te auth.service üzerinden alınır ve buraya verilir.
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const AppContext = createContext({ user: null, toast: () => {}, signOut: () => {} });

export function AppProvider({ user, onSignOut, children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const toast = useCallback((message, tone = 'success') => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-3), { id, message, tone }]);
    window.setTimeout(() => setToasts((list) => list.filter((item) => item.id !== id)), 4200);
  }, []);
  const value = useMemo(() => ({ user, toast, signOut: onSignOut }), [user, toast, onSignOut]);
  return <AppContext.Provider value={value}>
    {children}
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((item) => <div key={item.id} className={`toast ${item.tone}`}>{item.message}</div>)}
    </div>
  </AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
