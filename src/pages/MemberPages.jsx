// (EKLENDİ) Üye paneli sayfaları. Hepsi me.service.js üzerinden üye uçlarını kullanır: API üyeyi giriş çerezinden tanır,
// bu yüzden sayfalar hiçbir zaman üye numarası göndermez ve yalnızca giriş yapan üyenin verisi gelir.
import { useCallback, useState } from 'react';
import { addDays, dateLabel, dateTimeLabel, firstName, money, periodLabel, shortDateLabel, startOfWeek, studioDate, timeAgo } from '../api.js';
import {
  bookSession, cancelBooking, changeMyPassword, getMyBookings, getMyJourney, getMyNotifications, getMyPayments, getMySchedule,
  getMySummary, joinWaitlist, leaveWaitlist, markAllNotificationsRead, markNotificationRead,
} from '../services/me.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, Resource } from '../components/Feedback.jsx';
import EditForm from '../components/EditForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import JourneyView from '../components/JourneyView.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import { BookingList, dueStatus, methodLabel } from './MemberProfilePage.jsx';
import { kindLabel } from './NotificationsPage.jsx';
import { validatePassword } from '../utils/validation.js';

const titles = { '': 'Ana sayfa', program: 'Ders programı', rezervasyonlar: 'Rezervasyonlarım', yolculuk: 'Pilates yolculuğum', odemeler: 'Ödemelerim', bildirimler: 'Bildirimler', hesap: 'Hesabım' };
export const memberTitle = (section) => titles[section ?? ''] ?? 'Üye paneli';

function MemberHeading({ eyebrow, title, description, children }) {
  return <div className="page-heading member-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p className="muted">{description}</p>}</div><div className="heading-actions">{children}</div></div>;
}

// Bir dersin rezervasyon düğmeleri: durumuna göre Rezervasyon yap / İptal et / Bekleme listesine katıl / Listeden çık.
function useSessionActions(onChanged) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const run = useCallback(async (session, work, message) => {
    setBusy(session.sessionId);
    try { await work(session.sessionId); toast(message); onChanged(); }
    catch (failure) { toast(failure.message, 'error'); }
    finally { setBusy(null); }
  }, [toast, onChanged]);
  const actions = (s) => {
    if (s.isPast) return <span className="badge unrecorded">{s.myStatus === 'booked' ? 'Tamamlandı' : 'Geçti'}</span>;
    if (s.myStatus === 'booked') return s.canCancel
      ? <button className="button secondary small" disabled={busy === s.sessionId} onClick={() => setConfirm(s)}>İptal et</button>
      : <span className="badge paid" title="İptal süresi geçti; stüdyoyu arayın">Rezerve</span>;
    if (s.myStatus === 'waitlisted') return <button className="button secondary small" disabled={busy === s.sessionId} onClick={() => run(s, leaveWaitlist, 'Bekleme listesinden çıktınız.')}>Listeden çık ({s.waitlistPosition}.)</button>;
    if (s.bookedCount >= s.capacity) return <button className="button secondary small" disabled={busy === s.sessionId} onClick={() => run(s, joinWaitlist, 'Bekleme listesine katıldınız. Yer açılırsa otomatik derse alınırsınız.')}>Bekleme listesi</button>;
    return <button className="button primary small" disabled={busy === s.sessionId} onClick={() => run(s, bookSession, `${s.lesson} · ${shortDateLabel(s.date)} ${s.time} rezervasyonunuz oluşturuldu.`)}>{busy === s.sessionId ? '…' : 'Rezervasyon yap'}</button>;
  };
  const dialog = confirm && <ConfirmDialog title="Rezervasyonu iptal et"
    message={<p><strong>{confirm.lesson}</strong> · {dateLabel(confirm.date)} {confirm.time} rezervasyonunuz iptal edilecek. Ders hakkınız iade edilir.</p>}
    confirmLabel="İptal et" onConfirm={() => cancelBooking(confirm.sessionId)}
    onClose={(done) => { if (done) { toast('Rezervasyon iptal edildi.'); onChanged(); } setConfirm(null); }} />;
  return { actions, dialog };
}

