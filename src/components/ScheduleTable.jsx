// Oturum listesini tablonun satırlarına dönüştürür; kendi başına API isteği göndermez.
// (DEĞİŞTİ) Doluluk sütunu, "Üyeler" ve "Sil" işlemleri eklendi; işlemler sayfadan prop olarak gelir.
import { dateLabel } from '../api.js';

export default function ScheduleTable({ sessions, showDate = false, onEdit, onMembers, onDelete }) {
  const hasActions = onEdit || onMembers || onDelete;
  const hasCapacity = sessions.some((session) => session.capacity !== undefined);
  return <div className="table-scroll" role="region" aria-label="Ders programı tablosu" tabIndex="0"><table><thead><tr>{showDate && <th>Tarih</th>}<th>Saat</th><th>Ders</th><th>Salon</th><th>Eğitmen</th>{hasCapacity && <th>Doluluk</th>}{hasActions && <th><span className="sr-only">İşlem</span></th>}</tr></thead><tbody>{sessions.map((session) => {
    const full = session.capacity !== undefined && session.bookedCount >= session.capacity;
    return <tr key={session.id}>{showDate && <td className="nowrap">{dateLabel(session.date)}</td>}<td><span className="time-pill">{session.time}</span></td><td className="lesson-name">{session.lesson}</td><td>{session.room}</td><td><span className="trainer-cell"><span className="initial">{session.trainer.slice(0, 1)}</span>{session.trainer}</span></td>
      {hasCapacity && <td><span className={`badge ${full ? 'unpaid' : 'paid'}`}>{session.bookedCount} / {session.capacity}{full ? ' · Dolu' : ''}</span></td>}
      {hasActions && <td><div className="row-actions">
        {onMembers && <button className="text-button" aria-label={`${session.lesson}, ${session.time} oturumunun üyeleri`} onClick={() => onMembers(session)}>Üyeler</button>}
        {onEdit && <button className="text-button" aria-label={`${session.lesson}, ${session.time} oturumunu düzenle`} onClick={() => onEdit(session)}>Düzenle</button>}
        {onDelete && <button className="text-button danger-text" aria-label={`${session.lesson}, ${session.time} oturumunu sil`} onClick={() => onDelete(session)}>Sil</button>}
      </div></td>}
    </tr>;
  })}</tbody></table></div>;
}
