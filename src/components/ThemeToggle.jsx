// (EKLENDİ) Üst çubuktaki tema seçici: Bordo (açık) ve Antrasit (koyu). Veri istemez; seçimi üst bileşene bildirir.
import { THEMES } from '../hooks/useTheme.js';

export default function ThemeToggle({ theme, onChange }) {
  return <div className="theme-toggle" role="group" aria-label="Renk teması">
    {THEMES.map((option) => <button
      key={option.id}
      type="button"
      className={theme === option.id ? 'is-active' : ''}
      aria-pressed={theme === option.id}
      title={`${option.label} tema · ${option.hint}`}
      onClick={(event) => onChange(option.id, event)}
    >
      <span className={`theme-orb ${option.id}`} aria-hidden="true" />
      <span className="theme-label">{option.label}</span>
    </button>)}
  </div>;
}
