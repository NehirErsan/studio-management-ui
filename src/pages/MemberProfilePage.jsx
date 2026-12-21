// (EKLENDİ) Üye profil kartı: iletişim, üyelik süresi, kalan ders hakkı, ders geçmişi, yaklaşan dersler, ödeme geçmişi.
// Buradan hafıza haritası, aidatlar, şifre sıfırlama ve kişisel bildirim gönderme açılır.
import { useCallback, useState } from 'react';
import { dateLabel, dateTimeLabel, initials, money, periodLabel, shortDateLabel, studioDate } from '../api.js';
import { getProfile, sendNotification, setMemberActive, setMemberPassword } from '../services/platform.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, Resource } from '../components/Feedback.jsx';
import EditForm from '../components/EditForm.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import { memberStatus } from './MembersPage.jsx';
import { validatePassword } from '../utils/validation.js';

export const dueStatus = { paid: ['Ödendi', 'paid'], pending: ['Bekliyor', 'unpaid'], overdue: ['Gecikti', 'overdue'] };
export const methodLabel = { nakit: 'Nakit', kart: 'Kart', havale: 'Havale / EFT' };
const bookingStatus = { yaklasan: ['Yaklaşan', 'paid'], katildi: ['Katıldı', 'paid'], gelmedi: ['Gelmedi', 'overdue'] };

function MembershipBar({ start, end }) {
  if (!start || !end) return <p className="muted small-note">Üyelik tarihleri tanımlanmamış.</p>;
  const total = (new Date(end) - new Date(start)) / 86400000 || 1;
  const done = (new Date(studioDate()) - new Date(start)) / 86400000;
  const percent = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  return <div className="membership-bar" aria-label={`Üyelik süresinin yüzde ${percent}'i geçti`}>
    <div className="bar-track"><span style={{ width: `${percent}%` }} /></div>
    <div className="bar-labels"><small>{shortDateLabel(start)}</small><small>{shortDateLabel(end)}</small></div>
  </div>;
}

