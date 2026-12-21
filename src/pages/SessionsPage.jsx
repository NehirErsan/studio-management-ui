// Ders programını filtreler; oturum ekleme, düzenleme, silme ve üye–oturum kayıtlarını yönetir.
// (EKLENDİ) Haftalık takvim görünümü, kapasite, oturum silme ve oturuma üye ekleme / kaydı kaldırma.
import { useCallback, useState } from 'react';
import { addDays, dateLabel, shortDateLabel, startOfWeek, studioDate } from '../api.js';
import { getLessonTypes, getRooms } from '../services/catalog.service.js';
import {
  addSessionMember,
  createSession,
  deleteSession,
  getSessionById,
  getSessionMembers,
  getSessions,
  removeSessionMember,
  updateSession,
  setAttendance,
  getWaitlist,
  addToWaitlist,
  removeFromWaitlist,
} from '../services/session.service.js';
import { getMembers } from '../services/member.service.js';
import { getTrainers } from '../services/trainer.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm from '../components/EditForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ScheduleTable from '../components/ScheduleTable.jsx';
import WeekCalendar from '../components/WeekCalendar.jsx';
import MonthCalendar, { monthGridStart } from '../components/MonthCalendar.jsx';
import Icon from '../components/Icon.jsx';
import { validateCapacity, validateDate, validateRequired, validateTime } from '../utils/validation.js';

function SessionForm({ session, rooms, onSaved, onCancel }) {
  const lessons = useResource(getLessonTypes);
  const trainers = useResource(getTrainers);
  const initial = {
    date: session.date || studioDate(),
    time: session.time?.replace('.', ':') || '19:00',
    lessonTypeId: session.lessonTypeId || '',
    roomId: session.roomId || '',
    trainerId: session.trainerId || '',
    capacity: session.capacity ?? 10,
  };
  return (
    <section className="panel form-panel">
      <h2>{session.id ? 'Oturumu düzenle' : 'Yeni oturum'}</h2>
      <Resource resource={lessons} empty="Oturum eklemek için kayıtlı bir ders türü gerekiyor.">
        {(lessonOptions) => (
          <Resource resource={trainers} empty="Oturum eklemek için kayıtlı bir eğitmen gerekiyor.">
            {(trainerOptions) => (
              <EditForm
                initial={initial}
                fields={[
                  { name: 'date', label: 'Tarih', type: 'date', required: true, min: '0001-01-02', max: '9999-12-31', validate: validateDate },
                  { name: 'time', label: 'Saat', type: 'time', required: true, step: 60, validate: validateTime },
                  { name: 'lessonTypeId', label: 'Ders türü', type: 'select', required: true, options: lessonOptions, validate: (v) => validateRequired(v, 'Ders türü') },
                  { name: 'roomId', label: 'Salon', type: 'select', required: true, options: rooms, validate: (v) => validateRequired(v, 'Salon') },
                  { name: 'trainerId', label: 'Eğitmen', type: 'select', required: true, options: trainerOptions, validate: (v) => validateRequired(v, 'Eğitmen') },
                  { name: 'capacity', label: 'Kapasite (kişi)', type: 'number', min: 1, max: 100, step: 1, required: true, inputMode: 'numeric', help: 'Oturuma kaydedilebilecek en fazla üye sayısı', validate: validateCapacity },
                ]}
                label={session.id ? 'Oturumu güncelle' : 'Oturumu ekle'}
                onCancel={onCancel}
                onSave={async (values) => {
                  const saved = await (session.id
                    ? updateSession(session.id, values)
                    : createSession(values));
                  onSaved(saved);
                }}
              />
            )}
          </Resource>
        )}
      </Resource>
    </section>
  );
}
// Düzenlemeden önce seçilen oturumun ayrıntıları alınır.
function ExistingSession({ id, ...props }) {
  const loadSession = useCallback((options) => getSessionById(id, options), [id]);
  const detail = useResource(loadSession);
  return (
    <Resource resource={detail}>{(data) => <SessionForm session={data} {...props} />}</Resource>
  );
}

