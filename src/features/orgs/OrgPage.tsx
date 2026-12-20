import { useEffect, useState, type FormEvent } from 'react';
import { DemoBadge, ORG_TYPE_LABELS } from '../../components/ui/Badges.tsx';
import { CopyButton } from '../../components/ui/CopyButton.tsx';
import { CountUp } from '../../components/ui/CountUp.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { useReveal } from '../../hooks/useReveal.ts';
import { api, errorMessage } from '../../services/api.ts';
import { cacheWriter, cachedResource } from '../../services/resource.ts';
import { formatCo2e, formatDate, formatDateTime, formatKg, formatKwh, formatPoints } from '../../services/format.ts';
import type { Membership, OrgDashboard, OrgInvite, OrganizationType } from '../../services/types.ts';

export const ORG_TYPE_ICONS: Record<OrganizationType, IconName> = {
  KAMPUS: 'graduation-cap',
  BELEDIYE: 'landmark',
  ISLETME: 'store',
  OKUL: 'school',
  APARTMAN: 'house',
};

const ORG_TYPE_OPTIONS: OrganizationType[] = ['KAMPUS', 'BELEDIYE', 'ISLETME', 'OKUL', 'APARTMAN'];

export function OrgInviteBanner({
  invite,
  onDismiss,
}: {
  invite: OrgInvite;
  onDismiss?: () => void;
}) {
  return (
    <div
      role="status"
      className="space-y-3 rounded-2xl border border-brand/25 bg-support/75 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">Yeni Davet Kodu</p>
          <p className="mt-1 text-xs text-deep">
            Bu davet kodu <strong>yalnızca bir kez gösterilir</strong>; kapattıktan sonra tekrar görüntülenemez. Şimdi
            kopyalayıp üyelerinizle paylaşın.
          </p>
        </div>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full border border-ink/15 bg-white px-3 py-1 text-xs font-medium text-deep hover:bg-canvas"
          >
            Kapat
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/20 bg-white px-4 py-3">
        <code className="font-mono text-lg font-semibold tracking-wider text-deep">{invite.code}</code>
        <CopyButton value={invite.code} label="Kodu Kopyala" />
      </div>

      <p className="text-xs text-ink/75">Son geçerlilik: {formatDateTime(invite.expiresAt)}</p>
    </div>
  );
}

/** Sozlesme gizlilik esigi: 5'ten az aktif uyede toplamlar ve uye siralamasi gosterilmez. */
export const ORG_PRIVACY_MIN_MEMBERS = 5;

