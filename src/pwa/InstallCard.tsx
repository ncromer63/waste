import { useSyncExternalStore } from 'react';
import { Icon } from '../components/ui/Icon.tsx';
import { getInstallWay, promptInstall, subscribeInstall } from './install.ts';

/** Telefona kurma karti. Kurulu uygulamada ve kurulum desteklenmeyen tarayicida gorunmez. */
export function InstallCard() {
  const way = useSyncExternalStore(subscribeInstall, getInstallWay, () => 'none' as const);
  if (way === 'none') return null;
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] border border-brand/25 bg-support p-5">
      <img src="/icons/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="text-base font-semibold text-deep">WASTE’i telefonunuza ekleyin</h2>
        <p className="mt-0.5 text-sm text-ink/80">
          {way === 'ios'
            ? 'Safari’de Paylaş düğmesine dokunup “Ana Ekrana Ekle”yi seçin.'
            : 'Ana ekranınızdan tek dokunuşla, tam ekran açılır.'}
        </p>
      </div>
      {way === 'prompt' ? (
        <button
          type="button"
          onClick={() => void promptInstall()}
          className="inline-flex min-h-11 items-center gap-2 rounded-action bg-brand px-5 text-sm font-semibold text-white transition hover:bg-deep"
        >
          <Icon name="package-plus" className="h-4 w-4" />
          Uygulamayı kur
        </button>
      ) : null}
    </section>
  );
}
