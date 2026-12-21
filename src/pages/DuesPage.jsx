// (EKLENDİ) Aidat takibi: tüm üyelerin aidatlarını dönem ve duruma göre listeler,
// yeni aidat ekler, ödendi / bekliyor durumunu değiştirir ve hatalı kaydı siler.
import { useCallback, useState } from 'react';
import { dateTimeLabel, money, periodLabel, studioDate } from '../api.js';
import { createDue, deleteDue, getDues, updateDueStatus } from '../services/due.service.js';
import { dueStatus, methodLabel } from './MemberProfilePage.jsx';
import { getMembers } from '../services/member.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm, { amountField } from '../components/EditForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Icon from '../components/Icon.jsx';
import { validatePeriod, validateRequired } from '../utils/validation.js';

// (DEĞİŞTİ) "Gecikti": ödenmemiş ve Stüdyo Ayarları'ndaki son ödeme günü geçmiş aidat (API hesaplar).
const statusOptions = [['', 'Tümü'], ['pending', 'Bekleyen'], ['overdue', 'Geciken'], ['paid', 'Ödenen']];
const methods = [['nakit', 'Nakit'], ['kart', 'Kart'], ['havale', 'Havale / EFT']];

function NewDueForm({ defaultPeriod, onSaved, onCancel }) {
  const members = useResource(getMembers);
  return <section className="panel form-panel">
    <h2>Yeni aidat kaydı</h2>
    <p className="muted">Aynı üyeye aynı dönem için ikinci kayıt açılamaz; mevcut kaydın durumunu listeden değiştirin.</p>
    <Resource resource={members} empty="Aidat eklemek için önce üye ekleyin.">{(items) =>
      <EditForm
        initial={{ memberId: '', period: defaultPeriod, amount: '', isPaid: false, paymentMethod: 'nakit' }}
        fields={[
          { name: 'memberId', label: 'Üye', type: 'select', required: true, options: items.map((m) => ({ id: m.id, name: `${m.name} · #${m.id}` })), validate: (v) => validateRequired(v, 'Üye') },
          { name: 'period', label: 'Dönem', type: 'month', required: true, validate: validatePeriod },
          amountField('amount', 'Tutar (₺)', { positive: true }),
          { name: 'isPaid', label: 'Ödendi olarak kaydet', type: 'checkbox' },
          { name: 'paymentMethod', label: 'Ödeme yöntemi (ödendiyse)', type: 'select', options: methods.map(([id, name]) => ({ id, name })) },
        ]}
        label="Aidatı ekle"
        onCancel={onCancel}
        onSave={async (values) => { const saved = await createDue(values); onSaved(saved); }}
      />}
    </Resource>
  </section>;
}