function SessionCard({ session, actions }) {
  const full = session.bookedCount >= session.capacity;
  return <article className={`class-card status-${session.myStatus} ${session.isPast ? 'is-past' : ''}`}>
    <span className="class-time">{session.time}</span>
    <div className="class-body"><strong>{session.lesson}</strong><small>{session.room} · {session.trainer}</small>
      <span className="seat-meter" aria-label={`${session.bookedCount} / ${session.capacity} dolu`}><span style={{ width: `${Math.min(100, (session.bookedCount / session.capacity) * 100)}%` }} /></span>
      <small>{full ? 'Dolu' : `${session.capacity - session.bookedCount} boş yer`}</small>
    </div>
    <div className="class-action">{actions(session)}</div>
  </article>;
}

export function MemberHomePage() {
  const summary = useResource(getMySummary);
  const weekStart = startOfWeek(studioDate());
  const loadWeek = useCallback((options) => getMySchedule({ from: weekStart, to: addDays(weekStart, 7) }, options), [weekStart]);
  const week = useResource(loadWeek);
  const reload = useCallback(() => { summary.reload(); week.reload(); }, [summary, week]);
  const { actions, dialog } = useSessionActions(reload);
  return <Resource resource={summary}>{(data) => <>
    <section className="studio-welcome member-hero">
      <div className="studio-welcome-copy">
        <p className="studio-kicker"><span /> {data.studioName}</p>
        <h1>Hoş geldin, {firstName(data.name)}</h1>
        <p>{data.journeyHeadline}</p>
        <div className="studio-actions">
          <a className="button studio-action-solid" href="#uye/program"><Icon name="calendar" size={18} /> Rezervasyon yap</a>
          <a className="button studio-action-outline" href="#uye/yolculuk"><Icon name="sparkle" size={18} /> Yolculuğum</a>
        </div>
      </div>
      <div className="hero-orb" aria-hidden="true"><span /></div>
    </section>
    {!data.isActive && <div className="feedback error" role="alert"><strong>Üyeliğiniz pasif</strong><p>Yeni rezervasyon yapamazsınız. Üyeliğinizi yenilemek için stüdyo ile iletişime geçin.</p></div>}
    <section className="stats-grid member-stats">
      <div className="stat-card purple"><div><span className="stat-label">Bir sonraki dersim</span><strong className="stat-value small">{data.nextSession ? `${data.nextSession.lesson}` : '—'}</strong><span className="stat-caption">{data.nextSession ? `${shortDateLabel(data.nextSession.date)} · ${data.nextSession.time} · ${data.nextSession.room}` : 'Planlanmış dersiniz yok'}</span></div><span className="stat-icon"><Icon name="clock" size={26} /></span></div>
      <div className="stat-card blue"><div><span className="stat-label">Kalan ders hakkım</span><strong className="stat-value">{data.lessonCredits ?? '∞'}</strong><span className="stat-caption">{data.lessonCredits === null ? 'Sınırsız paket' : `${data.upcomingCount} yaklaşan rezervasyon`}</span></div><span className="stat-icon"><Icon name="ticket" size={26} /></span></div>
      <div className="stat-card green"><div><span className="stat-label">Üyelik bitişim</span><strong className="stat-value small">{data.membershipEnd ? shortDateLabel(data.membershipEnd) : 'Süresiz'}</strong><span className="stat-caption">{data.daysLeft === null ? '—' : data.daysLeft < 0 ? 'Üyeliğiniz sona erdi' : `${data.daysLeft} gün kaldı`}</span></div><span className="stat-icon"><Icon name="calendar" size={26} /></span></div>
      <a className="stat-card purple" href="#uye/bildirimler"><div><span className="stat-label">Bildirimlerim</span><strong className="stat-value">{data.unreadNotifications}</strong><span className="stat-caption">Okunmamış bildirim</span></div><span className="stat-icon"><Icon name="bell" size={26} /></span></a>
    </section>
    <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">BU HAFTA</span><h2>Haftalık ders programım</h2></div><a className="button secondary" href="#uye/program">Tüm program <Icon name="arrow" size={16} /></a></div>
      <Resource resource={week} empty="Bu hafta planlanmış ders yok.">{(items) => {
        const mine = items.filter((s) => s.myStatus !== 'none');
        return mine.length === 0
          ? <div className="feedback empty"><strong>Bu hafta rezervasyonunuz yok</strong><p>Ders programından size uygun bir ders seçin.</p><a className="button primary" href="#uye/program">Ders seç</a></div>
          : <div className="class-list">{mine.map((s) => <div key={s.sessionId} className="class-row"><span className="class-day">{shortDateLabel(s.date)}</span><SessionCard session={s} actions={actions} /></div>)}</div>;
      }}</Resource>
    </section>
    {dialog}
  </>}</Resource>;
}

