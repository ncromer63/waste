import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { ROLE_HOME } from '../../app/RequireRole.tsx';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { CountUp } from '../../components/ui/CountUp.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { PlantArt } from '../../components/ui/PlantArt.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { api } from '../../services/api.ts';
import { InstallCard } from '../../pwa/InstallCard.tsx';
import { QrShareCard } from '../jury/QrShareCard.tsx';
import { formatCo2e, formatDate, formatKg, formatKwh, formatNumber } from '../../services/format.ts';
import type { LoyaltyLevel, OrganizationType, PublicStat, TransparencySummary } from '../../services/types.ts';
import { GrowScene } from './GrowScene.tsx';
import { BinArt, PointsArt, ReceiptArt, ScaleArt } from './StepArt.tsx';
import { ORG_TYPE_ICONS } from '../orgs/OrgPage.tsx';

async function loadHomeData() {
  const [summary, stats] = await Promise.all([api.transparencySummary(), api.transparencyStats()]);
  return { summary, stats };
}

const STEPS = [
  {
    Art: BinArt,
    title: 'Getirin',
    description:
      'Kabuk, posa, yemek artığı gibi tüketilemeyecek atıkları ayırın ve en yakın toplama noktası için teslim talebi oluşturun.',
  },
  {
    Art: ScaleArt,
    title: 'Tartılsın',
    description: 'Görevli veya tartı sistemi gerçek ağırlığı ve kaliteyi doğrular. Kayıt tek işlemde kesinleşir.',
  },
  {
    Art: PointsArt,
    title: 'Kazanın',
    description:
      'WASTE puanınız hesabınıza işlenir. Yanında, sonradan kontrol edebileceğiniz ve kişisel veri içermeyen bir makbuz gelir.',
  },
];

