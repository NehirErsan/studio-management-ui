// Genel bakış ekranı. (DEĞİŞTİ) Referans tasarım düzeni: karşılama + sağda öne çıkan sayılar, fotoğraflı ana kart,
// 8 haftalık katılım grafiği, tahsilat ve doluluk göstergeleri, "bugün yapılacaklar" listesi, bugünkü program
// zaman çizelgesi ve takip listeleri. Veriler yalnızca servis dosyalarından gelir; toplamlar API'de hesaplanır.
import { useCallback } from 'react';
import useResource from '../hooks/useResource.js';
import { addDays, dateLabel, firstName, initials, money, shortDateLabel, startOfWeek, studioDate, timeAgo } from '../api.js';
import { getOverview, getRadar } from '../services/platform.service.js';
import { getSessions } from '../services/session.service.js';
import { getFinanceReport } from '../services/report.service.js';
import { getDues } from '../services/due.service.js';
import { Resource } from '../components/Feedback.jsx';
import { ActivityChart, Gauge } from '../components/DashboardWidgets.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import heroImage from '../assets/pilates-hero.jpg';

const statusLabel = { aktif: 'Aktif', pasif: 'Pasif', bitiyor: 'Bitiyor', 'suresi-doldu': 'Süresi doldu' };

// Son 8 haftanın rezervasyon sayıları (oturumlardaki kayıtlı üye sayısının haftalık toplamı).
function weeklyBookings(sessions, firstWeek) {
  return Array.from({ length: 8 }, (_, i) => {
    const weekStart = addDays(firstWeek, i * 7);
    const weekEnd = addDays(weekStart, 7);
    return { weekStart, count: sessions.filter((s) => s.date >= weekStart && s.date < weekEnd).reduce((sum, s) => sum + s.bookedCount, 0) };
  });
}

