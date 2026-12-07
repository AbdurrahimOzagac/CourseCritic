# Katalog ayrıştırıcıları

`seed/departments.<uni>.csv` ve `seed/courses.<uni>.csv` dosyalarını üniversitelerin herkese açık katalog sayfalarından
üreten betikler (Aralık 2026). İndirilen sayfalar repoya girmez; betikler bir çalışma klasöründe çalıştırılır:

```bash
mkdir -p /tmp/katalog/out && cd /tmp/katalog && ln -s <repo>/scripts/catalog scripts
# Bologna (Hacettepe, Gazi, AYBÜ): önce birim listesi dl/<uni>/units.json (units.py ile), sonra
scripts/fetch_bologna.sh gazi obs.gazi.edu.tr && python3 -I scripts/bologna.py gazi
python3 -I scripts/metu.py      # dl/metu/pc/<prog>.html (prog_courses.php) ve dl/metu/cur/<prog>.html (program.php)
python3 -I scripts/bilkent.py   # dl/bilkent/dc/<id>.html, dl/bilkent/d/d<id>.html ve STARS (hocalar)
python3 -I scripts/etu.py       # dl/etu/m/<bölüm>.html (www.etu.edu.tr/tr/bolum/<bölüm>/ders-mufredati)
cp out/*.csv <repo>/seed/
# Ad düzeltmeleri (yanlış dilde büyük/küçük harf, "Langu.And", "Xııı"); SQL sadece değişmemiş satırlara dokunur
python3 -I scripts/catalog/fix_names.py gazi seed/courses.gazi.csv > fix.sql
```

| Üniversite | Kaynak                                                                            | Not                                            |
| ---------- | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| Hacettepe  | bilsis.hacettepe.edu.tr/oibs/bologna                                              | `seed/courses.hacettepe-bologna.csv`           |
| Gazi       | obs.gazi.edu.tr/oibs/bologna                                                      | Alan Dışı Seçmeli havuzu ayrı birim            |
| AYBÜ       | obs.aybu.edu.tr/oibs/bologna                                                      | İngilizce/Türkçe/İÖ programları tek bölüm      |
| ODTÜ       | catalog.metu.edu.tr                                                               | Ders numarasının ilk 3 hanesi bölümü gösterir  |
| Bilkent    | catalog.bilkent.edu.tr, stars.bilkent.edu.tr                                      | Hocalar: 2025-26 Bahar ve 2026-27 Güz şubeleri |
| TOBB ETÜ   | www.etu.edu.tr bölüm müfredat sayfaları                                           | Sadece Türkçe adlar                            |
| TEDÜ       | Sadece bölüm listesi (elle); bölüm sitelerine erişilemedi, dersleri öğrenci ekler |                                                |
| Ankara     | bbs.ankara.edu.tr kapalı (404); henüz bölüm yok (admin → İçe aktar → Bölümler)    |                                                |

Ders hangi bölümün altına konur: ders kodu önekinin en çok geçtiği program (servis dersleri, ör. MAT → Matematik); birçok
programda az sayıda geçen önekler (Türk Dili, Atatürk İlkeleri, İngilizce…) "Ortak Dersler" altına. Ders adları büyük
harfli kaynaklarda Türkçe kurallarına göre düzeltilir (`common.title`).