// (EKLENDİ) Seçilen oturumun kayıtlı üyeleri. Yanlış kayıt "Kaydı kaldır" ile silinir;
// yalnızca üye–oturum bağı kalkar, üye ve oturum korunur.
function SessionMembers({ session, onChanged, onClose }) {
  const loadMembers = useCallback((options) => getSessionMembers(session.id, options), [session.id]);
  const booked = useResource(loadMembers);
  const loadWaitlist = useCallback((options) => getWaitlist(session.id, options), [session.id]);
  const waitlist = useResource(loadWaitlist);
  const allMembers = useResource(getMembers);
  // (EKLENDİ) Katılım yalnızca bugün veya geçmişteki derslerde işaretlenir.
  const canMark = session.date <= studioDate();
  const [memberId, setMemberId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [notice, setNotice] = useState('');

  async function add(event) {
    event.preventDefault();
    if (!memberId) { setError({ status: 400, message: 'Eklemek için listeden bir üye seçin.' }); return; }
    setBusy(true); setError(null); setNotice('');
    try {
      // (DEĞİŞTİ) Oturum doluysa üye bekleme listesine eklenir.
      const isFull = booked.data && booked.data.bookedCount >= booked.data.capacity;
      if (isFull) { await addToWaitlist(session.id, memberId); setNotice('Oturum dolu: üye bekleme listesine eklendi. Yer açılınca otomatik derse alınır.'); }
      else { await addSessionMember(session.id, memberId); setNotice('Üye oturuma kaydedildi.'); }
      setMemberId('');
      booked.reload(); waitlist.reload(); onChanged();
    } catch (failure) { setError(failure); }
    finally { setBusy(false); }
  }

  async function mark(member, attended) {
    setError(null);
    try { await setAttendance(session.id, member.id, attended); booked.reload(); }
    catch (failure) { setError(failure); }
  }

  async function dropWaiting(entry) {
    setError(null);
    try { await removeFromWaitlist(session.id, entry.memberId); setNotice(`${entry.memberName} bekleme listesinden çıkarıldı.`); waitlist.reload(); }
    catch (failure) { setError(failure); }
  }

  return <section className="panel form-panel" aria-labelledby="session-members-title">
    <div className="panel-title-row">
      <div>
        <span className="eyebrow">OTURUM KAYITLARI</span>
        <h2 id="session-members-title">{session.lesson} · {dateLabel(session.date)} {session.time}</h2>
        <p className="muted">{session.room} · {session.trainer}</p>
      </div>
      <button className="icon-button" type="button" aria-label="Paneli kapat" onClick={onClose}><Icon name="close" /></button>
    </div>
    {notice && <p className="success" role="status">{notice}</p>}
    <Resource resource={booked}>{(data) => <>
      <p className="selection-summary">Doluluk: <strong>{data.bookedCount} / {data.capacity}</strong>{data.bookedCount >= data.capacity ? ' · Oturum dolu' : ''}</p>
      <Resource resource={allMembers} empty="Kayıt için önce üye ekleyin.">{(members) => {
        const waiting = waitlist.data ?? [];
        const available = members.filter((m) => !data.members.some((b) => b.id === m.id) && !waiting.some((w) => w.memberId === m.id));
        const isFull = data.bookedCount >= data.capacity;
        return <form className="inline-form" onSubmit={add} noValidate>
          <label className="field"><span>{isFull ? 'Bekleme listesine üye ekle' : 'Oturuma üye ekle'}</span>
            <select value={memberId} onChange={(e) => { setMemberId(e.target.value); setError(null); }} disabled={busy}>
              <option value="">Üye seçin</option>
              {available.map((m) => <option key={m.id} value={m.id}>{m.name} · #{m.id}</option>)}
            </select>
          </label>
          <button className="button primary" type="submit" disabled={busy}>{busy ? 'Ekleniyor…' : isFull ? 'Sıraya ekle' : 'Kaydet'}</button>
        </form>;
      }}</Resource>
      <ErrorMessage error={error} />
      {data.members.length === 0
        ? <div className="feedback empty">Bu oturuma henüz üye kaydedilmedi.</div>
        : <ul className="member-chips">{data.members.map((m) => <li key={m.id}>
            <span>{m.name} <small>#{m.id}</small></span>
            <span className="row-actions">
              {canMark && <span className="attendance-toggle" role="group" aria-label={`${m.name} katılım`}>
                <button type="button" className={m.attended !== false ? 'is-active' : ''} onClick={() => mark(m, m.attended === true ? null : true)} title="Katıldı (işaretlenmezse geçmiş ders katıldı sayılır)">Katıldı</button>
                <button type="button" className={m.attended === false ? 'is-active no' : ''} onClick={() => mark(m, m.attended === false ? null : false)}>Gelmedi</button>
              </span>}
              <button type="button" className="text-button danger-text" onClick={() => setRemoving(m)} aria-label={`${m.name} kaydını bu oturumdan kaldır`}>Kaydı kaldır</button>
            </span>
          </li>)}</ul>}
      <Resource resource={waitlist}>{(entries) => entries.length > 0 && <div className="waitlist-box">
        <h3><Icon name="clock" size={17} /> Bekleme listesi <span className="count-pill">{entries.length}</span></h3>
        <ol>{entries.map((w) => <li key={w.memberId}><span><strong>{w.position}.</strong> {w.memberName}</span><button type="button" className="text-button danger-text" onClick={() => dropWaiting(w)}>Listeden çıkar</button></li>)}</ol>
        <p className="muted small-note">Bir kayıt silinince veya kapasite artırılınca sıradaki üye otomatik derse alınır ve bildirim gönderilir.</p>
      </div>}</Resource>
    </>}</Resource>
    {removing && <ConfirmDialog
      title="Oturum kaydını kaldır"
      message={<p><strong>{removing.name}</strong> bu oturumdan çıkarılacak. Üye, oturum ve üyenin diğer kayıtları silinmez; gelecekteki derslerde ders hakkı iade edilir.</p>}
      confirmLabel="Kaydı kaldır"
      onConfirm={() => removeSessionMember(session.id, removing.id)}
      onClose={(done) => { if (done) { setNotice(`${removing.name} oturumdan çıkarıldı. Ders hakkı iade edildi; bekleme listesi varsa sıradaki üye alındı.`); booked.reload(); waitlist.reload(); onChanged(); } setRemoving(null); }}
    />}
  </section>;
}

export default function SessionsPage({ startCreating = false }) {
  const [view, setView] = useState('list');            // 'list' (gün) | 'week' | 'month'
  const [month, setMonth] = useState(studioDate().slice(0, 7));
  const [date, setDate] = useState(studioDate());
  const [weekStart, setWeekStart] = useState(startOfWeek(studioDate()));
  const [roomId, setRoomId] = useState('');
  const [editing, setEditing] = useState(startCreating ? {} : null);
  const [members, setMembers] = useState(null);       // üyeleri gösterilen oturum
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState('');
  const rooms = useResource(getRooms);
  // Liste görünümünde tek gün, takvimde pazartesi–pazar aralığı istenir.
  const loadSessions = useCallback(
    (options) => getSessions(view === 'week' ? { from: weekStart, to: addDays(weekStart, 7), roomId }
      : view === 'month' ? { from: monthGridStart(month), to: addDays(monthGridStart(month), 42), roomId }
        : { date, roomId }, options),
    [view, date, weekStart, month, roomId],
  );
  const sessions = useResource(loadSessions);
  function onSaved(saved) {
    setDate(saved.date);
    setWeekStart(startOfWeek(saved.date));
    setRoomId('');
    setEditing(null);
    setNotice('Oturum kaydedildi. Kaydın tarihindeki program gösteriliyor.');
    sessions.reload();
  }
  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  return (
    <>
      <PageHeading
        title="Ders Programı"
        description="Oturumları planlayın, tarih ve salona göre görüntüleyin, üyeleri oturumlara kaydedin."
      >
        <div className="segmented" role="group" aria-label="Görünüm">
          <button type="button" className={view === 'list' ? 'is-active' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}><Icon name="list" size={16} /> Günlük</button>
          <button type="button" className={view === 'week' ? 'is-active' : ''} aria-pressed={view === 'week'} onClick={() => setView('week')}><Icon name="calendar" size={16} /> Haftalık</button>
          <button type="button" className={view === 'month' ? 'is-active' : ''} aria-pressed={view === 'month'} onClick={() => setView('month')}><Icon name="grid" size={16} /> Aylık</button>
        </div>
        <button className="button secondary" onClick={sessions.reload}>
          <Icon name="refresh" size={17} />
          Yenile
        </button>
        <button
          className="button primary"
          onClick={() => {
            setEditing({});
            setNotice('');
          }}
        >
          <Icon name="plus" size={18} />
          Yeni oturum
        </button>
      </PageHeading>
      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
      <Resource
        resource={rooms}
        empty="Henüz salon bulunmuyor. Oturum oluşturmak için salon gerekiyor."
      >
        {(roomOptions) => (
          <>
            <section className="panel filter-panel">
              {view === 'list' ? (
                <label className="field">
                  <span>Tarih filtresi</span>
                  <input type="date" value={date} min="0001-01-02" max="9999-12-31" onChange={(e) => setDate(e.target.value)} />
                </label>
              ) : view === 'month' ? (
                <div className="week-nav">
                  <button type="button" className="icon-button" aria-label="Önceki ay" onClick={() => setMonth(addDays(`${month}-01`, -1).slice(0, 7))}><Icon name="chevronLeft" /></button>
                  <strong className="month-title">{new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' }).format(new Date(`${month}-15T12:00:00`))}</strong>
                  <button type="button" className="icon-button" aria-label="Sonraki ay" onClick={() => setMonth(addDays(`${month}-28`, 7).slice(0, 7))}><Icon name="chevronRight" /></button>
                  <button type="button" className="button secondary" onClick={() => setMonth(studioDate().slice(0, 7))}>Bu ay</button>
                </div>
              ) : (
                <div className="week-nav">
                  <button type="button" className="icon-button" aria-label="Önceki hafta" onClick={() => setWeekStart(addDays(weekStart, -7))}><Icon name="chevronLeft" /></button>
                  <strong>{shortDateLabel(weekStart)} – {shortDateLabel(addDays(weekStart, 6))}</strong>
                  <button type="button" className="icon-button" aria-label="Sonraki hafta" onClick={() => setWeekStart(addDays(weekStart, 7))}><Icon name="chevronRight" /></button>
                  <button type="button" className="button secondary" onClick={() => setWeekStart(startOfWeek(studioDate()))}>Bu hafta</button>
                </div>
              )}
              <label className="field">
                <span>Salon filtresi</span>
                <select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                  <option value="">Tüm salonlar</option>
                  {roomOptions.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </label>
              {view === 'list' && <button className="button secondary" onClick={() => { setDate(''); setRoomId(''); }}>
                Filtreleri temizle
              </button>}
            </section>
            {editing &&
              (editing.id ? (
                <ExistingSession key={editing.id} id={editing.id} rooms={roomOptions} onSaved={onSaved} onCancel={() => setEditing(null)} />
              ) : (
                <SessionForm key="new" session={{ date: date || studioDate() }} rooms={roomOptions} onSaved={onSaved} onCancel={() => setEditing(null)} />
              ))}
          </>
        )}
      </Resource>
      {members && <SessionMembers key={members.id} session={members} onChanged={sessions.reload} onClose={() => setMembers(null)} />}
      {deleting && <ConfirmDialog
        title="Oturumu sil"
        message={<>
          <p><strong>{deleting.lesson}</strong> · {dateLabel(deleting.date)} {deleting.time} · {deleting.room}</p>
          <p className="muted">{deleting.bookedCount > 0 ? `Bu oturuma kayıtlı ${deleting.bookedCount} üyenin oturum kaydı da kaldırılacak. ` : ''}Üyeler, salon ve eğitmen silinmez.</p>
        </>}
        confirmLabel="Oturumu sil"
        onConfirm={() => deleteSession(deleting.id)}
        onClose={(done) => {
          if (done) {
            setNotice('Oturum silindi.');
            if (members?.id === deleting.id) setMembers(null);
            if (editing?.id === deleting.id) setEditing(null);
            sessions.reload();
          }
          setDeleting(null);
        }}
      />}
      <section className="panel">
        <div className="panel-heading">
          <h2>{view === 'week' ? 'Haftalık takvim' : view === 'month' ? 'Aylık takvim' : 'Planlanan dersler'}</h2>
          {view === 'week' && <p className="muted">Bir derse tıklayarak kayıtlı üyeleri yönetin.</p>}
          {view === 'month' && <p className="muted">Bir güne tıklayarak o günün derslerini açın.</p>}
        </div>
        <Resource
          resource={sessions}
          empty={view === 'week' ? 'Bu hafta planlanmış ders yok.' : view === 'month' ? 'Bu ay planlanmış ders yok.' : 'Seçilen filtrelere uygun ders bulunmuyor. Farklı bir tarih seçebilir veya filtreleri temizleyebilirsiniz.'}
        >
          {(data) => view === 'week' ? (
            <WeekCalendar weekStart={weekStart} sessions={data} onSelect={(session) => { setMembers(session); scrollTop(); }} />
          ) : view === 'month' ? (
            <MonthCalendar month={month} sessions={data} onSelectDay={(day) => { setDate(day); setView('list'); }} />
          ) : (
            <ScheduleTable
              sessions={data}
              showDate
              onMembers={(session) => { setMembers(session); setNotice(''); scrollTop(); }}
              onEdit={(session) => { setEditing(session); setNotice(''); scrollTop(); }}
              onDelete={(session) => { setDeleting(session); setNotice(''); }}
            />
          )}
        </Resource>
      </section>
    </>
  );
}
