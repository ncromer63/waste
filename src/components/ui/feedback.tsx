import type { ReactNode } from 'react';
import { Button } from './controls.tsx';

export function Loading() {
  return (
    <p role="status" className="py-6 text-ink/80">
      Yükleniyor…
    </p>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-white p-3">
      <p className="text-danger">{message}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          Tekrar dene
        </Button>
      ) : null}
    </div>
  );
}

export function SuccessNotice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-lg border border-accent bg-support p-3 text-deep">
      {children}
    </p>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-xl bg-support p-5">
      <img src="/brand/WASTE_Sembol.png" alt="" width={249} height={219} className="h-12 w-auto" />
      <div>
        <p className="font-semibold text-deep">{title}</p>
        {children ? <div className="mt-1 text-sm text-ink">{children}</div> : null}
      </div>
    </div>
  );
}

/** Demo ve simule veri renkle ve metinle ayrilir (MIMARI.md §9.5). */
export function DemoTag() {
  return (
    <span className="inline-block rounded border border-dashed border-ink px-1.5 py-0.5 text-xs font-bold text-ink">
      DEMO
    </span>
  );
}
