import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { ROLE_HOME } from '../../app/RequireRole.tsx';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { CountUp } from '../../components/ui/CountUp.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { SystemStatusChip } from '../../components/ui/SystemStatusChip.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { api } from '../../services/api.ts';
import { InstallCard } from '../../pwa/InstallCard.tsx';
import { QrShareCard } from '../jury/QrShareCard.tsx';
import { formatCo2e, formatDate, formatKg, formatKwh, formatNumber } from '../../services/format.ts';
import type { OrganizationType, PublicStat, TransparencySummary } from '../../services/types.ts';
import { ORG_TYPE_ICONS } from '../orgs/OrgPage.tsx';

async function loadHomeData() {
  const [summary, stats] = await Promise.all([api.transparencySummary(), api.transparencyStats()]);
  return { summary, stats };
}

const STEPS: { number: string; icon: IconName; title: string; description: string }[] = [
  {
    number: '1',
    icon: 'package-plus',
    title: 'Getir',
    description:
      'Tüketilemeyecek organik atıklarınızı (kabuk, posa, yemek artığı) ayrıştırın ve en yakın toplama noktasına teslim talebi oluşturun.',
  },
  {
    number: '2',
    icon: 'scale',
    title: 'Tartılsın ve doğrulansın',
    description:
      'Toplama noktasındaki görevli veya tartı sistemi gerçek ağırlığı ve kaliteyi doğrulayarak kaydı tek işlemde kesinleştirsin.',
  },
  {
    number: '3',
    icon: 'award',
    title: 'Puan ve makbuz',
    description:
      'Hesabınıza WASTE puanı işlensin, tesliminizi sonradan kontrol edebileceğiniz, kişisel veri içermeyen bir makbuz verilsin.',
  },
];

const HERO_STOPS: { label: string; icon: IconName; tone: string; position: string }[] = [
  { label: 'Getir', icon: 'leaf', tone: 'bg-support text-brand', position: 'left-1/2 top-0 -translate-x-1/2' },
  { label: 'Tartılsın', icon: 'scale', tone: 'bg-lagoon-soft text-lagoon', position: 'bottom-8 right-0' },
  { label: 'Kazan', icon: 'award', tone: 'bg-gold-soft text-gold', position: 'bottom-8 left-0' },
];

