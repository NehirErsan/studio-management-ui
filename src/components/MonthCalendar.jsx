// (EKLENDİ) Aylık takvim: pazartesiden başlayan 6 haftalık ızgara. Veri isteği yapmaz; oturumları prop olarak alır.
import { addDays, studioDate } from '../api.js';

export function monthGridStart(month) { // month: yyyy-MM
  const first = `${month}-01`;
  const day = new Date(`${first}T12:00:00Z`).getUTCDay();
  return addDays(first, -((day + 6) % 7));
}

export default function MonthCalendar({ month, sessions, onSelectDay }) {
  const start = monthGridStart(month);
  const today = studioDate();
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  return <div className="month-scroll" role="region" aria-label="Aylık takvim" tabIndex="0">
    <div className="month-grid">
      {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((d) => <span key={d} className="month-head">{d}</span>)}
      {days.map((day) => {
        const items = sessions.filter((s) => s.date === day);
        const booked = items.reduce((sum, s) => sum + s.bookedCount, 0);
        return <button key={day} type="button" className={`month-cell ${day.slice(0, 7) !== month ? 'is-outside' : ''} ${day === today ? 'is-today' : ''}`} onClick={() => onSelectDay(day)} aria-label={`${day}: ${items.length} ders`}>
          <span className="month-day">{Number(day.slice(8))}</span>
          {items.slice(0, 3).map((s) => <span key={s.id} className={`month-item ${s.bookedCount >= s.capacity ? 'is-full' : ''}`}>{s.time} {s.lesson}</span>)}
          {items.length > 3 && <span className="month-more">+{items.length - 3} ders</span>}
          {items.length > 0 && <span className="month-total">{booked} kişi</span>}
        </button>;
      })}
    </div>
  </div>;
}
