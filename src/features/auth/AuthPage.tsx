import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { ROLE_HOME } from '../../app/RequireRole.tsx';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { ErrorAlert } from '../../components/ui/Feedback.tsx';
import { ApiError } from '../../services/api.ts';
import { DEMO_ACCOUNTS } from '../../services/mockApi.ts';

export function AuthPage() {
  const { login, register, mode } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    setSubmitting(true);
    try {
      const user =
        tab === 'login'
          ? await login({ email: email.trim(), password })
          : await register({ name: name.trim(), email: email.trim(), password });
      navigate(ROLE_HOME[user.role]);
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
      navigate(ROLE_HOME[user.role]);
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
        <p className="mt-2 text-sm text-ink/80">Bugünün atıkları, yarının enerjisi.</p>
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
            <div className="relative mt-1">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={tab === 'register' ? 8 : 1}
                maxLength={128}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'register' ? 'En az 8 karakter' : 'Parolanız'}
                className="w-full rounded-xl border border-ink/20 bg-canvas py-2.5 pl-3.5 pr-20 text-sm text-ink focus:border-brand focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Parolayı gizle' : 'Parolayı göster'}
                aria-controls="auth-password"
                onClick={() => setShowPassword((shown) => !shown)}
                className="absolute inset-y-0 right-0 rounded-r-xl px-3.5 text-xs font-semibold text-brand hover:text-deep"
              >
                {showPassword ? 'Gizle' : 'Göster'}
              </button>
            </div>
          </div>

          {tab === 'register' ? (
            // Aydinlatma metni bilgilendirmedir, onay kutusu (riza) degildir: KVKK Kurulu 2026 ilke karari,
            // waste-backend/docs/UYGULANABILIRLIK.md §2.
            <p className="rounded-xl border border-support bg-support/50 p-3 text-xs text-ink/85">
              Kişisel verilerinizin nasıl işlendiğini{' '}
              <Link to="/kvkk" className="font-semibold text-brand underline hover:text-deep">
                KVKK Aydınlatma Metni
              </Link>
              ’nde okuyabilirsiniz. Yalnızca ad, e-posta ve parolanızın şifrelenmiş özeti saklanır. Yeni kayıtlar
              Vatandaş rolüyle açılır.
            </p>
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
          <p className="mt-1 text-xs text-ink/80">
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
                <span className="text-ink/80">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