const ORG_SECTORS: { type: OrganizationType; title: string; description: string }[] = [
  {
    type: 'KAMPUS',
    title: 'Kampüs',
    description: 'Yemekhane ve kafeteryalardan çıkan organik atıkları öğrenci topluluklarıyla ölçülebilir etkiye dönüştürün.',
  },
  {
    type: 'BELEDIYE',
    title: 'Belediye',
    description: 'Mahalle bazlı toplama noktalarının verisini günlük özetlerle vatandaşlara açık biçimde yayımlayın.',
  },
  {
    type: 'ISLETME',
    title: 'İşletme',
    description: 'Mutfak ve ofis kaynaklı organik atıkları düzenli takip edin, ekip içi takma adlı hedefler belirleyin.',
  },
  {
    type: 'OKUL',
    title: 'Okul',
    description: 'Öğrencilerle sıfır israf kültürünü somut kilogram ve tahmini iklim göstergeleriyle görünür kılın.',
  },
  {
    type: 'APARTMAN',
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
                {summary.verifiedKg !== null ? <CountUp value={summary.verifiedKg} format={formatKg} /> : '—'}
              </p>
              <p className="mt-2 text-xs text-ink/70">Yalnızca tartılmış ve doğrulanmış kayıtlar</p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-brand/20 bg-support/60 p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink/75">Önlenen Emisyon</p>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-brand">Tahmini</span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-brand">
                {summary.co2eAvoidedKg !== null ? <CountUp value={summary.co2eAvoidedKg} format={formatCo2e} /> : '—'}
              </p>
              <p className="mt-2 text-xs text-ink/75">Tahmini potansiyel iklim etkisi</p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink/70">Teorik Biyogaz Enerjisi</p>
                <span className="rounded-full bg-support px-2 py-0.5 text-xs font-medium text-deep">Tahmini</span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-deep">
                {summary.energyKwh !== null ? <CountUp value={summary.energyKwh} format={formatKwh} /> : '—'}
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
                    Lisans: {stat.license} · Erişim: {formatDate(stat.retrievedAt)}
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
  const personalLabel = user ? (user.role === 'CITIZEN' ? 'Teslim oluştur' : 'Panelime git') : 'Giriş yap veya kayıt ol';
  const corporateTo = user ? '/kurum' : '/giris?tab=corporate';

  return (
    <div className="space-y-16 pb-6 sm:space-y-20">
      {/* 1) Hero */}
      <section className="forest-panel relative grid items-center gap-10 overflow-hidden rounded-[var(--radius-card)] px-6 py-10 text-white sm:px-10 sm:py-14 lg:grid-cols-12 lg:gap-8 lg:px-14">
        <div className="space-y-6 lg:col-span-7">
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Bugünün atıkları, yarının enerjisi.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Mutfağınızdan çıkan kabuğu, posayı getirin. Her teslim tartılır, tahmini iklim katkısı hesaplanır ve
            sonradan kontrol edebileceğiniz bir makbuz verilir.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={personalTo}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-deep transition hover:bg-white"
            >
              {personalLabel}
              <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
            <Link
              to={corporateTo}
              className="rounded-full border border-white/35 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Kurumunuzu kaydedin
            </Link>
          </div>
        </div>

        {/* Sembolun cevresinde dongu: getir, tart, kazan */}
        <div className="relative mx-auto h-72 w-72 sm:h-80 sm:w-80 lg:col-span-5">
          <span aria-hidden="true" className="absolute inset-4 rounded-full border border-dashed border-white/30" />
          <div className="absolute inset-12 grid place-items-center rounded-full bg-white">
            <img
              src="/brand/WASTE_Sembol.png"
              alt="WASTE organik döngü sembolü"
              className="h-[78%] w-[78%] object-contain"
            />
          </div>
          {HERO_STOPS.map((stop) => (
            <span
              key={stop.label}
              className={`absolute inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3.5 text-sm font-semibold text-deep shadow-lg ${stop.position}`}
            >
              <span className={`grid h-8 w-8 place-items-center rounded-full ${stop.tone}`}>
                <Icon name={stop.icon} className="h-4 w-4" />
              </span>
              {stop.label}
            </span>
          ))}
        </div>
      </section>

      <InstallCard />
      <QrShareCard />

      {/* 2) Canli etki sayaclari + kamu istatistikleri */}
      <div className="border-t border-ink/10 pt-14">
        {error ? <ErrorAlert message={error} onRetry={refresh} /> : null}
        {loading ? (
          <LoadingState compact label="Canlı etki verileri yükleniyor…" />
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
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-white">
                  <Icon name={step.icon} className="h-6 w-6" />
                </span>
                <span aria-hidden="true" className="text-4xl font-semibold tabular-nums text-brand/25">
                  {step.number}
                </span>
              </div>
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
              Makbuzunuzu kendiniz doğrulayın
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
            {user ? 'Kurumlarıma git' : 'Kurumsal hesap aç'}
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ORG_SECTORS.map((sector) => (
            <article
              key={sector.title}
              className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-support text-brand">
                <Icon name={ORG_TYPE_ICONS[sector.type]} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-deep">{sector.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-ink/75">{sector.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 6) Sade CTA + Sistem durumu */}
      <section className="forest-panel flex flex-col items-center rounded-[var(--radius-card)] px-6 py-14 text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          İlk doğrulanmış tesliminizle başlayın.
        </h2>
        <p className="mt-3 max-w-lg text-sm text-white/85">
          Ücretsiz bireysel hesap açın veya kurumunuzu birkaç saniyede kaydedin. Verilerinizin nasıl işlendiğini KVKK Aydınlatma Metni’nde görebilirsiniz.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={personalTo}
            className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-deep transition hover:bg-white"
          >
            {personalLabel}
          </Link>
          <Link
            to="/seffaflik"
            className="rounded-full border border-white/35 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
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
