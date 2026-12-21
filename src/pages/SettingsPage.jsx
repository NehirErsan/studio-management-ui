// (EKLENDİ) Stüdyo Ayarları: iletişim bilgileri ve kuralların eşikleri. Değerler API'de de doğrulanır.
import { getSettings, updateSettings } from '../services/platform.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm from '../components/EditForm.jsx';
import { useApp } from '../context/AppContext.jsx';
import { validateEmail, validateIntRange, validateName, validatePhone } from '../utils/validation.js';

export default function SettingsPage() {
  const settings = useResource(getSettings);
  const { toast } = useApp();
  return <>
    <PageHeading title="Stüdyo Ayarları" description="Stüdyo bilgileri ve hatırlatma, radar, iptal ve son ödeme kuralları." />
    <Resource resource={settings}>{(data) => <section className="panel form-panel">
      <EditForm initial={data} label="Ayarları kaydet" successText="Ayarlar kaydedildi."
        fields={[
          { name: 'studioName', label: 'Stüdyo adı', validate: (v) => validateName(v, 'Stüdyo adı') },
          { name: 'phone', label: 'Telefon', type: 'tel', validate: validatePhone },
          { name: 'email', label: 'E-posta', type: 'email', validate: (v) => validateEmail(v) },
          { name: 'address', label: 'Adres', maxLength: 200 },
          { name: 'dueDay', label: 'Aidat son ödeme günü', type: 'number', min: 1, max: 28, help: 'Her ayın bu gününden sonra ödenmemiş aidat "Gecikti" olur', validate: (v) => validateIntRange(v, 1, 28, 'Son ödeme günü') },
          { name: 'reminderDays', label: 'Üyelik bitişi hatırlatması (gün)', type: 'number', min: 1, max: 60, help: 'Bitişe bu kadar gün kala hatırlatma gider', validate: (v) => validateIntRange(v, 1, 60, 'Hatırlatma süresi') },
          { name: 'inactiveDays', label: 'Devamsızlık eşiği (gün)', type: 'number', min: 3, max: 180, help: 'Radar: bu süredir derse gelmeyen üyeler', validate: (v) => validateIntRange(v, 3, 180, 'Devamsızlık eşiği') },
          { name: 'cancelThreshold', label: 'Sık iptal eşiği', type: 'number', min: 1, max: 30, help: 'Radar: son 30 günde bu kadar ve üzeri iptal', validate: (v) => validateIntRange(v, 1, 30, 'İptal eşiği') },
          { name: 'cancelWindowHours', label: 'Çevrim içi iptal süresi (saat)', type: 'number', min: 0, max: 72, help: 'Ders saatine bundan az kala üye panelden iptal edemez', validate: (v) => validateIntRange(v, 0, 72, 'İptal süresi') },
        ]}
        onSave={async (values) => { await updateSettings(values); toast('Ayarlar kaydedildi.'); settings.reload(); }} />
    </section>}</Resource>
  </>;
}
