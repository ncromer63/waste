import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { ROLE_HOME, destinationAfterLogin } from '../../app/RequireRole.tsx';
import { DemoBadge, ORG_TYPE_LABELS, ROLE_LABELS } from '../../components/ui/Badges.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { useReveal } from '../../hooks/useReveal.ts';
import { ApiError, api } from '../../services/api.ts';
import { DEMO_ACCOUNTS } from '../../services/mockApi.ts';
import type { OrganizationType } from '../../services/types.ts';

const ORG_TYPES: OrganizationType[] = ['KAMPUS', 'BELEDIYE', 'ISLETME', 'OKUL', 'APARTMAN'];

export function AuthPage() {
  const { user, login, register, mode, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const from: unknown = (useLocation().state as { from?: unknown } | null)?.from;

  const initialAudience = searchParams.get('tab') === 'corporate' ? 'corporate' : 'personal';
  const [audience, setAudience] = useState<'personal' | 'corporate'>(initialAudience);
  const [tab, setTab] = useState<'login' | 'register'>(
    initialAudience === 'corporate' ? 'register' : 'login',
  );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Kurumsal kayit alanlari
  const [orgAction, setOrgAction] = useState<'create' | 'join'>('create');
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<OrganizationType>('KAMPUS');
  const [inviteCode, setInviteCode] = useState('');
  const [accountCreated, setAccountCreated] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useReveal<HTMLDivElement>(error);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      if (tab === 'login') {
        const loggedIn = await login({ email: email.trim(), password });
        navigate(audience === 'corporate' ? '/kurum' : destinationAfterLogin(loggedIn.role, from));
        return;
      }

      if (audience === 'personal') {
        const created = await register({ name: name.trim(), email: email.trim(), password });
        navigate(destinationAfterLogin(created.role, from));
        return;
      }

      // Kurumsal kayit: once hesap olustur (henuz acilmadiysa), sonra kurum olustur veya davet koduyla katil.
      if (!accountCreated) {
        await register({ name: name.trim(), email: email.trim(), password });
        setAccountCreated(true);
      }

      if (orgAction === 'create') {
        await api.createOrg({ name: orgName.trim(), type: orgType });
      } else {
        await api.joinOrg({ code: inviteCode.trim() });
      }
      navigate('/kurum');
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'İşlem sırasında beklenmeyen bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(demoEmail: string, demoPassword: string) {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const loggedIn = await login({ email: demoEmail, password: demoPassword });
      navigate(destinationAfterLogin(loggedIn.role, from));
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Demo girişi yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  }

  // Mod (demo/canli) belli olmadan form acilmaz; yoksa yazilanlar mod degisince silinir.
  if (loading) return <LoadingState label="Oturum kontrol ediliyor…" />;

  return (
    <section className="mx-auto max-w-md space-y-8">
      <div className="flex flex-col items-center text-center">
        <img src="/brand/WASTE_Ana_Logo_Kucuk.png" alt="WASTE" className="h-14 w-auto object-contain" />
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-deep">
          {audience === 'corporate' ? 'Kurumsal Giriş ve Kayıt' : 'WASTE Hesabınız'}
        </h1>
        <p className="mt-1.5 text-sm text-ink/75">Bugünün atıkları, yarının enerjisi.</p>
      </div>

      {user && !submitting && !accountCreated ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-brand/25 bg-support p-5 text-sm text-deep"
        >
          <span>
            <strong className="font-semibold">{user.name}</strong> olarak oturumunuz açık ({ROLE_LABELS[user.role]}).
          </span>
          <Link
            to={ROLE_HOME[user.role]}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep"
          >
            {user.role === 'CITIZEN' ? 'Cüzdanıma git' : 'Panelime git'}
            <Icon name="arrow-right" className="h-4 w-4" />
          </Link>
        </div>
      ) : null}

      {mode === 'demo' ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-support/60 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-deep">Hızlı Demo Hesapları</h2>
            <DemoBadge />
          </div>
          <p className="mt-1 text-xs text-ink/75">
            Kayıt olmadan denemek için bir rol seçin. Sayfa yenilenirse demo kayıtları sıfırlanır.
          </p>
          <div className="mt-3 grid gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoLogin(acc.email, acc.password)}
                className="flex items-center justify-between rounded-2xl border border-ink/10 bg-white px-4 py-2.5 text-left text-xs transition hover:border-brand/40 hover:bg-canvas disabled:opacity-50"
              >
                <span className="font-semibold text-deep">{acc.label}</span>
                <span className="text-ink/75">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Bireysel / Kurumsal sekmeleri */}
      <div className="space-y-4 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
        <div
          className="grid grid-cols-2 gap-1 rounded-full bg-support p-1"
          role="group"
          aria-label="Hesap kapsamı"
        >
          <button
            type="button"
            aria-pressed={audience === 'personal'}
            onClick={() => {
              setAudience('personal');
              setError(null);
            }}
            className={`rounded-full py-2 text-xs font-semibold transition ${
              audience === 'personal' ? 'bg-brand text-white' : 'text-ink/80 hover:text-deep'
            }`}
          >
            Bireysel
          </button>
          <button
            type="button"
            aria-pressed={audience === 'corporate'}
            onClick={() => {
              setAudience('corporate');
              setError(null);
            }}
            className={`rounded-full py-2 text-xs font-semibold transition ${
              audience === 'corporate' ? 'bg-brand text-white' : 'text-ink/80 hover:text-deep'
            }`}
          >
            Kurumsal
          </button>
        </div>

        {/* Giris Yap / Kayit Ol */}
        <div
          className="grid grid-cols-2 gap-2 border-b border-ink/10 pb-3"
          role="group"
          aria-label="Oturum türü"
        >
          <button
            type="button"
            aria-pressed={tab === 'login'}
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition ${
              tab === 'login' ? 'bg-support text-brand' : 'text-ink/75 hover:text-deep'
            }`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            aria-pressed={tab === 'register'}
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition ${
              tab === 'register' ? 'bg-support text-brand' : 'text-ink/75 hover:text-deep'
            }`}
          >
            {audience === 'corporate' ? 'Kurumsal Kayıt' : 'Kayıt Ol'}
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div ref={errorRef} tabIndex={-1} className="outline-none empty:hidden">
            {error ? <ErrorAlert message={error} /> : null}
          </div>

          {accountCreated && audience === 'corporate' && tab === 'register' ? (
            <div role="status" className="rounded-2xl border border-brand/25 bg-support p-3.5 text-xs text-deep">
              Hesabınız oluşturuldu ve oturumunuz açıldı. Kurum bilgilerinizi düzeltip tekrar gönderebilir veya{' '}
              <Link to="/kurum" className="font-semibold text-brand underline">
                Kurum sayfasına geçebilirsiniz
              </Link>
              .
            </div>
          ) : null}

          {tab === 'register' && !accountCreated ? (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-deep">
                Ad Soyad
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn. Ayşe Yılmaz"
                className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          ) : null}

          {!(tab === 'register' && accountCreated) ? (
            <>
              <div>
                <label htmlFor="auth-email" className="block text-sm font-medium text-deep">
                  E-posta
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@eposta.com"
                  className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-deep">
                  Parola
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={tab === 'register' ? 8 : 1}
                    maxLength={128}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'register' ? 'En az 8 karakter' : 'Parolanız'}
                    className="w-full rounded-2xl border border-ink/15 bg-canvas py-2.5 pl-3.5 pr-20 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Parolayı gizle' : 'Parolayı göster'}
                    aria-controls="auth-password"
                    onClick={() => setShowPassword((shown) => !shown)}
                    className="absolute inset-y-0 right-0 rounded-r-2xl px-3.5 text-xs font-semibold text-brand hover:text-deep"
                  >
                    {showPassword ? 'Gizle' : 'Göster'}
                  </button>
                </div>
              </div>
            </>
          ) : null}

          {/* Kurumsal kayit ek adimi */}
          {audience === 'corporate' && tab === 'register' ? (
            <div className="space-y-4 border-t border-ink/10 pt-4">
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold uppercase tracking-wider text-brand">
                  Kurum Adımı
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-medium text-deep ${
                      orgAction === 'create' ? 'border-brand bg-support' : 'border-ink/15 bg-canvas'
                    }`}
                  >
                    <input
                      type="radio"
                      name="org-action"
                      checked={orgAction === 'create'}
                      onChange={() => setOrgAction('create')}
                    />
                    <span>Kurum oluştur</span>
                  </label>
                  <label
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-medium text-deep ${
                      orgAction === 'join' ? 'border-brand bg-support' : 'border-ink/15 bg-canvas'
                    }`}
                  >
                    <input
                      type="radio"
                      name="org-action"
                      checked={orgAction === 'join'}
                      onChange={() => setOrgAction('join')}
                    />
                    <span>Kodla katıl</span>
                  </label>
                </div>
              </fieldset>

              {orgAction === 'create' ? (
                <>
                  <div>
                    <label htmlFor="auth-org-name" className="block text-sm font-medium text-deep">
                      Kurum Adı
                    </label>
                    <input
                      id="auth-org-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="Örn. Merkez Kampüs"
                      className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-org-type" className="block text-sm font-medium text-deep">
                      Kurum Türü
                    </label>
                    <select
                      id="auth-org-type"
                      value={orgType}
                      onChange={(e) => setOrgType(e.target.value as OrganizationType)}
                      className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    >
                      {ORG_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {ORG_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <div>
                  <label htmlFor="auth-invite-code" className="block text-sm font-medium text-deep">
                    Kurum Davet Kodu
                  </label>
                  <input
                    id="auth-invite-code"
                    type="text"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    minLength={8}
                    maxLength={64}
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Örn. BELEDIYE2026"
                    className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              )}
            </div>
          ) : null}

          {tab === 'register' ? (
            <p className="rounded-2xl border border-ink/10 bg-support/55 p-3.5 text-xs leading-relaxed text-ink/85">
              Hangi verilerin işlendiğini{' '}
              <Link to="/kvkk" target="_blank" rel="noopener" className="font-semibold text-brand underline hover:text-deep">
                KVKK Aydınlatma Metni
              </Link>
              ’nde görebilirsiniz.
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? 'İşleniyor…'
              : tab === 'login'
                ? 'Giriş Yap'
                : audience === 'corporate'
                  ? orgAction === 'create'
                    ? 'Hesap ve Kurum Oluştur'
                    : 'Hesap Oluştur ve Kuruma Katıl'
                  : 'Vatandaş Hesabı Oluştur'}
          </button>
        </form>
      </div>
    </section>
  );
}
