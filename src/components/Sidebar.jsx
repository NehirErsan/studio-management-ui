// Sol menü bağlantılarını gruplar ve açık sayfayı işaretler.
import Icon from './Icon.jsx';

// (DEĞİŞTİ) Denge Studio yönetici menüsü: Devamlılık Radarı, Bildirimler ve Stüdyo Ayarları eklendi.
const groups = [
  { label: 'Günlük işler', links: [
    ['home', 'Genel Bakış', 'home'], ['sessions', 'Ders Programı', 'calendar'],
    ['members', 'Üyeler', 'members'], ['registrations', 'Ders Kayıtları', 'check'], ['dues', 'Aidat Takibi', 'dues'],
  ] },
  { label: 'Takip', links: [
    ['radar', 'Devamlılık Radarı', 'radar'], ['notifications', 'Bildirimler', 'bell'], ['reports', 'Raporlar', 'chart'],
  ] },
  { label: 'Stüdyo', links: [
    ['trainers', 'Eğitmenler', 'trainers'], ['rooms', 'Salonlar', 'rooms'], ['lessons', 'Ders Türleri', 'lessons'], ['settings', 'Stüdyo Ayarları', 'settings'],
  ] },
];

export const navigation = groups.flatMap((group) => group.links);
// Menüde görünmeyen ama adresle açılan sayfaların başlıkları
const hiddenPages = { 'member-dues': 'Üye Aidatı', profile: 'Üye Profili', journey: 'Pilates Hafıza Haritası' };
export const pageTitle = (page) => navigation.find(([id]) => id === page)?.[1] || hiddenPages[page] || 'Sayfa bulunamadı';
const parentPage = { 'member-dues': 'dues', profile: 'members', journey: 'members' };

export default function Sidebar({ page, onNavigate, open }) {
  const activePage = parentPage[page] || page;
  return <aside id="main-navigation" className={`sidebar ${open ? 'is-open' : ''}`}>
    <a className="brand" href="#home" onClick={onNavigate}>
      <span className="brand-mark"><Icon name="studio" size={25} /></span>
      <span>Denge<span className="brand-caption">PILATES STUDIO</span></span>
    </a>
    <nav aria-label="Ana menü">
      {groups.map(({ label, links }) => <div className="nav-group" key={label}>
        <p className="nav-label">{label}</p>
        {links.map(([id, linkLabel, icon]) => <a key={id} href={`#${id}`} onClick={onNavigate} aria-current={activePage === id ? 'page' : undefined} className={activePage === id ? 'active' : ''}>
          <Icon name={icon} />{linkLabel}
        </a>)}
      </div>)}
    </nav>
    <div className="sidebar-bottom"><Icon name="shield" size={18} /><span>Yönetici paneli</span></div>
  </aside>;
}
