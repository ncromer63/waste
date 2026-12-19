import { Link } from 'react-router';

export function LoadingState({ label = 'Veriler yükleniyor…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-support bg-white p-6 text-sm text-ink/80 shadow-sm"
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
    <div className="rounded-xl border border-dashed border-accent/70 bg-support/60 p-6 text-center">
      <h3 className="text-base font-semibold text-deep">{title}</h3>
      <p className="mt-1 text-sm text-ink/80">{description}</p>
      {actionTo && actionLabel ? (
        <Link
          to={actionTo}
          className="mt-4 inline-flex items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-deep"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function ErrorAlert({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
      <div>
        <span className="font-semibold">Hata: </span>
        <span>{message}</span>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-danger/40 bg-white px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/10"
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
    <section className="rounded-xl border border-danger/25 bg-white p-6 shadow-sm">
      <h1 className="text-lg font-bold text-deep">Bu sayfaya erişim yetkiniz yok</h1>
      <p className="mt-2 text-sm text-ink/80">
        Bu ekran <strong>{requiredRole}</strong> rolü gerektirir.
        {currentRole ? ` Mevcut oturumunuz: ${currentRole}.` : ' Önce oturum açmanız gerekiyor.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          to="/giris"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-deep"
        >
          Giriş / Hesap Değiştir
        </Link>
        <Link
          to="/"
          className="rounded-lg border border-ink/20 bg-canvas px-4 py-2 text-sm font-semibold text-ink hover:bg-support"
        >
          Durum sayfasına dön
        </Link>
      </div>
    </section>
  );
}
