# Test

## Otomatik testler

```bash
npm test          # vitest: tests/*.test.ts
npm run build     # tip kontrolü (tsc) + derleme
```

`tests/antrenman.test.ts`: görev programı (sayılar, art arda tekrar sınırı), değerlendirme (başarı, karışıklık, ipuçları, yorum).
`tests/karakter.test.ts`: 8 karakter ve farklı yetenekler, puanlar ve denge sınırı, can/stamina, güç, hız, stamina yenilenmesi, her özel yetenek (demir gard, seri katil, kontra, dirsek, öfke, balyoz, hayalet, demir çene).
`tests/kurallar.test.ts`: stamina (harcama, yenilenme, gardda düşme, yorgunluk), raundlar ve dinlenme, karar ve berabere, tam blok (pencere, erken gard, otomatik gard), kaçma (pencere, bekleme, geç kaçış), kombolar.
`tests/ag.test.ts`: lobi köşe atama ve yeniden bağlanma, oda kodu, mesaj doğrulama, hareket → yumruk.
`tests/dovus.test.ts`: yumruk zamanlaması, her yumruğun menzili, tek isabet kuralı, gard, sersemleme, kontra, nakavt, istatistik, CPU.

## Ekran görüntüsüyle kontrol

Görsel değişikliklerden sonra sahneye bakılır. `araclar/goruntu.py` Playwright + Chrome ile `ekran.html`'i açar, simülasyonu duraklatıp her yumruğun vurma anında ekran görüntüsü alır, sonra nakavta kadar oynatır ve konsol hatalarını yazar.

```bash
npm run build
python3 -m http.server 8765 --directory dist &
python3 araclar/goruntu.py http://localhost:8765/ekran.html /tmp/goruntu/a
```

Ekranda `window.__mma` yardımcıları:
- `__mma.duraklat(true)` simülasyonu durdurur (çizim devam eder)
- `__mma.yumruk(0, 'cross')` Kırmızı'ya cross attırır
- `__mma.adim(170)` simülasyonu 170 ms ilerletir
- `__mma.gard(1, true)` Mavi gard alır
- `__mma.cpu(false)` bilgisayar rakibini kapatır

Not: yazılımsal WebGL (swiftshader) yavaştır; FPS ölçümü gerçek bilgisayarda yapılmalı. Zamana bağlı kamera hareketleri ekran görüntüsünde kaçabilir; `__mma.kamera()` ile kare kare konum ölçülebilir.

## Uçtan uca (ekran + iki telefon, yerel mod)

```bash
python3 araclar/uctan_uca.py http://localhost:8765 /tmp/goruntu/c
```

`?yerel=1` ile ekran ve iki kumanda aynı tarayıcıda BroadcastChannel üzerinden konuşur (internet gerekmez). Betik iki telefonla katılır, maçı başlatır, cross + jab + gardlı rakibe kroşe attırır ve canları doğrular.
Dikkat: arka plandaki sekmede tarayıcı animasyonu yavaşlatır; betik her basıştan sonra ekran sekmesini öne alır.

## Yapay sensör olaylarıyla

Bilgisayarda hareket sensörü yok; betikler sayfaya `DeviceMotionEvent` / `DeviceOrientationEvent` olaylarını 60 Hz'de gönderir (telefon dik, yerçekimi +y).

```bash
python3 araclar/sensor_lab.py http://localhost:8765 /tmp/goruntu/f        # lab: kalibrasyon (normal + ters işaret), yumruk kaydı
python3 araclar/kumanda_sensor.py http://localhost:8765 /tmp/goruntu/g    # kumanda: kalibrasyon → ekranda sensör durumu, hareket göstergesi
python3 araclar/sensorle_yumruk.py http://localhost:8765 /tmp/goruntu/j   # 3 düz yumrukla öğrenme → maçta sensörle kroşe, SOL+aparkat ve sola yatırınca kaçış
python3 araclar/gorsel_kurallar.py http://localhost:8765 /tmp/goruntu/m    # ekran görüntüleri: kaçış, kombo, dinlenme, karar sonucu
python3 araclar/gorsel_cilalama.py http://localhost:8765 /tmp/goruntu/q   # açılış çekimi, yakın çekim + yüz kızarması, ses aç/kapat
python3 araclar/antrenman_testi.py http://localhost:8765 /tmp/goruntu/w   # antrenman: ısınma, 8 görev (biri bilerek yanlış), sonuç ve ipucu, etiketli kayıtlar
python3 araclar/karakter_testi.py http://localhost:8765 /tmp/goruntu/s    # 8 karakterin görüntüsü; iki telefondan seçim → maç o karakterlerle
```

Not: `sensorle_yumruk.py` arka plan sekmesi yavaşlatmasını kapatan Chrome ayarlarıyla açılır; ekran yazılımsal grafikte yavaş olduğu için iki yumruk arasında `__mma.adim()` ile ilerletilir.

Birim testleri:
- `tests/sensor.test.ts`: duruştan yukarı yönü, kalibrasyon (işaret tespiti, sallantı reddi), doğrusal ivme, kayıt tutucu (ön tampon, en uzun süre, dosya biçimi).
- `tests/hareket.test.ts`: `tests/yardimci/yapayHareket.ts` üreticisiyle 5 tutuş × 3 cihaz senaryosu (60/100 Hz, cihaz doğrusal ivme veriyor/vermiyor, ters işaret); doğruluk ≥ %95 ve kaçırma yok; yanlış pozitifler (yürüme, sallama, cebe koyma, hafif kıpırdama, yatık telefon); ardışık yumruklar; lab biçimindeki kayıt dosyasının değerlendirilmesi.
- `tests/gercekKayit.test.ts`: `tests/kayitlar/*.json` (sensör lab'dan indirilen gerçek kayıtlar) varsa her dosya için doğruluk tablosu yazar.

## Bağlantı yolunu zorlamak

Kumanda adresine `&yol=mqtt` eklenirse sadece MQTT aktarma, `&yol=p2p` eklenirse sadece doğrudan bağlantı kullanılır. Yedek yolu denemek için kullanılır.

## Gerçek cihaz testi (kullanıcı)

Her aşama sonunda DURUM.md'de "nasıl denenir" listesi verilir. Telefon testleri yalnızca kullanıcı tarafından yapılabilir; sonuçlar KARARLAR.md ya da DURUM.md'ye yazılır.
