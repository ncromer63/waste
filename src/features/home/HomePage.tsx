import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { ROLE_HOME } from '../../app/RequireRole.tsx';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { SystemStatusChip } from '../../components/ui/SystemStatusChip.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { api } from '../../services/api.ts';
import { formatCo2e, formatKg, formatKwh, formatNumber } from '../../services/format.ts';
import type { PublicStat, TransparencySummary } from '../../services/types.ts';

async function loadHomeData() {
  const [summary, stats] = await Promise.all([api.transparencySummary(), api.transparencyStats()]);
  return { summary, stats };
}

const STEPS = [
  {
    number: '01',
    title: 'Getir',
    description:
      'Tüketilemeyecek organik atıklarını (kabuk, posa, yemek artığı) ayrıştır ve en yakın toplama noktasına teslim talebi oluştur.',
  },
  {
    number: '02',
    title: 'Tartılsın ve doğrulansın',
    description:
      'Toplama noktasındaki görevli veya tartı sistemi gerçek ağırlığı ve kaliteyi doğrulayarak kaydı tek işlemde kesinleştirsin.',
  },
  {
    number: '03',
    title: 'Puan ve makbuz',
    description:
      'Hesabına WASTE puanı işlensin, teslimini sonradan kontrol edebileceğin, kişisel veri içermeyen bir makbuz verilsin.',
  },
];

const ORG_SECTORS = [
  {
    title: 'Kampüs',
    description: 'Yemekhane ve kafeteryalardan çıkan organik atıkları öğrenci topluluklarıyla ölçülebilir etkiye dönüştürün.',
  },
  {
    title: 'Belediye',
    description: 'Mahalle bazlı toplama noktalarının verisini günlük özetlerle vatandaşlara açık biçimde yayımlayın.',
  },
  {
    title: 'İşletme',
    description: 'Mutfak ve ofis kaynaklı organik atıkları düzenli takip edin, ekip içi takma adlı hedefler belirleyin.',
  },
  {
    title: 'Okul',
    description: 'Öğrencilerle sıfır israf kültürünü somut kilogram ve tahmini iklim göstergeleriyle görünür kılın.',
  },
  {
    title: 'Apartman',
    description: 'Site ve bina kompost veya toplama noktalarında komşularla ortak döngüsel katkı oluşturun.',
  },
];

