// Üst çubuğu, küçük ekranlarda menüyü açıp kapatan düğmeyi, tema seçiciyi ve (EKLENDİ) oturum menüsünü gösterir.
import Icon from './Icon.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { useApp } from '../context/AppContext.jsx';
import { initials } from '../api.js';

export default function Toolbar({ pageLabel, menuOpen, toggleMenu, theme, onThemeChange }) {
  const { user, signOut } = useApp();
  return <header className="toolbar">
    <div className="toolbar-title">
      <button id="menu-toggle" type="button" className="icon-button menu-button" aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={toggleMenu}>
        <Icon name={menuOpen ? 'close' : 'menu'} />
      </button>
      <span className="toolbar-root">Denge</span>
      <span className="toolbar-divider" aria-hidden="true">/</span>
      <strong>{pageLabel}</strong>
    </div>
    <div className="toolbar-actions">
      <ThemeToggle theme={theme} onChange={onThemeChange} />
      <a className="toolbar-program" href="#sessions"><Icon name="calendar" size={17} /> <span>Ders programı</span></a>
      {user && <div className="user-chip" title={`${user.name} · Yönetici`}>
        <span className="user-avatar">{initials(user.name)}</span>
        <span className="user-meta"><strong>{user.name}</strong><small>Yönetici</small></span>
        <button type="button" className="icon-button logout-button" aria-label="Çıkış yap" title="Çıkış yap" onClick={signOut}><Icon name="logout" size={18} /></button>
      </div>}
    </div>
  </header>;
}
