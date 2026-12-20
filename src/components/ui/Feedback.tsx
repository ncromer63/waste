import { Link } from 'react-router';

export function LoadingState({ label = 'Veriler yükleniyor…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 text-sm text-ink/80 shadow-[var(--shadow-card)]"
    >
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      <span>{label}</span>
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
      <div>
        <span className="font-semibold">Hata: </span>
        <span>{message}</span>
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
