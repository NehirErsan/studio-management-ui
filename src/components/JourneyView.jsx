// (EKLENDİ) Pilates Hafıza Haritası görünümü. Veri istemez; yolculuk verisini prop olarak alır.
// Üye panelinde ve yönetici ekranında aynı bileşen kullanılır; yönetici için hedef/not düğmeleri prop ile gelir.
import Icon from './Icon.jsx';
import { dateLabel, monthLabel, shortDateLabel, timeAgo } from '../api.js';

const badgeIcons = { 'ilk-ders': 'sparkle', '10-ders': 'flame', '25-ders': 'award', '50-ders': 'trophy', duzenli: 'calendar', hedef: 'target' };

function Ring({ value, target, percent }) {
  const radius = 64, circumference = 2 * Math.PI * radius;
  return <div className="journey-ring" role="img" aria-label={`${value} ders, bir sonraki hedef ${target} ders`}>
    <svg viewBox="0 0 160 160">
      <defs>
        <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--accent-2)" /><stop offset="1" stopColor="var(--primary-2)" /></linearGradient>
      </defs>
      <circle cx="80" cy="80" r={radius} className="ring-track" />
      <circle cx="80" cy="80" r={radius} className="ring-value" stroke="url(#ring-gradient)"
        strokeDasharray={circumference} strokeDashoffset={circumference * (1 - percent / 100)} />
    </svg>
    <div className="ring-center"><strong>{value}</strong><small>/ {target} ders</small></div>
  </div>;
}