export default function HomePage() {
  const { user } = useApp();
  const today = studioDate();
  const firstWeek = addDays(startOfWeek(today), -49);
  const overview = useResource(getOverview);
  const loadSessions = useCallback((options) => getSessions({ from: firstWeek, to: addDays(firstWeek, 56) }, options), [firstWeek]);
  const sessions = useResource(loadSessions);
  const loadReport = useCallback((options) => getFinanceReport(today, options), [today]);
  const report = useResource(loadReport);
  const loadOverdue = useCallback((options) => getDues({ status: 'overdue' }, options), []);
  const overdue = useResource(loadOverdue);
  const radar = useResource(getRadar);
  const reloadAll = () => { overview.reload(); sessions.reload(); report.reload(); overdue.reload(); radar.reload(); };

  return <Resource resource={overview}>{(data) => {
    const booked = data.todaySessions.reduce((sum, s) => sum + s.bookedCount, 0);
    const capacity = data.todaySessions.reduce((sum, s) => sum + s.capacity, 0);
    const occupancy = capacity ? Math.round((booked / capacity) * 100) : 0;
    const month = report.data?.month;
    const collectedRate = month && month.collected + month.pending > 0 ? Math.round((month.collected / (month.collected + month.pending)) * 100) : 0;
    const weeks = sessions.data ? weeklyBookings(sessions.data, firstWeek) : null;
    const tasks = [
      { key: 'expiring', icon: 'calendar', title: 'Üyeliği bitmek üzere', count: data.expiringMemberships.length, hint: 'Önümüzdeki 14 gün', href: '#radar' },
      { key: 'waitlist', icon: 'clock', title: 'Bekleme listesindeki üye', count: data.pendingReservationCount, hint: 'Dolu derslerde sıradalar', href: '#sessions' },
      { key: 'overdue', icon: 'wallet', title: 'Geciken aidat', count: overdue.data?.length ?? 0, hint: 'Son ödeme günü geçti', href: '#dues' },
      { key: 'inactive', icon: 'radar', title: 'Uzun süredir gelmeyen', count: radar.data?.inactive.length ?? 0, hint: 'Devamlılık Radarı', href: '#radar' },
    ];
    const done = tasks.filter((t) => t.count === 0).length;
    const latest = data.recentMembers[0];

    return <>
      <section className="dash-greeting">
        <div>
          <p className="eyebrow">{dateLabel(today).toLocaleUpperCase('tr-TR')}</p>
          <h1>Merhaba {firstName(user?.name ?? '')}, stüdyoda bugün neler var?</h1>
          <p className="muted">Gelir, doluluk ve takip edilmesi gereken üyeler tek bakışta.</p>
        </div>
        <div className="greet-stats">
          <span><Icon name="wallet" size={22} /><span><strong>{money(data.todayRevenue).replace(',00', '')}</strong><small>Bugünkü gelir</small></span></span>
          <span><Icon name="calendar" size={22} /><span><strong>{data.todaySessionCount}</strong><small>Bugünkü ders</small></span></span>
          <span><Icon name="members" size={22} /><span><strong>{data.activeMembers}</strong><small>Aktif üye</small></span></span>
        </div>
      </section>

      <div className="dash-grid">
        <article className="dash-photo">
          <img src={heroImage} alt="Reformer üzerinde pilates çalışan üye" width="1600" height="1068" loading="eager" decoding="async" />
          <div className="dash-photo-shade" />
          <div className="dash-photo-copy">
            <p className="studio-kicker"><span /> Denge Studio</p>
            <h2>Stüdyonu yönet,<br />dengeni koru.</h2>
            <p>{data.members} üye · {data.trainers} eğitmen · {data.rooms} salon · bu ay {money(data.monthRevenue)} tahsilat</p>
            <div className="studio-actions">
              <a className="button studio-action-solid" href="#sessions/new"><Icon name="plus" size={17} /> Yeni oturum</a>
              <a className="button studio-action-outline" href="#members/new"><Icon name="member-add" size={17} /> Yeni üye</a>
            </div>
          </div>
        </article>

        <article className="panel dash-card dash-activity">
          <div className="dash-card-head"><h2>Katılım</h2><span className="meta-pill">Son 8 hafta</span></div>
          {weeks ? <>
            <ActivityChart weeks={weeks} unit="rez." />
            <div className="activity-stats">
              <span><strong>{weeks.at(-1).count}</strong><small>Bu hafta</small></span>
              <span><strong>{Math.max(...weeks.map((w) => w.count))}</strong><small>En yoğun hafta</small></span>
              <span><strong>{(weeks.reduce((sum, w) => sum + w.count, 0) / weeks.length).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}</strong><small>Haftalık ortalama</small></span>
            </div>
          </> : <p className="insight-empty">{sessions.error ? sessions.error.message : 'Yükleniyor…'}</p>}
        </article>

        <div className="dash-side">
          <article className="panel dash-card dash-plan">
            <div className="dash-card-head"><h2>Aylık tahsilat</h2><span className="dash-percent">%{collectedRate}</span></div>
            <p className="muted">{month ? `${money(month.collected)} tahsil edildi · ${money(month.pending)} bekliyor` : 'Rapor yükleniyor…'}</p>
            <span className="plan-track"><span style={{ width: `${collectedRate}%` }} /></span>
            <div className="bar-labels"><small>Tahsilat</small><small><a className="text-button" href="#reports">Raporlar →</a></small></div>
          </article>
          <article className="panel dash-card dash-membership">
            <div className="dash-card-head"><h2>Bugünkü doluluk</h2></div>
            <div className="membership-row">
              <div><p className="muted">{data.todaySessionCount ? `${booked} / ${capacity} yer dolu` : 'Bugün ders yok'}</p><strong className="membership-date">{shortDateLabel(today)}</strong></div>
              <Gauge percent={occupancy} value={`%${occupancy}`} label="doluluk" />
            </div>
          </article>
        </div>

        <article className="panel dash-card dash-tasks">
          <div className="dash-card-head"><h2>Bugün yapılacaklar</h2><span className="dash-percent">{done}/{tasks.length}</span></div>
          <ul className="task-list">{tasks.map((t) => <li key={t.key} className={t.count === 0 ? 'done' : ''}>
            <span className="task-icon"><Icon name={t.count === 0 ? 'check' : t.icon} size={16} /></span>
            <a href={t.href}><strong>{t.count === 0 ? `${t.title}: yok` : `${t.count} ${t.title.toLocaleLowerCase('tr-TR')}`}</strong><small>{t.hint}</small></a>
            <span className="task-ring" aria-label={t.count === 0 ? 'Tamam' : 'Bekliyor'} />
          </li>)}</ul>
          <div className="dash-card-foot">
            <span><Icon name="radar" size={16} /> Takip listeleri gerçek kayıtlardan</span>
            <button type="button" className="text-button" onClick={reloadAll}>Yenile ↻</button>
          </div>
        </article>

        <article className="panel dash-card dash-schedule">
          <div className="dash-card-head"><h2>Bugünkü program</h2><a className="meta-pill" href="#sessions"><Icon name="calendar" size={14} /> Tüm program</a></div>
          {data.todaySessions.length === 0 ? <p className="insight-empty">Bugün planlanmış ders yok. <a href="#sessions/new">Oturum ekle</a></p>
            : <ol className="timeline">{data.todaySessions.map((s) => {
              const full = s.bookedCount >= s.capacity;
              return <li key={s.id}>
                <span className="timeline-time">{s.time}<small>{s.room}</small></span>
                <div className={`timeline-chip ${s.bookedCount > 0 ? 'status-booked' : ''}`}>
                  <span><strong>{s.lesson}</strong><small>{s.trainer} · {s.room}</small></span>
                  <span className={`badge ${full ? 'unpaid' : 'paid'}`}>{s.bookedCount}/{s.capacity}{full ? ' · Dolu' : ''}</span>
                </div>
              </li>;
            })}</ol>}
        </article>

        <article className="dash-card dash-note">
          <span className="dash-note-orb"><Icon name="member-add" size={22} /></span>
          <p className="eyebrow">SON EKLENEN ÜYELER</p>
          {latest ? <>
            <blockquote>{latest.name}</blockquote>
            <div className="note-avatars">{data.recentMembers.slice(0, 5).map((m) => <a key={m.id} href={`#profile/${m.id}`} className="user-avatar" title={`${m.name} · ${statusLabel[m.status]}`}>{initials(m.name)}</a>)}</div>
            <small>Üye no #{latest.id}{latest.lessonCredits !== null ? ` · ${latest.lessonCredits} ders hakkı` : ' · Sınırsız paket'}</small>
          </> : <blockquote>Henüz üye yok.</blockquote>}
          <a className="text-button" href="#members">Tüm üyeler →</a>
        </article>
      </div>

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
    </>;
  }}</Resource>;
}
