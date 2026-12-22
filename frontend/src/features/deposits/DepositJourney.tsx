import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import type { DepositStatus } from '../../services/types.ts';

const STEPS: { label: string; icon: IconName }[] = [
  { label: 'Kaydedildi', icon: 'package-plus' },
  { label: 'Tartım', icon: 'scale' },
  { label: 'Puan', icon: 'award' },
];

/** Teslimin nerede oldugunu uc adimda gosterir. Reddedilen teslimde kullanilmaz. */
export function DepositJourney({ status }: { status: Exclude<DepositStatus, 'REJECTED'> }) {
  const reached = status === 'VERIFIED' ? 3 : 1;
  return (
    <ol aria-label="Teslim durumu" className="mt-4 grid grid-cols-3">
      {STEPS.map((step, i) => {
        const done = i < reached;
        const current = i === reached;
        return (
          <li key={step.label} aria-current={current ? 'step' : undefined} className="relative text-center">
            {i > 0 ? (
              <span
                aria-hidden="true"
                className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${done ? 'bg-brand' : 'bg-ink/15'}`}
              />
            ) : null}
            <span
              className={`relative mx-auto grid h-8 w-8 place-items-center rounded-full ${
                done
                  ? 'bg-brand text-white'
                  : current
                    ? 'bg-gold-soft text-gold ring-2 ring-gold/40'
                    : 'border border-ink/15 bg-white text-ink/60'
              }`}
            >
              <Icon name={step.icon} className="h-4 w-4" />
            </span>
            <span className={`mt-1.5 block text-xs font-medium ${done || current ? 'text-deep' : 'text-ink/75'}`}>
              {step.label}
              {current ? <span className="block font-normal text-gold">Sırada</span> : null}
              <span className="sr-only">{done ? ' (tamamlandı)' : ''}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
