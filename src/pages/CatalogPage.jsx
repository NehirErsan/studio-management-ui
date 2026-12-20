// Salon, eğitmen ve ders türlerini ortak bir liste yapısıyla gösterir.
// (DEĞİŞTİ) Üç ekranda da ekleme, düzenleme ve silme var. Hangi servis fonksiyonunun çağrılacağı
// aşağıdaki "catalogs" tablosunda tanımlı; sayfa kodu üç tür için aynıdır.
import { useState } from 'react';
import { money } from '../api.js';
import {
  createLessonType, createRoom, deleteLessonType, deleteRoom, getLessonTypes, getRooms,
  moveRoomSessions, updateLessonType, updateRoom,
} from '../services/catalog.service.js';
import { createTrainer, deleteTrainer, getTrainers, updateTrainer } from '../services/trainer.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm, { amountField } from '../components/EditForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Icon from '../components/Icon.jsx';
import { validateName } from '../utils/validation.js';

const nameFieldFor = (label) => ({ name: 'name', label, required: true, maxLength: 100, autoComplete: 'off', validate: (v) => validateName(v, label) });

// Sayfa türüne göre başlık, form alanları ve çağrılacak servisler seçilir.
const catalogs = {
  rooms: {
    title: 'Salonlar', singular: 'Salon', icon: 'rooms',
    description: 'Stüdyonuzdaki ders alanları. Oturumu olan salon silinemez; önce oturumlar taşınır.',
    load: getRooms,
    fields: [nameFieldFor('Salon adı')],
    blank: { name: '' },
    create: (values) => createRoom(values.name),
    update: (id, values) => updateRoom(id, values.name),
    remove: deleteRoom,
  },
  trainers: {
    title: 'Eğitmenler', singular: 'Eğitmen', icon: 'trainers',
    description: 'Eğitmen kadrosu ve saatlik ücret bilgileri. Programda dersi olan eğitmen silinemez.',
    load: getTrainers,
    fields: [nameFieldFor('Eğitmen adı'), amountField('hourlyFee', 'Saatlik ücret (₺)')],
    blank: { name: '', hourlyFee: '' },
    create: (values) => createTrainer(values),
    update: (id, values) => updateTrainer(id, values),
    remove: deleteTrainer,
  },
  lessons: {
    title: 'Ders Türleri', singular: 'Ders türü', icon: 'lessons',
    description: 'Program ve üye kayıtlarında kullanılan dersler. Kullanımda olan ders türü silinemez.',
    load: getLessonTypes,
    fields: [nameFieldFor('Ders türü adı')],
    blank: { name: '' },
    create: (values) => createLessonType(values.name),
    update: (id, values) => updateLessonType(id, values.name),
    remove: deleteLessonType,
  },
};

// (EKLENDİ) Salon silme 409 ile reddedilirse, aynı pencerede oturumları başka salona taşıma seçeneği sunulur.
function MoveRoomSessions({ room, rooms, onDone }) {
  const others = rooms.filter((item) => item.id !== room.id);
  const [target, setTarget] = useState(others[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  if (!others.length) return <p className="muted">Taşınabilecek başka salon yok. Önce yeni bir salon ekleyin veya oturumları silin.</p>;
  return <div className="move-box">
    <label className="field"><span>Oturumları şu salona taşı</span>
      <select value={target} onChange={(e) => setTarget(e.target.value)}>{others.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
    </label>
    <button type="button" className="button secondary" disabled={busy} onClick={async () => {
      setBusy(true); setFailure('');
      try {
        await moveRoomSessions(room.id, target);
        await deleteRoom(room.id);
        onDone();
      } catch (error) { setFailure(error.message); setBusy(false); }
    }}>{busy ? 'Taşınıyor…' : 'Oturumları taşı ve salonu sil'}</button>
    {failure && <p className="field-error">{failure}</p>}
  </div>;
}

export default function CatalogPage({ kind }) {
  const config = catalogs[kind];
  const items = useResource(config.load);
  const [editing, setEditing] = useState(null);   // {} = yeni kayıt, {id,...} = düzenleme
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState('');

  return (
    <>
      <PageHeading title={config.title} description={config.description}>
        <button className="button secondary" onClick={items.reload}>
          <Icon name="refresh" size={17} />
          Yenile
        </button>
        <button className="button primary" onClick={() => { setEditing({}); setNotice(''); }}>
          <Icon name="plus" size={18} />
          Yeni {config.singular.toLocaleLowerCase('tr-TR')}
        </button>
      </PageHeading>
      {notice && <p className="success" role="status">{notice}</p>}
      {editing && (
        <section className="panel form-panel">
          <h2>{editing.id ? `${config.singular} düzenle` : `Yeni ${config.singular.toLocaleLowerCase('tr-TR')}`}</h2>
          <EditForm
            key={editing.id || 'new'}
            initial={editing.id ? { ...config.blank, ...editing } : config.blank}
            fields={config.fields}
            label={editing.id ? 'Güncelle' : 'Ekle'}
            onCancel={() => setEditing(null)}
            onSave={async (values) => {
              const saved = await (editing.id ? config.update(editing.id, values) : config.create(values));
              setEditing(null);
              setNotice(`${saved.name} kaydedildi.`);
              items.reload();
            }}
          />
        </section>
      )}
      {deleting && (
        <ConfirmDialog
          title={`${config.singular} sil`}
          message={<p><strong>{deleting.name}</strong> silinecek. Bağlı kayıt varsa sistem silmeye izin vermez ve nedenini gösterir.</p>}
          onConfirm={() => config.remove(deleting.id)}
          onClose={(done) => {
            if (done) { setNotice(`${deleting.name} silindi.`); items.reload(); }
            setDeleting(null);
          }}
        >
          {(error, close) => kind === 'rooms' && error.status === 409 && (
            <MoveRoomSessions room={deleting} rooms={items.data || []} onDone={close} />
          )}
        </ConfirmDialog>
      )}
      <Resource resource={items} empty={`Henüz kayıt yok. "Yeni ${config.singular.toLocaleLowerCase('tr-TR')}" ile ekleyebilirsiniz.`}>
        {(data) => (
          <div className="catalog-grid">
            {data.map((item) => (
              <article key={item.id} className="catalog-card">
                <span className="catalog-icon">
                  <Icon name={config.icon} size={25} />
                </span>
                <h2>{item.name}</h2>
                {kind === 'trainers' && <p className="catalog-meta">{money(item.hourlyFee)} <small>/ saat</small></p>}
                <p className="catalog-meta"><small>Kayıt no #{item.id}</small></p>
                <div className="card-actions">
                  <button className="button secondary" onClick={() => { setEditing(item); setNotice(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    aria-label={`${item.name} düzenle`}>
                    <Icon name="edit" size={16} /> Düzenle
                  </button>
                  <button className="button secondary danger-outline" onClick={() => { setDeleting(item); setNotice(''); }} aria-label={`${item.name} sil`}>
                    <Icon name="trash" size={16} /> Sil
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Resource>
    </>
  );
}
