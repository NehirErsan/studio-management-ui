// (EKLENDİ) Üye paneli yerleşimi: yönetici panelinden farklı, sade ve kişisel bir üst menü.
// Menüde yalnızca üyenin kendi sayfaları vardır; yönetim bağlantısı yoktur.
import Icon from '../components/Icon.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import useTheme from '../hooks/useTheme.js';
import { useApp } from '../context/AppContext.jsx';
import { initials } from '../api.js';

export const memberLinks = [
  ['', 'Ana sayfa', 'home'],
  ['program', 'Ders programı', 'calendar'],
  ['rezervasyonlar', 'Rezervasyonlarım', 'ticket'],
  ['yolculuk', 'Pilates yolculuğum', 'sparkle'],
  ['odemeler', 'Ödemelerim', 'wallet'],
  ['bildirimler', 'Bildirimler', 'bell'],
];

export default function MemberLayout({ section, children }) {
  const { theme, changeTheme } = useTheme();
  const { user, signOut } = useApp();
  return <div className="member-shell">
    <a className="skip-link" href="#member-content" onClick={(e) => { e.preventDefault(); document.getElementById('member-content')?.focus(); }}>İçeriğe geç</a>
    <header className="member-top">
      <a className="member-brand" href="#uye"><span className="brand-mark"><Icon name="studio" size={22} /></span><span>Denge<small>PILATES STUDIO</small></span></a>
      <nav className="member-nav" aria-label="Üye menüsü">
        {memberLinks.map(([id, label, icon]) => <a key={id || 'home'} href={id ? `#uye/${id}` : '#uye'} className={section === id ? 'active' : ''} aria-current={section === id ? 'page' : undefined}>
          <Icon name={icon} size={18} /><span>{label}</span>
        </a>)}
      </nav>
      <div className="member-actions">
        <ThemeToggle theme={theme} onChange={changeTheme} />
        <a className={`user-chip ${section === 'hesap' ? 'active' : ''}`} href="#uye/hesap" title="Hesabım">
          <span className="user-avatar">{initials(user?.name)}</span>
          <span className="user-meta"><strong>{user?.name}</strong><small>Üye</small></span>
        </a>
        <button type="button" className="icon-button logout-button" aria-label="Çıkış yap" title="Çıkış yap" onClick={signOut}><Icon name="logout" size={18} /></button>
      </div>
    </header>
    <main id="member-content" className="member-main" tabIndex={-1}>{children}</main>
    <footer className="app-footer"><span>Denge Studio · Üye paneli</span><span>Yalnızca size ait bilgiler gösterilir.</span></footer>
  </div>;
}
