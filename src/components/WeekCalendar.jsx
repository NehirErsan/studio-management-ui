// (EKLENDİ) Haftalık oturum takvimi: pazartesiden pazara 7 sütun. Veri isteği yapmaz; oturumları prop olarak alır.
import { addDays, shortDateLabel, studioDate } from '../api.js';

export default function WeekCalendar({ weekStart, sessions, onSelect }) {
  const today = studioDate();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  return <div className="week-scroll" role="region" aria-label="Haftalık takvim" tabIndex="0">
    <div className="week-grid">
      {days.map((day) => {
        const items = sessions.filter((session) => session.date === day);
        return <section key={day} className={`week-day ${day === today ? 'is-today' : ''}`} aria-label={shortDateLabel(day)}>
          <header>{shortDateLabel(day)}{day === today && <span className="today-dot">Bugün</span>}</header>
          {items.length === 0 && <p className="week-empty">Ders yok</p>}
          {items.map((session) => <button key={session.id} type="button" className={`week-session ${session.bookedCount >= session.capacity ? 'is-full' : ''}`} onClick={() => onSelect?.(session)}>
            <strong>{session.time} · {session.lesson}</strong>
            <span>{session.room} · {session.trainer}</span>
            <span>{session.bookedCount}/{session.capacity} kişi{session.bookedCount >= session.capacity ? ' · Dolu' : ''}</span>
          </button>)}
        </section>;
      })}
    </div>
  </div>;
}