export function HomeImpactSection({
  summary,
  stats,
}: {
  summary: TransparencySummary;
  stats: PublicStat[];
}) {
  return (
    <section aria-label="Canlı etki sayaçları ve kamu istatistikleri" className="space-y-10">
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">Canlı Etki</p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight text-deep sm:text-4xl">
              Kapanmış günlerin doğrulanmış toplamı
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {summary.includesDemoData ? <DemoBadge label="DEMO VERİ İÇERİR" /> : null}
            <span className="text-xs text-ink/70">
              {summary.days} kapanmış gün · Sürüm {summary.coefficientVersion}
            </span>
          </div>
        </div>

        {summary.suppressed ? (
          <div
            role="status"
            className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-8 text-center shadow-[var(--shadow-card)]"
          >
            <p className="text-lg font-semibold text-deep">Yeterli katılımcı olunca gösterilir</p>
            <p className="mx-auto mt-2 max-w-xl text-sm text-ink/75">
              Gizlilik eşiği gereği 5’ten az farklı katılımcının bulunduğu dönemlerde toplam sayılar gizlenir. Günlük
              kayıt özetleri Şeffaflık sayfasında yayımlanmaya devam eder.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]">
              <p className="text-xs font-medium text-ink/70">Doğrulanmış Toplam Atık</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-deep">
                {summary.verifiedKg !== null ? formatKg(summary.verifiedKg) : '—'}
              </p>
              <p className="mt-2 text-xs text-ink/70">Yalnızca tartılmış ve doğrulanmış kayıtlar</p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-brand/20 bg-support/60 p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink/75">Önlenen Emisyon</p>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-brand">Tahmini</span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-brand">
                {summary.co2eAvoidedKg !== null ? formatCo2e(summary.co2eAvoidedKg) : '—'}
              </p>
              <p className="mt-2 text-xs text-ink/75">Tahmini potansiyel iklim etkisi</p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink/70">Teorik Biyogaz Enerjisi</p>
                <span className="rounded-full bg-support px-2 py-0.5 text-xs font-medium text-deep">Tahmini</span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-deep">
                {summary.energyKwh !== null ? formatKwh(summary.energyKwh) : '—'}
              </p>
              <p className="mt-2 text-xs text-ink/70">Teorik brüt kimyasal enerji potansiyeli</p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]">
              <p className="text-xs font-medium text-ink/70">Kesinleşen Kayıt</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-deep">
                {summary.eventCount !== null ? formatNumber(summary.eventCount) : '—'}
              </p>
              <p className="mt-2 text-xs text-ink/70">Günlük kayıt özetine giren işlem</p>
            </div>
          </div>
        )}
      </div>

      {/* Turkiye baglami — kaynakli kamu istatistikleri */}
      {stats.length > 0 ? (
        <div className="space-y-4 border-t border-ink/10 pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="text-xl font-semibold tracking-tight text-deep">Türkiye Bağlamı</h3>
              <p className="mt-1 text-sm text-ink/75">
                TÜİK resmi istatistikleri; kaynak, yıl ve lisansıyla.
              </p>
            </div>
            <span className="rounded-full border border-ink/10 bg-white px-3 py-1 text-xs font-medium text-ink/75">
              Resmi istatistik · Kaynaklı
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {stats.map((stat) => (
              <article
                key={stat.key}
                className="flex flex-col justify-between rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink/70">{stat.year}</span>
                    <span className="rounded-full bg-support px-2.5 py-0.5 text-xs font-medium text-deep">
                      Resmi
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-deep">
                    {formatNumber(stat.value, 2)}{' '}
                    <span className="text-base font-medium text-ink/70">{stat.unit}</span>
                  </p>
                  <p className="mt-2 text-sm text-ink/85">{stat.label}</p>
                </div>

                <div className="mt-5 border-t border-ink/10 pt-3 text-xs text-ink/70">
                  <a
                    href={stat.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand underline decoration-brand/40 underline-offset-2 hover:text-deep"
                  >
                    {stat.source}
                  </a>
                  <span className="block pt-0.5">
                    Lisans: {stat.license} · Erişim: {stat.retrievedAt}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const { data, error, loading, refresh } = useResource(loadHomeData);

  const personalTo = user ? (user.role === 'CITIZEN' ? '/teslim' : ROLE_HOME[user.role]) : '/giris';
  const personalLabel = user ? (user.role === 'CITIZEN' ? 'Teslim oluştur' : 'Panelime git') : 'Bireysel başla';
  const corporateTo = user ? '/kurum' : '/giris?tab=corporate';

  return (
    <div className="space-y-20 pb-6">
      {/* 1) Hero */}
      <section className="grid items-center gap-10 pt-4 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            WASTE · Şeffaf Organik Atık Platformu
          </p>
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-deep sm:text-5xl lg:text-6xl">
            Bugünün atıkları, yarının enerjisi.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-ink/80 sm:text-lg">
            Belediyeler, kampüsler ve vatandaşlar için doğrulanmış organik atık takibi. Her teslim tartılır, tahmini
            iklim katkısı hesaplanır ve sonradan kontrol edebileceğiniz bir makbuz verilir.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={personalTo}
              className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {personalLabel}
            </Link>
            <Link
              to={corporateTo}
              className="rounded-full border border-ink/15 bg-white px-6 py-3 text-sm font-semibold text-deep transition hover:border-brand/35 hover:bg-support focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Kurumunu kaydet
            </Link>
          </div>
        </div>

        <div className="flex justify-center lg:col-span-5 lg:justify-end">
          <img
            src="/brand/WASTE_Sembol.png"
            alt="WASTE organik döngü sembolü"
            className="h-56 w-56 object-contain sm:h-72 sm:w-72"
          />
        </div>
      </section>

      {/* 2) Canli etki sayaclari + kamu istatistikleri */}
      <div className="border-t border-ink/10 pt-14">
        {error ? <ErrorAlert message={error} onRetry={refresh} /> : null}
        {loading ? (
          <LoadingState label="Canlı etki verileri yükleniyor…" />
        ) : data ? (
          <HomeImpactSection summary={data.summary} stats={data.stats} />
        ) : null}
      </div>

      {/* 3) Nasil calisir — 3 adim */}
      <section aria-labelledby="how-it-works-heading" className="space-y-8 border-t border-ink/10 pt-14">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Nasıl çalışır</p>
          <h2 id="how-it-works-heading" className="mt-1 text-3xl font-semibold tracking-tight text-deep sm:text-4xl">
            Üç sade adımda doğrulanmış katkı
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <article
              key={step.number}
              className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-7 shadow-[var(--shadow-card)]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-support text-xs font-semibold text-brand">
                {step.number}
              </span>
              <h3 className="mt-5 text-xl font-semibold tracking-tight text-deep">{step.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink/80">{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 4) Seffaf defter */}
      <section
        aria-labelledby="transparent-ledger-heading"
        className="rounded-[var(--radius-card)] border border-brand/15 bg-white p-8 shadow-[var(--shadow-card)] sm:p-12"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">Şeffaf Defter</p>
            <h2
              id="transparent-ledger-heading"
              className="text-3xl font-semibold tracking-tight text-deep sm:text-4xl"
            >
              Kayıtlar açık, kişisel bilgileriniz gizli.
            </h2>
            <p className="text-sm leading-relaxed text-ink/80 sm:text-base">
              Blokzincir mantığıyla çalışan defterde kayıtlar sonradan fark edilmeden değiştirilemez. Adınız ve
              e-postanız bu defterde yer almaz. Her günün özeti herkese açık yayımlanır; makbuzunuzu dilediğiniz zaman
              kendiniz kontrol edebilirsiniz.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
            <Link
              to="/seffaflik"
              className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Makbuzunu kendin doğrula
            </Link>
            <span className="text-xs text-ink/70">Giriş yapmadan günlük kayıtları inceleyin</span>
          </div>
        </div>
      </section>

      {/* 5) Kurumlar */}
      <section aria-labelledby="orgs-heading" className="space-y-8 border-t border-ink/10 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">Kurumlar</p>
            <h2 id="orgs-heading" className="mt-1 text-3xl font-semibold tracking-tight text-deep sm:text-4xl">
              Kampüsten belediyeye ortak etki
            </h2>
            <p className="mt-2 text-sm text-ink/80">
              Tek davet koduyla topluluğunuzu bir araya getirin; toplam doğrulanmış atığı ve takma adlı liderlik
              tablosunu tek panelden izleyin.
            </p>
          </div>
          <Link
            to={corporateTo}
            className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold text-deep transition hover:border-brand/35 hover:bg-support"
          >
            Kurum panelini aç
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ORG_SECTORS.map((sector) => (
            <article
              key={sector.title}
              className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]"
            >
              <h3 className="text-base font-semibold text-deep">{sector.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-ink/75">{sector.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 6) Sade CTA + Sistem durumu */}
      <section className="flex flex-col items-center rounded-[var(--radius-card)] border border-ink/10 bg-support/55 px-6 py-12 text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-deep sm:text-4xl">
          İlk doğrulanmış tesliminle başla.
        </h2>
        <p className="mt-3 max-w-lg text-sm text-ink/80">
          Ücretsiz bireysel hesap açın veya kurumunuzu birkaç saniyede kaydedin. Verilerinizin nasıl işlendiğini KVKK Aydınlatma Metni’nde görebilirsiniz.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={personalTo}
            className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {personalLabel}
          </Link>
          <Link
            to="/seffaflik"
            className="rounded-full border border-ink/15 bg-white px-6 py-3 text-sm font-semibold text-deep transition hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Şeffaflık defterini gör
          </Link>
        </div>
        <div className="mt-8">
          <SystemStatusChip />
        </div>
      </section>
    </div>
  );
}
