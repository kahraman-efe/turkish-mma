# Test

## Otomatik testler

```bash
npm test          # vitest: tests/*.test.ts
npm run build     # tip kontrolü (tsc) + derleme
```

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

Not: yazılımsal WebGL (swiftshader) yavaştır; FPS ölçümü gerçek bilgisayarda yapılmalı.

## Gerçek cihaz testi (kullanıcı)

Her aşama sonunda DURUM.md'de "nasıl denenir" listesi verilir. Telefon testleri yalnızca kullanıcı tarafından yapılabilir; sonuçlar KARARLAR.md ya da DURUM.md'ye yazılır.
