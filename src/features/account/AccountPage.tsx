import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { RoleBadge } from '../../components/ui/Badges.tsx';
import { ErrorAlert } from '../../components/ui/Feedback.tsx';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { api } from '../../services/api.ts';

/** Turkce klavyede buyuk i noktali yazilir; ikisi de ayni niyettir. */
export const confirmsErase = (text: string): boolean => text.trim().replace('İ', 'I') === 'SIL';

export function EraseAccountSection({
  confirmText,
  onConfirmTextChange,
  pending,
  error,
  onSubmit,
}: {
  confirmText: string;
  onConfirmTextChange: (value: string) => void;
  pending: boolean;
  error: string | null;
  onSubmit: (e: FormEvent) => void;
}) {
  const canErase = confirmsErase(confirmText) && !pending;

  return (
    <section
      aria-labelledby="erase-account-heading"
      className="space-y-4 rounded-[var(--radius-card)] border border-danger/25 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-danger">KVKK md. 7 · Silme Hakkı</p>
        <h2 id="erase-account-heading" className="mt-1 text-2xl font-semibold tracking-tight text-deep">
          Verilerimi Sil
        </h2>
      </div>

      <div role="note" className="rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
        <strong>Dikkat — bu işlem geri alınamaz.</strong> Onayladığınızda adınız, e-posta adresiniz ve hesap
        bilgileriniz silinir veya anonimleştirilir; defter taahhüt anahtarınız kalıcı olarak yok edilir
        (kripto-parçalama), mevcut puan bakiyeniz sıfırlanır ve oturumunuz kapatılır.
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {error ? <ErrorAlert message={error} /> : null}

        <div>
          <label htmlFor="erase-confirm" className="block text-sm font-medium text-deep">
            Devam etmek için büyük harfle <code>SİL</code> yazın
          </label>
          <input
            id="erase-confirm"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            value={confirmText}
            onChange={(e) => onConfirmTextChange(e.target.value)}
            placeholder="SİL"
            className="mt-1.5 w-full max-w-xs rounded-2xl border border-ink/20 bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink focus:border-danger focus:outline-none focus:ring-2 focus:ring-danger/20"
          />
        </div>

        <button
          type="submit"
          disabled={!canErase}
          className="rounded-full bg-danger px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
        >
          {pending ? 'Siliniyor…' : 'Verilerimi Kalıcı Olarak Sil'}
        </button>
      </form>
    </section>
  );
}

/**
 * Silme basarili oldu: hesap artik yok. Oturum kapatma hata verse bile (ag, 5xx) yerel oturum
 * durumu temizlenir (refreshUser kullaniciyi null yapar) ve kullanici ana sayfaya gider.
 */
export async function finishAfterErase(cleanups: Array<() => Promise<unknown>>, goHome: () => void): Promise<void> {
  for (const cleanup of cleanups) {
    try {
      await cleanup();
    } catch {
      // Hesap silindi; temizlik hatasi sonucu degistirmez.
    }
  }
  goHome();
}

export function AccountPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [confirmText, setConfirmText] = useState('');
  const { pending, error, run } = useSubmit();

  function handleErase(e: FormEvent) {
    e.preventDefault();
    if (!confirmsErase(confirmText)) return;
    void run(async () => {
      await api.eraseMe({ confirm: 'SIL' });
      await finishAfterErase([logout, refreshUser], () => navigate('/'));
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">Hesap ve Gizlilik</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-deep sm:text-4xl">Hesabım</h1>
        <p className="mt-2 text-sm text-ink/80">
          Profil bilgilerinizi görüntüleyin ve KVKK kapsamındaki silme hakkınızı doğrudan yönetin.
        </p>
      </div>

      {user ? (
        <section
          aria-label="Profil özeti"
          className="space-y-5 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-deep">{user.name}</h2>
              <p className="mt-1 text-sm text-ink/75">{user.email}</p>
            </div>
            <RoleBadge role={user.role} />
          </div>

          <div className="flex flex-wrap gap-2.5 border-t border-ink/10 pt-4 text-xs">
            {user.role === 'CITIZEN' ? (
              <Link
                to="/cuzdan"
                className="rounded-full border border-ink/15 bg-canvas px-4 py-2 font-semibold text-deep transition hover:bg-support"
              >
                Cüzdan ve Makbuzlar
              </Link>
            ) : null}
            <Link
              to="/kurum"
              className="rounded-full border border-ink/15 bg-canvas px-4 py-2 font-semibold text-deep transition hover:bg-support"
            >
              Kurumlarım
            </Link>
            <Link
              to="/kvkk"
              className="rounded-full border border-ink/15 bg-canvas px-4 py-2 font-semibold text-deep transition hover:bg-support"
            >
              KVKK Aydınlatma Metni
            </Link>
          </div>
        </section>
      ) : null}

      <EraseAccountSection
        confirmText={confirmText}
        onConfirmTextChange={setConfirmText}
        pending={pending}
        error={error}
        onSubmit={handleErase}
      />
    </div>
  );
}
