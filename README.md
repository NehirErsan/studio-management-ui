# Denge Studio UI — Pilates stüdyosu yönetim ve üye platformu (React + Vite)

**Ders:** İnternet Programcılığı I & Yazılım Mimarisi · İzmir Tınaztepe Üniversitesi  
**Proje adı:** *Denge Studio* — pilatesin temeli beden, nefes ve zihin dengesidir; uygulama da stüdyo yönetimi ile üyenin kişisel yolculuğunu bir arada dengeler.  
**Konu:** Pilates stüdyosu için rol tabanlı platform. Karşılama ekranında **Üye Girişi** / **Yönetici Girişi** seçilir. Yönetici paneli: üyeler, salonlar, eğitmenler, ders türleri, ders programı (liste + haftalık takvim), üye–oturum kayıtları, aidat takibi ve tahsilat raporları, Devamlılık Radarı, bildirimler ve stüdyo ayarları. Üye paneli: rezervasyon, ders geçmişi, ödemeler, bildirimler ve **Pilates Hafıza Haritası**.  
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

Kontroller: `npm test` (76 servis/doğrulama testi) · `npm run build` (üretim derlemesi).

**İlk açılış:** Veritabanında yönetici yoksa *Yönetici Girişi* ekranı **İlk yönetici hesabı** formunu gösterir. Hesabınızı burada oluşturun. Üyelerin giriş şifresini yönetici, üye eklerken veya profil kartındaki *Şifre belirle* ile tanımlar. Üye, ad soyadı ve bu şifreyle girer.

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

## 3.1 Denge Studio — eklenen ekranlar ve akışlar (EKLENDİ)

| Ekran | Adres | Ne yapar? |
|---|---|---|
| Karşılama | `#giris` | Bordo geçişli, animasyonlu arka plan; **Üye Girişi** ve **Yönetici Girişi** kartları. Oturum açıksa kişi doğrudan kendi paneline gider. |
| Yönetici girişi | `#yonetici-giris` | Kullanıcı adı + şifre; ilk kurulum formu; hatalı girişte anlaşılır mesaj. |
| Şifremi unuttum | `#sifremi-unuttum` | 6 haneli kod iste → kod + yeni şifre. Kod 15 dakika geçerlidir ve API'nin çalıştığı terminal penceresinde görünür. |
| Üye girişi | `#uye-giris` | Ad soyad + şifre. Yönetici ekranı hiç gösterilmez. |
| Genel Bakış | `#home` | Toplam üye, eğitmen, salon, bugünkü ders, **bugünkü ve aylık gelir** (sayım animasyonlu), bugünkü program, yaklaşan üyelik bitişleri, son eklenen üyeler, bekleyen rezervasyonlar. |
| Üyeler | `#members` | Durum (aktif / pasif / bitiyor / süresi doldu) filtresi, aktif-pasif yapma, telefon, üyelik tarihleri, ders hakkı, giriş şifresi. |
| Üye profil kartı | `#profile/5` | Katıldığı ders, kalan hak, iptal sayısı, üyelik süresi çubuğu, yaklaşan dersler, ders geçmişi, ödeme geçmişi; bildirim gönderme ve şifre belirleme. |
| Pilates Hafıza Haritası | `#journey/5` · üye: `#uye/yolculuk` | "Pilates yolculuğunda 3. ayın!" başlığı, ilerleme halkası, **ilk katıldığı ders**, **ulaşılan kilometre taşları** (tarihleriyle), tamamlanan hedef sayısı, 6 aylık devamlılık grafiği, rozetler, hedefler (ilerleme çubuğu), eğitmen notları, bir sonraki hedef. Yönetici hedef ve not ekler. |
| Ders Programı | `#sessions` | **Günlük / haftalık / aylık** görünüm. Oturum panelinde katılım (katıldı / gelmedi) ve bekleme listesi; dolu derse eklenen üye sıraya girer. |
| Aidat Takibi | `#dues` | **Gecikti** durumu ve filtresi, ödeme yöntemi (nakit / kart / havale), son ödeme günü. |
| Devamlılık Radarı | `#radar` | Uzun süredir gelmeyenler, üyeliği bitenler, sık iptal edenler; seçilenlere düzenlenebilir nazik hatırlatma. |
| Bildirimler | `#notifications` | Tüm üyelere veya seçilenlere uygulama içi duyuru, otomatik hatırlatmaları şimdi çalıştırma, gönderim geçmişi (okundu / okunmadı). E-posta gönderimi yoktur. |
| Stüdyo Ayarları | `#settings` | Stüdyo bilgileri; son ödeme günü, hatırlatma süresi, devamsızlık ve iptal eşikleri, çevrim içi iptal süresi. |
| Üye ana sayfası | `#uye` | Referans tasarımdaki pano düzeni: karşılama başlığı ve özet sayılar, **tek** yüksek çözünürlüklü fotoğraflı ana kart (bir sonraki ders + rezervasyon), son 8 haftanın etkinlik grafiği, hedef planı (kilometre taşına ilerleme), üyelik süresi göstergesi, bu haftaki derslerim listesi, program zaman çizelgesi (oradan rezervasyon), eğitmen notu kartı. |
| Üye paneli | `#uye/...` | Ders programı, rezervasyon yap / iptal et / bekleme listesi, ders geçmişim, ödemelerim, bildirimlerim, şifre değiştir. |

