# CLAUDE.md

DersSeç / CourseCritic: öğrencilerin ders + hoca + dönem bazında değerlendirme yaptığı site. Kapsam: Hacettepe'nin
tüm bölümleri; diğer üniversiteler gizli eklenmiş (admin panelinden açılır). Katalog `seed/*.csv` →
`scripts/make-catalog-sql.py <üniversite>`.
Ürün kararları: PLAN.md (karar değişince güncelle). Kurulum ve yapı: README.md.

## Komutlar

- `npm run dev`: yerel sunucu. Giriş kodu terminale yazılır (`[dev] Giriş kodu: …`).
- `npm test`, `npm run check`, `npm run lint`: değişiklikten sonra üçü de temiz olmalı.
- `npm run db:generate` → `npm run db:migrate:local`: şema değişikliği.

## Kurallar

- SvelteKit 3: `$lib` yok, `#lib/...` kullan ve **dosya uzantısını yaz** (`#lib/server/auth.ts`, `#lib/server/db/index.ts`).
  `$app/environment` yerine `$app/env`. `Handle` tipi `@sveltejs/kit/hooks`'tan gelir.
- Cloudflare bağlantıları `event.platform` üzerinden değil `cloudflare:workers` modülünden okunur (`#lib/server/env.ts`).
  Sayfalarda `locals.db` ve `locals.env` kullan.
- Arayüz metinleri `messages/tr.json` ve `messages/en.json` içinde; ikisine de ekle. `import { m } from '#lib/paraglide/messages.js'`.
- Anonimlik temel kural: e-posta adresi hiçbir yerde saklanmaz veya loglanmaz, istemciye `userId` gönderilmez
  (sadece `isMine` gibi boolean'lar). IP kaydı tutulmaz.
- Görünür değerlendirme = `status = 'published'` ve hocası `approved`. Sorgular `queries.ts` içindeki `VISIBLE` koşulunu kullanır.
- Bildirimler kişiyi `reporterKey(secret, reviewId, emailHash)` ile tanır, `user_id` ile değil (hesap silinince
  `user_id` boşalır, bildirim sayılmaya devam eder). Gizleme kararı `dismissed = 0` bildirimler sayılarak verilir.
- Kullanıcı silmek için `deleteUser` / `banUser` kullan.
- Çok üniversite: sayfalar `src/routes/[uni=uni]/` altında (eşleyici `src/params.ts`; yeni kök yol eklersen `RESERVED`'a yaz).
  Bağlantıları `#lib/urls.ts` ile kur. Gizli üniversite kontrolü `hooks.server.ts`'te (`findUniversity` + `visibleTo`), sorgular
  `universityId` ile sınırlanır. Yazma işlemleri `requireOwnUniversity(event)` (öğrenci sadece kendi üniversitesi).
  Öğrenci alan adları `universities.domains` içinde (admin panelinden), `wrangler.jsonc`'ta değil.
  Bildirim de "kendi üniversitesi" kuralına tabidir (başka okulun öğrencileri yorum gizletemez).
- Büyük taramalar (arama, bölüm ders sayıları) her istekte yapılmaz: `shared()` (memo.ts: Worker belleği + Cloudflare
  önbelleği) ile tutulur, anahtar `universities.catalog_version` içerir. Sürüm, ders/bölüm/hoca değişince veritabanı
  tetikleyicisiyle artar (migration 0017); elle önbellek silmek gerekmez. Bu tablolara yeni sütun aranıyorsa
  tetikleyicinin `UPDATE OF` listesine ekle. D1 okunan her satırı kotadan düşer: `IN (SELECT ...)` yerine birincil
  anahtarla `EXISTS` kullan. Üniversite açık/gizli durumu önbelleğe alınmaz.
- Ana sayfa: tanıtım, arama ve fakültelere göre bölüm dizini (`DepartmentDirectory`; `/<uni>?fakulte=` o fakülteyi vurgular, tek üniversite açıkken `/`), dersler bölüm sayfasında (`/<uni>/bolum/[kod]`). Son bakılan bölüm sadece
  tarayıcıda (localStorage) tutulur; hesaba ya da sunucuya kullanıcıyla bağlı yazılmaz.
- Öğrencinin eklediği ders (`createCourse`) ekleyene bağlanmaz.
- Admin'e iş çıkarma: öğrencinin eklediği hoca (`addInstructorForStudent`) ve ders hemen görünür, onay beklemez. Ekleme sınırları (`limits.ts`: ayda 30 hoca, hesap başına 120 ders) `add_limits` sayacında; kullanıcıya bağlanmaz.
- E-posta gizliliği (bkz. docs/guvenlik-incelemesi-2026-10.md, "E-posta gizliliği"):
  - Veritabanına yazılan zamanlar güne yuvarlanır (`dayStart()`); `createdAt()` yardımcısına `.default(sql…)` ekleme
    (Drizzle o zaman `$defaultFn`'i çalıştırmaz).
  - Kimlikle ilgili tablolar `WITHOUT ROWID` (eklenme sırası okunamasın). Bu tabloları yeniden kuran migration'ı elle yaz;
    `migrations.spec.ts` denetler.
  - `login_codes` hesap özetini açık tutmaz (`rateKey` + şifreli `accountSealed`). `reports` kullanıcıya bağlanmaz.
  - Hata loglarına sadece `describeError()` çıktısı yazılır (e-posta ve sorgu parametreleri maskelenir).
- Admin yetkisi `hooks.server.ts`'te `adminAccess(event.route.id, ...)` ile kontrol edilir. Layout `load`'una güvenme:
  SvelteKit veri isteklerinde (`__data.json?x-sveltekit-invalidated=...`) layout `load`'larını atlayabilir.
  Admin form işlemleri ayrıca `requireAdmin(event)` çağırır.
- Kullanım koşulları (`/kosullar`): giriş formunda zorunlu onay; kabul edilen sürüm `users.terms_version`'da.
  Metin kullanıcı aleyhine değişirse `TERMS_VERSION`/`TERMS_DATE` (`constants.ts`) artırılır; `requireOwnUniversity`
  eski sürümdeki kullanıcıyı önce `/kosullar`'a gönderir. "Kullanmaya devam etmek kabul sayılır" (TBK 24) ya da yetkili
  mahkeme (HMK 17) maddesi yazma.
- E-posta gönderen formlar (giriş, geri bildirim) `verifyTurnstile` ile robot doğrulaması ister (`#lib/server/turnstile.ts`).
- Geri bildirim (`/geribildirim`) saklanmaz, `sendFeedback` ile ADMIN_EMAILS'e e-postayla gider.
- Gizli değerler `.dev.vars` (yerel) ve `wrangler secret` (canlı) içinde; repoya girmez.
