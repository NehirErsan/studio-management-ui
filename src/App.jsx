// Adresin # işaretinden sonraki kısmına göre görüntülenecek sayfayı seçer.
// Adres biçimi: #sayfa veya #sayfa/parametre  (ör. #member-dues/5 → 5 numaralı üyenin aidatı)
// (DEĞİŞTİ) Rol kapısı: açılışta API'ye "oturum kimin?" (GET /api/auth/me) sorulur.
//   • Oturum yok   → karşılama ekranı (Üye Girişi / Yönetici Girişi)
//   • Yönetici     → yönetici paneli (sol menü)
//   • Üye          → yalnızca kendi verisini gören üye paneli (#uye/...)
// Asıl koruma sunucudadır: üye adresi değiştirip yönetici sayfasını açsa bile API 403 döner;
// arayüz de bu durumda yönetici sayfasını hiç çizmez, "yetkiniz yok" ekranı gösterir.
import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import MemberLayout from './layouts/MemberLayout.jsx';
import { AppProvider } from './context/AppContext.jsx';
import { pageTitle } from './components/Sidebar.jsx';
import { getMe, logout } from './services/auth.service.js';
import HomePage from './pages/HomePage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import SessionsPage from './pages/SessionsPage.jsx';
import MembersPage from './pages/MembersPage.jsx';
import MemberRecordsPage from './pages/MemberRecordsPage.jsx';
import DuesPage from './pages/DuesPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import MemberProfilePage from './pages/MemberProfilePage.jsx';
import AdminJourneyPage from './pages/AdminJourneyPage.jsx';
import RadarPage from './pages/RadarPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import { AdminLoginPage, ForgotPasswordPage, MemberLoginPage, WelcomePage } from './pages/AuthPages.jsx';
import { MemberAccountPage, MemberBookingsPage, MemberHomePage, MemberJourneyPage, MemberNotificationsPage, MemberPaymentsPage, MemberSchedulePage, memberTitle } from './pages/MemberPages.jsx';

const authPages = ['', 'giris', 'uye-giris', 'yonetici-giris', 'sifremi-unuttum'];

