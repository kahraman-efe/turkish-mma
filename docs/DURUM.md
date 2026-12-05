# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: 4. aşama tamamlandı (sensörle yumruk) — gerçek telefonda ayarlanmadı

### 4. aşamada bitenler
- `src/hareket/dedektor.ts`: vuruş bölütleme durum makinesi. HAZIR için el sakin (ivme < 3 m/s², dönüş < 90 °/s, ≥ 90 ms) ve telefon gard açısına yakın (≤ 55°) olmalı; 150 ms'den uzun ivmesiz dönüş hazır durumu bozar (cebe koyma). Vuruş: ivme > 5 başlar, < 3.5 olunca biter; süre 50–500 ms, zirve ≥ 11 m/s² şart; sonra 120 ms bekleme + yeniden sakinlik. Güç 0.3–1 (zirve 11→35 m/s²).
- `src/hareket/siniflandirici.ts`: oyuncu eksenleri (yukarı = kalibrasyon, ileri = ilk 3 düz yumruğun itme yönü, yan = yukarı × ileri). İtme yönü ve dönüş bu eksenlere izdüşürülür; düz/kroşe/aparkat kural puanları + güven (en düşük 0.2).
- `src/hareket/yumrukTakip.ts`: kumanda ve lab'ın ortak akışı (öğren → sınıflandır).
- `src/hareket/kayitOynat.ts` + `tests/gercekKayit.test.ts`: `tests/kayitlar/*.json` gerçek kayıtları algılamadan geçirip doğruluk tablosu yazar (kayıt yoksa atlanır).
- Kumanda: kalibrasyondan sonra "3 kez düz yumruk at" adımı (3 nokta), sonra telefonu sallayınca yumruk ekrana gider (`yumruk` mesajı: hareket, sol, güç, güven); algılanan yumruk büyük yazıyla gösterilir; butonlar yedek olarak duruyor.
- Dövüş: telefondan gelen güç hasarı 0.6–1.2 kat ölçekler (klavye 1 kat).
- Sensör lab: ileri öğrenme + canlı algılama (tür, güven, güç ve ayrıntılı özellikler). İndirilen dosya artık öğrenilen eksenleri de içerir.
- Testler: 61 birim testi (5 tutuş × 3 cihaz senaryosunda ≥ %95 doğruluk, kaçırma yok; yürüme, sallama, cebe koyma, hafif kıpırdama, yatık telefon yumruk sayılmıyor; 250 ms arayla iki yumruk ikisi de sayılıyor). Uçtan uca: `araclar/sensorle_yumruk.py`.

### Doğrulananlar
- Yapay (fiziğe göre üretilmiş) hareketlerle birim testleri ve tarayıcıda uçtan uca akış.

### Doğrulanmayanlar (en önemli risk)
- **Eşikler ve sınıflandırma kuralları gerçek el hareketiyle hiç denenmedi.** Yapay hareketler gerçek yumruğun basitleştirilmiş hâli. Gerçek kayıtlar gelince `tests/kayitlar/`'a konup ayarlanacak.
- Gerçek telefonda gecikme (yumruktan ekrandaki tepkiye) ölçülmedi.

### Kullanıcının deneyeceği
1. Telefonda Sensör lab'ı aç → Sensörleri aç → Kalibre et → 3 düz yumruk → "Canlı algılama" satırına bak: düz/kroşe/aparkat doğru çıkıyor mu?
2. Kayıtları yap ve indir (her hareketten 10'ar, birkaç "Yumruk değil"), dosyayı gönder.
3. Oyunda: kumandada aynı adımlar, sonra maçta telefonu sallayarak dövüş.

## 3. aşama özeti
- Sensör okuma, kalibrasyon (yukarı yönü, iOS/Android işaret farkı, Hz), sensör lab (grafik, kayıt, indirme), kumandada sensör izni ve hareket göstergesi.

## 2. aşama özeti
- PeerJS + MQTT (3 sunucu yarışır) + yerel test modu; lobi, QR, köşe atama, yeniden bağlanma, izleyici yerleştirme; butonlu kumanda.
- Gerçek internette doğrudan yol ~4 ms (aynı bilgisayar), MQTT yedek yol ~270–340 ms.

## Sıradaki
- Gerçek kayıtlarla eşik ayarı (kayıt gelince öncelik bu).
- 7. aşama: stamina, 3 raund + dinlenme, kaçma (telefonu yana yatırma), tam blok, kombolar.

## Bilinen eksikler / fikirler
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Yumruk gecikme düzeltmesi (atış anına göre karar) henüz yok; telefon mesajı geldiği an işleniyor.
- Sensörle yumrukta "SOL" butonu sadece etiket: hareketi yine telefonu tutan el yapar.
- Kaçma, tam blok (parry), kombolar, stamina, 3 raund: sonraki aşamalar.
- Ses yok (8. aşama).