export function OrgDashboardPanel({
  dashboard,
  role,
  invite,
  invitePending,
  onCreateInvite,
  onDismissInvite,
}: {
  dashboard: OrgDashboard;
  role: Membership['role'];
  invite: OrgInvite | null;
  invitePending?: boolean;
  onCreateInvite?: () => void;
  onDismissInvite?: () => void;
}) {
  const belowThreshold = dashboard.memberCount < ORG_PRIVACY_MIN_MEMBERS;
  const leaderKg = Math.max(0, ...dashboard.leaderboard.map((entry) => entry.verifiedKg));
  return (
    <section
      aria-label="Kurum etki paneli"
      className="space-y-6 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-support px-2.5 py-0.5 text-xs font-semibold text-brand">
              <Icon name={ORG_TYPE_ICONS[dashboard.organization.type]} className="h-3.5 w-3.5" />
              {ORG_TYPE_LABELS[dashboard.organization.type]}
            </span>
            <span className="rounded-full border border-ink/10 bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink/80">
              {role === 'ORG_ADMIN' ? 'Kurum Yöneticisi' : 'Üye'}
            </span>
            {dashboard.includesDemoData ? <DemoBadge /> : null}
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-deep">
            {dashboard.organization.name}
          </h2>
          <p className="mt-1 text-xs text-ink/70">
            {dashboard.memberCount} üye · Katsayı sürümü: {dashboard.coefficientVersion}
          </p>
        </div>

        {role === 'ORG_ADMIN' && onCreateInvite ? (
          <button
            type="button"
            disabled={invitePending}
            onClick={onCreateInvite}
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-50"
          >
            {invitePending ? 'Üretiliyor…' : 'Davet Kodu Üret'}
          </button>
        ) : null}
      </div>

      {invite ? <OrgInviteBanner invite={invite} onDismiss={onDismissInvite} /> : null}

      {belowThreshold ? (
        <div role="status" className="rounded-2xl border border-ink/10 bg-canvas p-4 text-sm text-deep">
          <strong>Gizlilik eşiği:</strong> 5'ten az aktif üye olduğu için üye sıralaması gösterilmiyor; kurum toplamları da gizlidir. Üye
          sayısı 5’e ulaşınca görünür.
        </div>
      ) : (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-ink/10 bg-canvas p-4">
          <p className="text-xs text-ink/70">Doğrulanmış Atık</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-deep">
            <CountUp value={dashboard.verifiedKg} format={formatKg} />
          </p>
        </div>
        <div className="rounded-2xl border border-brand/20 bg-support/60 p-4">
          <p className="text-xs text-ink/75">Önlenen Emisyon (Tahmini)</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-brand">
            <CountUp value={dashboard.co2eAvoidedKg} format={formatCo2e} />
          </p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-canvas p-4">
          <p className="text-xs text-ink/70">Teorik Enerji (Tahmini)</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-deep">
            <CountUp value={dashboard.energyKwh} format={formatKwh} />
          </p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-canvas p-4">
          <p className="text-xs text-ink/70">Toplam Puan</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-deep">
            <CountUp value={dashboard.points} format={formatPoints} />
          </p>
          <p className="mt-0.5 text-xs text-ink/70">{dashboard.memberCount} aktif üye</p>
        </div>
      </div>
      )}

      {/* Takma adli liderlik tablosu */}
      <div className="space-y-3 border-t border-ink/10 pt-5">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-deep">Takma Adlı Liderlik Tablosu</h3>
          <p className="text-xs text-ink/75">
            Gizlilik için gerçek ad veya e-posta gösterilmez; yalnızca anonim takma adlar listelenir.
          </p>
        </div>

        {belowThreshold ? null : dashboard.leaderboard.length === 0 ? (
          <EmptyState
            title="Henüz sıralama verisi yok"
            description="Kurum üyelerinin teslimleri doğrulandıkça takma adlı sıralama burada görünür."
          />
        ) : (
          <div className="overflow-x-auto">
            <table aria-label="Takma adlı kurum liderlik tablosu" className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-xs text-ink/70">
                  <th className="py-2 pr-3 font-semibold">Sıra</th>
                  <th className="py-2 pr-3 font-semibold w-full">Takma Ad</th>
                  <th className="whitespace-nowrap py-2 text-right font-semibold">Doğrulanmış Atık</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {dashboard.leaderboard.map((entry, idx) => (
                  <tr key={`${entry.alias}-${idx}`}>
                    <td className="w-14 py-3 pr-3">
                      <span
                        className={`inline-grid h-8 min-w-8 place-items-center rounded-full px-1.5 text-xs font-semibold tabular-nums ${
                          idx === 0 ? 'bg-gold text-white' : idx < 3 ? 'bg-gold-soft text-gold' : 'bg-ink/5 text-ink/80'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-medium text-deep">
                      {entry.alias}
                      <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-support">
                        <span
                          className="grow-x block h-full rounded-full bg-leaf"
                          style={{ width: `${leaderKg > 0 ? Math.min(100, (entry.verifiedKg / leaderKg) * 100) : 0}%` }}
                        />
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3 text-right font-semibold text-brand tabular-nums">
                      {formatKg(entry.verifiedKg)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export function OrgPage() {
  const { data: memberships, error: loadError, loading, refresh } = useResource(api.myOrgs);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(memberships?.[0]?.organization.id ?? null);
  const [dashboard, setDashboard] = useState<OrgDashboard | null>(() => cachedResource(`org:${selectedOrgId}`));
  const [dashError, setDashError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [invite, setInvite] = useState<OrgInvite | null>(null);
  const { pending: invitePending, error: inviteError, run: runInvite, clearError: clearInviteError } = useSubmit();

  // Kurum olustur formu
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<OrganizationType>('KAMPUS');
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const { pending: createPending, error: createError, run: runCreate, clearError: clearCreateError } = useSubmit();

  // Davet koduyla katil formu
  const [joinCode, setJoinCode] = useState('');
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const { pending: joinPending, error: joinError, run: runJoin, clearError: clearJoinError } = useSubmit();

  // Ilk kurumu otomatik sec
  useEffect(() => {
    if (!memberships) return;
    if (memberships.length === 0) {
      setSelectedOrgId(null);
      setDashboard(null);
      return;
    }
    setSelectedOrgId((prev) => {
      if (prev && memberships.some((m) => m.organization.id === prev)) return prev;
      return memberships[0]!.organization.id;
    });
  }, [memberships]);

  // Secili kurumun panelini yukle
  useEffect(() => {
    if (!selectedOrgId) {
      setDashboard(null);
      return;
    }
    let active = true;
    // Baska kurumun verisi, yeni kurumun panelinde (veya hatasinda) gorunmesin.
    setDashboard((prev) => (prev?.organization.id === selectedOrgId ? prev : cachedResource(`org:${selectedOrgId}`)));
    const remember = cacheWriter(`org:${selectedOrgId}`);
    setDashError(null);
    setInvite(null);
    clearInviteError();
    api
      .orgDashboard(selectedOrgId)
      .then((res) => {
        if (!active) return;
        remember(res);
        setDashboard(res);
      })
      .catch((err: unknown) => {
        if (active) setDashError(errorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [selectedOrgId, reloadKey, clearInviteError]);

  const selectedMembership = memberships?.find((m) => m.organization.id === selectedOrgId) ?? null;

  function handleRefresh() {
    refresh();
    setReloadKey((k) => k + 1);
  }

  const success = createSuccess ?? joinSuccess;
  const successRef = useReveal<HTMLDivElement>(success);

  function handleCreateOrg(e: FormEvent) {
    e.preventDefault();
    setCreateSuccess(null);
    setJoinSuccess(null);
    clearCreateError();
    const trimmed = orgName.trim();
    void runCreate(async () => {
      const created = await api.createOrg({ name: trimmed, type: orgType });
      setOrgName('');
      setCreateSuccess(`“${created.name}” oluşturuldu; kurum yöneticisi olarak eklendiniz.`);
      setSelectedOrgId(created.id);
      refresh();
    });
  }

  function handleJoinOrg(e: FormEvent) {
    e.preventDefault();
    setJoinSuccess(null);
    setCreateSuccess(null);
    clearJoinError();
    const trimmed = joinCode.trim();
    void runJoin(async () => {
      const membership = await api.joinOrg({ code: trimmed });
      setJoinCode('');
      setJoinSuccess(`“${membership.organization.name}” kurumuna üye oldunuz.`);
      setSelectedOrgId(membership.organization.id);
      refresh();
    });
  }

  function handleCreateInvite() {
    if (!selectedOrgId) return;
    clearInviteError();
    void runInvite(async () => {
      const generated = await api.createOrgInvite(selectedOrgId);
      setInvite(generated);
    });
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Kurumsal Katkı</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-deep sm:text-4xl">Kurumlarım</h1>
          <p className="mt-2 text-sm text-ink/80">
            Kampüs, belediye, işletme, okul veya apartman topluluğu oluşturun ya da davet koduyla mevcut bir kuruma
            katılın.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-medium text-deep transition hover:bg-support"
        >
          <Icon name="refresh-cw" className="h-3.5 w-3.5" />
          Yenile
        </button>
      </div>

      {loadError ? <ErrorAlert message={loadError} onRetry={refresh} /> : null}

      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className={success ? 'rounded-2xl border border-brand/25 bg-support p-4 text-sm text-deep outline-none' : 'sr-only'}
      >
        {success}
      </div>

      {loading ? (
        <LoadingState label="Kurum üyelikleriniz yükleniyor…" />
      ) : memberships ? (
        <div className="space-y-6">
          {memberships.length === 0 ? (
            <EmptyState
              title="Henüz bir kuruma üye değilsiniz"
              description="Aşağıdan yeni bir kurum oluşturabilir veya kurum yöneticinizden aldığınız davet koduyla katılabilirsiniz."
            />
          ) : (
            <>
              <div className="flex flex-wrap gap-2.5" role="group" aria-label="Üyesi olduğum kurumlar">
                {memberships.map((m) => {
                  const active = m.organization.id === selectedOrgId;
                  return (
                    <button
                      key={m.organization.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedOrgId(m.organization.id)}
                      className={`rounded-full border px-4 py-2 text-left text-xs font-semibold transition ${
                        active
                          ? 'border-brand bg-brand text-white'
                          : 'border-ink/15 bg-white text-deep hover:bg-support'
                      }`}
                    >
                      <span>{m.organization.name}</span>
                      <span className={`ml-2 font-normal ${active ? 'text-white/85' : 'text-ink/70'}`}>
                        · {ORG_TYPE_LABELS[m.organization.type]} ({formatDate(m.joinedAt)})
                      </span>
                    </button>
                  );
                })}
              </div>

              {inviteError ? <ErrorAlert message={inviteError} /> : null}
              {dashError ? <ErrorAlert message={dashError} onRetry={handleRefresh} /> : null}

              {!dashboard && !dashError ? (
                <LoadingState label="Kurum paneli yükleniyor…" />
              ) : dashboard && selectedMembership ? (
                <OrgDashboardPanel
                  dashboard={dashboard}
                  role={selectedMembership.role}
                  invite={invite}
                  invitePending={invitePending}
                  onCreateInvite={handleCreateInvite}
                  onDismissInvite={() => setInvite(null)}
                />
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {/* Kurum olustur & Kodla katil formlari */}
      <div hidden={loading} className="grid gap-6 border-t border-ink/10 pt-8 md:grid-cols-2">
        <form
          onSubmit={handleCreateOrg}
          className="space-y-4 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]"
        >
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-deep">Yeni Kurum Oluştur</h2>
            <p className="mt-1 text-xs text-ink/75">
              Kurumu oluşturduğunuzda otomatik olarak Kurum Yöneticisi olursunuz.
            </p>
          </div>

          {createError ? <ErrorAlert message={createError} /> : null}

          <div>
            <label htmlFor="org-create-name" className="block text-sm font-medium text-deep">
              Kurum Adı
            </label>
            <input
              id="org-create-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Örn. Yeşil Kampüs Topluluğu"
              className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div>
            <label htmlFor="org-create-type" className="block text-sm font-medium text-deep">
              Kurum Türü
            </label>
            <select
              id="org-create-type"
              value={orgType}
              onChange={(e) => setOrgType(e.target.value as OrganizationType)}
              className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              {ORG_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {ORG_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={createPending}
            className="w-full rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-50"
          >
            {createPending ? 'Oluşturuluyor…' : 'Kurum Oluştur'}
          </button>
        </form>

        <form
          onSubmit={handleJoinOrg}
          className="space-y-4 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]"
        >
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-deep">Davet Koduyla Katıl</h2>
            <p className="mt-1 text-xs text-ink/75">
              Kurum yöneticinizden aldığınız davet kodunu girerek topluluğa katılın.
            </p>
          </div>

          {joinError ? <ErrorAlert message={joinError} /> : null}

          <div>
            <label htmlFor="org-join-code" className="block text-sm font-medium text-deep">
              Davet Kodu
            </label>
            <input
              id="org-join-code"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              minLength={8}
              maxLength={64}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Örn. BELEDIYE2026"
              className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <button
            type="submit"
            disabled={joinPending}
            className="w-full rounded-full border border-brand bg-white px-5 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand hover:text-white disabled:opacity-50"
          >
            {joinPending ? 'Katılınıyor…' : 'Kuruma Katıl'}
          </button>
        </form>
      </div>
    </div>
  );
}