export default function DuesPage({ memberId }) {
  const [period, setPeriod] = useState(studioDate().slice(0, 7));
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [rowBusy, setRowBusy] = useState('');
  const [rowError, setRowError] = useState(null);
  const [notice, setNotice] = useState('');
  const [method, setMethod] = useState({});   // satır → seçilen ödeme yöntemi
  const loadDues = useCallback((options) => getDues({ period, status, memberId }, options), [period, status, memberId]);
  const dues = useResource(loadDues);

  // Durum değişikliği: PATCH isteği → başarılıysa liste API'den yeniden alınır.
  async function toggle(due) {
    const key = `${due.memberId}:${due.period}`;
    setRowBusy(key); setRowError(null); setNotice('');
    try {
      const chosen = method[key] || 'nakit';
      await updateDueStatus(due.memberId, due.period, !due.isPaid, due.isPaid ? undefined : chosen);
      setNotice(`${due.memberName} · ${periodLabel(due.period)} aidatı "${due.isPaid ? 'Bekliyor' : `Ödendi (${methodLabel[chosen]})`}" olarak işaretlendi.`);
      dues.reload();
    } catch (failure) { setRowError(failure); }
    finally { setRowBusy(''); }
  }

  return <>
    <PageHeading title="Aidat Takibi" description="Aidatları dönem ve ödeme durumuna göre takip edin. Tahsilat toplamları Raporlar ekranında API tarafından hesaplanır.">
      <button className="button secondary" onClick={dues.reload}><Icon name="refresh" size={17} /> Yenile</button>
      <a className="button secondary" href="#reports"><Icon name="chart" size={17} /> Raporlar</a>
      <button className="button primary" onClick={() => { setCreating(true); setNotice(''); }}><Icon name="plus" size={18} /> Yeni aidat</button>
    </PageHeading>
    {notice && <p className="success" role="status">{notice}</p>}
    {creating && <NewDueForm defaultPeriod={period || studioDate().slice(0, 7)} onCancel={() => setCreating(false)} onSaved={(saved) => {
      setCreating(false);
      setPeriod(saved.period);
      setNotice(`${saved.memberName} için ${periodLabel(saved.period)} aidatı eklendi (${saved.isPaid ? 'Ödendi' : saved.status === 'overdue' ? 'Gecikti' : 'Bekliyor'}).`);
      dues.reload();
    }} />}
    <section className="panel filter-panel">
      <label className="field"><span>Dönem</span>
        <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
      </label>
      <label className="field"><span>Durum</span>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>{statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      </label>
      <button className="button secondary" onClick={() => { setPeriod(''); setStatus(''); }}>Tüm dönemler</button>
      {memberId && <a className="button secondary" href="#dues">Üye filtresini kaldır (#{memberId})</a>}
    </section>
    <ErrorMessage error={rowError} />
    <section className="panel">
      <div className="panel-heading"><h2>{period ? `${periodLabel(period)} aidatları` : 'Tüm aidatlar'}</h2></div>
      <Resource resource={dues} empty="Seçilen filtrelere uygun aidat kaydı yok. “Yeni aidat” ile ekleyebilirsiniz.">{(data) =>
        <div className="table-scroll" role="region" aria-label="Aidat listesi" tabIndex="0"><table>
          <thead><tr><th>Üye</th><th>Dönem</th><th>Tutar</th><th>Durum</th><th>Ödeme</th><th><span className="sr-only">İşlemler</span></th></tr></thead>
          <tbody>{data.map((due) => {
            const key = `${due.memberId}:${due.period}`;
            return <tr key={key}>
              <td className="lesson-name"><a href={`#member-dues/${due.memberId}`}>{due.memberName}</a> <small>#{due.memberId}</small></td>
              <td>{periodLabel(due.period)}</td>
              <td>{money(due.amount)}</td>
              <td><span className={`badge ${(dueStatus[due.status] ?? dueStatus.pending)[1]}`}>{(dueStatus[due.status] ?? dueStatus.pending)[0]}</span>{!due.isPaid && due.dueDate && <small className="cell-sub">Son gün {due.dueDate.split('-').reverse().join('.')}</small>}</td>
              <td>{due.isPaid
                ? <span>{dateTimeLabel(due.paidAt)}<small className="cell-sub">{methodLabel[due.paymentMethod] ?? 'Yöntem belirtilmedi'}</small></span>
                : <select className="compact-select" aria-label="Ödeme yöntemi" value={method[key] || 'nakit'} onChange={(e) => setMethod({ ...method, [key]: e.target.value })}>{methods.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>}</td>
              <td><div className="row-actions">
                <button className="text-button" disabled={rowBusy === key} onClick={() => toggle(due)}>
                  {rowBusy === key ? 'Kaydediliyor…' : due.isPaid ? 'Bekliyor yap' : 'Ödendi işaretle'}
                </button>
                <button className="text-button danger-text" onClick={() => { setDeleting(due); setNotice(''); }} aria-label={`${due.memberName} ${due.period} aidatını sil`}>Sil</button>
              </div></td>
            </tr>;
          })}</tbody>
        </table></div>}
      </Resource>
    </section>
    {deleting && <ConfirmDialog
      title="Aidat kaydını sil"
      message={<p><strong>{deleting.memberName}</strong> · {periodLabel(deleting.period)} · {money(deleting.amount)} kaydı silinecek. Üye ve diğer dönemler etkilenmez.</p>}
      confirmLabel="Aidatı sil"
      onConfirm={() => deleteDue(deleting.memberId, deleting.period)}
      onClose={(done) => { if (done) { setNotice('Aidat kaydı silindi.'); dues.reload(); } setDeleting(null); }}
    />}
  </>;
}
