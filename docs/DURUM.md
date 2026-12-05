# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: 3. aşama tamamlandı (sensörlerin okunması)

### 3. aşamada bitenler
- `src/sensor/okuyucu.ts`: DeviceMotion + DeviceOrientation okuma, iPhone izin akışı (`requestPermission`, dokunuş içinde), HTTPS kontrolü, "veri geliyor mu" testi (masaüstünde sensör yok uyarısı).
- `src/sensor/kalibrasyon.ts` (saf mantık): gard pozisyonunda 2 sn sabit tutma → yerçekimi yönü ("yukarı"), örnekleme hızı, sallantı kontrolü; deviceorientation ile karşılaştırarak **iOS/Android ivme işaret farkı** tespiti ve düzeltmesi; cihaz vermiyorsa yerçekimini süzerek doğrusal ivme hesabı.
- `src/sensor/kayit.ts`: etiketli hareket kaydı (düz/kroşe/aparkat/yumruk değil × sağ/sol), basmadan önceki 400 ms da kayda girer, en uzun 4 sn, JSON dosya biçimi (`surum: 1`, satır başına `[t, ivme xyz, ivmeG xyz, dönüş abg]`).
- `sensor.html` — **Sensör lab**: izin, kalibrasyon, canlı grafik (x/y/z ivme + dönüş), Hz, en yüksek ivme/dönüş, KAYDET (basılı tut), kayıt sayıları, sonuncuyu sil, indir/paylaş.
- Sensör lab bilgisayarda açılınca (dokunmatik değilse ya da sensör verisi gelmezse) sayfayı telefonda açmak için QR gösterir. Kullanıcı ilk denemede lab'ı bilgisayarda açtı ve "sensör verisi gelmiyor" uyarısı aldı (beklenen durum).
- Kumanda: bekleme ekranında "Sensörleri aç" → "Kalibre et" (3-2-1 + 2 sn), maç ekranında hareket göstergesi; ekrana `sensor` mesajı, lobideki köşe kartında "sensör hazır · 60 Hz".
- Testler: 43 birim testi; `araclar/sensor_lab.py` ve `araclar/kumanda_sensor.py` yapay sensör olaylarıyla uçtan uca.

### Doğrulananlar
- Yapay sensör olaylarıyla (headless Chrome): kalibrasyon normal ve ters işaretli cihazda doğru, ~60 Hz ölçülüyor, yumruk kaydı tepe ivmeyi yakalıyor, ekran sensör durumunu gösteriyor, konsol temiz.

### Doğrulanmayanlar (gerçek telefon gerekiyor)
- Gerçek iPhone ve Android'de izin akışı, örnekleme hızı, işaret tespiti.
- Gard pozisyonunda 0.8 m/s² sallantı sınırının gerçek elde makul olup olmadığı.
- Paylaş/indir düğmesinin iPhone'da dosyayı kaydedip kaydetmediği.

### Kullanıcının deneyeceği
1. Telefonda https://kahraman-efe.github.io/turkish-mma/sensor.html aç → Sensörleri aç → Kalibre et. Çıkan Hz ve "ivme işareti" değerini not et.
2. Telefon sağ yumruğunda, her hareketten 10'ar kayıt: Düz, Kroşe, Aparkat (sağ el), birkaç tane de "Yumruk değil" (telefonu cebe koyma, sallama, yürüme). İstersen SOL butonu senaryosu için sol el kayıtları.
3. "Kayıtları indir" → dosyayı bana gönder (sohbete ekle). 4. aşamada yumruk tanıma bu kayıtlarla ayarlanacak ve teste dönüşecek.

## Sıradaki: 4. aşama — yumruk sınıflandırma
1. Kayıtlardan "ileri" ekseninin öğrenilmesi (ilk düz yumruklar) ve dövüşçü eksenine dönüşüm.
2. Durum makinesi: hazır → başlangıç → vuruş → toparlanma; süre penceresi, başlangıç pozisyonu şartı, bekleme süresi.
3. Kural tabanlı sınıflandırıcı (düz/kroşe/aparkat) + güven puanı; kayıtlarla otomatik testler.
4. Kumandada sensörle yumruk → `yumruk` mesajı (güç ve güvenle).

## 2. aşama özeti
- PeerJS + MQTT (3 sunucu yarışır) + yerel test modu; lobi, QR, köşe atama, yeniden bağlanma, izleyici yerleştirme; butonlu kumanda.
- Gerçek internette doğrudan yol ~4 ms (aynı bilgisayar), MQTT yedek yol ~270–340 ms.

## Bilinen eksikler / fikirler
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Yumruk gecikme düzeltmesi (atış anına göre karar) henüz yok; telefon mesajı geldiği an işleniyor.
- Kaçma, tam blok (parry), kombolar, stamina, 3 raund: sonraki aşamalar.
- Ses yok (8. aşama).
