import fs from 'node:fs';
const p = process.argv[2];
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('yok: ' + a.slice(0, 60)); s = s.replace(a, b); };
rep(`      required: [date, eventCount, verifiedKg, co2eAvoidedKg, energyKwh, pointsEarned, pointsRedeemed, merkleRoot, lastSeq, lastHash, publishedAt, includesDemoData, coefficientVersion]
      properties:
        date: { type: string, format: date }
        eventCount: { type: integer, minimum: 0 }
        verifiedKg: { type: number, minimum: 0 }
        co2eAvoidedKg: { type: number, description: "Tahmini potansiyel" }
        energyKwh: { type: number, description: "Teorik brut kimyasal enerji" }
        pointsEarned: { type: integer, minimum: 0 }
        pointsRedeemed: { type: integer, minimum: 0 }`,
`      required: [date, suppressed, eventCount, verifiedKg, co2eAvoidedKg, energyKwh, pointsEarned, pointsRedeemed, merkleRoot, lastSeq, lastHash, publishedAt, includesDemoData, coefficientVersion]
      properties:
        date: { type: string, format: date }
        suppressed: { type: boolean, description: "Gunde 5'ten az farkli katilimci: sayisal toplamlar ve eventCount null (kisi cikarimini engeller)" }
        eventCount: { type: [integer, "null"], minimum: 0 }
        verifiedKg: { type: [number, "null"], minimum: 0 }
        co2eAvoidedKg: { type: [number, "null"], description: "Tahmini potansiyel" }
        energyKwh: { type: [number, "null"], description: "Teorik brut kimyasal enerji" }
        pointsEarned: { type: [integer, "null"], minimum: 0 }
        pointsRedeemed: { type: [integer, "null"], minimum: 0 }`);
rep(`        canonical: { type: string, description: "Taahhude giren sabit sirali JSON (kimlik/ad/e-posta icermez)" }`,
`        canonical: { type: string, description: "Taahhude giren sabit anahtar sirali JSON: {v, eventId, type, grams, points, coefficientVersion, day, nonce}. Ad/e-posta/kullanici kimligi/nokta icermez. Makbuz yine de sahibine ait kisisel veri iceren belgedir; yalniz sahibine sunulur, paylasilirsa islem ayrintilari gorunur." }`);
rep(`          description: "Yapraktan koke kardes dugumler; position L/R. Yaprak = SHA-256(0x00 || hash), ic dugum = SHA-256(0x01 || sol || sag)"`,
`          description: "Yapraktan koke kardes dugumler. Kesin tanim: hash = hex(SHA-256(utf8(prevHash + '|' + seq + '|' + type + '|' + commitment))), tum hex kucuk harf; ilk olayin prevHash'i 64 adet '0'. Yapraklar gunun olaylarinin seq artan sirasiyla: yaprak = SHA-256(0x00 || bytes(hash)); ic dugum = SHA-256(0x01 || sol || sag) (32'ser bayt ham). Bir seviyede tek sayida dugum varsa son dugum kendisiyle eslenir. Tek yaprakli gunde kok = yaprak, proof bos dizi. position L = kardes solda, R = kardes sagda. Olay olmayan gun icin kok yok."`);
rep(`        enabled: { type: boolean }
    Redemption:`,
`        enabled: { type: boolean, description: "Faz 1'de GIFT_CARD ve UTILITY_BILL her zaman false" }
        disabledReason: { type: [string, "null"], description: "enabled=false ise kullaniciya gosterilecek neden" }
    Redemption:`);
fs.writeFileSync(p, s);
console.log('ok');
