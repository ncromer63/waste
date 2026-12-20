import { Link } from 'react-router';

export function KvkkPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)] sm:p-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">Kişisel Verilerin Korunması</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-deep sm:text-4xl">
          KVKK Aydınlatma Metni
        </h1>
        <p className="mt-2 text-xs text-ink/70">WASTE · Growtogether (KodRota 2026 · V5 Şeffaf Defter Mimarisi)</p>
      </div>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-lg font-semibold tracking-tight text-deep">1. Hangi Veri Nerede Tutulur? (V5)</h2>
        <p>
          WASTE platformu veri minimizasyonu ilkesiyle çalışır ve kişisel verileri şeffaf defterden kesin olarak ayırır:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Sunucu hesap veritabanı:</strong> Yalnızca <strong>ad-soyad</strong>, <strong>e-posta adresi</strong>,
            tek yönlü şifrelenmiş <strong>parola özeti</strong>, teslim kayıtları ve kullanıcıya özel taahhüt anahtarı
            saklanır. T.C. kimlik numarası, telefon numarası, açık ev adresi veya anlık konum verisi toplanmaz.
          </li>
          <li>
            <strong>Şeffaf defter (ekleme-only zincir):</strong> Defterde ad, e-posta, kullanıcı kimliği veya toplama
            noktası bulunmaz. Yalnızca olay özetinden üretilen tek yönlü <strong>HMAC taahhüdü</strong> ve günlük
            Merkle kökleri tutulur.
          </li>
          <li>
            <strong>Kurum liderlik tablosu:</strong> Üyelerin gerçek adları ve e-posta adresleri diğer üyelere
            gösterilmez; yalnızca anonim takma adlar kullanılır.
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-lg font-semibold tracking-tight text-deep">2. İşleme Amacı ve Saklama Süresi</h2>
        <p>
          Verileriniz organik atık teslimlerinin tartım doğrulaması, tahmini çevresel etki raporlaması, sadakat seviyesi
          ve kapalı devre ödül puanlarının yönetilmesi amacıyla işlenir. Kazanılan WASTE puanları 12 ay süreyle
          geçerlidir; parasal değeri yoktur, nakde çevrilmez ve devredilmez.
        </p>
        <p>
          Hesap verileriniz hesabınız aktif olduğu sürece saklanır; silme talebiniz üzerine gecikmeksizin silinir veya
          anonimleştirilir.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-lg font-semibold tracking-tight text-deep">3. Platformun Kapsamı ve Oturum Güvenliği</h2>
        <p>
          WASTE organik atık teslimlerini kayıt altına alan ve tahmini çevresel etki raporlaması sunan bir yazılım
          platformudur; fiziksel atık toplama, taşıma veya işleme faaliyeti yürütmez. Gösterilen önlenen CO₂e ve teorik
          enerji değerleri bilimsel referanslara dayalı <strong>tahmini potansiyel</strong> göstergeleridir.
        </p>
        <p>
          Oturum bilgileri tarayıcıda kalıcı depolama yerine yalnızca sunucu tarafından yönetilen{' '}
          <code>HttpOnly</code> çerez (cookie) ile tutulur.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-lg font-semibold tracking-tight text-deep">4. Haklarınız (KVKK md. 11 ve md. 7)</h2>
        <p>
          6698 sayılı Kanun’un 11. maddesi uyarınca kişisel verilerinizin işlenip işlenmediğini öğrenme, bilgi talep
          etme, düzeltilmesini isteme ve 7. madde kapsamında silinmesini talep etme haklarına sahipsiniz.
        </p>
        <p>
          Silme hakkınızı kullandığınızda hesap verileriniz silinir/anonimleşir ve defterdeki taahhütlerin üretildiği{' '}
          <strong>kullanıcı anahtarı kalıcı olarak silinir (kripto-parçalama)</strong>; böylece şeffaf defterdeki geçmiş
          taahhütler artık kimseye bağlanamaz.
        </p>
      </section>

      <p className="rounded-2xl bg-support/70 p-4 text-xs text-deep">
        Bu metin yarışma demosu için hazırlanmış bir taslaktır ve hukuki incelemeden geçmemiştir.
      </p>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link
          to="/hesabim"
          className="inline-flex rounded-full bg-danger px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Verilerimi sil
        </Link>
        <Link
          to="/seffaflik"
          className="inline-flex rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold text-deep transition hover:bg-support"
        >
          Şeffaflık defterini incele
        </Link>
        <Link
          to="/giris"
          className="inline-flex rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold text-deep transition hover:bg-support"
        >
          Giriş / Kayıt ekranına dön
        </Link>
      </div>
    </article>
  );
}
