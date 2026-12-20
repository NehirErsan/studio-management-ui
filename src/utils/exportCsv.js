// (EKLENDİ) Rapor verisini Excel'in açabileceği CSV dosyası olarak indirir.
// Türkçe Excel ayraç olarak ";" bekler; BOM (\uFEFF) Türkçe karakterlerin doğru görünmesini sağlar.
// Not: Burada hesap yapılmaz; API'nin döndürdüğü toplamlar olduğu gibi yazılır.
const cell = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const amount = (value) => Number(value).toFixed(2).replace('.', ',');

export function financeReportToCsv(report) {
  const rows = [
    ['Studio Management – Tahsilat Raporu'],
    ['Referans tarihi', report.referenceDate],
    [],
    ['Özet', 'Başlangıç', 'Bitiş', 'Tutar (TRY)', 'Kayıt sayısı'],
    ['Haftalık tahsilat', report.week.start, report.week.end, amount(report.week.collected), report.week.collectedCount],
    ['Aylık tahsilat', report.month.start, report.month.end, amount(report.month.collected), report.month.collectedCount],
    [`Bekleyen aidat (${report.month.period})`, report.month.start, report.month.end, amount(report.month.pending), report.month.pendingCount],
    ['Toplam bekleyen (tüm dönemler)', '', '', amount(report.outstanding.amount), report.outstanding.count],
    [],
    ['Ay', 'Tahsilat (TRY)', 'Bekleyen (TRY)'],
    ...report.trend.map((m) => [m.period, amount(m.collected), amount(m.pending)]),
    [],
    ['Eğitmen', 'Bu ayki oturum', 'Saatlik ücret (TRY)', 'Tahmini ücret (TRY)'],
    ...report.trainerWorkload.map((t) => [t.trainer, t.sessionCount, amount(t.hourlyFee), amount(t.estimatedPayout)]),
  ];
  return '\uFEFF' + rows.map((row) => row.map(cell).join(';')).join('\r\n');
}

export function downloadText(fileName, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