export function MemberSchedulePage() {
  const [weekStart, setWeekStart] = useState(startOfWeek(studioDate()));
  const load = useCallback((options) => getMySchedule({ from: weekStart, to: addDays(weekStart, 7) }, options), [weekStart]);
  const schedule = useResource(load);
  const { actions, dialog } = useSessionActions(schedule.reload);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = studioDate();
  return <>
    <MemberHeading eyebrow="REZERVASYON" title="Ders programı" description="Haftalık programdan ders seçin. Dolu derslerde bekleme listesine katılabilirsiniz; aynı saatte iki derse kayıt yapılamaz." />
    <section className="panel filter-panel week-nav-panel">
      <div className="week-nav">
        <button type="button" className="icon-button" aria-label="Önceki hafta" onClick={() => setWeekStart(addDays(weekStart, -7))}><Icon name="chevronLeft" /></button>
        <strong>{shortDateLabel(weekStart)} – {shortDateLabel(addDays(weekStart, 6))}</strong>
        <button type="button" className="icon-button" aria-label="Sonraki hafta" onClick={() => setWeekStart(addDays(weekStart, 7))}><Icon name="chevronRight" /></button>
        <button type="button" className="button secondary" onClick={() => setWeekStart(startOfWeek(studioDate()))}>Bu hafta</button>
      </div>
      <div className="legend"><span><i className="dot booked" />Rezervasyonum</span><span><i className="dot waitlisted" />Bekleme listesi</span></div>
    </section>
    <Resource resource={schedule}>{(items) => <div className="member-week">
      {days.map((day) => {
        const list = items.filter((s) => s.date === day);
        return <section key={day} className={`member-day ${day === today ? 'is-today' : ''}`}>
          <header><strong>{shortDateLabel(day)}</strong>{day === today && <span className="today-dot">Bugün</span>}</header>
          {list.length === 0 ? <p className="week-empty">Ders yok</p> : list.map((s) => <SessionCard key={s.sessionId} session={s} actions={actions} />)}
        </section>;
      })}
    </div>}</Resource>
    {dialog}
  </>;
}

export function MemberBookingsPage() {
  const bookings = useResource(getMyBookings);
  const { actions, dialog } = useSessionActions(bookings.reload);
  return <>
    <MemberHeading eyebrow="REZERVASYONLARIM" title="Rezervasyonlarım" description="Yaklaşan dersleriniz, bekleme listeleriniz ve ders geçmişiniz.">
      <a className="button primary" href="#uye/program"><Icon name="plus" size={17} /> Yeni rezervasyon</a>
    </MemberHeading>
    <Resource resource={bookings}>{(data) => <div className="profile-grid">
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">YAKLAŞAN</span><h2>Yaklaşan derslerim</h2></div><span className="count-pill">{data.upcoming.length}</span></div>
        {data.upcoming.length === 0 ? <p className="insight-empty">Yaklaşan rezervasyonunuz yok.</p> : <div className="class-list">{data.upcoming.map((s) => <div key={s.sessionId} className="class-row"><span className="class-day">{shortDateLabel(s.date)}</span><SessionCard session={s} actions={actions} /></div>)}</div>}
      </section>
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">SIRADA</span><h2>Bekleme listelerim</h2></div><span className="count-pill">{data.waitlist.length}</span></div>
        {data.waitlist.length === 0 ? <p className="insight-empty">Bekleme listesinde değilsiniz.</p> : <div className="class-list">{data.waitlist.map((s) => <div key={s.sessionId} className="class-row"><span className="class-day">{shortDateLabel(s.date)}</span><SessionCard session={s} actions={actions} /></div>)}</div>}
      </section>
      <section className="panel span-2"><div className="panel-heading"><div><span className="eyebrow">GEÇMİŞ</span><h2>Ders geçmişim</h2></div><span className="count-pill">{data.history.length}</span></div>
        <BookingList items={data.history} empty="Henüz tamamlanmış dersiniz yok." />
      </section>
    </div>}</Resource>
    {dialog}
  </>;
}

export function MemberJourneyPage() {
  const journey = useResource(getMyJourney);
  return <Resource resource={journey}>{(data) => <JourneyView journey={data} isMember />}</Resource>;
}

