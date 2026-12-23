// (EKLENDİ) Karşılama (rol seçimi), yönetici girişi + ilk kurulum, üye girişi ve şifremi unuttum ekranları.
// Şifreler yalnızca API'ye gönderilir; tarayıcıda saklanmaz. Oturum, API'nin yazdığı HttpOnly çerezle sürer.
import { useCallback, useState } from 'react';
import { ApiError } from '../api.js';
import { adminLogin, forgotPassword, getSetupStatus, memberLogin, resetPassword, setupAdmin } from '../services/auth.service.js';
import useResource from '../hooks/useResource.js';
import useTheme from '../hooks/useTheme.js';
import ThemeToggle from '../components/ThemeToggle.jsx';
import Icon from '../components/Icon.jsx';
import { ErrorMessage } from '../components/Feedback.jsx';
import { validateName, validatePassword, validateUsername } from '../utils/validation.js';

function AuthShell({ children, wide = false }) {
  const { theme, changeTheme } = useTheme();
  return <div className="auth-screen">
    <div className="auth-backdrop" aria-hidden="true"><span className="blob one" /><span className="blob two" /><span className="blob three" /><span className="auth-grid" /></div>
    <header className="auth-top">
      <a className="auth-brand" href="#giris"><span className="brand-mark"><Icon name="studio" size={23} /></span><span>Denge<small>STUDIO</small></span></a>
      <ThemeToggle theme={theme} onChange={changeTheme} />
    </header>
    <main className={`auth-main ${wide ? 'is-wide' : ''}`}>{children}</main>
    <footer className="auth-footer">Denge Studio · Pilates stüdyo yönetim ve üye platformu</footer>
  </div>;
}

export function WelcomePage({ offline }) {
  return <AuthShell wide>
    <section className="welcome-hero">
      <p className="studio-kicker"><span />Beden · Nefes · Denge</p>
      <h1>Pilates yolculuğunuz<br /><em>tek bir yerde.</em></h1>
      <p className="welcome-lead">Ders programı, rezervasyonlar, gelişim haritanız ve stüdyo yönetimi. Devam etmek için giriş türünü seçin.</p>
    </section>
    {offline && <div className="feedback error" role="alert"><strong>API'ye ulaşılamadı</strong><p>API kapalı olabilir. API'yi başlatıp sayfayı yenileyin.</p></div>}
    <div className="role-grid">
      <a className="role-card" href="#uye-giris">
        <span className="role-orb member"><Icon name="heart" size={30} /></span>
        <span className="role-copy"><strong>Üye Girişi</strong><span>Derslerim, rezervasyonlarım ve Pilates Hafıza Haritam</span></span>
        <span className="role-arrow"><Icon name="arrow" /></span>
      </a>
      <a className="role-card" href="#yonetici-giris">
        <span className="role-orb admin"><Icon name="shield" size={30} /></span>
        <span className="role-copy"><strong>Yönetici Girişi</strong><span>Stüdyo yönetimi, üyeler, aidatlar ve raporlar</span></span>
        <span className="role-arrow"><Icon name="arrow" /></span>
      </a>
    </div>
  </AuthShell>;
}

// Dosyadan kopyalanan şifrelere sık sık görünmeyen boşluk eklenir; kullanıcı uyarılır, şifre değiştirilmez.
const hasEdgeSpace = (value) => value !== value.trim();

