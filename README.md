# Studio Management UI — Pilates stüdyosu yönetim paneli (React + Vite)

**Ders:** İnternet Programcılığı I & Yazılım Mimarisi · İzmir Tınaztepe Üniversitesi  
**Konu:** Pilates stüdyosu için yönetim paneli: üyeler, salonlar, eğitmenler, ders türleri, ders programı (liste + haftalık takvim), üye–oturum kayıtları, aidat takibi ve tahsilat raporları.  
**Bağlantı:** Arayüz yalnızca yerelde çalışan **Studio Management API**'ye (`http://localhost:5050`) bağlanır. Supabase'e doğrudan bağlantı yoktur; veri API üzerinden okunur ve değiştirilir.

---

## 1. Çalıştırma

1. Önce API'yi başlatın (API deposundaki README): `dotnet run --launch-profile http` → Swagger: http://localhost:5050/swagger
2. Bu klasörde (Node.js 22.12+):
   ```sh
   npm ci
   npm run dev
   ```
3. Paneli açın: http://localhost:5173
4. API başka adresteyse `.env.example` dosyasını `.env.local` olarak kopyalayıp `VITE_API_URL` değerini değiştirin ve Vite'ı yeniden başlatın.

Kontroller: `npm test` (51 servis/doğrulama testi) · `npm run build` (üretim derlemesi).

## 2. Kod düzeni — ekran, bileşen ve API çağrısı ayrımı

```
src/
  App.jsx                 Adres (#sayfa/parametre) → sayfa seçimi
  layouts/DashboardLayout Ortak yerleşim: Sidebar + Toolbar + içerik + AppFooter
  pages/                  Ekranlar: HomePage, MembersPage, SessionsPage, CatalogPage,
                          MemberRecordsPage, DuesPage★, ReportsPage★
  components/             Tekrar kullanılan parçalar: Sidebar, Toolbar, EditForm, ScheduleTable,
                          ConfirmDialog★, WeekCalendar★, Feedback (yükleniyor/boş/hata), StatCard, Icon
  services/               API adresleri ve HTTP yöntemleri — her konu kendi dosyasında
                          member, session, catalog, trainer, dashboard, due★, report★
  api.js                  Ortak fetch, hata ve 204 işleme
  hooks/useResource.js    Yükleme / hata / iptal / yenileme durumu
  utils/validation.js★    Form doğrulama kuralları (API ile aynı)
  utils/exportCsv.js★     Raporu Excel'e (CSV) aktarma
```

Sayfalar ve bileşenler **hiçbir zaman** `fetch` çağırmaz veya `/api/...` adresi içermez; bu kural `tests/services.test.js` içinde otomatik test edilir.

### Sayfalar arası üye kimliği nereden gelir?
Adres biçimi `#sayfa/parametre`. Örneğin Üyeler listesinde **Aidatlar** bağlantısı `#member-dues/5` adresine gider; `App.jsx` içinde `route.split('/')` ile `5` alınır ve `MemberRecordsPage`'e `memberId` prop'u olarak verilir. Sayfadaki üye seçimi de `window.location.hash = "member-dues/" + id` ile adresi günceller.

## 3. Hazır gelen / değiştirilen / eklenen