export function MemberPaymentsPage() {
  const payments = useResource(getMyPayments);
  return <>
    <MemberHeading eyebrow="ÖDEMELERİM" title="Ödeme bilgilerim" description="Aidat dönemleriniz ve ödeme durumlarınız. Ödemeler stüdyoda alınır." />
    <Resource resource={payments}>{(data) => <>
      <section className="stats-grid">
        <div className="stat-card purple"><div><span className="stat-label">Aylık aidat</span><strong className="stat-value small">{money(data.monthlyFee)}</strong><span className="stat-caption">Tanımlı tutar</span></div><span className="stat-icon"><Icon name="wallet" size={26} /></span></div>
        <div className="stat-card green"><div><span className="stat-label">Ödenen</span><strong className="stat-value small">{money(data.totalPaid)}</strong><span className="stat-caption">Toplam tahsilat</span></div><span className="stat-icon"><Icon name="check" size={26} /></span></div>
        <div className="stat-card blue"><div><span className="stat-label">Bekleyen</span><strong className="stat-value small">{money(data.totalPending)}</strong><span className="stat-caption">Ödenmemiş aidat</span></div><span className="stat-icon"><Icon name="clock" size={26} /></span></div>
      </section>
      <section className="panel"><div className="panel-heading"><h2>Aidat geçmişi</h2></div>
        {data.dues.length === 0 ? <p className="insight-empty">Aidat kaydınız bulunmuyor.</p>
          : <ul className="booking-list">{data.dues.map((d) => {
            const [label, tone] = dueStatus[d.status] ?? dueStatus.pending;
            return <li key={d.period}><span><strong>{periodLabel(d.period)}</strong><small>{d.isPaid ? `Ödendi: ${dateTimeLabel(d.paidAt)}${d.paymentMethod ? ` · ${methodLabel[d.paymentMethod]}` : ''}` : `Son ödeme tarihi: ${dateLabel(d.dueDate)}`}</small></span><span className="amount">{money(d.amount)}</span><span className={`badge ${tone}`}>{label}</span></li>;
          })}</ul>}
      </section>
    </>}</Resource>
  </>;
}

export function MemberNotificationsPage() {
  const list = useResource(getMyNotifications);
  const { toast } = useApp();
  const [error, setError] = useState(null);
  const run = async (work, message) => { setError(null); try { await work(); if (message) toast(message); list.reload(); } catch (failure) { setError(failure); } };
  return <>
    <MemberHeading eyebrow="BİLDİRİMLER" title="Bildirimlerim" description="Stüdyodan gelen duyurular, hatırlatmalar ve rezervasyon bilgileri.">
      <button className="button secondary" onClick={() => run(markAllNotificationsRead, 'Tüm bildirimler okundu.')}><Icon name="check" size={17} /> Tümünü okundu yap</button>
    </MemberHeading>
    <ErrorMessage error={error} />
    <Resource resource={list} empty="Henüz bildiriminiz yok.">{(items) => <ul className="notification-list">{items.map((n) => <li key={n.id} className={n.isRead ? '' : 'unread'}>
      <span className="note-dot" />
      <div><strong>{n.title}</strong><p>{n.body}</p><small>{kindLabel[n.kind] ?? n.kind} · {timeAgo(n.createdAt)}</small></div>
      {!n.isRead && <button className="text-button" onClick={() => run(() => markNotificationRead(n.id))}>Okundu</button>}
    </li>)}</ul>}</Resource>
  </>;
}

export function MemberAccountPage() {
  const { user, toast } = useApp();
  return <>
    <MemberHeading eyebrow="HESABIM" title={user?.name} description="Giriş şifrenizi buradan değiştirebilirsiniz." />
    <section className="panel form-panel narrow-panel">
      <h2>Şifre değiştir</h2>
      <EditForm initial={{ currentPassword: '', newPassword: '', repeat: '' }} label="Şifremi değiştir" successText="Şifreniz güncellendi."
        fields={[
          { name: 'currentPassword', label: 'Mevcut şifre', type: 'password', autoComplete: 'current-password', validate: (v) => (v ? '' : 'Mevcut şifre zorunludur.') },
          { name: 'newPassword', label: 'Yeni şifre', type: 'password', autoComplete: 'new-password', help: 'En az 6 karakter; harf ve rakam içermeli', validate: (v) => validatePassword(v, { min: 6, label: 'Yeni şifre' }) },
          { name: 'repeat', label: 'Yeni şifre (tekrar)', type: 'password', autoComplete: 'new-password', validate: (v, all) => (v === all.newPassword ? '' : 'Şifreler aynı değil.') },
        ]}
        onSave={async (values) => { await changeMyPassword(values); toast('Şifreniz güncellendi.'); }} />
    </section>
  </>;
}