// Küçük, kendi kendine yeten form: alan kuralları önce tarayıcıda, sonra API'de denetlenir.
function AuthForm({ fields, submitLabel, onSubmit, footer }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, f.initial ?? ''])));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState({});
  async function submit(event) {
    event.preventDefault();
    const found = Object.fromEntries(fields.map((f) => [f.name, f.validate?.(values[f.name], values) || '']).filter(([, m]) => m));
    setErrors(found); setError(null);
    if (Object.keys(found).length) { event.currentTarget.querySelector('[aria-invalid="true"]')?.focus(); return; }
    setBusy(true);
    try { await onSubmit(values); }
    catch (failure) { setError(failure instanceof ApiError ? failure : new ApiError(failure.message)); }
    finally { setBusy(false); }
  }
  return <form className="auth-form" onSubmit={submit} noValidate>
    <fieldset disabled={busy}>
      {fields.map(({ name, label, type = 'text', icon, autoComplete, placeholder, help }) => {
        const isPassword = type === 'password';
        return <label key={name} className={`field auth-field ${errors[name] ? 'has-error' : ''}`}>
          <span>{label}</span>
          <span className="input-shell">
            {icon && <Icon name={icon} size={18} />}
            <input type={isPassword && visible[name] ? 'text' : type} value={values[name]} autoComplete={autoComplete} placeholder={placeholder}
              aria-invalid={errors[name] ? 'true' : undefined} aria-describedby={errors[name] ? `${name}-error` : undefined}
              onChange={(e) => { setValues((v) => ({ ...v, [name]: e.target.value })); setErrors((x) => ({ ...x, [name]: '' })); setError(null); }} />
            {isPassword && <button type="button" className="reveal" aria-label={visible[name] ? 'Şifreyi gizle' : 'Şifreyi göster'} onClick={() => setVisible((v) => ({ ...v, [name]: !v[name] }))}><Icon name="eye" size={18} /></button>}
          </span>
          {errors[name] ? <small id={`${name}-error`} className="field-error">{errors[name]}</small>
            : isPassword && hasEdgeSpace(values[name]) ? <small className="field-hint" role="status">Şifrenin başında veya sonunda boşluk var. Kopyalarken eklenmiş olabilir.</small>
              : help && <small>{help}</small>}
        </label>;
      })}
      <ErrorMessage error={error} />
      <button className="button primary auth-submit" type="submit">{busy ? 'Lütfen bekleyin…' : submitLabel}</button>
    </fieldset>
    {footer}
  </form>;
}

export function MemberLoginPage({ onSignedIn }) {
  return <AuthShell>
    <section className="auth-card">
      <span className="role-orb member small"><Icon name="heart" size={24} /></span>
      <p className="eyebrow">ÜYE GİRİŞİ</p>
      <h1>Tekrar hoş geldiniz</h1>
      <p className="muted">Stüdyoya kayıtlı ad soyadınız ve size verilen şifreyle giriş yapın.</p>
      <AuthForm
        submitLabel="Giriş yap"
        fields={[
          { name: 'name', label: 'Ad soyad', icon: 'user', autoComplete: 'name', placeholder: 'Örn. Ayşe Yılmaz', validate: (v) => validateName(v, 'Ad soyad') },
          { name: 'password', label: 'Şifre', type: 'password', icon: 'lock', autoComplete: 'current-password', validate: (v) => (v ? '' : 'Şifre zorunludur.') },
        ]}
        onSubmit={async (values) => onSignedIn(await memberLogin(values))}
        footer={<p className="auth-links"><span>Şifrenizi bilmiyor musunuz? Stüdyo resepsiyonundan yeni şifre alabilirsiniz.</span><a href="#giris">← Giriş türü seçimine dön</a></p>}
      />
    </section>
  </AuthShell>;
}

export function AdminLoginPage({ onSignedIn, redirected = false }) {
  const status = useResource(getSetupStatus);
  return <AuthShell>
    <section className="auth-card">
      <span className="role-orb admin small"><Icon name="shield" size={24} /></span>
      <p className="eyebrow">YÖNETİCİ GİRİŞİ</p>
      {status.loading ? <p className="muted">Kontrol ediliyor…</p>
        : status.error ? <ErrorMessage error={status.error} retry={status.reload} />
          : status.data.needsSetup ? <SetupAdmin onSignedIn={onSignedIn} />
            : <>
              <h1>Stüdyo yönetimi</h1>
              <p className="muted">{redirected ? 'Bu sayfayı görmek için yönetici olarak giriş yapmalısınız.' : 'Kullanıcı adınız ve şifrenizle giriş yapın.'}</p>
              <AuthForm
                submitLabel="Yönetici olarak giriş yap"
                fields={[
                  { name: 'username', label: 'Kullanıcı adı', icon: 'user', autoComplete: 'username', validate: (v) => (v.trim() ? '' : 'Kullanıcı adı zorunludur.') },
                  { name: 'password', label: 'Şifre', type: 'password', icon: 'lock', autoComplete: 'current-password', validate: (v) => (v ? '' : 'Şifre zorunludur.') },
                ]}
                onSubmit={async (values) => onSignedIn(await adminLogin(values))}
                footer={<p className="auth-links"><a href="#sifremi-unuttum">Şifremi unuttum</a><a href="#giris">← Giriş türü seçimine dön</a></p>}
              />
            </>}
    </section>
  </AuthShell>;
}

