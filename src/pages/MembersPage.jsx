// Üye listesini, aramayı, üye ekleme / düzenleme ekranını ve üye silmeyi yönetir.
// (DEĞİŞTİ) Liste artık üyelik profiliyle gelir: durum (aktif / pasif / bitiyor / süresi doldu), üyelik bitişi,
// kalan ders hakkı. Formda iletişim, üyelik tarihleri, ders hakkı ve üyenin giriş şifresi de tanımlanır.
import { useCallback, useState } from 'react';
import { deleteMember } from '../services/member.service.js';
import { createMemberProfile, getProfile, getProfiles, setMemberActive, updateMemberProfile } from '../services/platform.service.js';
import useResource from '../hooks/useResource.js';
import { ErrorMessage, PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm, { nameField } from '../components/EditForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Icon from '../components/Icon.jsx';
import { initials, shortDateLabel } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { validateDateRange, validateEmail, validateIntRange, validatePassword, validatePhone } from '../utils/validation.js';

export const memberStatus = {
  aktif: ['Aktif', 'status-aktif'], pasif: ['Pasif', 'status-pasif'], bitiyor: ['Bitiyor', 'status-bitiyor'], 'suresi-doldu': ['Süresi doldu', 'status-suresi-doldu'],
};

export function memberFields(isNew) {
  return [
    nameField,
    { name: 'email', label: 'E-posta', type: 'email', autoComplete: 'off', help: 'Bildirim e-postaları için (isteğe bağlı)', validate: (v) => validateEmail(v) },
    { name: 'phone', label: 'Telefon', type: 'tel', autoComplete: 'off', help: 'İsteğe bağlı', validate: validatePhone },
    { name: 'membershipStart', label: 'Üyelik başlangıcı', type: 'date' },
    { name: 'membershipEnd', label: 'Üyelik bitişi', type: 'date', validate: (v, all) => validateDateRange(all.membershipStart, v) },
    { name: 'lessonCredits', label: 'Kalan ders hakkı', type: 'number', min: 0, max: 1000, step: 1, inputMode: 'numeric', help: 'Boş bırakılırsa sınırsız paket', validate: (v) => validateIntRange(v, 0, 1000, 'Ders hakkı', { optional: true }) },
    { name: 'password', label: isNew ? 'Giriş şifresi' : 'Yeni giriş şifresi', type: 'password', autoComplete: 'new-password',
      help: isNew ? 'Üye panele ad soyad + bu şifreyle girer (en az 6 karakter, harf ve rakam)' : 'Boş bırakılırsa şifre değişmez',
      validate: (v) => validatePassword(v, { min: 6, required: isNew, label: 'Giriş şifresi' }) },
    { name: 'isActive', label: 'Üyelik aktif', type: 'checkbox' },
  ];
}

function MemberEditor({ id, onSaved, onCancel }) {
  const loadMember = useCallback((options) => getProfile(id, options), [id]);
  const member = useResource(id ? loadMember : null);
  const form = (data) => (
    <EditForm
      initial={{
        name: data.name, email: data.email ?? '', phone: data.phone ?? '', membershipStart: data.membershipStart ?? '',
        membershipEnd: data.membershipEnd ?? '', lessonCredits: data.lessonCredits ?? '', password: '', isActive: data.isActive,
      }}
      fields={memberFields(!id)}
      label={id ? 'Üyeyi güncelle' : 'Üyeyi ekle'}
      onCancel={onCancel}
      onSave={async (values) => {
        // Üye numarası varsa mevcut kaydı güncelleriz, yoksa yeni üye ekleriz.
        const saved = await (id ? updateMemberProfile(id, values) : createMemberProfile(values));
        onSaved(saved);
      }}
    />
  );
  return (
    <section className="panel form-panel">
      <h2>{id ? 'Üye bilgilerini düzenle' : 'Yeni üye'}</h2>
      <p className="muted">{id ? 'Değişiklikler kaydedildiği anda üyenin paneline yansır.' : 'Üye, panelinde yalnızca kendi bilgilerini görür.'}</p>
      {id ? <Resource resource={member}>{(data) => form(data.profile)}</Resource> : form({ name: '', isActive: true, membershipStart: new Date().toISOString().slice(0, 10) })}
    </section>
  );
}

export default function MembersPage({ startCreating = false }) {
  const members = useResource(getProfiles);
  const { toast } = useApp();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState(startCreating ? {} : null);
  // (EKLENDİ) Silinmek üzere seçilen üye. Ad değil, satırdaki member nesnesi (id dahil) saklanır.
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');

  async function toggleActive(member) {
    setBusyId(member.id); setError(null);
    try {
      await setMemberActive(member.id, !member.isActive);
      toast(`${member.name} ${member.isActive ? 'pasif' : 'aktif'} yapıldı.`);
      members.reload();
    } catch (failure) { setError(failure); }
    finally { setBusyId(null); }
  }

  return (
    <>
      <PageHeading title="Üyeler" description="Üyelerinizi arayın, profil kartlarını açın; üyelik süresi, ders hakkı ve durumlarını yönetin.">
        <button className="button secondary" onClick={members.reload}><Icon name="refresh" size={17} /> Yenile</button>
        <button className="button primary" onClick={() => { setEditing({}); setNotice(''); }}><Icon name="plus" size={18} /> Yeni üye</button>
      </PageHeading>
      {notice && <p className="success" role="status">{notice}</p>}
      {editing && (
        <MemberEditor
          key={editing.id || 'new'}
          id={editing.id}
          onCancel={() => setEditing(null)}
          onSaved={(member) => {
            setEditing(null);
            setQuery('');
            setNotice(`${member.name} kaydedildi.`);
            toast(`${member.name} kaydedildi.`);
            // Kayıt başarılı olunca listeyi API'den yeniden alırız.
            members.reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Üyeyi sil"
          message={<>
            <p><strong>{deleting.name}</strong> (Üye no <strong>#{deleting.id}</strong>) silinecek.</p>
            <p className="muted">Üyenin ders kayıtları, rezervasyonları, aidatları, bildirimleri ve hafıza haritası da kaldırılır. Aynı adlı diğer üyeler etkilenmez. Bu işlem geri alınamaz.</p>
          </>}
          confirmLabel="Üyeyi sil"
          // 1) DELETE isteği gider → 2) başarılıysa (204) pencere kapanır → 3) liste API'den yeniden alınır.
          onConfirm={() => deleteMember(deleting.id)}
          onClose={(done) => {
            if (done) {
              setNotice(`${deleting.name} (#${deleting.id}) silindi.`);
              if (editing?.id === deleting.id) setEditing(null);
              members.reload();
            }
            setDeleting(null);
          }}
        />
      )}
      <ErrorMessage error={error} />
      <section className="panel">
        <div className="panel-heading wrap">
          <h2>Üye listesi</h2>
          <div className="heading-filters">
            <label className="field search-field">
              <span>Üye ara</span>
              <input type="search" placeholder="Ad, e-posta veya üye no…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <label className="field">
              <span>Durum</span>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">Tümü</option>
                {Object.entries(memberStatus).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          </div>
        </div>
        <Resource resource={members} empty="Henüz üye bulunmuyor. Yeni üye butonuyla ilk kaydı oluşturabilirsiniz.">
          {(data) => {
            const term = query.trim().replace(/^#/, '').toLocaleLowerCase('tr-TR');
            const filtered = data.filter((member) =>
              (!statusFilter || member.status === statusFilter)
              && (member.name.toLocaleLowerCase('tr-TR').includes(term) || (member.email ?? '').includes(term) || String(member.id) === term));
            return filtered.length ? (
              <div className="table-scroll" role="region" aria-label="Üye listesi" tabIndex="0">
                <table>
                  <thead><tr><th>Üye</th><th>Durum</th><th>Üyelik bitişi</th><th>Ders hakkı</th><th>İşlemler</th></tr></thead>
                  <tbody>
                    {filtered.map((member) => {
                      const [label, tone] = memberStatus[member.status] ?? memberStatus.aktif;
                      return <tr key={member.id}>
                        <td><a className="member-cell" href={`#profile/${member.id}`}>
                          <span className="user-avatar">{initials(member.name)}</span>
                          <span><strong className="lesson-name">{member.name}</strong><small>#{member.id}{member.email ? ` · ${member.email}` : ''}</small></span>
                        </a></td>
                        <td><span className={`badge ${tone}`}>{label}</span>{!member.hasPassword && <small className="hint-pill" title="Üye panele giremez">şifre yok</small>}</td>
                        <td>{member.membershipEnd ? shortDateLabel(member.membershipEnd) : '—'}</td>
                        <td>{member.lessonCredits ?? 'Sınırsız'}</td>
                        <td>
                          <div className="row-actions">
                            <a className="text-button" href={`#profile/${member.id}`}>Profil</a>
                            <button className="text-button" onClick={() => { setEditing(member); setNotice(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label={`${member.name} bilgilerini düzenle`}>Düzenle</button>
                            <button className="text-button" disabled={busyId === member.id} onClick={() => toggleActive(member)}>{member.isActive ? 'Pasif yap' : 'Aktif yap'}</button>
                            <button className="text-button danger-text" onClick={() => { setDeleting(member); setNotice(''); }} aria-label={`${member.name} (#${member.id}) üyesini sil`}>Sil</button>
                          </div>
                        </td>
                      </tr>;
                    })}
                  </tbody>
                </table>
              </div>
            ) : <div className="feedback empty" role="status">Aramanızla eşleşen üye bulunamadı.</div>;
          }}
        </Resource>
      </section>
    </>
  );
}