| | Kapsam |
|---|---|
| **Hazır gelen** | Genel Bakış, ders programı listesi/ekleme/düzenleme, üye listesi/arama/ekleme/düzenleme, üye ders kayıtları, üye bazlı aylık aidat ve dönem ödemesi, mobil menü, yükleniyor/boş/hata durumları |
| **Değiştirilen** | `EditForm` (alan bazlı doğrulama ve hata mesajı), `CatalogPage` (salt listeden tam CRUD'a), `SessionsPage` (silme, kapasite, oturum üyeleri, haftalık görünüm), `ScheduleTable` (doluluk, Üyeler/Sil), `Sidebar` (Aidat Takibi, Raporlar), `api.js` (204/409), üye aidat adresi `#dues/id` → `#member-dues/id` |
| **Eklenen** | Üye silme (onaylı) · salon/eğitmen/ders türü ekle-düzenle-sil · salon silme 409'unda oturumları taşıma · oturum silme · oturuma üye ekleme / yanlış kaydı kaldırma · haftalık takvim · **Aidat Takibi** ekranı · **Raporlar** ekranı (haftalık/aylık tahsilat ve bekleyen ayrı, 6 aylık grafik, eğitmen ders yükü, CSV ve Yazdır/PDF) · `ConfirmDialog`, `WeekCalendar`, `validation.js`, `exportCsv.js` |

## 4. Sunumda sorulabilecek akışlar

### "Sil'e basınca hangi istek gidiyor? Liste ne zaman güncelleniyor? Başarısız olursa ne görünüyor?"
1. `MembersPage.jsx` → satırdaki **Sil** düğmesi `setDeleting(member)` ile seçilen üyeyi (id dahil) saklar.
2. `ConfirmDialog` açılır; **Üyeyi sil**'e basınca `deleteMember(deleting.id)` (`services/member.service.js`) çağrılır.
3. Network → Fetch/XHR: **`DELETE /api/members/deleteMember/13`** → yanıt **204 No Content**.
4. Başarılıysa pencere kapanır, `members.reload()` listeyi **API'den yeniden** alır (`GET getMembers`) ve yeşil bildirim görünür.
5. Başarısızsa (API kapalı, 404, 409) pencere **açık kalır** ve hata kutusunda API'nin mesajı (`detail`) gösterilir; liste değişmez.

### "Salona bağlı oturum varsa ne oluyor?"
Salonlar → **Sil** → API **409** döner → pencerede "Salon 1 salonuna bağlı 2 oturum var…" mesajı ve **Oturumları şu salona taşı** seçimi çıkar → `PUT moveRoomSessions` ardından `DELETE deleteRoom` gönderilir.

### Form doğrulama
Boş/yalnızca boşluk ad, negatif veya 2'den fazla ondalıklı tutar, geçersiz dönem ve kapasite **arayüzde** engellenir: hata alanın altında kırmızı yazılır, istek gönderilmez. Kural atlanırsa (ör. Swagger) API de **400** döner ve mesaj formun altında görünür.

## 5. Tasarım ve renk temaları (EKLENDİ)

Üst çubuktaki oval seçiciyle iki tema arasında geçiş yapılır:

| Tema | Karakter | Ana renkler |
|---|---|---|
| **Bordo** | Aydınlık, gündüz kullanımı | İnci grisi zemin, antrasit yazı, bordo ana renk, gül altını vurgu |
| **Antrasit** | Koyu ama saf siyah değil, göz yormaz | Antrasit zemin, açık bordo ve gül altını vurgu |

- **Renk geçişleri:** Kenar menüsü ve karşılama alanı antrasitten bordoya akan gradyanlarla boyanır.
- **Oval biçim:** Düğmeler, form alanları, rozetler, menü öğeleri ve tema seçici kapsül (oval) biçimindedir. Kart ve paneller geniş yuvarlak köşelidir.
- **3D görünüm:** Simgeler ve karşılama alanındaki elips, ışık alan küre gibi çizilir. Düğmelerde üstte ışık, altta iç gölge vardır. Kartlar katmanlı gölgeyle zeminden ayrılır ve fareyle üzerine gelince hafifçe yükselir. Grafik çubukları silindir gibi gölgelenir.
- **Geçiş animasyonu:** Tema, tıklanan noktadan yayılan elips biçimli bir animasyonla değişir. "Hareketi azalt" ayarı açıksa animasyon kapanır.
- **Hatırlama:** Seçim tarayıcıda saklanır. İlk açılışta işletim sisteminin açık/koyu tercihi kullanılır. Tema sayfa çizilmeden önce uygulandığı için açılışta renk yanıp sönmez (`index.html`).
- **Tek kaynak:** Tüm renkler `src/luxe-theme.css` içindeki değişkenlerden gelir. Yeni tema eklemek için tek bir değişken bloğu yeterlidir.
- **Kod:** `hooks/useTheme.js` (seçim ve kayıt), `components/ThemeToggle.jsx` (seçici), `layouts/DashboardLayout.jsx` (ortak yerleşim), `components/Toolbar.jsx` (gösterim), `pages/HomePage.jsx` (3D elips çizimi, DEĞİŞTİ).

## 6. Mobil uyum
760 px altında menü hamburger düğmesiyle açılır, tablolar yana kaydırılır, rapor kartları 2 sütuna, formlar tek sütuna iner; haftalık takvim yatay kaydırılır. Yazdırırken menü ve düğmeler gizlenir.

## 7. Git akışı
`main` = hocanın başlangıç UI sürümü · `developer` = geliştirmeler (özellik başına commit) · doğrulandıktan sonra `developer → main` Pull Request.

## 8. Başlangıç reposu
Hocanın gönderdiği **Studio Management UI** (React 19 + Vite) başlangıç projesi üzerine geliştirildi; ilk commit o sürümdür.
