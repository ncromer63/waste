KOMUT CALISTIRMA. Yalniz dosya oku/yaz; npm/test/git komutu calistirma.

Worktree: C:\Users\omerncr\Desktop\WASTE\_wt\n8 (dal a/N8-hata-isleyici). Yalniz backend/src/middleware/error.ts ve yeni test backend/tests/error-handler.test.ts. Sozlesme, engine, config, seed DEGISMEZ.

Sorun: middleware/error.ts http-errors nesnelerindeki `status`/`expose` alanlarina bakmiyor; express.json (body-parser) 413 (entity.too.large, govde > 100kb) ve 415 (charset.unsupported / encoding.unsupported) hatalari 500'e donuyor ve her biri console.error ile tam stack loglaniyor.

Yap: AppError ve ZodError ve EngineError dallarindan sonra, genel 500 dalindan once: hata nesnesinde sayisal `status` (ya da `statusCode`) 400-499 araliginda ve `expose === true` ise o status ile `{ error: { code, message } }` don (code: 413 -> 'PAYLOAD_TOO_LARGE', 415 -> 'UNSUPPORTED_MEDIA_TYPE', diger 4xx -> 'BAD_REQUEST'; mesaj Turkce ve genel, hata mesajini/govdeyi yansitma), loglama YAPMA. app.ts'deki handleJsonError (JSON parse hatasi 400 VALIDATION_ERROR) davranisi aynen kalsin.
Test (vitest + supertest; mevcut testlerin kurulum desenine bak, orn. backend/tests/auth.test.ts): POST /api/v1/auth/login'e 150 KB gecerli JSON -> 413 PAYLOAD_TOO_LARGE; `Content-Type: application/json; charset=latin1` -> 415 UNSUPPORTED_MEDIA_TYPE; ikisinde de console.error cagrilmaz (vi.spyOn(console,'error')); bozuk JSON hala 400 VALIDATION_ERROR.
TypeScript strict + noUncheckedIndexedAccess, unknown tipten guvenli daraltma, kisa Turkce ASCII yorum. Bitince degisen dosyalar + 2 satir ozet.