export default function MemberProfilePage({ memberId }) {
  const load = useCallback((options) => getProfile(memberId, options), [memberId]);
  const detail = useResource(load);
  const { toast } = useApp();
  const [panel, setPanel] = useState(null);   // 'password' | 'message'
  const [error, setError] = useState(null);

  async function toggle(profile) {
    setError(null);
    try { await setMemberActive(profile.id, !profile.isActive); toast(`Üye ${profile.isActive ? 'pasif' : 'aktif'} yapıldı.`); detail.reload(); }
    catch (failure) { setError(failure); }
  }

  return <Resource resource={detail}>{(data) => {
    const p = data.profile;
    const [label, tone] = memberStatus[p.status] ?? memberStatus.aktif;
    return <>
      <a className="back-link" href="#members"><Icon name="chevronLeft" size={16} /> Üyeler</a>
      <section className="profile-hero">
        <div className="profile-identity">
          <span className="profile-avatar">{initials(p.name)}</span>
          <div>
            <p className="eyebrow">ÜYE PROFİLİ · #{p.id}</p>
            <h1>{p.name}</h1>
            <div className="profile-tags">
              <span className={`badge ${tone}`}>{label}</span>
              {p.email && <span className="meta-pill"><Icon name="mail" size={14} />{p.email}</span>}
              {p.phone && <span className="meta-pill"><Icon name="phone" size={14} />{p.phone}</span>}
              {!p.hasPassword && <span className="meta-pill warn"><Icon name="lock" size={14} />Giriş şifresi yok</span>}
            </div>
          </div>
        </div>
        <div className="profile-actions">
          <a className="button primary" href={`#journey/${p.id}`}><Icon name="sparkle" size={17} /> Hafıza Haritası</a>
          <button className="button secondary" onClick={() => setPanel(panel === 'message' ? null : 'message')}><Icon name="send" size={17} /> Bildirim gönder</button>
          <button className="button secondary" onClick={() => setPanel(panel === 'password' ? null : 'password')}><Icon name="lock" size={17} /> Şifre belirle</button>
          <button className="button secondary" onClick={() => toggle(p)}>{p.isActive ? 'Pasif yap' : 'Aktif yap'}</button>
        </div>
      </section>
      <ErrorMessage error={error} />
      {panel === 'password' && <section className="panel form-panel">
        <h2>Giriş şifresi belirle</h2>
        <p className="muted">Üye, panele <strong>{p.name}</strong> adı ve bu şifreyle girer. Şifreyi üyeye yüz yüze iletin.</p>
        <EditForm initial={{ password: '' }} label="Şifreyi kaydet" successText="Şifre güncellendi."
          fields={[{ name: 'password', label: 'Yeni şifre', type: 'password', autoComplete: 'new-password', validate: (v) => validatePassword(v, { min: 6 }) }]}
          onCancel={() => setPanel(null)}
          onSave={async ({ password }) => { await setMemberPassword(p.id, password); toast('Giriş şifresi güncellendi.'); detail.reload(); }} />
      </section>}
      {panel === 'message' && <section className="panel form-panel">
        <h2>Kişisel bildirim</h2>
        <p className="muted">Bildirim üyenin panelinde görünür; e-posta ayarlıysa ve üyenin e-postası varsa e-postayla da gider.</p>
        <EditForm initial={{ title: '', body: '' }} label="Gönder" successText="Bildirim gönderildi."
          fields={[
            { name: 'title', label: 'Başlık', maxLength: 120, validate: (v) => (v.trim().length >= 2 ? '' : 'Başlık en az 2 karakter olmalıdır.') },
            { name: 'body', label: 'Mesaj', maxLength: 1000, validate: (v) => (v.trim().length >= 2 ? '' : 'Mesaj en az 2 karakter olmalıdır.') },
          ]}
          onCancel={() => setPanel(null)}
          onSave={async (values) => { await sendNotification({ ...values, memberIds: [p.id], allMembers: false }); toast('Bildirim gönderildi.'); }} />
      </section>}

      <section className="profile-stats">
        <div className="mini-stat"><Icon name="flame" /><span><strong>{data.attendedCount}</strong><small>Katıldığı ders</small></span></div>
        <div className="mini-stat"><Icon name="ticket" /><span><strong>{p.lessonCredits ?? '∞'}</strong><small>Kalan ders hakkı</small></span></div>
        <div className="mini-stat"><Icon name="calendar" /><span><strong>{data.upcoming.length}</strong><small>Yaklaşan rezervasyon</small></span></div>
        <div className="mini-stat"><Icon name="close" /><span><strong>{data.cancellationCount}</strong><small>İptal (toplam)</small></span></div>
        <div className="mini-stat wide"><Icon name="clock" /><span><strong>{p.membershipEnd ? dateLabel(p.membershipEnd) : 'Süresiz'}</strong><small>Üyelik bitişi</small><MembershipBar start={p.membershipStart} end={p.membershipEnd} /></span></div>
      </section>

      <div className="profile-grid">
        <section className="panel">
          <div className="panel-heading"><div><span className="eyebrow">REZERVASYONLAR</span><h2>Yaklaşan dersler</h2></div><a className="text-button" href="#sessions">Programa git</a></div>
          <BookingList items={data.upcoming} empty="Yaklaşan rezervasyon yok." />
        </section>
        <section className="panel">
          <div className="panel-heading"><div><span className="eyebrow">GEÇMİŞ</span><h2>Ders geçmişi</h2></div><span className="count-pill">{data.history.length}</span></div>
          <BookingList items={data.history.slice(0, 12)} empty="Henüz geçmiş ders yok." />
        </section>
        <section className="panel">
          <div className="panel-heading"><div><span className="eyebrow">ÖDEMELER</span><h2>Ödeme geçmişi</h2></div><a className="text-button" href={`#dues/${p.id}`}>Aidatları yönet</a></div>
          {data.payments.length === 0 ? <p className="insight-empty">Aidat kaydı yok.</p>
            : <ul className="booking-list">{data.payments.map((d) => {
              const [s, t] = dueStatus[d.status] ?? dueStatus.pending;
              return <li key={d.period}><span><strong>{periodLabel(d.period)}</strong><small>{d.isPaid ? `${dateTimeLabel(d.paidAt)}${d.paymentMethod ? ` · ${methodLabel[d.paymentMethod]}` : ''}` : `Son ödeme: ${shortDateLabel(d.dueDate)}`}</small></span><span className="amount">{money(d.amount)}</span><span className={`badge ${t}`}>{s}</span></li>;
            })}</ul>}
        </section>
        <section className="panel">
          <div className="panel-heading"><div><span className="eyebrow">DERSLER</span><h2>Kayıtlı ders türleri</h2></div><a className="text-button" href={`#registrations/${p.id}`}>Düzenle</a></div>
          {data.lessons.length === 0 ? <p className="insight-empty">Ders türü kaydı yok.</p>
            : <div className="chip-row">{data.lessons.map((l) => <span key={l} className="meta-pill">{l}</span>)}</div>}
          <p className="panel-footnote">Aylık aidat tanımı: <strong>{money(p.monthlyFee)}</strong></p>
        </section>
      </div>
    </>;
  }}</Resource>;
}

export function BookingList({ items, empty, action }) {
  if (items.length === 0) return <p className="insight-empty">{empty}</p>;
  return <ul className="booking-list">{items.map((b) => {
    const [s, t] = bookingStatus[b.status] ?? bookingStatus.yaklasan;
    return <li key={`${b.sessionId}-${b.status}`}>
      <span className="date-chip"><strong>{new Date(`${b.date}T12:00:00`).getDate()}</strong><small>{new Intl.DateTimeFormat('tr-TR', { month: 'short' }).format(new Date(`${b.date}T12:00:00`))}</small></span>
      <span><strong>{b.lesson} · {b.time}</strong><small>{b.room} · {b.trainer}</small></span>
      <span className={`badge ${t}`}>{s}</span>
      {action?.(b)}
    </li>;
  })}</ul>;
}
