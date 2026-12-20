// Sol menü bağlantılarını gruplar ve açık sayfayı işaretler.
import Icon from './Icon.jsx';

// (DEĞİŞTİ) "Aidat Takibi" artık tüm üyelerin aidatlarını listeler; "Raporlar" eklendi.
const groups = [
  { label: 'Günlük işler', links: [
    ['home', 'Genel Bakış', 'home'], ['sessions', 'Ders Programı', 'calendar'],
    ['members', 'Üyeler', 'members'], ['registrations', 'Ders Kayıtları', 'check'], ['dues', 'Aidat Takibi', 'dues'],
  ] },
  { label: 'Yönetim', links: [
    ['reports', 'Raporlar', 'chart'],
  ] },
  { label: 'Stüdyo ayarları', links: [
    ['rooms', 'Salonlar', 'rooms'], ['trainers', 'Eğitmenler', 'trainers'], ['lessons', 'Ders Türleri', 'lessons'],
  ] },
];

export const navigation = groups.flatMap((group) => group.links);
// Menüde görünmeyen ama adresle açılan sayfaların başlıkları
const hiddenPages = { 'member-dues': 'Üye Aidatı' };
export const pageTitle = (page) => navigation.find(([id]) => id === page)?.[1] || hiddenPages[page] || 'Sayfa bulunamadı';

export default function Sidebar({ page, onNavigate, open }) {
  const activePage = page === 'member-dues' ? 'dues' : page;
  return <aside id="main-navigation" className={`sidebar ${open ? 'is-open' : ''}`}>
    <a className="brand" href="#home" onClick={onNavigate}>
      <span className="brand-mark"><Icon name="studio" size={25} /></span>
      <span>Studio<span className="brand-caption">PILATES</span></span>
    </a>
    <nav aria-label="Ana menü">
      {groups.map(({ label, links }) => <div className="nav-group" key={label}>
        <p className="nav-label">{label}</p>
        {links.map(([id, linkLabel, icon]) => <a key={id} href={`#${id}`} onClick={onNavigate} aria-current={activePage === id ? 'page' : undefined} className={activePage === id ? 'active' : ''}>
          <Icon name={icon} />{linkLabel}
        </a>)}
      </div>)}
    </nav>
    <div className="sidebar-bottom"><Icon name="studio" size={19} /><span>Stüdyo yönetim paneli</span></div>
  </aside>;
}