**Rol koruması arayüzde ve sunucuda:**
- `App.jsx` açılışta `GET /api/auth/me` ile oturum sahibini öğrenir. Üye, adresi `#members` yaparsa yönetici sayfası hiç çizilmez; "Bu sayfaya erişiminiz yok" ekranı görünür.
- Asıl koruma API'dedir: üyenin çerezi ile yönetici uçları **403** döner.
- Oturum süresi dolarsa API **401** döner ve uygulama giriş ekranına döner (`studio:unauthorized` olayı).
- Oturum çerezi HttpOnly'dir; JavaScript okuyamaz. İsteklerde `credentials: 'include'` kullanılır.

**Yeni dosyalar:**
- `context/AppContext.jsx`: oturum bilgisi ve kısa bildirimler (toast).
- `layouts/MemberLayout.jsx`: üyeye özel üst menü.
- `pages/AuthPages.jsx`, `MemberPages.jsx`, `MemberProfilePage.jsx`, `AdminJourneyPage.jsx`, `RadarPage.jsx`, `NotificationsPage.jsx`, `SettingsPage.jsx`.
- `components/JourneyView.jsx`, `MonthCalendar.jsx`, `DashboardWidgets.jsx` (etkinlik grafiği ve yarım daire gösterge, SVG).
- `assets/pilates-hero.jpg`: üye ana sayfasındaki tek fotoğraf (1600 × 1068). Fotoğraf: Gustavo Fring, Pexels, ücretsiz kullanım lisansı.
- `services/auth.service.js`, `me.service.js`, `platform.service.js`.
- `platform.css`.

**Tasarım:** Bordo / Antrasit temaları korundu. Antrasit tema yönergedeki palete göre ayarlandı: zemin `#151519`, ikincil `#202027`, bordo `#781D36` / `#B13C5B`, yazı `#F5F0F1`, ikincil yazı `#A8A3A8`. Ekranlarda cam efektli kartlar, bordo geçişli oval düğmeler, 3D küre simgeler ve rozetler kullanıldı. Masaüstü, tablet ve mobilde test edildi.

## 4. Sunumda sorulabilecek akışlar

### "Sil'e basınca hangi istek gidiyor? Liste ne zaman güncelleniyor? Başarısız olursa ne görünüyor?"
1. `MembersPage.jsx` → satırdaki **Sil** düğmesi `setDeleting(member)` ile seçilen üyeyi (id dahil) saklar.
2. `ConfirmDialog` açılır; **Üyeyi sil**'e basınca `deleteMember(deleting.id)` (`services/member.service.js`) çağrılır.
3. Network → Fetch/XHR: **`DELETE /api/members/deleteMember/13`** → yanıt **204 No Content**.
4. Başarılıysa pencere kapanır, `members.reload()` listeyi **API'den yeniden** alır (`GET getMembers`) ve yeşil bildirim görünür.
5. Başarısızsa (API kapalı, 404, 409) pencere **açık kalır** ve hata kutusunda API'nin mesajı (`detail`) gösterilir; liste değişmez.

### "Salona bağlı oturum varsa ne oluyor?"
Salonlar → **Sil** → API **409** döner → pencerede "Salon 1 salonuna bağlı 2 oturum var…" mesajı ve **Oturumları şu salona taşı** seçimi çıkar → `PUT moveRoomSessions` ardından `DELETE deleteRoom` gönderilir.

