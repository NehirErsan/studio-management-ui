// (EKLENDİ) Yönetici için üyenin Pilates Hafıza Haritası: hedef ekleme / tamamlama / silme ve eğitmen notu ekleme.
import { useCallback } from 'react';
import { addGoal, addNote, deleteGoal, deleteNote, getJourney, setGoalCompleted } from '../services/platform.service.js';
import { getTrainers } from '../services/trainer.service.js';
import useResource from '../hooks/useResource.js';
import { Resource } from '../components/Feedback.jsx';
import EditForm from '../components/EditForm.jsx';
import JourneyView from '../components/JourneyView.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import { validateIntRange } from '../utils/validation.js';

export default function AdminJourneyPage({ memberId }) {
  const load = useCallback((options) => getJourney(memberId, options), [memberId]);
  const journey = useResource(load);
  const trainers = useResource(getTrainers);
  const { toast } = useApp();
  const act = (work, message) => async () => {
    try { await work(); toast(message); journey.reload(); } catch (failure) { toast(failure.message, 'error'); }
  };
  return <>
    <a className="back-link" href={`#profile/${memberId}`}><Icon name="chevronLeft" size={16} /> Üye profili</a>
    <Resource resource={journey}>{(data) => <JourneyView
      journey={data}
      goalForm={<details className="inline-details"><summary><Icon name="plus" size={16} /> Hedef ekle</summary>
        <EditForm initial={{ title: '', targetLessons: '' }} label="Hedefi ekle" successText="Hedef eklendi."
          fields={[
            { name: 'title', label: 'Hedef', maxLength: 120, placeholder: 'ör. Plank süresini 60 saniyeye çıkar', validate: (v) => (v.trim().length >= 2 ? '' : 'Hedef en az 2 karakter olmalıdır.') },
            { name: 'targetLessons', label: 'Hedef ders sayısı (isteğe bağlı)', type: 'number', min: 1, max: 1000, step: 1, help: 'Doluysa bu sayıya ulaşınca otomatik tamamlanır', validate: (v) => validateIntRange(v, 1, 1000, 'Hedef ders sayısı', { optional: true }) },
          ]}
          onSave={async (values) => { await addGoal(memberId, values); toast('Hedef eklendi.'); journey.reload(); }} />
      </details>}
      goalActions={(goal) => <span className="row-actions">
        {!goal.targetLessons && <button className="text-button" onClick={act(() => setGoalCompleted(goal.id, !goal.completed), goal.completed ? 'Hedef yeniden açıldı.' : 'Hedef tamamlandı.')}>{goal.completed ? 'Geri al' : 'Tamamlandı'}</button>}
        <button className="text-button danger-text" onClick={act(() => deleteGoal(goal.id), 'Hedef silindi.')}>Sil</button>
      </span>}
      noteForm={<details className="inline-details"><summary><Icon name="plus" size={16} /> Not ekle</summary>
        <Resource resource={trainers} empty="Not eklemek için eğitmen gerekiyor.">{(list) => <EditForm initial={{ trainerId: '', note: '' }} label="Notu kaydet" successText="Not eklendi."
          fields={[
            { name: 'trainerId', label: 'Eğitmen', type: 'select', options: list },
            { name: 'note', label: 'Not', maxLength: 1000, placeholder: 'ör. Omurga mobilitesinde belirgin gelişme var.', validate: (v) => (v.trim().length >= 2 ? '' : 'Not en az 2 karakter olmalıdır.') },
          ]}
          onSave={async (values) => { await addNote(memberId, values); toast('Not eklendi.'); journey.reload(); }} />}</Resource>
      </details>}
      noteActions={(note) => <button className="text-button danger-text" onClick={act(() => deleteNote(note.id), 'Not silindi.')}>Sil</button>}
    />}</Resource>
  </>;
}
