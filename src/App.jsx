// Adresin # işaretinden sonraki kısmına göre görüntülenecek sayfayı seçer.
// Adres biçimi: #sayfa veya #sayfa/parametre  (ör. #member-dues/5 → 5 numaralı üyenin aidatı)
import { useEffect, useState } from 'react';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import { pageTitle } from './components/Sidebar.jsx';
import HomePage from './pages/HomePage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import SessionsPage from './pages/SessionsPage.jsx';
import MembersPage from './pages/MembersPage.jsx';
import MemberRecordsPage from './pages/MemberRecordsPage.jsx';
import DuesPage from './pages/DuesPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';

export default function App() {
  const [route, setRoute] = useState(window.location.hash.slice(1) || 'home');
  useEffect(() => {
    const navigate = () => { setRoute(window.location.hash.slice(1) || 'home'); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  // param: üye kimliği (registrations / member-dues) veya "new" (yeni kayıt formu)
  const [page, param] = route.split('/');
  useEffect(() => { document.title = `${pageTitle(page)} · Studio`; }, [page]);
  let content;
  if (page === 'home') content = <HomePage/>;
  else if (['rooms', 'trainers', 'lessons'].includes(page)) content = <CatalogPage key={page} kind={page}/>;
  else if (page === 'sessions') content = <SessionsPage key={route} startCreating={param === 'new'}/>;
  else if (page === 'members') content = <MembersPage key={route} startCreating={param === 'new'}/>;
  else if (page === 'registrations') content = <MemberRecordsPage key={page} kind="registrations" memberId={param}/>;
  else if (page === 'member-dues') content = <MemberRecordsPage key={page} kind="member-dues" memberId={param}/>;
  else if (page === 'dues') content = <DuesPage key={route} memberId={param}/>;
  else if (page === 'reports') content = <ReportsPage/>;
  else content = <section className="panel form-panel"><h1>Sayfa bulunamadı</h1><a href="#home" className="button primary">Genel Bakış’a dön</a></section>;
  return <DashboardLayout page={page}>{content}</DashboardLayout>;
}