function SetupAdmin({ onSignedIn }) {
  return <>
    <h1>İlk yönetici hesabı</h1>
    <p className="muted">Bu stüdyoda henüz yönetici yok. Hesabınızı oluşturun; bu ekran yalnızca ilk kurulumda görünür.</p>
    <AuthForm
      submitLabel="Hesabı oluştur ve giriş yap"
      fields={[
        { name: 'fullName', label: 'Ad soyad', icon: 'user', autoComplete: 'name', validate: (v) => validateName(v, 'Ad soyad') },
        { name: 'username', label: 'Kullanıcı adı', icon: 'shield', autoComplete: 'username', placeholder: 'ör. yonetici', validate: validateUsername },
        { name: 'password', label: 'Şifre', type: 'password', icon: 'lock', autoComplete: 'new-password', help: 'En az 8 karakter; harf ve rakam içermeli.', validate: (v) => validatePassword(v, { min: 8 }) },
        { name: 'repeat', label: 'Şifre (tekrar)', type: 'password', icon: 'lock', autoComplete: 'new-password', validate: (v, all) => (v === all.password ? '' : 'Şifreler aynı değil.') },
      ]}
      onSubmit={async (values) => onSignedIn(await setupAdmin(values))}
    />
  </>;
}

export function ForgotPasswordPage() {
  const [step, setStep] = useState({ name: 'request', username: '', message: '' });
  const sendCode = useCallback(async ({ username }) => {
    const result = await forgotPassword(username);
    setStep({ name: 'reset', username, message: result.message });
  }, []);
  return <AuthShell>
    <section className="auth-card">
      <span className="role-orb admin small"><Icon name="lock" size={24} /></span>
      <p className="eyebrow">ŞİFREMİ UNUTTUM</p>
      {step.name === 'request' && <>
        <h1>Şifrenizi sıfırlayın</h1>
        <p className="muted">Kullanıcı adınızı girin. 15 dakika geçerli, 6 haneli bir sıfırlama kodu oluşturulur ve API'nin çalıştığı terminal penceresine yazılır.</p>
        <AuthForm submitLabel="Sıfırlama kodu oluştur" onSubmit={sendCode}
          fields={[{ name: 'username', label: 'Kullanıcı adı', icon: 'user', autoComplete: 'username', validate: (v) => (v.trim() ? '' : 'Kullanıcı adı zorunludur.') }]}
          footer={<p className="auth-links"><a href="#yonetici-giris">← Girişe dön</a></p>} />
      </>}
      {step.name === 'reset' && <>
        <h1>Yeni şifre belirleyin</h1>
        <p className="success" role="status">{step.message}</p>
        <AuthForm submitLabel="Şifreyi güncelle"
          onSubmit={async (values) => { const result = await resetPassword({ ...values, username: step.username }); setStep({ name: 'done', username: '', message: result.message }); }}
          fields={[
            { name: 'code', label: 'Sıfırlama kodu', icon: 'ticket', autoComplete: 'one-time-code', placeholder: '6 haneli kod', validate: (v) => (/^\d{6}$/.test(v.trim()) ? '' : 'Kod 6 haneli olmalıdır.') },
            { name: 'newPassword', label: 'Yeni şifre', type: 'password', icon: 'lock', autoComplete: 'new-password', help: 'En az 8 karakter; harf ve rakam içermeli.', validate: (v) => validatePassword(v, { min: 8, label: 'Yeni şifre' }) },
            { name: 'repeat', label: 'Yeni şifre (tekrar)', type: 'password', icon: 'lock', autoComplete: 'new-password', validate: (v, all) => (v === all.newPassword ? '' : 'Şifreler aynı değil.') },
          ]}
          footer={<p className="auth-links"><button type="button" className="text-button" onClick={() => setStep({ name: 'request', username: '', message: '' })}>Yeni kod iste</button><a href="#yonetici-giris">← Girişe dön</a></p>} />
      </>}
      {step.name === 'done' && <>
        <h1>Şifreniz güncellendi</h1>
        <p className="success" role="status">{step.message}</p>
        <a className="button primary auth-submit" href="#yonetici-giris">Giriş ekranına git</a>
      </>}
    </section>
  </AuthShell>;
}