### "Üye başka üyenin bilgisini görebilir mi?"
Hayır. Üye paneli yalnızca `services/me.service.js` uçlarını kullanır ve bu uçların adresinde üye numarası yoktur. API üyeyi oturum çerezinden tanır (`MeController.MemberId`). Üye çerezi ile `GET /api/member-profiles/getProfile/1` çağrılırsa **403** döner.

### "Aynı saatte iki derse kayıt / kontenjan nerede engelleniyor?"
API'de `BookingService.Reserve` → `PostgresPlatformRepository.TryReserve`. Oturum satırı kilitlenir; mükerrer kayıt, 60 dakikadan yakın ikinci ders, kontenjan ve ders hakkı tek transaction içinde kontrol edilir. İhlalde **409** döner ve mesaj arayüzde kısa bildirim olarak görünür.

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

| Ekran | Genişlik | Ne değişir? |
|---|---|---|
| Bilgisayar | 1100 px üstü | Yan menü, yazılı üst çubuk, 3 sütunlu pano |
| Tablet | 761 – 1100 px | Yan menü kalır, üst çubukta yalnızca simgeler, 2 sütunlu pano |
| Telefon | 760 px ve altı | Menü ☰ düğmesiyle açılır, tek sütun, tablolar kendi içinde yana kayar |

28 ekran, 320 – 2560 px arasında 13 genişlikte ölçüldü (364 ölçüm): hiçbirinde sayfa yana taşmıyor.

## 7. Git akışı
`main` = doğrulanmış sürüm (ilk commit hocanın başlangıç UI sürümü) · `developer` = geliştirmeler (özellik başına commit) · doğrulandıktan sonra `developer → main` Pull Request.

## 8. Başlangıç reposu
Hocanın gönderdiği **Studio Management UI** (React 19 + Vite) başlangıç projesi üzerine geliştirildi; ilk commit o sürümdür.

## 9. Değerlendirme kriterleri ve projedeki karşılıkları (BPR215 İnternet Programcılığı I)

| Kriter | Puan | Projede nerede? |
|---|---|---|
| Ekranların işlevselliği, kendi eklenen özellikler, sayfa geçişi ve parametre aktarımı | 20 | 3 ve 3.1 bölüm (eklenen ekranlar). Adres biçimi `#sayfa/parametre`; ör. `#member-dues/5`, `#profile/5`, `#journey/5` → `App.jsx` içinde `route.split('/')` ile üye kimliği sayfaya `memberId` prop'u olarak verilir (2. bölüm). |
| React component yapısı, layout ve kod düzeni | 10 | 2. bölüm. `pages/` ekranlar, `components/` tekrar kullanılan parçalar (`Sidebar`, `ConfirmDialog`, `EditForm`, `Feedback` …), `layouts/` ortak yerleşim (`DashboardLayout`, `MemberLayout`), `services/` API çağrıları. |
| Tasarım, responsive yapı, kullanım kolaylığı | 10 | 5. bölüm (Bordo / Antrasit temaları) ve 6. bölüm (mobil uyum). |
| API bağlantısı, CRUD, form validation, yüklenme ve hata durumları | 15 | Tüm ekranlar API'ye bağlı; CRUD: üye, salon, eğitmen, ders türü, oturum, aidat. Doğrulama `utils/validation.js` + `EditForm`; durumlar `hooks/useResource.js` + `components/Feedback.jsx` (yükleniyor / boş / hata + Tekrar dene). |
| Anlamlı commit geçmişi | 4 | `developer` dalı: `feat(ui): üye silme …`, `feat(ui): salon, eğitmen ve ders türü …`, `feat(ui): aidat takibi ekranı ve raporlar …`, `feat(auth-ui)`, `feat(platform-ui)` … |
| Branch ve pull request kullanımı | 3 | `developer` → `main` Pull Request'leri; GitHub → Pull requests → Closed sekmesinde görülebilir. |
| README ve kurulum bilgileri | 3 | 1. bölüm çalıştırma, 3. bölüm katkılar, 8. bölüm başlangıç reposu. |

**Network'te gösterilecek istek:** Üyeler → Sil → onay. F12 → Network → Fetch/XHR: `DELETE http://localhost:5050/api/members/deleteMember/{id}` → **204 No Content**; hemen ardından `GET getMembers` ile liste yenilenir. Hata olursa (ör. API kapalı veya 404) pencere açık kalır ve API'nin `detail` mesajı gösterilir.