const LEVELS: LoyaltyLevel[] = ['FIDAN', 'FILIZ', 'AGAC', 'ORMAN'];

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
  const rows = [
    {
      label: 'Önlenen emisyon',
      note: 'Tahmini',
      value: summary.co2eAvoidedKg !== null ? <CountUp inView value={summary.co2eAvoidedKg} format={formatCo2e} /> : '—',
    },
    {
      label: 'Teorik biyogaz enerjisi',
      note: 'Tahmini, brüt kimyasal potansiyel',
      value: summary.energyKwh !== null ? <CountUp inView value={summary.energyKwh} format={formatKwh} /> : '—',
    },
    {
      label: 'Kesinleşen kayıt',
      note: 'Günlük özete giren işlem',
      value: summary.eventCount !== null ? formatNumber(summary.eventCount) : '—',
    },
  ];
  const sharedSource = stats.length > 0 && stats.every((s) => s.source === stats[0]!.source) ? stats[0]! : null;

  return (
    <section aria-label="Canlı etki sayaçları ve kamu istatistikleri" className="space-y-20">
      <div className="bleed bg-soil text-white">
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:pb-28 sm:pt-16">
          {summary.suppressed ? (
            <div role="status">
              <h2 className="text-4xl font-semibold">Yeterli katılımcı olunca gösterilir</h2>
              <p className="mt-3 max-w-xl text-base text-white/85">
                Gizlilik eşiği gereği 5’ten az farklı katılımcının bulunduğu dönemlerde toplam sayılar gizlenir. Günlük
                kayıt özetleri Şeffaflık sayfasında yayımlanmaya devam eder.
              </p>
            </div>
          ) : (
            <div className="grid items-end gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="depth-in font-display text-7xl font-bold leading-none tracking-tight text-accent sm:text-9xl">
                  {summary.verifiedKg !== null ? <CountUp inView value={summary.verifiedKg} format={formatKg} /> : '—'}
                </p>
                <h2 className="mt-5 max-w-lg text-2xl font-semibold sm:text-3xl">
                  organik atık çöpe gitmedi; tartıldı ve doğrulandı.
                </h2>
                <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-white/85">
                  {summary.includesDemoData ? <DemoBadge label="DEMO VERİ İÇERİR" /> : null}
                  {summary.days} kapanmış günün toplamı, katsayı sürümü {summary.coefficientVersion}
                </p>
              </div>
              <dl className="divide-y divide-white/20 border-y border-white/20 lg:col-span-5">
                {rows.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-4 py-4">
                    <dt className="text-base font-medium">
                      {row.label}
                      <span className="block text-xs font-normal text-white/80">{row.note}</span>
                    </dt>
                    <dd className="shrink-0 font-display text-2xl font-semibold tabular-nums text-gold-bright">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Turkiye baglami: kaynakli kamu istatistikleri */}
      {stats.length > 0 ? (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-3xl font-semibold text-deep sm:text-4xl">Türkiye’de tablo bu</h2>
            <p className="mt-3 max-w-sm text-base text-ink/80">Sayılar resmi istatistiktir, bizim ölçümümüz değildir.</p>
            {sharedSource ? <StatSource stat={sharedSource} /> : null}
          </div>
          <ul className="divide-y divide-ink/15 border-y border-ink/15 lg:col-span-8">
            {stats.map((stat) => (
              <li key={stat.key} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:items-baseline">
                <p className="font-display text-4xl font-bold tracking-tight text-deep sm:text-5xl">
                  {formatNumber(stat.value, 2)}{' '}
                  <span className="font-sans text-base font-medium tracking-normal text-ink/75">{stat.unit}</span>
                </p>
                <div>
                  <p className="text-base text-ink">
                    {stat.label} ({stat.year})
                  </p>
                  {sharedSource ? null : <StatSource stat={stat} />}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function StatSource({ stat }: { stat: PublicStat }) {
  return (
    <p className="mt-3 text-xs text-ink/75">
      <a
        href={stat.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-brand underline decoration-brand/40 underline-offset-2 hover:text-deep"
      >
        {stat.source}
      </a>
      <span className="block pt-0.5">
        {stat.license}. Erişim: {formatDate(stat.retrievedAt)}
      </span>
    </p>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const { data, error, loading, refresh } = useResource(loadHomeData);

  const personalTo = user ? (user.role === 'CITIZEN' ? '/teslim' : ROLE_HOME[user.role]) : '/giris';
  const personalLabel = user ? (user.role === 'CITIZEN' ? 'Teslim oluştur' : 'Panelime git') : 'Giriş yap veya kayıt ol';
  const corporateTo = user ? '/kurum' : '/giris?tab=corporate';

  return (
    <div className="-mb-8 -mt-2 sm:-mb-12 sm:-mt-4">
      <section aria-labelledby="hero-heading">
        <div className="grid gap-6 pb-8 lg:grid-cols-12 lg:items-end lg:gap-10">
          <h1
            id="hero-heading"
            className="text-[2.75rem] font-bold leading-[1.02] tracking-tight text-deep sm:text-6xl lg:col-span-7 lg:text-7xl"
          >
            Bugünün atıkları, yarının enerjisi.
          </h1>
          <div className="lg:col-span-5">
            <p className="max-w-md text-base leading-relaxed text-ink sm:text-lg">
              Mutfaktan çıkan kabuğu, posayı getirin. Tartalım, tahmini iklim katkısını gösterelim, puanınızı ve
              makbuzunuzu verelim.
            </p>
            <div className="mt-5 flex gap-3">
              <Link
                to={personalTo}
                className="flex-1 whitespace-nowrap rounded-action bg-brand px-3 py-3.5 text-center sm:flex-none sm:px-6 text-base font-semibold text-white transition hover:bg-deep"
              >
                {personalLabel}
              </Link>
              <Link
                to={corporateTo}
                className="flex-1 whitespace-nowrap rounded-action border border-deep/25 px-3 py-3.5 text-center sm:flex-none sm:px-6 text-base font-semibold text-deep transition hover:bg-support"
              >
                Kurumunuzu kaydedin
              </Link>
            </div>
          </div>
        </div>
        <GrowScene />
      </section>

      <div className="space-y-24 sm:space-y-32">
        <div className="space-y-20">
          {data ? (
            <HomeImpactSection summary={data.summary} stats={data.stats} />
          ) : (
            <div className="bleed min-h-96 bg-soil px-4 py-12">
              <div className="mx-auto max-w-6xl">
                {loading ? <LoadingState compact label="Canlı etki verileri yükleniyor…" /> : null}
              </div>
            </div>
          )}
          {error ? <ErrorAlert message={error} onRetry={refresh} /> : null}
          <div className="space-y-10 empty:hidden">
            <InstallCard />
            <QrShareCard />
          </div>
        </div>

        {/* Uc adim: gercek bir sira oldugu icin cizgiyle baglanir */}
        <section aria-labelledby="how-it-works-heading" className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="how-it-works-heading" className="text-4xl font-bold text-deep sm:text-5xl lg:sticky lg:top-28">
              Getirin, tartılsın, kazanın.
            </h2>
          </div>
          <ol className="relative space-y-14 pl-8 sm:pl-12 lg:col-span-8">
            <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full bg-hill-far" />
            <span aria-hidden="true" className="steps-line absolute inset-y-2 left-0 w-1 rounded-full bg-accent" />
            {STEPS.map((step) => (
              <li key={step.title} className="grid items-center gap-5 sm:grid-cols-[11rem_1fr] sm:gap-8">
                <step.Art />
                <div>
                  <h3 className="text-2xl font-semibold text-deep">{step.title}</h3>
                  <p className="mt-2 max-w-md text-base leading-relaxed text-ink">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Seffaf defter */}
        <section aria-labelledby="transparent-ledger-heading" className="bleed bg-forest text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:py-24 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 id="transparent-ledger-heading" className="text-4xl font-bold sm:text-5xl">
                Kayıtlar açık, kişisel bilgileriniz gizli.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
                Her teslimin makbuzu var. Blokzincir mantığıyla çalışan defterde kayıtlar sonradan fark edilmeden
                değiştirilemez; adınız ve e-postanız orada yer almaz. Günün özeti herkese açık yayımlanır.
              </p>
              <Link
                to="/seffaflik"
                className="mt-7 inline-flex rounded-action bg-accent px-6 py-3.5 text-base font-semibold text-deep transition hover:bg-white"
              >
                Makbuzunuzu kendiniz doğrulayın
              </Link>
              <p className="mt-3 text-sm text-white/80">Günlük kayıtları incelemek için giriş gerekmez.</p>
            </div>
            <div className="lg:col-span-5">
              <ReceiptArt />
            </div>
          </div>
        </section>

        {/* Kurumlar */}
        <section aria-labelledby="orgs-heading">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <h2 id="orgs-heading" className="text-4xl font-bold text-deep sm:text-5xl">
                Kampüsten belediyeye ortak etki
              </h2>
              <p className="mt-3 text-base text-ink">
                Tek davet koduyla topluluğunuzu bir araya getirin; toplam atığı ve takma adlı liderlik tablosunu tek
                panelden izleyin.
              </p>
            </div>
            <Link
              to={corporateTo}
              className="rounded-action border border-deep/25 px-5 py-3 text-sm font-semibold text-deep transition hover:bg-support"
            >
              {user ? 'Kurumlarıma git' : 'Kurumsal hesap aç'}
            </Link>
          </div>
          <ul className="mt-8 divide-y divide-ink/15 border-y border-ink/15">
            {ORG_SECTORS.map((sector) => (
              <li
                key={sector.title}
                className="grid grid-cols-[2.5rem_1fr] items-center gap-x-4 gap-y-1 py-5 sm:grid-cols-[3rem_14rem_1fr] sm:gap-x-6"
              >
                <Icon name={ORG_TYPE_ICONS[sector.type]} className="h-8 w-8 text-leaf" />
                <h3 className="text-2xl font-semibold text-deep sm:text-3xl">{sector.title}</h3>
                <p className="col-start-2 text-base text-ink sm:col-start-auto">{sector.description}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Kapanis: sadakat seviyelerinin gercek cizimleri */}
        <section aria-labelledby="start-heading" className="bleed bg-support">
          <div className="mx-auto max-w-6xl px-4 pt-16 text-center sm:pt-24">
            <h2 id="start-heading" className="text-4xl font-bold text-deep sm:text-6xl">
              Fidan dikin, orman olsun.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-base text-ink">
              Doğrulanan teslimlerle seviyeniz fidandan ormana büyür. Verilerinizin nasıl işlendiğini KVKK Aydınlatma
              Metni’nde görebilirsiniz.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to={personalTo}
                className="rounded-action bg-brand px-6 py-3.5 text-base font-semibold text-white transition hover:bg-deep"
              >
                {personalLabel}
              </Link>
              <Link
                to="/kvkk"
                className="rounded-action border border-deep/25 px-6 py-3.5 text-base font-semibold text-deep transition hover:bg-white"
              >
                KVKK metnini oku
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-4 items-end gap-2 sm:gap-8">
              {LEVELS.map((level) => (
                <PlantArt key={level} level={level} className="rise-plant h-auto w-full" />
              ))}
            </div>
          </div>
          <div aria-hidden="true" className="-mt-3 h-12 bg-forest sm:-mt-6 sm:h-16" />
        </section>
      </div>
    </div>
  );
}
