import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Dostca bos durum: yaprak ikonu, ne oldugu ve ne yapilacagi. */
export function EmptyState({
  title,
  description,
  actionTo,
  actionLabel,
  icon,
}: {
  title: string;
  description: string;
  actionTo?: string;
  actionLabel?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-support/50 p-8 text-center sm:p-10">
      <span
        aria-hidden="true"
        className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-brand shadow-[var(--shadow-card)]"
      >
        {icon ?? (
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14Z" />
            <path d="M5 19 13 11" />
          </svg>
        )}
      </span>
      <h3 className="text-base font-semibold text-deep">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink/75">{description}</p>
      {actionTo && actionLabel ? (
        <Link
          to={actionTo}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-5 text-sm font-semibold text-white transition hover:bg-deep active:scale-[0.98]"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
