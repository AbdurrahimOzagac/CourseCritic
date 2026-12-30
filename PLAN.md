# DersSeç / CourseCritic — Ürün Planı

> Bu dosya tasarım kararlarının tek kaynağıdır. Karar değiştikçe güncellenir.
> Gizli anahtarlar (API key vb.) asla bu dosyaya ya da repoya yazılmaz.

## Amaç

Öğrencilerin ders seçerken birbirine yardımcı olması. Kapsam: **Hacettepe Üniversitesi'nin tüm bölümleri** (Kasım 2026'da
Bilgisayar Mühendisliği prototipinden üniversite geneline geçildi). İleride üniversiteler arası bir sisteme genişleyebilir.

- Türkçe adı: **DersSeç**
- İngilizce adı: **CourseCritic**
- Arayüz TR/EN olarak iki dilde. Kullanıcı yorumları çevrilmez, yazıldığı dilde görünür.

## Temel kavram: Ders → Ders + Hoca → Ders + Hoca + Dönem

En küçük birim **"X hocanın 2026 Güz döneminde verdiği şu ders"**. Her değerlendirme bu birime bağlanır. Üst seviyeler bu değerlendirmelerden hesaplanır:

1. Ders + Hoca + Dönem (ör. BBM 342 · Adnan Hoca · 2026 Güz)
2. Ders + Hoca (ör. BBM 342 · Adnan Hoca)
3. Ders (ör. BBM 342)

Yapı her ders için aynıdır. Tek hocalı dersler için ayrı bir davranış yoktur.

- **Dönemler:** Güz, Bahar, Yaz okulu. Yaz okulu Hacettepe'de şu an yok ama seçenek olarak durur.
- **Ortak verilen dersler:** Her değerlendirmenin üst bilgisinde "şu dönem, şu hocadan alındı" yazar.

### Eşdeğer dersler

- Müfredat değişince kodu değişen dersler **ayrı sayfalardır**, çünkü işleniş de değişmiştir.
- Sayfalar birbirine "Eşdeğer ders: …" bağlantısıyla işaretlenir.
- Dersi eski koduyla almış olanlar eski kod üzerinden değerlendirme yapar.

## Sayfalar

- **Ana sayfa:** Siteyi ilk kez açan anlasın diye tanıtıcı giriş: ne olduğu ("Dersi seçmeden önce, alan öğrencilere
  sor"), büyük arama kutusu (üst bardaki arama bu sayfada gizli), güven maddeleri (anonim, sadece öğrenciler, hocalar
  puanlanmaz) ve geniş ekranda "Örnek" etiketli bir ders özeti kartı. Altında "Nasıl çalışır?" (giriş yapmışlara
  gösterilmez) ve bölüm dizini. Toplam değerlendirme
  sayısı 50'yi geçince gösterilir. **Bölüm sayfası:** ders listesi, sınıfa göre gruplu (1. sınıf, 2. sınıf, …,
  seçmeli). Listede arama, sınıf ve tür süzgeci, "sadece değerlendirilenler", sıralama (kod / en çok tavsiye edilen /
  en çok değerlendirilen). Her satırda hocalar ve (yeterli değerlendirme varsa) renkli tavsiye etiketi. Telefonda da tek sütun.
- **Ders sayfası:** Başlıkta tek satır ders bilgisi ve genel tavsiye etiketi; hocalar (tıklayınca süzer); özet (sadece
  cevaplanmış kriterler, önce ana kriterler, "Tüm kriterleri göster" ile diğerleri); değerlendirmeler. Telefonda
  "Bu dersi değerlendir" butonu ekranın altında sabit.
