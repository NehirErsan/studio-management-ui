// Genel bakış ekranı. (DEĞİŞTİ) Tüm sayılar tek istekte genel bakış servisinden (platform.service.js → getOverview) gelir:
// toplam üye / eğitmen / salon, bugünkü ders sayısı, bugünkü ve aylık gelir (ödeme tarihine göre),
// yaklaşan üyelik bitişleri, bugünkü program, son eklenen üyeler ve bekleyen rezervasyonlar (bekleme listesi).
import { useState } from 'react';
import useResource from '../hooks/useResource.js';
import { dateLabel, initials, money, shortDateLabel, studioDate, timeAgo } from '../api.js';
import { getOverview } from '../services/platform.service.js';
import { Resource } from '../components/Feedback.jsx';
import StatCard from '../components/StatCard.jsx';
import ScheduleTable from '../components/ScheduleTable.jsx';
import Icon from '../components/Icon.jsx';

// Salon filtresi yüklenmiş listeyi kullanır; yeniden istek göndermez.
function TodaySchedule({ sessions, selectedRoom, onRoomChange }) {
  const rooms = [...new Set(sessions.map((session) => session.room))];
  const room = rooms.includes(selectedRoom) ? selectedRoom : '';
  const visible = room ? sessions.filter((session) => session.room === room) : sessions;
  if (sessions.length === 0) return <div className="feedback empty" role="status"><strong>Bugün ders yok</strong><p>Yeni oturum ekleyebilir veya tüm programı açabilirsiniz.</p></div>;
  return <>
    <div className="schedule-controls">
      <label className="field">
        <span>Salona göre filtrele</span>
        <select value={room} onChange={(event) => onRoomChange(event.target.value)}>
          <option value="">Tüm salonlar</option>
          {rooms.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <p className="schedule-count" aria-live="polite">
        {room ? `${visible.length} / ${sessions.length} oturum` : `${sessions.length} oturum`}
      </p>
    </div>
    <ScheduleTable sessions={visible} />
  </>;
}

const statusLabel = { aktif: 'Aktif', pasif: 'Pasif', bitiyor: 'Bitiyor', 'suresi-doldu': 'Süresi doldu' };

export default function HomePage() {
  const [selectedRoom, setSelectedRoom] = useState('');
  const overview = useResource(getOverview);

  return <>
    <section className="studio-welcome" aria-labelledby="home-title">
      <div className="studio-welcome-copy">
        <p className="studio-kicker"><span /> {dateLabel(studioDate())}</p>
        <h1 id="home-title">Genel Bakış</h1>
        <p>Bugünün derslerini, gelirini ve takip edilmesi gereken üyeleri tek bakışta görün.</p>
        <div className="studio-actions">
          <a className="button studio-action-solid" href="#sessions/new"><Icon name="plus" size={18} /> Yeni oturum</a>
          <a className="button studio-action-outline" href="#members/new"><Icon name="member-add" size={18} /> Yeni üye</a>
        </div>
      </div>
      <svg className="studio-motion" viewBox="0 0 420 236" fill="none" aria-hidden="true">
        <defs><pattern id="studio-grid" width="23" height="23" patternUnits="userSpaceOnUse"><path d="M23 0H0v23" stroke="#e4ecd9" strokeOpacity=".24" /></pattern></defs>
        <path fill="url(#studio-grid)" opacity=".48" d="M0 0h420v236H0z" />
        {/* DEĞİŞTİ: düz daire yerine renkleri temadan gelen 3D elips (küre) */}
        <defs>
          <radialGradient id="studio-orb" cx="36%" cy="30%" r="75%">
            <stop offset="0" style={{ stopColor: 'var(--orb-light)' }} />
            <stop offset=".45" style={{ stopColor: 'var(--orb-mid)' }} />
            <stop offset="1" style={{ stopColor: 'var(--orb-dark)' }} />
          </radialGradient>
          <radialGradient id="studio-orb-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#000" stopOpacity=".45" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="300" cy="206" rx="92" ry="14" fill="url(#studio-orb-shadow)" />
        <ellipse cx="298" cy="112" rx="104" ry="34" stroke="var(--orb-ring)" strokeOpacity=".55" transform="rotate(-14 298 112)" />
        <ellipse cx="298" cy="112" rx="80" ry="88" fill="url(#studio-orb)" />
        <ellipse cx="272" cy="72" rx="26" ry="14" fill="#fff" fillOpacity=".16" transform="rotate(-24 272 72)" />
        <ellipse cx="298" cy="112" rx="104" ry="34" stroke="var(--orb-ring)" strokeOpacity=".9" strokeDasharray="160 500" transform="rotate(-14 298 112)" />
        <path d="M12 189c55 0 95-4 136-37 39-32 58-99 111-113 60-16 135 35 163 78" stroke="#f4f2dd" strokeWidth="2.4" />
        <path d="M19 213c104-6 123-32 153-64 43-47 76-67 117-68 55-1 99 23 131 48" stroke="#f4f2dd" strokeWidth="1.4" strokeOpacity=".69" />
        <path d="M66 231c67-11 110-32 133-60 29-35 52-54 96-48 26 3 89 28 125 51" stroke="#f4f2dd" strokeWidth="1.4" strokeOpacity=".65" />
        <circle cx="148" cy="152" r="5" fill="#f4f2dd" stroke="#20382d" strokeWidth="2" />
      </svg>
    </section>

    <Resource resource={overview}>{(data) => <>
      <section aria-label="Stüdyo özeti" className="stats-grid stats-six">
        <StatCard label="Toplam üye" value={data.members} caption={`${data.activeMembers} aktif üye`} icon="members" tone="purple" href="#members" />
        <StatCard label="Eğitmen" value={data.trainers} caption="Kayıtlı eğitmen" icon="trainers" tone="blue" href="#trainers" />
        <StatCard label="Salon" value={data.rooms} caption="Kayıtlı salon" icon="rooms" tone="green" href="#rooms" />
        <StatCard label="Bugünkü ders" value={data.todaySessionCount} caption="Planlanan oturum" icon="calendar" tone="purple" href="#sessions" />
        <StatCard label="Bugünkü gelir" value={data.todayRevenue} money caption="Bugün tahsil edilen" icon="wallet" tone="blue" href="#dues" />
        <StatCard label="Aylık gelir" value={data.monthRevenue} money caption="Bu ay tahsil edilen" icon="chart" tone="green" href="#reports" />
      </section>

      <section className="panel schedule-panel" aria-labelledby="today-title">
        <div className="panel-heading">
          <div><span className="eyebrow">DERS PROGRAMI</span><h2 id="today-title">Bugünkü ders programı</h2></div>
          <div className="schedule-actions">
            <button className="icon-button schedule-refresh" type="button" aria-label="Genel bakışı yenile" title="Genel bakışı yenile" onClick={overview.reload}><Icon name="refresh" size={19} /></button>
            <a className="button secondary" href="#sessions">Tüm program <Icon name="arrow" size={16} /></a>
          </div>
        </div>
        <TodaySchedule sessions={data.todaySessions} selectedRoom={selectedRoom} onRoomChange={setSelectedRoom} />
        <div className="panel-footnote">Saatler Türkiye saatine göre gösterilir.<span className="mobile-table-note"> Tabloyu yana kaydırabilirsiniz.</span></div>
      </section>

      <div className="insight-grid">
        <section className="panel insight-panel" aria-labelledby="expiring-title">
          <div className="panel-heading"><div><span className="eyebrow">14 GÜN İÇİNDE</span><h2 id="expiring-title">Yaklaşan üyelik bitişleri</h2></div><a className="text-button" href="#radar">Radar</a></div>
          {data.expiringMemberships.length === 0 ? <p className="insight-empty">Önümüzdeki 14 günde biten üyelik yok.</p>
            : <ul className="insight-list">{data.expiringMemberships.map((item) => <li key={item.memberId}>
              <span className="user-avatar">{initials(item.name)}</span>
              <a href={`#profile/${item.memberId}`}><strong>{item.name}</strong><small>{shortDateLabel(item.membershipEnd)}</small></a>
              <span className={`badge ${item.daysLeft <= 3 ? 'unpaid' : 'paid'}`}>{item.daysLeft === 0 ? 'Bugün' : `${item.daysLeft} gün`}</span>
            </li>)}</ul>}
        </section>
        <section className="panel insight-panel" aria-labelledby="recent-title">
          <div className="panel-heading"><div><span className="eyebrow">ÜYELER</span><h2 id="recent-title">Son eklenen üyeler</h2></div><a className="text-button" href="#members">Tümü</a></div>
          {data.recentMembers.length === 0 ? <p className="insight-empty">Henüz üye yok.</p>
            : <ul className="insight-list">{data.recentMembers.map((m) => <li key={m.id}>
              <span className="user-avatar">{initials(m.name)}</span>
              <a href={`#profile/${m.id}`}><strong>{m.name}</strong><small>Üye no #{m.id}{m.lessonCredits !== null ? ` · ${m.lessonCredits} ders hakkı` : ' · Sınırsız paket'}</small></a>
              <span className={`badge status-${m.status}`}>{statusLabel[m.status]}</span>
            </li>)}</ul>}
        </section>
        <section className="panel insight-panel" aria-labelledby="pending-title">
          <div className="panel-heading"><div><span className="eyebrow">BEKLEME LİSTESİ</span><h2 id="pending-title">Bekleyen rezervasyonlar</h2></div><span className="count-pill">{data.pendingReservationCount}</span></div>
          {data.pendingReservations.length === 0 ? <p className="insight-empty">Bekleme listesinde üye yok. Dolu derslerde üyeler sıraya girdiğinde burada görünür.</p>
            : <ul className="insight-list">{data.pendingReservations.map((w) => <li key={`${w.sessionId}-${w.memberId}`}>
              <span className="queue-no">{w.position}.</span>
              <a href={`#profile/${w.memberId}`}><strong>{w.memberName}</strong><small>{w.session}</small></a>
              <small className="muted">{timeAgo(w.joinedAt)}</small>
            </li>)}</ul>}
        </section>
      </div>
    </>}</Resource>
  </>;
}
