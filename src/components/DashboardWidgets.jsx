// (EKLENDİ) Üye panosu için grafik parçaları. Veri istemez; değerleri prop olarak alır.
import { shortDateLabel } from '../api.js';

// Haftalık etkinlik çizgi grafiği: yumuşak eğri, altında bordo geçişli alan, en yüksek haftada işaret.
export function ActivityChart({ weeks, unit = 'ders' }) {
  const width = 520, height = 210, padX = 30, padTop = 34, padBottom = 30;
  const max = Math.max(3, ...weeks.map((w) => w.count));
  const step = (width - padX * 2) / Math.max(1, weeks.length - 1);
  const points = weeks.map((w, i) => [padX + i * step, padTop + (1 - w.count / max) * (height - padTop - padBottom)]);
  const path = points.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = points[i - 1];
    const cx = (px + x) / 2;
    return `${d} C${cx},${py} ${cx},${y} ${x},${y}`;
  }, '');
  const area = `${path} L${points.at(-1)[0]},${height - padBottom} L${points[0][0]},${height - padBottom} Z`;
  const best = weeks.reduce((bi, w, i) => (w.count > weeks[bi].count ? i : bi), 0);
  const [bx, by] = points[best];
  return <svg className="activity-chart" viewBox={`0 0 ${width} ${height}`} role="img"
    aria-label={weeks.map((w) => `${shortDateLabel(w.weekStart)} haftası ${w.count} ${unit}`).join(', ')}>
    <defs>
      <linearGradient id="activity-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--primary-2)" stopOpacity=".42" /><stop offset="1" stopColor="var(--primary-2)" stopOpacity="0" /></linearGradient>
      <linearGradient id="activity-line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="var(--accent)" /><stop offset="1" stopColor="var(--primary-2)" /></linearGradient>
    </defs>
    {[0, .5, 1].map((t) => <line key={t} x1={padX} x2={width - padX} y1={padTop + t * (height - padTop - padBottom)} y2={padTop + t * (height - padTop - padBottom)} className="chart-grid" />)}
    <path d={area} fill="url(#activity-area)" />
    <path d={path} fill="none" stroke="url(#activity-line)" strokeWidth="3" strokeLinecap="round" />
    <line x1={bx} x2={bx} y1={by} y2={height - padBottom} className="chart-marker" />
    <circle cx={bx} cy={by} r="6.5" className="chart-dot" />
    <g transform={`translate(${Math.min(Math.max(bx, 46), width - 46)}, ${Math.max(by - 22, 14)})`}>
      <rect x="-40" y="-14" width="80" height="24" rx="12" className="chart-bubble" />
      <text textAnchor="middle" y="3" className="chart-bubble-text">{weeks[best].count} {unit}</text>
    </g>
    {weeks.map((w, i) => <text key={w.weekStart} x={points[i][0]} y={height - 8} textAnchor={i === 0 ? 'start' : i === weeks.length - 1 ? 'end' : 'middle'} dx={i === 0 ? -12 : i === weeks.length - 1 ? 12 : 0} className="chart-label">{i === weeks.length - 1 ? 'Bu hafta' : new Date(`${w.weekStart}T12:00:00`).getDate() + ' ' + new Intl.DateTimeFormat('tr-TR', { month: 'short' }).format(new Date(`${w.weekStart}T12:00:00`))}</text>)}
  </svg>;
}

// Yarım daire gösterge (üyelik süresi): kalan gün oranı bordo geçişli yayla gösterilir.
export function Gauge({ percent, value, label }) {
  const r = 70, c = Math.PI * r;
  return <div className="gauge" role="img" aria-label={`${label}: ${value}`}>
    <svg viewBox="0 0 180 104">
      <defs><linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="var(--accent-2)" /><stop offset="1" stopColor="var(--primary-2)" /></linearGradient></defs>
      <path d="M20 92 A70 70 0 0 1 160 92" className="gauge-track" />
      <path d="M20 92 A70 70 0 0 1 160 92" className="gauge-value" stroke="url(#gauge-grad)" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} />
    </svg>
    <div className="gauge-center"><strong>{value}</strong><small>{label}</small></div>
  </div>;
}
