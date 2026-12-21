// (EKLENDİ) Akıllı Devamlılık Radarı: gerçek ders, rezervasyon ve iptal kayıtlarından takip listeleri.
// Yönetici üyeleri seçip nazik bir hatırlatma gönderir; mesaj her liste için hazır önerilir ve düzenlenebilir.
import { useState } from 'react';
import { initials, timeAgo } from '../api.js';
import { getRadar, sendReminders } from '../services/platform.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, PageHeading, Resource } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';

const lists = [
  ['inactive', 'Uzun süredir katılmayanlar', 'clock', (r) => `Son katılımı ${r.inactiveDays} günden eski olan aktif üyeler`],
  ['expiring', 'Üyeliği bitmek üzere', 'calendar', (r) => `${r.reminderDays} gün içinde biten veya son 7 günde biten üyelikler`],
  ['frequentCancellers', 'Sık iptal edenler', 'close', (r) => `Son ${r.cancelPeriodDays} günde en az ${r.cancelThreshold} iptal`],
];

function RadarList({ id, title, icon, description, items, onSent }) {
  const { toast } = useApp();
  const [selected, setSelected] = useState([]);
  const [composer, setComposer] = useState(null);   // { title, message }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const toggle = (memberId) => setSelected((list) => list.includes(memberId) ? list.filter((x) => x !== memberId) : [...list, memberId]);
  const open = (targets) => { setSelected(targets); setError(null); setComposer({ title: items[0]?.suggestedTitle ?? '', message: items.find((i) => i.memberId === targets[0])?.suggestedMessage ?? '' }); };

  async function send(event) {
    event.preventDefault();
    if (selected.length === 0) { setError({ status: 400, message: 'En az bir üye seçin.' }); return; }
    if (composer.title.trim().length < 2 || composer.message.trim().length < 2) { setError({ status: 400, message: 'Başlık ve mesaj en az 2 karakter olmalıdır.' }); return; }
    setBusy(true); setError(null);
    try {
      const result = await sendReminders({ memberIds: selected, ...composer });
      toast(`${result.sent} üyeye hatırlatma gönderildi${result.emailed ? `, ${result.emailed} e-posta iletildi` : ''}.`);
      setComposer(null); setSelected([]); onSent();
    } catch (failure) { setError(failure); }
    finally { setBusy(false); }
  }

  return <section className={`panel radar-panel radar-${id}`}>
    <div className="panel-heading wrap">
      <div className="radar-title"><span className="radar-orb"><Icon name={icon} size={20} /></span><div><h2>{title}</h2><p className="muted">{description}</p></div></div>
      <div className="heading-actions">
        <span className="count-pill">{items.length}</span>
        {items.length > 0 && <button className="button secondary" onClick={() => open(items.map((i) => i.memberId))}><Icon name="send" size={16} /> Tümüne hatırlat</button>}
      </div>
    </div>
    {composer && <form className="radar-composer" onSubmit={send} noValidate>
      <p className="selection-summary"><strong>{selected.length}</strong> üye seçili. Mesaj seçilen her üyeye gider; adlar mesajda olduğu gibi kalır.</p>
      <label className="field"><span>Başlık</span><input value={composer.title} maxLength={120} onChange={(e) => setComposer({ ...composer, title: e.target.value })} /></label>
      <label className="field"><span>Mesaj</span><textarea rows={3} value={composer.message} maxLength={1000} onChange={(e) => setComposer({ ...composer, message: e.target.value })} /></label>
      <ErrorMessage error={error} />
      <div className="form-actions"><button className="button primary" type="submit" disabled={busy}>{busy ? 'Gönderiliyor…' : 'Hatırlatmayı gönder'}</button><button className="button secondary" type="button" onClick={() => setComposer(null)}>Vazgeç</button></div>
    </form>}
    {items.length === 0 ? <div className="radar-clear"><Icon name="check" size={20} /> Bu listede takip edilmesi gereken üye yok.</div>
      : <ul className="radar-list">{items.map((item) => <li key={item.memberId} className={selected.includes(item.memberId) && composer ? 'is-selected' : ''}>
        {composer && <input type="checkbox" aria-label={`${item.name} seç`} checked={selected.includes(item.memberId)} onChange={() => toggle(item.memberId)} />}
        <span className="user-avatar">{initials(item.name)}</span>
        <a href={`#profile/${item.memberId}`}><strong>{item.name}</strong><small>{item.detail}</small></a>
        <small className="muted">{item.lastReminderAt ? `Son hatırlatma ${timeAgo(item.lastReminderAt)}` : 'Hatırlatma yok'}</small>
        {!composer && <button className="text-button" onClick={() => open([item.memberId])}>Hatırlat</button>}
      </li>)}</ul>}
  </section>;
}

export default function RadarPage() {
  const radar = useResource(getRadar);
  return <>
    <PageHeading title="Devamlılık Radarı" description="Tahmin değil, gerçek kayıtlar: derse gelmeyen, üyeliği biten ve sık iptal eden üyeleri erkenden fark edin.">
      <button className="button secondary" onClick={radar.reload}><Icon name="refresh" size={17} /> Yenile</button>
      <a className="button secondary" href="#settings"><Icon name="settings" size={17} /> Eşikleri değiştir</a>
    </PageHeading>
    <Resource resource={radar}>{(data) => <>
      <div className="radar-summary">
        {lists.map(([id, title, icon]) => <button type="button" key={id} className="radar-stat" onClick={() => document.querySelector(`.radar-${id}`)?.scrollIntoView({ behavior: 'smooth' })}>
          <span className="radar-orb"><Icon name={icon} size={20} /></span><strong>{data[id].length}</strong><small>{title}</small>
        </button>)}
      </div>
      {lists.map(([id, title, icon, describe]) => <RadarList key={id} id={id} title={title} icon={icon} description={describe(data.rules)} items={data[id]} onSent={radar.reload} />)}
    </>}</Resource>
  </>;
}
