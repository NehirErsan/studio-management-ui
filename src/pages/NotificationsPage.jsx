// (EKLENDİ) Bildirimler: duyuru gönderme (tüm üyeler / seçilen üyeler), otomatik hatırlatmalar ve gönderim geçmişi.
import { useState } from 'react';
import { dateTimeLabel } from '../api.js';
import { getEmailStatus, getNotifications, getProfiles, runReminders, sendNotification } from '../services/platform.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, PageHeading, Resource } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';

export const kindLabel = { duyuru: 'Duyuru', radar: 'Radar', 'uyelik-bitis': 'Üyelik bitişi', 'aidat-gecikti': 'Geciken aidat', rezervasyon: 'Rezervasyon' };
const emailLabel = { gonderildi: 'E-posta gitti', 'adres-yok': 'E-posta adresi yok', 'smtp-yok': 'Yalnızca uygulama içi', hata: 'E-posta gönderilemedi' };

function Composer({ onSent }) {
  const members = useResource(getProfiles);
  const { toast } = useApp();
  const [form, setForm] = useState({ allMembers: true, memberIds: [], title: '', body: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (!form.allMembers && form.memberIds.length === 0) { setError({ status: 400, message: 'En az bir üye seçin veya “Tüm üyeler”i işaretleyin.' }); return; }
    if (form.title.trim().length < 2 || form.body.trim().length < 2) { setError({ status: 400, message: 'Başlık ve mesaj en az 2 karakter olmalıdır.' }); return; }
    setBusy(true); setError(null);
    try {
      const result = await sendNotification(form);
      toast(`${result.sent} üyeye bildirim gönderildi${result.emailed ? ` (${result.emailed} e-posta)` : ''}.`);
      setForm({ allMembers: true, memberIds: [], title: '', body: '' }); onSent();
    } catch (failure) { setError(failure); }
    finally { setBusy(false); }
  }
  return <section className="panel form-panel">
    <h2>Yeni duyuru</h2>
    <form className="notification-form" onSubmit={submit} noValidate>
      <fieldset disabled={busy}>
        <label className="check-label"><input type="checkbox" checked={form.allMembers} onChange={(e) => setForm({ ...form, allMembers: e.target.checked })} /> Tüm üyelere gönder</label>
        {!form.allMembers && <Resource resource={members} empty="Üye yok.">{(list) => <div className="member-picker-grid">{list.map((m) => <label key={m.id} className="check-label">
          <input type="checkbox" checked={form.memberIds.includes(m.id)} onChange={(e) => setForm({ ...form, memberIds: e.target.checked ? [...form.memberIds, m.id] : form.memberIds.filter((x) => x !== m.id) })} />{m.name} <small>#{m.id}</small>
        </label>)}</div>}</Resource>}
        <label className="field"><span>Başlık</span><input value={form.title} maxLength={120} placeholder="ör. Yılbaşı haftası ders programı" onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="field"><span>Mesaj</span><textarea rows={4} value={form.body} maxLength={1000} onChange={(e) => setForm({ ...form, body: e.target.value })} /></label>
        <ErrorMessage error={error} />
        <div className="form-actions"><button className="button primary" type="submit"><Icon name="send" size={17} /> {busy ? 'Gönderiliyor…' : 'Gönder'}</button></div>
      </fieldset>
    </form>
  </section>;
}

export default function NotificationsPage() {
  const list = useResource(getNotifications);
  const email = useResource(getEmailStatus);
  const { toast } = useApp();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  async function run() {
    setRunning(true); setError(null);
    try { const result = await runReminders(); toast(result.message); list.reload(); }
    catch (failure) { setError(failure); }
    finally { setRunning(false); }
  }
  return <>
    <PageHeading title="Bildirimler" description="Üyelere duyuru gönderin; üyelik bitişi ve geciken aidat hatırlatmaları otomatik oluşturulur.">
      <button className="button secondary" onClick={list.reload}><Icon name="refresh" size={17} /> Yenile</button>
      <button className="button primary" onClick={run} disabled={running}><Icon name="bell" size={17} /> {running ? 'Çalışıyor…' : 'Otomatik hatırlatmaları çalıştır'}</button>
    </PageHeading>
    <ErrorMessage error={error} />
    <div className="notify-grid">
      <Composer onSent={list.reload} />
      <section className="panel form-panel info-panel">
        <h2>Nasıl çalışır?</h2>
        <ul className="info-list">
          <li><Icon name="clock" size={18} /><span><strong>Otomatik hatırlatma</strong> her 6 saatte bir çalışır: üyeliği Ayarlar'daki gün sayısı içinde bitenlere ve son ödeme günü geçen aidatı olanlara nazik bir mesaj gider.</span></li>
          <li><Icon name="shield" size={18} /><span>Aynı konu için ikinci hatırlatma <strong>gönderilmez</strong>.</span></li>
          <li><Icon name="mail" size={18} /><span>{email.data?.configured ? <>E-posta gönderimi <strong>açık</strong> ({email.data.from}).</> : <>E-posta gönderimi <strong>ayarlı değil</strong>; bildirimler üye panelinde görünür. SMTP bilgileri API README'sinde anlatılır.</>}</span></li>
        </ul>
      </section>
    </div>
    <section className="panel">
      <div className="panel-heading"><h2>Gönderilen bildirimler</h2></div>
      <Resource resource={list} empty="Henüz bildirim gönderilmedi.">{(items) => <div className="table-scroll" role="region" aria-label="Bildirim listesi" tabIndex="0"><table>
        <thead><tr><th>Üye</th><th>Bildirim</th><th>Tür</th><th>Durum</th><th>Tarih</th></tr></thead>
        <tbody>{items.map((n) => <tr key={n.id}>
          <td className="lesson-name"><a href={`#profile/${n.memberId}`}>{n.memberName}</a></td>
          <td className="wrap-cell"><strong>{n.title}</strong><small className="cell-sub">{n.body}</small></td>
          <td><span className="meta-pill">{kindLabel[n.kind] ?? n.kind}</span></td>
          <td><span className={`badge ${n.isRead ? 'paid' : 'unrecorded'}`}>{n.isRead ? 'Okundu' : 'Okunmadı'}</span><small className="cell-sub">{emailLabel[n.emailStatus] ?? ''}</small></td>
          <td>{dateTimeLabel(n.createdAt)}</td>
        </tr>)}</tbody>
      </table></div>}</Resource>
    </section>
  </>;
}
