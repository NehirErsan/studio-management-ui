// (EKLENDİ) Raporlar: haftalık / aylık tahsilat ile bekleyen aidatlar AYRI gösterilir.
// Bütün toplamlar API'de veritabanı sorgusuyla hesaplanır (GET getFinanceReport); bu sayfa yalnızca gösterir.
import { useCallback, useState } from 'react';
import { dateLabel, money, periodLabel, studioDate } from '../api.js';
import { getFinanceReport } from '../services/report.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import { downloadText, financeReportToCsv } from '../utils/exportCsv.js';

function ReportCard({ label, value, caption, tone }) {
  return <article className={`report-card ${tone}`}>
    <span className="stat-label">{label}</span>
    <strong className="report-value">{money(value)}</strong>
    <span className="stat-caption">{caption}</span>
  </article>;
}

// Basit çubuk grafik: her ay için tahsilat ve bekleyen çubuğu. Ölçek, en büyük değere göre.
function TrendChart({ trend }) {
  const max = Math.max(1, ...trend.flatMap((m) => [m.collected, m.pending]));
  return <div className="trend-chart" role="img" aria-label="Son altı ayın tahsilat ve bekleyen aidat grafiği">
    {trend.map((m) => <div key={m.period} className="trend-month">
      <div className="trend-bars">
        <span className="bar collected" style={{ height: `${(m.collected / max) * 100}%` }} title={`Tahsilat ${money(m.collected)}`} />
        <span className="bar pending" style={{ height: `${(m.pending / max) * 100}%` }} title={`Bekleyen ${money(m.pending)}`} />
      </div>
      <span className="trend-label">{periodLabel(m.period).replace(/ \d{4}$/, '')}</span>
    </div>)}
  </div>;
}

export default function ReportsPage() {
  const [date, setDate] = useState(studioDate());
  const loadReport = useCallback((options) => getFinanceReport(date, options), [date]);
  const report = useResource(loadReport);

  return <>
    <PageHeading title="Raporlar" description="Tahsil edilen aidatlar ile bekleyen aidatlar ayrı hesaplanır. Tahsilat, ödemenin alındığı tarihe göre haftaya ve aya yazılır.">
      <button className="button secondary" onClick={report.reload}><Icon name="refresh" size={17} /> Yenile</button>
      <button className="button secondary" disabled={!report.data} onClick={() => downloadText(`tahsilat-raporu-${date}.csv`, financeReportToCsv(report.data))}>
        <Icon name="download" size={17} /> Excel’e aktar (CSV)
      </button>
      <button className="button secondary" disabled={!report.data} onClick={() => window.print()}><Icon name="print" size={17} /> Yazdır / PDF</button>
    </PageHeading>
    <section className="panel filter-panel no-print">
      <label className="field"><span>Referans tarihi</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value || studioDate())} />
      </label>
      <p className="muted">Seçilen tarihin haftası (pazartesi–pazar) ve ayı raporlanır.</p>
    </section>
    <Resource resource={report}>{(data) => <>
      <div className="report-grid">
        <ReportCard tone="green" label="Bu hafta tahsilat" value={data.week.collected}
          caption={`${dateLabel(data.week.start)} – ${dateLabel(data.week.end)} · ${data.week.collectedCount} ödeme`} />
        <ReportCard tone="green" label="Bu ay tahsilat" value={data.month.collected}
          caption={`${periodLabel(data.month.period)} · ${data.month.collectedCount} ödeme`} />
        <ReportCard tone="amber" label="Bu ay bekleyen" value={data.month.pending}
          caption={`${periodLabel(data.month.period)} dönemi · ${data.month.pendingCount} aidat`} />
        <ReportCard tone="amber" label="Toplam bekleyen" value={data.outstanding.amount}
          caption={`Tüm dönemler · ${data.outstanding.count} aidat`} />
      </div>
      <div className="report-columns">
        <section className="panel">
          <div className="panel-heading"><div><span className="eyebrow">SON 6 AY</span><h2>Tahsilat / bekleyen</h2></div>
            <div className="legend"><span><i className="dot collected" />Tahsilat</span><span><i className="dot pending" />Bekleyen</span></div></div>
          <TrendChart trend={data.trend} />
          <div className="table-scroll"><table><thead><tr><th>Ay</th><th>Tahsilat</th><th>Bekleyen</th></tr></thead>
            <tbody>{data.trend.map((m) => <tr key={m.period}><td>{periodLabel(m.period)}</td><td>{money(m.collected)}</td><td>{money(m.pending)}</td></tr>)}</tbody></table></div>
        </section>
        <section className="panel">
          <div className="panel-heading"><div><span className="eyebrow">{periodLabel(data.month.period).toLocaleUpperCase('tr-TR')}</span><h2>Eğitmen ders yükü</h2></div></div>
          {data.trainerWorkload.length === 0 ? <div className="feedback empty">Kayıtlı eğitmen yok.</div> :
            <div className="table-scroll"><table><thead><tr><th>Eğitmen</th><th>Oturum</th><th>Saatlik</th><th>Tahmini ücret</th></tr></thead>
              <tbody>{data.trainerWorkload.map((t) => <tr key={t.trainerId}><td className="lesson-name">{t.trainer}</td><td>{t.sessionCount}</td><td>{money(t.hourlyFee)}</td><td>{money(t.estimatedPayout)}</td></tr>)}</tbody></table></div>}
          <div className="panel-footnote">Tahmini ücret = bu ayki oturum sayısı × saatlik ücret (her oturum 1 saat kabul edilir).</div>
        </section>
      </div>
    </>}</Resource>
  </>;
}