export default function JourneyView({ journey, goalActions, noteActions, goalForm, noteForm, isMember = false }) {
  const max = Math.max(1, ...journey.monthly.map((m) => m.count));
  const earned = journey.badges.filter((b) => b.earned).length;
  return <div className="journey">
    <section className="journey-hero">
      <div className="journey-glow" aria-hidden="true" />
      <div className="journey-copy">
        <p className="studio-kicker"><span />{isMember ? 'PİLATES YOLCULUĞUM' : `${journey.memberName.toLocaleUpperCase('tr-TR')} · PİLATES YOLCULUĞU`}</p>
        <h1>{journey.highlights[0]}</h1>
        <p className="journey-lines">{journey.highlights.slice(1).map((line) => <span key={line}>{line}</span>)}</p>
        <div className="journey-facts">
          <span><Icon name="calendar" size={16} />Başlangıç: <strong>{dateLabel(journey.journeyStart)}</strong></span>
          <span><Icon name="award" size={16} />Rozet: <strong>{earned} / {journey.badges.length}</strong></span>
          <span><Icon name="target" size={16} />Tamamlanan hedef: <strong>{journey.completedGoals} / {journey.goals.length}</strong></span>
          <span><Icon name="clock" size={16} />Yaklaşan: <strong>{journey.upcomingCount} ders</strong></span>
        </div>
      </div>
      <Ring value={journey.totalAttended} target={journey.nextMilestone.target} percent={journey.nextMilestone.percent} />
    </section>

    <section className="panel journey-panel milestone-panel">
      <div className="first-lesson">
        <span className="eyebrow">İLK DERSİM</span>
        {journey.firstLesson ? <>
          <span className="date-chip big"><strong>{new Date(`${journey.firstLesson.date}T12:00:00`).getDate()}</strong><small>{new Intl.DateTimeFormat('tr-TR', { month: 'short', year: 'numeric' }).format(new Date(`${journey.firstLesson.date}T12:00:00`))}</small></span>
          <div><strong>{journey.firstLesson.lesson}</strong><small>{dateLabel(journey.firstLesson.date)} · {journey.firstLesson.time}</small><small>{journey.firstLesson.trainer} · {journey.firstLesson.room}</small></div>
        </> : <p className="muted">İlk dersin tamamlandığında burada görünecek.</p>}
      </div>
      <div className="milestone-track-wrap">
        <span className="eyebrow">ULAŞILAN KİLOMETRE TAŞLARI</span>
        <ol className="milestone-track">
          {[...journey.milestones, { lessons: journey.nextMilestone.target, reachedAt: null }].map((m) => <li key={m.lessons} className={m.reachedAt ? 'reached' : 'next'}>
            <span className="milestone-dot">{m.reachedAt ? <Icon name="check" size={14} /> : <Icon name="target" size={14} />}</span>
            <strong>{m.lessons} ders</strong>
            <small>{m.reachedAt ? shortDateLabel(m.reachedAt) : `${journey.nextMilestone.remaining} ders kaldı`}</small>
          </li>)}
        </ol>
      </div>
    </section>

    <div className="journey-grid">
      <section className="panel journey-panel">
        <div className="panel-heading"><div><span className="eyebrow">SON 6 AY</span><h2>Aylık devamlılık</h2></div></div>
        <div className="attendance-chart" role="img" aria-label={journey.monthly.map((m) => `${monthLabel(m.period)} ${m.count} ders`).join(', ')}>
          {journey.monthly.map((m) => <div key={m.period} className="attendance-col">
            <span className="attendance-value">{m.count}</span>
            <span className="bar collected" style={{ height: `${Math.max(4, (m.count / max) * 150)}px` }} />
            <span className="trend-label">{monthLabel(m.period)}</span>
          </div>)}
        </div>
      </section>

      <section className="panel journey-panel">
        <div className="panel-heading"><div><span className="eyebrow">BAŞARILAR</span><h2>Rozetler</h2></div><span className="count-pill">{earned}</span></div>
        <div className="badge-grid">
          {journey.badges.map((badge) => <div key={badge.key} className={`medal ${badge.earned ? 'earned' : 'locked'}`} title={badge.description}>
            <span className="medal-orb"><Icon name={badge.earned ? badgeIcons[badge.key] || 'award' : 'lock'} size={24} /></span>
            <strong>{badge.title}</strong>
            <small>{badge.earned ? shortDateLabel(badge.earnedAt) : badge.description}</small>
          </div>)}
        </div>
      </section>

      <section className="panel journey-panel">
        <div className="panel-heading"><div><span className="eyebrow">KİŞİSEL HEDEFLER</span><h2>Hedeflerim</h2></div></div>
        {goalForm}
        {journey.goals.length === 0 ? <p className="insight-empty">{isMember ? 'Eğitmeniniz sizin için hedef belirlediğinde burada görünecek.' : 'Henüz hedef yok. İlk hedefi ekleyin.'}</p>
          : <ul className="goal-list">{journey.goals.map((goal) => <li key={goal.id} className={goal.completed ? 'done' : ''}>
            <span className="goal-check">{goal.completed ? <Icon name="check" size={16} /> : <Icon name="target" size={16} />}</span>
            <span className="goal-body">
              <strong>{goal.title}</strong>
              {goal.targetLessons ? <>
                <span className="goal-progress"><span style={{ width: `${Math.min(100, Math.round((goal.progress / goal.targetLessons) * 100))}%` }} /></span>
                <small>{goal.progress} / {goal.targetLessons} ders{goal.completed && goal.completedAt ? ` · ${shortDateLabel(goal.completedAt)} tamamlandı` : ''}</small>
              </> : <small>{goal.completed ? `Tamamlandı · ${shortDateLabel(goal.completedAt)}` : 'Devam ediyor'}</small>}
            </span>
            {goalActions?.(goal)}
          </li>)}</ul>}
        <div className="next-goal"><Icon name="sparkle" size={18} /><span>Bir sonraki kilometre taşı: <strong>{journey.nextMilestone.target} ders</strong> · {journey.nextMilestone.remaining} ders kaldı</span></div>
      </section>

      <section className="panel journey-panel">
        <div className="panel-heading"><div><span className="eyebrow">EĞİTMEN NOTLARI</span><h2>{isMember ? 'Eğitmenimden notlar' : 'Eğitmen notları'}</h2></div></div>
        {noteForm}
        {journey.notes.length === 0 ? <p className="insight-empty">{isMember ? 'Henüz not yok. Eğitmeniniz gelişiminizle ilgili not bıraktığında burada görünecek.' : 'Henüz not yok.'}</p>
          : <ol className="note-timeline">{journey.notes.map((note) => <li key={note.id}>
            <span className="note-dot" />
            <div><p>{note.note}</p><small>{note.trainer ? `${note.trainer} · ` : ''}{timeAgo(note.createdAt)}</small></div>
            {noteActions?.(note)}
          </li>)}</ol>}
      </section>
    </div>
  </div>;
}
