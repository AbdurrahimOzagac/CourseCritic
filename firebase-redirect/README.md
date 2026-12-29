# derssec.web.app → derssec.abdurrahimozagac.com

`derssec.web.app` Firebase Hosting adresidir. Bu klasör oraya gelen her isteği aynı yolla
(ör. `/hacettepe/ders/cmp100?hoca=x`) kalıcı (301) olarak asıl siteye yönlendirir. Firebase'in
ücretsiz planı (Spark) yeter; faturalandırma açmaya gerek yok.

## Bir kerelik kurulum

1. https://console.firebase.google.com → **Proje oluştur**. Ad olarak `derssec` yaz; altta görünen
   proje kimliği de `derssec` olmalı (kalemle düzenlenebilir). Google Analytics'i kapatabilirsin.
   Kimlik alınmışsa `derssec` adresi kullanılamaz; başka bir ad seç (adres `<kimlik>.web.app` olur).
2. Bilgisayarında (Node.js kurulu olmalı) bu klasörde:

   ```sh
   npm install -g firebase-tools
   firebase login
   firebase deploy --only hosting --project derssec
   ```

3. Kontrol: https://derssec.web.app/hacettepe açılınca adres çubuğu
   `derssec.abdurrahimozagac.com/hacettepe` olmalı.

Sonradan değiştirmek gerekmez; site adresi değişirse `firebase.json` ve `public/index.html`
içindeki adresi güncelleyip 2. adımdaki son komutu tekrar çalıştır.
