import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { Button, Field } from '../../components/ui/controls.tsx';
import { ErrorNotice, Loading, SuccessNotice } from '../../components/ui/feedback.tsx';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { validateAuth, type FieldErrors } from '../../services/validation.ts';
import { register } from '../../services/waste.ts';
import { useAuth } from './AuthContext.tsx';
import { homePath } from './routes.tsx';

export function AuthPage() {
  const { session, reload, login } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [registered, setRegistered] = useState(false);
  const { pending, error, run } = useSubmit();

  if (session.kind === 'loading') return <Loading />;
  if (session.kind === 'error') return <ErrorNotice message={session.message} onRetry={reload} />;
  if (session.kind === 'signedIn') return <Navigate to={homePath[session.user.role]} replace />;

  const isRegister = mode === 'register';
  const set = (key: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validateAuth(mode, values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const credentials = { email: values.email.trim(), password: values.password };
    void run(async () => {
      if (isRegister) {
        await register({ name: values.name.trim(), ...credentials });
        // Kayit oturum acmaz (sozlesme). Giris basarisiz olursa kullanici giris formunda kalir.
        setRegistered(true);
        setMode('login');
      }
      await login(credentials);
    });
  }

  return (
    <section className="mx-auto max-w-md space-y-6 py-4 sm:py-10">
      <img src="/brand/WASTE_Ana_Logo.png" alt="WASTE" width={1174} height={327} className="mx-auto h-auto w-64" />
      <p className="text-center text-ink">Bugünün atıkları, yarının enerjisi.</p>

      <form noValidate onSubmit={submit} className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
        <h1 className="text-xl font-bold text-deep">{isRegister ? 'Hesap oluştur' : 'Giriş yap'}</h1>
        {registered ? <SuccessNotice>Hesabınız oluşturuldu.</SuccessNotice> : null}
        {error ? <ErrorNotice message={error} /> : null}

        {isRegister ? (
          <Field label="Ad soyad" error={errors.name}>
            {(c) => <input {...c} autoComplete="name" value={values.name} onChange={set('name')} />}
          </Field>
        ) : null}
        <Field label="E-posta" error={errors.email}>
          {(c) => <input {...c} type="email" autoComplete="username" value={values.email} onChange={set('email')} />}
        </Field>
        <Field label="Parola" error={errors.password} hint={isRegister ? 'En az 8 karakter.' : undefined}>
          {(c) => (
            <input
              {...c}
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={values.password}
              onChange={set('password')}
            />
          )}
        </Field>

        {isRegister ? (
          <p className="text-sm text-ink">
            Kişisel verilerinizin nasıl işlendiğini{' '}
            <Link to="/kvkk" className="font-semibold text-brand underline">
              KVKK aydınlatma metninde
            </Link>{' '}
            okuyabilirsiniz.
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? 'Gönderiliyor…' : isRegister ? 'Hesap oluştur' : 'Giriş yap'}
        </Button>
        <button
          type="button"
          disabled={pending}
          className="min-h-11 w-full cursor-pointer font-semibold text-brand underline"
          onClick={() => {
            setMode(isRegister ? 'login' : 'register');
            setErrors({});
          }}
        >
          {isRegister ? 'Hesabım var, giriş yap' : 'Hesabım yok, hesap oluştur'}
        </button>
      </form>
    </section>
  );
}
