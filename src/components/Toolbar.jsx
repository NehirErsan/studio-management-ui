// Üst çubuğu, küçük ekranlarda menüyü açıp kapatan düğmeyi ve (EKLENDİ) tema seçiciyi gösterir.
import Icon from './Icon.jsx';
import ThemeToggle from './ThemeToggle.jsx';

export default function Toolbar({ pageLabel, menuOpen, toggleMenu, theme, onThemeChange }) {
  return <header className="toolbar">
    <div className="toolbar-title">
      <button id="menu-toggle" type="button" className="icon-button menu-button" aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={toggleMenu}>
        <Icon name={menuOpen ? 'close' : 'menu'} />
      </button>
      <span className="toolbar-root">Stüdyo</span>
      <span className="toolbar-divider" aria-hidden="true">/</span>
      <strong>{pageLabel}</strong>
    </div>
    <div className="toolbar-actions">
      <ThemeToggle theme={theme} onChange={onThemeChange} />
      <a className="toolbar-program" href="#sessions"><Icon name="calendar" size={17} /> <span>Ders programı</span></a>
    </div>
  </header>;
}
