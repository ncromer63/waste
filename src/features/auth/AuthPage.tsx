import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { ErrorAlert } from '../../components/ui/Feedback.tsx';
import { ApiError } from '../../services/api.ts';
import { DEMO_ACCOUNTS } from '../../services/mockApi.ts';
import type { Role } from '../../services/types.ts';

function homePathForRole(role: Role): string {
  if (role === 'OPERATOR') return '/gorevli';
  if (role === 'ADMIN') return '/yonetim';
  return '/vatandas';
}

export function AuthPage() {
  const { login, register, mode } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (tab === 'register' && !kvkkAccepted) {
      setError('Kayıt olmak için KVKK aydınlatma metnini okuduğunuzu onaylayın.');
      return;
    }

    setSubmitting(true);
    try {
      const user =
        tab === 'login'
          ? await login({ email: email.trim(), password })
          : await register({ name: name.trim(), email: email.trim(), password });
      navigate(homePathForRole(user.role));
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
      const user = await login({ email: demoEmail, password: demoPassword });
      navigate(homePathForRole(user.role));
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Demo girişi yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md space-y-6">
      <div className="flex flex-col items-center text-center">
        <img src="/brand/WASTE_Ana_Logo.png" alt="WASTE" className="h-16 w-auto object-contain" />
        <p className="mt-2 text-sm text-ink/75">Bugünün atıkları, yarının enerjisi.</p>
      </div>

      <div className="rounded-2xl border border-support bg-white p-6 shadow-sm">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-support p-1" role="tablist" aria-label="Oturum türü">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              tab === 'login' ? 'bg-brand text-white shadow-sm' : 'text-ink/80 hover:text-deep'
            }`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              tab === 'register' ? 'bg-brand text-white shadow-sm' : 'text-ink/80 hover:text-deep'
            }`}
          >
            Kayıt Ol
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          {error ? <ErrorAlert message={error} /> : null}

          {tab === 'register' ? (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-deep">
                Ad Soyad
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn. Ayşe Yılmaz"
                className="mt-1 w-full rounded-xl border border-ink/20 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
          ) : null}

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
              className="mt-1 w-full rounded-xl border border-ink/20 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-deep">
              Parola
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={tab === 'register' ? 8 : 1}
              maxLength={128}
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tab === 'register' ? 'En az 8 karakter' : 'Parolanız'}
              className="mt-1 w-full rounded-xl border border-ink/20 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </div>

          {tab === 'register' ? (
            <div className="rounded-xl border border-support bg-support/50 p-3 text-xs text-ink/85">
              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={kvkkAccepted}
                  onChange={(e) => setKvkkAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-brand"
                />
                <span>
                  Yalnızca ad, e-posta ve parola özetimin saklandığını belirten{' '}
                  <Link to="/kvkk" className="font-semibold text-brand underline hover:text-deep">
                    KVKK Aydınlatma Metni
                  </Link>
                  ’ni okudum. (Yeni kayıtlar Vatandaş rolüyle açılır.)
                </span>
              </label>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'İşleniyor…' : tab === 'login' ? 'Giriş Yap' : 'Vatandaş Hesabı Oluştur'}
          </button>
        </form>
      </div>

      {mode === 'demo' ? (
        <div className="rounded-2xl border border-dashed border-accent bg-support/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-deep">Hızlı Demo Hesapları</h2>
            <DemoBadge />
          </div>
          <p className="mt-1 text-xs text-ink/75">
            Demo akışını test etmek için tek tıkla farklı rollerle giriş yapabilirsiniz.
          </p>
          <div className="mt-3 grid gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoLogin(acc.email, acc.password)}
                className="flex items-center justify-between rounded-xl border border-brand/15 bg-white px-3.5 py-2 text-left text-xs transition hover:border-brand hover:bg-canvas disabled:opacity-60"
              >
                <span className="font-semibold text-deep">{acc.label}</span>
                <span className="text-ink/70">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
