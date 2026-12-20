import { Link } from 'react-router';
import { Icon } from './Icon.tsx';

export function LoadingState({ label = 'Veriler yükleniyor…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 text-sm text-ink/80 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center gap-3">
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
        <span>{label}</span>
      </div>
      {/* Iskelet gosterim: icerik gelince sayfa daha az ziplar (shadcn/ui Skeleton yaklasimi) */}
      <div aria-hidden="true" className="mt-5 grid animate-pulse gap-3 sm:grid-cols-3">
        <div className="h-20 rounded-xl bg-support sm:col-span-2" />
        <div className="h-20 rounded-xl bg-support" />
        <div className="h-4 rounded bg-support sm:col-span-3" />
        <div className="h-4 w-2/3 rounded bg-support sm:col-span-3" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionTo,
  actionLabel,
}: {
  title: string;
  description: string;
  actionTo?: string;
  actionLabel?: string;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-support/50 p-8 text-center">
      <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-white text-brand">
        <Icon name="inbox" className="h-5 w-5" />
      </span>
      <h3 className="text-base font-semibold text-deep">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-ink/75">{description}</p>
      {actionTo && actionLabel ? (
        <Link
          to={actionTo}
          className="mt-5 inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function ErrorAlert({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-danger/25 bg-danger/5 p-4 text-sm text-danger"
    >
      <div className="flex min-w-0 items-start gap-2">
        <Icon name="info" className="mt-0.5 h-4 w-4" />
        <div className="min-w-0">
          <span className="font-semibold">Hata: </span>
          <span>{message}</span>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full border border-danger/35 bg-white px-3.5 py-1.5 text-xs font-semibold text-danger transition hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
        >
          Tekrar dene
        </button>
      ) : null}
    </div>
  );
}

/** Alan hatasi: ilgili alanin hemen altinda. Alan aria-describedby ile bu id'ye baglanir. */
export function FieldError({ id, message }: { id: string; message: string | null }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-danger">
      <Icon name="circle-x" className="mt-px h-3.5 w-3.5" />
      {message}
    </p>
  );
}

export function UnauthorizedState({
  requiredRole,
  currentRole,
}: {
  requiredRole: string;
  currentRole?: string | null;
}) {
  return (
    <section className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-8 shadow-[var(--shadow-card)]">
      <h1 className="text-2xl font-semibold tracking-tight text-deep">Bu sayfaya erişim yetkiniz yok</h1>
      <p className="mt-2 text-sm text-ink/80">
        Bu ekran <strong>{requiredRole}</strong> yetkisi gerektirir.
        {currentRole ? ` Mevcut oturumunuz: ${currentRole}.` : ' Önce oturum açmanız gerekiyor.'}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/giris"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Giriş / Hesap Değiştir
        </Link>
        <Link
          to="/"
          className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold text-deep transition hover:bg-support focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Ana sayfaya dön
        </Link>
      </div>
    </section>
  );
}