- **Hoca sayfası:** Sadece "Verdiği dersler" listesi. **Puan ve yorum yoktur.** Listedeki dersler ilgili ders sayfasına götürür.
- **Arama:** Her sayfada bulunur. Ders kodu, ders adı (TR/EN) ve hoca adında arar. Türkçe karakterden bağımsızdır ("dagitik" → "Dağıtık").
  Yazarken öneri verir (`/ara/oneri`, Worker belleğindeki dizinden; D1'e gitmez). Kodu ya da adı sorguyla başlayanlar önce gelir.
- **Tasarım:** Beyaz, sade, resmi bir üniversite sayfası havası. Telefonda da okunsun diye tablo yerine liste satırları
  kullanılır (admin paneli hariç). Dil seçimi alt bilgide. Hacettepe logosu ve kurumsal kimliği kullanılmaz.

## Değerlendirme

### Puanlama: 7 basamaklı adlandırılmış ölçek (yıldız yok)

Her kriterin kendi etiketleri vardır (`messages/*.json`, `scale_*`). Hepsi isteğe bağlıdır. Soru seti Aralık 2026'da
genişletildi; liste `constants.ts` içinde (`CRITERION_GROUPS`, `CORE_CRITERIA`, `CHOICES`, `FACT_GROUPS`).

- **Puanlı (1–7), 4 grup:**
  - Ders: konu zorluğu, iş yükü, öğreticilik, pratik fayda, keyif, ders materyalleri, düzen.
  - Sınav ve notlandırma: sınav–ders uyumu, soru benzerliği (yıllar arası), notlandırma adaleti, not verme (cimri ↔ cömert).
  - Hoca: anlatım, tutum, konu hakimiyeti, ulaşılabilirlik, dil hakimiyeti ("aksanı değil, anlaşılırlığı değerlendir").
  - Genel: tavsiye.
- **Ana sorular** (formda hep açık): zorluk, iş yükü, öğreticilik, sınav–ders uyumu, not verme, anlatım, tutum,
  dil hakimiyeti, tavsiye ve dersin fiilen işlendiği dil (Türkçe / İngilizce / karışık / iki dilde art arda / diğer).
  Geri kalanı "Daha fazla ayrıntı" bölümünde: kapalı menü değil, hep açık; başlıkta "İsteğe bağlı" etiketi var.
  En sonda ayrı, daha soluk bir kutuda **Bağlam** (haftalık saat, derslere katılım, kaçıncı kez, sonuç, sınıf
  ortalaması): dersi değil değerlendireni anlatır; okuyanın yorumu buna göre okuması için. Kutuda "isteğe bağlı" ve
  "cevapların görünür, kimliğini belli edecekse boş bırak" notu var.
- **Yorum** formun sonunda ama puanlar kadar önemli: ayrı, belirgin bir kutuda (koyu başlık şeridi, neden önemli
  olduğu). "Ne yazacağını bilmiyorsan" yönlendirmeleri (ders nasıl işleniyor, sınavlara hazırlık, kaynaklar, dikkat
  edilecekler, kime önerirsin) tıklanınca metne başlık olarak eklenir; boş bırakılan başlıklar gönderilmez.
- **Yoklama (alt alta, hiç yoktan katıya):** alınmıyor / alınıyor ama uygulanmıyor / hoca çok esnek / esnek (az devamla
  kalınmaz) / orta düzeyde esnek / sıkı ama biraz toleranslı / katı (sınırı aşan kalıyor) / diğer. Yanında evet/hayır:
  "Devam durumu notu etkiliyor". "Diğer" seçilince kısa açıklama (en fazla 200 karakter).
- **Küfür denetimi** öğrencinin yazdığı her metinde: yorum, yoklama açıklaması, yeni hoca adı, ders alanları, öneri notu,
  bildirim gerekçesi.
- **Evet / Hayır / Bilmiyorum (18):** devamın nota etkisi, ara sınav, final, quiz, ödev, proje, sunum, grup çalışması, laboratuvar, açık kitap,
  online sınav, çan eğrisi; ders kayıtları, online/hibrit; slayt paylaşımı, zorunlu kitap, çıkmış sorular, sınav kağıdı gösterimi.
- **Bağlam:** haftalık ayrılan saat, derslere katılım. Sadece yorumun ayrıntılarında görünür; özete, ağırlığa ya da
  başlığa girmez.
- **Harf notu sorulmaz** (anonimlik).
- **Resmi ders dili** dersin alanıdır (ders eklenirken girilir). Değerlendirmelerde en sık işlenme dili resmi dilden farklıysa
  ders sayfasında not düşülür.
- Nötr ölçekler (zorluk, iş yükü, soru benzerliği, not verme) özetlerde gri, diğerleri lacivert gösterilir.
- Ders sayfasındaki özetler seçili hoca/dönem süzgecine göre hesaplanır; hocaya bağlı sonuçlar böyle görülür.

- Özet puan, ortalamanın etiketiyle gösterilir (ör. "Orta zor"). Yanında 7 basamağın dağılımını gösteren küçük bir çubuk olur.
- **Az değerlendirme:** Değerlendirme sayısı 3'ten azsa ders listesinde özet puan yerine "Yetersiz değerlendirme (n)" yazar. Ders sayfasında puanlar ve yorumlar yine görünür.

- **Adil puanlama tavsiyeleri (Aralık 2026):** Formda puanların üstünde kutu: dönemin tamamını düşün, uç basamakları
  (1 ve 7) istisnalara sakla ("Orta iyi" de iyidir), kişiyi değil dersi puanla, emin olmadığın kriteri boş bırak.
  Bütün kriterler isteğe bağlıdır; boş kriter ortalamaya girmez.

### Değerlendirmeye eklenen bilgiler (isteğe bağlı)

- **Durum:** "Dersi X kez aldım" ve sonucu: Geçtim / Kaldım / Bıraktım.
- **O dönemin not bilgisi:** Sınıf ortalaması yaklaşık kaçtı (çan eğrisi evet/hayır sorularında). Bireysel not sorulmaz.
- **Yorum:** Serbest metin.

## Yorumlar

- Yorumlara cevap yazılamaz.
- Sıralama: en yeni üstte.
- **Yorum üst bilgisi:** "2026 Güz · Adnan Hoca · 2. kez aldı, geçti"

## Kullanıcılar ve anonimlik

- Giriş **@hacettepe.edu.tr** uzantılı e-posta ile yapılır ve e-posta doğrulanır.
- Siteye bakmak için giriş gerekmez. Sadece değerlendirme yapmak için gerekir.
- Kimler değerlendirme yapabilir:
  - Hacettepe e-postası olan herkes. Başka bölümden öğrenciler de dahil.
  - Hocalar da değerlendirme yapabilir; bu bilinçli bir karar.
  - Mezunlar da yapabilmeli (bkz. açık konular).
- **Anonimlik temel hedeftir:**
  - E-posta adresi açık metin olarak saklanmaz.
  - Yorumlarda takma ad yoktur, "Anonim öğrenci" yazar.
  - IP adresi kaydı tutulmaz.
- Her kullanıcı her ders + hoca + dönem için tek bir değerlendirme yapabilir. Değerlendirmesini düzenleyebilir ya da silebilir.
- Değerlendirmeler bekletilmez, hemen yayınlanır.

## Hocalar

- Hoca listesini proje sahibi yükler (bölüm sitesindeki 31 öğretim üyesi eklendi). Hocalar sadece **ad soyad** ile tutulur,
  ünvan tutulmaz (değişken bir bilgi).
- Hocaya özel sayfa ya da puan yok; hocalar dersin içinde görünür.

### Karar: hoca eklemeyi admin değil topluluk onaylar (Kasım 2026)

Ölçeklenince admin'in her yeni ismi kontrol etmesi mümkün olmaz. Bunun yerine:

- Öğrenci değerlendirme yazarken listede olmayan hocayı ekleyebilir. Yazarken listedeki **benzer isimler önerilir**; çoğu
  zaman yeni eklemek yerine var olan seçilir.
- Yeni hoca **hemen görünür**, onay beklemez (Aralık 2026: "admin'e neredeyse sıfır yük" kararı; önceki "ikinci öğrenci
  onaylar" kuralı kaldırıldı).
- Sınırlar: isim en az iki sözcük (ad ve soyad), sadece harf; küfür filtresi; bir öğrenci **ayda en fazla 30 yeni hoca**
  ekleyebilir (var olan ismi seçmek hakkı harcamaz). Formda bu ay kaç hoca eklediği ve kalan hakkı görünür. Hak sayacı kimseye bağlı değildir (yalnızca bir HMAC anahtarı).
- Admin isterse hocayı birleştirir ya da düzenler; ama hiçbir işlem admin'i beklemez.
- Bilinen risk: bir kişi gerçek bir kişinin adını hoca diye ekleyebilir. Yorumlar yine bildirim ve küfür filtresiyle korunur.
- Sıradaki iş: admin panelinde "birbirine çok benzeyen hocalar" listesi ve tek tıkla birleştirme.

## Geri bildirim (Aralık 2026)

- `/geribildirim` (alt bilgide her sayfada, bulunduğun sayfa otomatik eklenir): hata, içerik şikayeti / kaldırma talebi,
  öneri, diğer. Giriş gerekmez (hocalar da kaldırma talebi gönderebilir).
- Mesaj veritabanına yazılmaz; `geribildirim@derssec.abdurrahimozagac.com` adresinden admin adres(ler)ine (ADMIN_EMAILS)
  e-postayla gider. Admin'in adresi kimseye görünmez. Cevap için yazılan e-posta sadece "Yanıtla" adresi olur.
- Spam: gizli tuzak alanı, imzalı form zamanı (3 sn'den hızlı ya da 1 günden eski form reddedilir), günde site geneli 200,
  hesap başına 5 mesaj. IP tutulmaz. Küfür denetimi var.

## Denetim ve admin

- **Küfür filtresi:** Türkçe ve İngilizce. Filtreye takılan yorum gönderilemez.
- **Gönderim öncesi uyarı:** "Hakaret içeren içerik paylaşan kullanıcılar, tüm içerikleriyle birlikte sistemden kalıcı olarak uzaklaştırılır."
- **Bildir butonu:** 3 bildirim alan yorum otomatik gizlenir ve admin kuyruğuna düşer.
- **Admin paneli:**
  - Bildirilen yorumlar
  - Hocalar (birleştirme, düzenleme)
  - Ders ve hoca listesini CSV ile yükleme
  - Eşdeğer ders bağlantıları
  - Ban: kullanıcının tüm içeriği silinir ve e-postası kara listeye alınır.
- **Kaldırma talepleri:** Hakaret ya da kişisel saldırı içeren yorumlar kaldırılır. Sadece olumsuz eleştiri içeren yorumlar kalır.
- **Gerekli sayfalar:** Kullanıcı sözleşmesi, KVKK aydınlatma metni, iletişim ve kaldırma talebi adresi.

## Kullanım koşulları (Aralık 2026)

- Giriş formunda zorunlu onay kutusu (TBK 21: genel işlem koşulları bildirilip kabul edilmeden sözleşmeye girmez).
  Kabul edilen sürüm hesapta tutulur; kabul tarihi tutulmaz.
- Koşullar değişince eski "kullanmaya devam etmek kabul sayılır" yerine yeniden onay: katkıdan önce `/kosullar`.
- Sorumluluk sınırlaması kast ve ağır ihmali dışarıda bırakır (TBK 115, 25: aksi hâlde tümüyle geçersiz sayılabilir).
- Kullanıcı beyanları (dersi aldım, sorumluluk bende), yasaklar, kamu görevlisine hakaret uyarısı, bildirim/kaldırma
  usulü, içerik kullanım izni, rücu, uygulanacak hukuk. Yetkili mahkeme maddesi yok (HMK 17).

## Kapsam dışı (şimdilik)

- Ders sepeti / program planlayıcı
- Hoca puanlaması ve hoca sıralaması (hoca sayfası sadece ders listesi içerir)
- Yorumlara cevap

## Sonradan verilen kararlar

- Reddit tarzı tartışma bölümü **yok**.
- "Tavsiye eder misin?" sorusu **yok**. Derslere yığılma yaratabilir.
- Ders bilgileri (kredi, AKTS, sınıf, tür, ön koşul, açıklama) ders sayfasında gösterilir. Öğrenciler düzeltme önerebilir, admin onaylar. Yeni ders ekleme için bkz. "Karar: her kullanıcı ders ekleyebilir".
- Mezunlar: e-posta adresi açık kaldığı sürece giriş yapabilir. Oturumlar 1 yıl geçerli ve kullanıldıkça uzar. Ayrıca okul dışı e-posta bağlama yok; edu e-postasıyla giriş kritik.
- Yıllara göre puanlama (deneme sürümü): ders sayfasında **Hoca** ve **Dönem** filtreleri var. Puanlar seçime göre yeniden hesaplanır. Böylece üç seviye (ders / ders + hoca / ders + hoca + dönem) tek sayfada. Kullanımla birlikte yeniden değerlendirilecek.

## Üniversite geneli: bölümler (Kasım 2026)

- Site üniversite düzeyinde. Hacettepe'nin tüm lisans bölümleri listede (102 kayıt; kaynak Bologna Bilgi Paketi,
  `seed/departments.hacettepe.csv`). Eski kodlu ve tekrar eden programlar birleştirildi (ör. eski "Yapay Zeka Mühendisliği"
  → "Yapay Zeka ve Veri Mühendisliği").
- Bölüm dışı iki birim: **Üniversite Seçmeli Dersleri (SEC)** ve **Ortak Zorunlu Dersler** (TKD, AİT, İNG, BEB, MÜH, TRK).
  Servis dersleri dersi veren bölümün altındadır (MAT → Matematik, FİZ → Fizik Müh., İST → İstatistik).
- Ana sayfanın altında fakültelere göre **bölüm dizini** vardır: geniş ekranda fakülte başlıkları altında tüm bölümler
  sütunlar halinde, telefonda açılır fakülteler; üstte anında süzen "Bölüm ara". `?fakulte=…` ile gelinirse (bölüm
  sayfasındaki fakülte bağlantısı) o fakülte açılır ve vurgulanır. Dersler her bölümün kendi sayfasındadır
  (`/hacettepe/bolum/matematik`), "Listede ara" ve sınıf/tür süzgeçleri oradadır.
- Ortak zorunlu dersler ve SEC dersleri dizinin sonunda "Bölüm dışı dersler" başlığındadır.
- Tüm derslerde ve hocalarda genel arama üstteki arama çubuğuyla yapılır (eski BBM kodlarıyla aramak da buradan).
- Son bakılan bölüm tarayıcıda hatırlanır ve ana sayfada kısayol olarak çıkar, **hesaba yazılmaz** (anonimlik).
  Öğrenci her bölümün dersini değerlendirebilir.
- Dersleri admin'in girdiği bölümler: Bilgisayar Müh. (CMP), Yapay Zeka ve Veri Müh. (AID), Elektrik-Elektronik Müh.
  (ELE), Matematik (MTK + MAT servis dersleri), bu programlardaki ortak dersler ve 268 SEC dersi (hocalarıyla).
  Diğer bölümlerin derslerini öğrenciler ekler.
- Yapay Zeka bölümü 2026'da yeni fakülteye geçti ve kodları **AIN → AID** oldu. Sadece yeni AID dersleri eklendi
  (BBM → CMP ile aynı yaklaşım).
- SEC listesi Seçmeli Dersler Koordinatörlüğü'nün "verilen tüm SEC dersleri" sayfasından alındı; her ders her dönem
  açılmayabilir.

## Çok üniversiteli yapı (Aralık 2026)

- Tek site, tek veritabanı. Adresler üniversiteyle başlar: `/hacettepe/bolum/matematik`, `/hacettepe/ders/cmp101`,
  `/hacettepe/hoca/…`. Eski adresler (`/bolum/…`, `/ders/…`, `/hoca/…`, `/?bolum=`) 301 ile Hacettepe'ye yönlenir.
- Üniversiteler `universities` tablosunda; her birinin durumu **açık** ya da **gizli**dir. Gizli üniversitenin sayfaları
  herkese 404 verir, sadece admin önizler. Açma/gizleme ve öğrenci e-posta alan adları admin panelinde
  (**Üniversiteler** sekmesi); açmak tek tık. Alan adı girilmemiş üniversite açılamaz, son açık üniversite gizlenemez.
- Eklenen (gizli) üniversiteler: ODTÜ, Bilkent, Gazi, Ankara, TOBB ETÜ, TEDÜ, AYBÜ. Önceden yazılan alan adları
  tahmindir; açmadan önce öğrenci adresleri doğrulanmalı (ör. ODTÜ `metu.edu.tr`, Bilkent `ug.bilkent.edu.tr`).
- Tek üniversite açıkken ana sayfa doğrudan o üniversitenin fakülte seçimidir (bugünkü görünüm). Birden çok açıkken
  önce üniversite seçilir. Başlıktaki alt yazı bulunulan üniversiteyi gösterir.
- **Herkes kendi üniversitesi:** öğrenci sadece e-posta alan adının üniversitesinde değerlendirme yazar, ders ekler, ders
  düzeltmesi önerir ve bildirir (diğerlerini okuyabilir). Üniversite girişte alan adından bulunur ve her girişte yeniden yazılır.
- Bölüm kodu, ders ve hoca adresleri üniversite başına tektir (iki üniversitede de `cmp101` olabilir).
- Arama varsayılan olarak bulunulan üniversitede, "Tüm üniversitelerde ara" ile hepsinde.
- Kataloglar (Aralık 2026, `scripts/catalog/README.md`): Hacettepe'nin tüm lisans programlarının dersleri (Bologna,
  ~8.500 ders; elle düzenlenen CMP/AID/ELE/MAT/SEC listeleri önceliklidir), ODTÜ (42 bölüm, ~2.700), Bilkent (37 birim,
  ~1.300, STARS'tan ~790 hoca), Gazi (66 bölüm, ~5.500), AYBÜ (57 bölüm, ~6.600), TOBB ETÜ (25 bölüm, ~700). TEDÜ'de sadece
  bölümler var (dersleri öğrenciler ekler). Ankara'nın katalog sitesi kapalı; bölümleri henüz yok, açmadan önce eklenmeli.
- Alan adı durumu: Hacettepe `hacettepe.edu.tr`, Gazi `gazi.edu.tr` (öğrenci numarası@) ve TEDÜ `tedu.edu.tr` doğrulandı;
  AYBÜ `aybu.edu.tr` (öğrenci numarası@, yönetmelik) ve Ankara `ogrenci.ankara.edu.tr` (Bilgi İşlem sayfası; personel ve
  lisansüstü `ankara.edu.tr`) doğrulandı; ODTÜ `metu.edu.tr` ve Bilkent `ug.bilkent.edu.tr` bilinen biçimler; TOBB ETÜ
  `etu.edu.tr` resmi kaynakta doğrulanamadı.

## Ders kataloğu ve BBM → CMP geçişi (Kasım 2026)

- Bölüm 2026-2027 Güz'den itibaren yeni müfredata geçti: ders kodları **BBM** yerine **CMP** oldu.
- Sitede şimdilik sadece yeni **CMP kodlu bölüm içi dersler** var: 25 zorunlu + 40 teknik seçmeli = 65 ders.
  Kaynak: bölüm sitesindeki "Müfredat (Yeni)" sayfası (TR ve EN). Liste `seed/courses.cmp.csv` dosyasında.
- Eski BBM dersleri henüz eklenmedi. Bölüm dışı dersler (MAT, FİZ, İNG, TKD vb.) Kasım 2026'da eklendi (yukarı bkz.).
- Ön koşullar eklenmedi (bölüm bunları ayrı bir Google tablosunda tutuyor).

### Karar: her kullanıcı ders ekleyebilir

- Giriş yapmış her kullanıcı, admin onayı beklemeden yeni ders ekler (Kasım 2026'da uygulandı). Bölüm seçimi zorunlu.
- Gerekçe: ders kodu tekil olduğu için aynı ders iki kez eklenemez.
- Ders kimseye bağlanmaz (ekleyen saklanmaz). Mevcut derse düzeltme önerisi hâlâ admin onayına düşer.
- Admin yanlış eklenen dersi düzenler; değerlendirmesi olmayan dersi silebilir (değerlendirmesi olan ders silinemez).
- Sınır: hesap başına toplam **120 yeni ders** (öneri de olsa doğrudan ekleme de olsa). Formda kalan hak görünür.
- Kod biçimi denetimi ve küfür filtresi geçerli.

### Eski–yeni ders eşleştirmesi (taslak)

Bölüm sitesinde resmi bir intibak tablosu bulunamadı. Aşağıdaki eşleştirme **ders adlarının benzerliğine göre**
hazırlandı; resmi tabloyla doğrulanmalı. Eski BBM dersleri siteye eklenince bu çiftler "eşdeğer ders" olarak
bağlanacak (ayrı sayfalar, birbirine bağlantı).

| Eski (BBM) | Yeni (CMP) | Ders                                                     |
| ---------- | ---------- | -------------------------------------------------------- |
| BBM 101    | CMP 101    | Programlamaya Giriş I                                    |
| BBM 103    | CMP 103    | Programlamaya Giriş Laboratuvarı I                       |
| BBM 102    | CMP 102    | Programlamaya Giriş II                                   |
| BBM 104    | CMP 104    | Programlamaya Giriş Laboratuvarı II                      |
| BBM 201    | CMP 201    | Veri Yapıları                                            |
| BBM 203    | CMP 203    | Yazılım Laboratuvarı I                                   |
| BBM 205    | CMP 205    | Kesikli Matematiksel Yapılar                             |
| BBM 231    | CMP 211    | Mantıksal Tasarım                                        |
| BBM 233    | CMP 213    | Mantıksal Tasarım Laboratuvarı                           |
| BBM 202    | CMP 202    | Algoritmalar                                             |
| BBM 204    | CMP 204    | Yazılım Laboratuvarı II                                  |
| BBM 234    | CMP 212    | Bilgisayar Yapısı                                        |
| BBM 401    | CMP 206    | Biçimsel Diller ve Özdevinirler Kuramı (eskiden seçmeli) |
| BBM 301    | CMP 301    | Programlama Dilleri                                      |
| BBM 371    | CMP 361    | Veri Yönetimi                                            |
| BBM 325    | CMP 300    | Staj I                                                   |
| BBM 342    | CMP 332    | İşletim Sistemleri                                       |
| BBM 382    | CMP 352    | Yazılım Mühendisliği                                     |
| BBM 384    | CMP 354    | Yazılım Mühendisliği Laboratuvarı                        |
| BBM 425    | CMP 400    | Staj II                                                  |
| BBM 479    | CMP 491    | Tasarım Projesi I                                        |
| BBM 480    | CMP 492    | Tasarım Projesi II                                       |
| BBM 408    | CMP 401    | Algoritma Analizi                                        |
| BBM 402    | CMP 402    | Hesaplama Kuramı                                         |
| BBM 403    | CMP 403    | Kombinatorik ve Çizge Kuramı                             |
| BBM 404    | CMP 404    | Derleyici Gerçekleştiriminin Temelleri                   |
| BBM 412    | CMP 405    | Bilgisayar Grafiği                                       |
| BBM 421    | CMP 406    | Oyun Teknolojileri                                       |
| BBM 442    | CMP 412    | Koşut İşlem                                              |
| BBM 433    | CMP 413    | Mikroişleyiciler                                         |
| BBM 441    | CMP 414    | Yüksek Başarımlı Hesaplamaya Giriş                       |
| BBM 452    | CMP 421    | Veri İletişimi                                           |
| BBM 451    | CMP 422    | Bilgisayar Ağları                                        |
| BBM 456    | CMP 423    | Bilgisayar ve Ağ Güvenliği                               |
| BBM 458    | CMP 424    | Kablosuz ve Mobil Ağlar                                  |
| BBM 432    | CMP 431    | Gömülü Sistemler                                         |
| BBM 443    | CMP 433    | Blokzincirinin Temelleri                                 |
| BBM 463    | CMP 441    | Bilgi Güvenliği                                          |
| BBM 462    | CMP 442    | Sosyal ve Ekonomik Ağlar                                 |
| BBM 475    | CMP 443    | Yönetim Bilişim Sistemleri                               |
| BBM 498    | CMP 451    | Yazılım Gereksinimleri                                   |
| BBM 485    | CMP 452    | Yazılım Mimarileri                                       |
| BBM 481    | CMP 453    | Yazılım Geliştirme                                       |
| BBM 482    | CMP 454    | Yazılım Kalite Güvence                                   |
| BBM 471    | CMP 461    | Veri Tabanı Yönetim Sistemleri                           |
| BBM 467    | CMP 462    | Veri Yoğunluklu Uygulamalar                              |
| BBM 405    | CMP 471    | Yapay Zekâya Giriş (eski adı: Yapay Zekânın Temelleri)   |
| BBM 406    | CMP 472    | Makine Öğrenmesine Giriş                                 |
| BBM 413    | CMP 473    | Görüntü İşlemeye Giriş                                   |
| BBM 416    | CMP 474    | Bilgisayarlı Görüye Giriş                                |
| BBM 495    | CMP 476    | Doğal Dil İşlemeye Giriş                                 |
| BBM 411    | CMP 478    | Biyoenformatiğe Giriş                                    |
| BBM 407    | CMP 479    | Bulanık Mantık                                           |

Emin olunamayanlar (ad farklı, içerik aynı olabilir):

- BBM 431 İleri Bilgisayar Mimarileri ↔ CMP 411 Yüksek Başarımlı Bilgisayar Mimarileri
- BBM 461 Güvenli Programlama ↔ CMP 455 Yazılım Güvenliği
- BBM 105 Bilgisayar Mühendisliğine Giriş ↔ CMP 100 Bilgisayar Mühendisliği Oryantasyonu

Eski karşılığı bulunamayan yeni dersler: CMP 341, 390, 432, 434, 463, 475, 477, 480, 481.
Eski müfredattaki ayrı laboratuvar dersleri (BBM 409, 414, 415, 418 vb.) yeni müfredatta ayrı ders olarak yok.

## Açık konular

- [ ] Ek sorular ve formatları: yoklama nasıl alındı, hoca dersi gerçekte hangi dilde işliyor, slaytlar yeterli mi, kaynak bulunuyor mu vb.
- [ ] Bölüm listesindeki bilgiler, filtreler ve sıralama seçenekleri (Aralık 2026: kod, hocalar, tavsiye etiketi,
      değerlendirme sayısı; sınıf, tür ve "sadece değerlendirilenler" süzgeci. Diğer kriterler ders sayfasında).
- [ ] Kullanım koşulları ve KVKK metinlerinin hukuki kontrolü (avukat). Koşullar Aralık 2026'da yeniden yazıldı (aşağıda).
- [x] İletişim adresi (`CONTACT_EMAIL`): `iletisim@abdurrahimozagac.com` (Cloudflare Email Routing ile admin'in
      kutusuna yönlenir) ve `/geribildirim` formu. Yargıtay "uyar-kaldır" düzeni işletilmeyen yorum sitesinin sahibini
      sorumlu tutuyor; yazarlar tanınamadığında site sahibine gidilmesini makul buluyor.
- [ ] 5651 m.5: yer sağlayıcı trafik bilgisini 1–2 yıl saklamakla yükümlü; site IP kaydı tutmuyor. Avukata sorulmalı.
- [ ] KVKK: aydınlatma metninde veri sorumlusunun kimliği yok; Cloudflare ve Resend (ABD) için yurt dışı aktarım
      (KVKK m.9, standart sözleşme + 5 iş günü içinde Kuruma bildirim). Avukata sorulmalı.
- [x] Giriş kodu ve geri bildirim formlarında Cloudflare Turnstile (robot doğrulaması). Sunucu `siteverify`'a IP göndermez;
      Cloudflare'e ulaşılamazsa istek reddedilir. Site anahtarı `wrangler.jsonc`'ta, gizli anahtar `TURNSTILE_SECRET` secret'ında.
      Yerelde gizli anahtar boşsa doğrulama atlanır. E-posta başına saatte 5 kod sınırı da sürüyor.

## Teknik yapı

- **Altyapı:** Cloudflare Workers + SvelteKit 3 + D1 (SQLite) + Drizzle. Ayrıntılar README.md'de.
- **Giriş:** Kendi e-posta kodu sistemimiz. E-posta yerine sadece HMAC özeti saklanır. Admin'ler `ADMIN_EMAILS` gizli değişkeniyle belirlenir.
  Admin adresleri `.edu` şartından muaftır (ör. Gmail ile yönetim).
- **E-posta gönderimi:** Resend, `giris@derssec.abdurrahimozagac.com` (alan adı Resend'de doğrulandı, Aralık 2026).
  Yedek: Brevo (ücretsiz planda günde 300). Resend 429 verirse ya da ulaşılamazsa e-posta Brevo'dan gider; 429'dan
  sonra Resend bir saat atlanır (`mail.ts`).
  DNS (derssec alt alan adı): DMARC `p=none`; SPF Cloudflare Email Routing + Brevo; DKIM Resend ve Brevo. Alt alan adı
  e-posta alabilir (Email Routing): `giris@` gelenleri siler (öğrenci adresleri kimseye ulaşmasın), `geribildirim@`
  admin'e yönlenir. Hacettepe sunucusu spam'e atarsa BİDB'den (bidb@hacettepe.edu.tr) güvenilir liste istenir. Giriş formunda "oturumum açık kalsın" varsayılan işaretli, kod ihtiyacı azalsın diye.
