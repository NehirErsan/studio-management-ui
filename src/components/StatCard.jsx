// Verilen başlığı ve sayıyı bir özet kartında gösterir; veri istemez.
// (DEĞİŞTİ) Sayı ekrana gelirken kısa bir sayım animasyonuyla büyür; tutarlar ₺ biçiminde gösterilir.
import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { money as formatMoney } from '../api.js';

function useCountUp(target, duration = 700) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !Number.isFinite(target)) { setValue(target); return; }
    let frame; const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

export default function StatCard({ label, value, icon, href, tone, caption, money = false }) {
  const shown = useCountUp(Number(value) || 0);
  return <a className={`stat-card ${tone}`} href={href}><div><span className="stat-label">{label}</span><strong className="stat-value">{money ? formatMoney(Math.round(shown)) : Math.round(shown)}</strong><span className="stat-caption">{caption ?? `Kayıtlı ${label.toLocaleLowerCase('tr-TR')}`}</span></div><span className="stat-icon"><Icon name={icon} size={26}/></span></a>;
}
