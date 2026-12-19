import { Link } from 'react-router';

export function KvkkPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-support bg-white p-6 shadow-sm sm:p-8">
      <div>
        <h1 className="text-2xl font-bold text-deep">KVKK Aydınlatma Metni</h1>
        <p className="mt-1 text-xs text-ink/80">WASTE · Growtogether (KodRota 2026 Prototip)</p>
      </div>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-base font-semibold text-deep">1. Veri Minimizasyonu İlkesi</h2>
        <p>
          WASTE platformunda yalnızca hizmetin yürütülmesi için zorunlu olan <strong>ad-soyad</strong>,{' '}
          <strong>e-posta adresi</strong> ve tek yönlü şifrelenmiş <strong>parola özeti</strong> işlenir. T.C. kimlik
          numarası, telefon numarası, açık ev adresi veya anlık konum verisi toplanmaz.
        </p>
        <p>
          Teslim kayıtlarınız, puanlarınız ve bunların zamanları hesabınıza bağlı tutulur. Bu kayıtları siz, teslim
          noktasının görevlisi ve yönetici görebilir.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-base font-semibold text-deep">2. Platformun Kapsamı ve Sorumluluk Sınırı</h2>
        <p>
          WASTE organik atık teslimlerini kayıt altına alan ve tahmini çevresel etki raporlaması sunan bir yazılım
          platformudur; fiziksel atık toplama, taşıma veya işleme faaliyeti yürütmez. Gösterilen önlenen CO₂e ve teorik
          enerji değerleri bilimsel referanslara dayalı <strong>tahmini potansiyel</strong> göstergeleridir.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-base font-semibold text-deep">3. Puanların Niteliği</h2>
        <p>
          Doğrulanmış organik atık teslimleri karşılığında verilen WASTE Puanlarının (WP) parasal değeri yoktur;
          yalnızca farkındalık ve teşvik amaçlı deneysel bir göstergedir.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-base font-semibold text-deep">4. Oturum Güvenliği</h2>
        <p>
          Oturum bilgileri tarayıcıda <code>localStorage</code> yerine yalnızca sunucu tarafından yönetilen{' '}
          <code>HttpOnly</code> çerez (cookie) ile tutulur.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/85">
        <h2 className="text-base font-semibold text-deep">5. Haklarınız</h2>
        <p>
          6698 sayılı Kanun’un 11. maddesi uyarınca verilerinize erişmeyi, düzeltilmesini veya silinmesini Growtogether
          ekibinden isteyebilirsiniz.
        </p>
      </section>

      <p className="rounded-xl bg-support p-3 text-xs text-ink">
        Bu metin yarışma demosu için hazırlanmış bir taslaktır ve hukuki incelemeden geçmemiştir.
      </p>

      <div className="pt-2">
        <Link
          to="/giris"
          className="inline-flex rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-deep"
        >
          Giriş / Kayıt ekranına dön
        </Link>
      </div>
    </article>
  );
}