function useHashRoute() {
  const [route, setRoute] = useState(window.location.hash.slice(1));
  useEffect(() => {
    const navigate = () => { setRoute(window.location.hash.slice(1)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  return route;
}

export default function App() {
  const route = useHashRoute();
  const [auth, setAuth] = useState({ loading: true, user: null });
  const [page, param] = route.split('/');

  useEffect(() => {
    const controller = new AbortController();
    getMe({ signal: controller.signal })
      .then((user) => setAuth({ loading: false, user }))
      .catch((error) => { if (!controller.signal.aborted) setAuth({ loading: false, user: null, offline: !error.status }); });
    // Oturum başka bir sekmede kapanır veya süresi dolarsa API 401 döner → giriş ekranına dönülür.
    const expired = () => setAuth({ loading: false, user: null });
    window.addEventListener('studio:unauthorized', expired);
    return () => { controller.abort(); window.removeEventListener('studio:unauthorized', expired); };
  }, []);

  const signedIn = useCallback((user) => {
    setAuth({ loading: false, user });
    window.location.hash = user.role === 'Admin' ? 'home' : 'uye';
  }, []);
  const signOut = useCallback(async () => {
    try { await logout(); } catch { /* oturum zaten kapalı olabilir */ }
    setAuth({ loading: false, user: null });
    window.location.hash = 'giris';
  }, []);

  // Giriş yapmış kullanıcı karşılama / giriş adresine gelirse kendi paneline yönlendirilir.
  const user = auth.user;
  useEffect(() => {
    if (!user) return;
    if (authPages.includes(page)) window.location.replace(`#${user.role === 'Admin' ? 'home' : 'uye'}`);
  }, [user, page]);

  useEffect(() => {
    document.title = !user ? 'Denge Studio · Pilates' : `${user.role === 'Admin' ? pageTitle(page || 'home') : memberTitle(param)} · Denge Studio`;
  }, [user, page, param]);

  if (auth.loading) return <div className="boot-screen"><span className="brand-mark"><span className="boot-pulse" /></span><p>Denge Studio yükleniyor…</p></div>;

  if (!user) {
    let screen;
    if (page === 'uye-giris' || page === 'uye') screen = <MemberLoginPage onSignedIn={signedIn} />;
    else if (page === 'sifremi-unuttum') screen = <ForgotPasswordPage />;
    else if (page && !authPages.includes(page)) screen = <AdminLoginPage onSignedIn={signedIn} redirected />;
    else if (page === 'yonetici-giris') screen = <AdminLoginPage onSignedIn={signedIn} />;
    else screen = <WelcomePage offline={auth.offline} />;
    return <AppProvider user={null} onSignOut={signOut}>{screen}</AppProvider>;
  }

  if (user.role === 'Member') {
    let content;
    if (page !== 'uye') content = <AccessDenied />;
    else if (!param) content = <MemberHomePage />;
    else if (param === 'program') content = <MemberSchedulePage />;
    else if (param === 'rezervasyonlar') content = <MemberBookingsPage />;
    else if (param === 'yolculuk') content = <MemberJourneyPage />;
    else if (param === 'odemeler') content = <MemberPaymentsPage />;
    else if (param === 'bildirimler') content = <MemberNotificationsPage />;
    else if (param === 'hesap') content = <MemberAccountPage />;
    else content = <NotFound home="#uye" />;
    return <AppProvider user={user} onSignOut={signOut}><MemberLayout section={page === 'uye' ? param || '' : null}>{content}</MemberLayout></AppProvider>;
  }

  const adminPage = page || 'home';
  let content;
  // param: üye kimliği (registrations / member-dues / profile / journey) veya "new" (yeni kayıt formu)
  if (adminPage === 'home') content = <HomePage/>;
  else if (['rooms', 'trainers', 'lessons'].includes(adminPage)) content = <CatalogPage key={adminPage} kind={adminPage}/>;
  else if (adminPage === 'sessions') content = <SessionsPage key={route} startCreating={param === 'new'}/>;
  else if (adminPage === 'members') content = <MembersPage key={route} startCreating={param === 'new'}/>;
  else if (adminPage === 'registrations') content = <MemberRecordsPage key={adminPage} kind="registrations" memberId={param}/>;
  else if (adminPage === 'member-dues') content = <MemberRecordsPage key={adminPage} kind="member-dues" memberId={param}/>;
  else if (adminPage === 'dues') content = <DuesPage key={route} memberId={param}/>;
  else if (adminPage === 'reports') content = <ReportsPage/>;
  else if (adminPage === 'profile' && param) content = <MemberProfilePage key={param} memberId={param}/>;
  else if (adminPage === 'journey' && param) content = <AdminJourneyPage key={param} memberId={param}/>;
  else if (adminPage === 'radar') content = <RadarPage/>;
  else if (adminPage === 'notifications') content = <NotificationsPage/>;
  else if (adminPage === 'settings') content = <SettingsPage/>;
  else content = <NotFound home="#home" />;
  return <AppProvider user={user} onSignOut={signOut}><DashboardLayout page={adminPage}>{content}</DashboardLayout></AppProvider>;
}

function NotFound({ home }) {
  return <section className="panel form-panel empty-state"><h1>Sayfa bulunamadı</h1><p className="muted">Aradığınız sayfa taşınmış veya hiç var olmamış olabilir.</p><a href={home} className="button primary">Ana sayfaya dön</a></section>;
}

function AccessDenied() {
  return <section className="panel form-panel empty-state" role="alert">
    <span className="empty-orb"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
    <h1>Bu sayfaya erişiminiz yok</h1>
    <p className="muted">Yönetim sayfaları yalnızca stüdyo yöneticilerine açıktır. Kendi bilgilerinizi üye panelinizden görebilirsiniz.</p>
    <a href="#uye" className="button primary">Üye panelime dön</a>
  </section>;
}
