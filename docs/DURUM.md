# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: Antrenman modu eklendi

### Bitenler
- `antrenman.html` + `src/antrenman/`: telefonda adım adım öğretici.
  1. Sensör izni → gard pozisyonunda kalibrasyon (3-2-1 + 2 sn; olmazsa "Tekrar dene").
  2. Isınma: 3 düz yumruk (ileri ekseni öğrenilir).
  3. 16 görev (4 düz, 4 kroşe, 4 aparkat, 2 sola + 2 sağa kaçış), karışık sırada, aynı görev art arda en fazla 2 kez. Her görevde büyük komut + ipucu, 4 sn süre çubuğu; ✓ DOĞRU (güç) ya da ✗ ne algılandığı + ipucu; ilk 250 ms'deki algılamalar sayılmaz.
  4. Sonuç: başarı yüzdesi, görev bazında doğru/deneme ve en sık karışıklığa göre özel ipucu, ortalama güç, "Bir tur daha", "Kayıtları gönder".
- Yumruk görevleri istenen etiketle otomatik kaydedilir (`antrenman-kayitlari-*.json`, sensör lab ile aynı biçim → `tests/kayitlar/`'a konabilir).
- Bağlantılar: ana sayfada "Antrenman" düğmesi; kumanda bekleme ekranında "Antrenman" linki (oda koduyla, sonunda "Oyuna dön"). Bilgisayarda açılırsa telefona geçmek için QR.
- `src/sensor/indir.ts`: paylaş/indir yardımcısı (lab ve antrenman ortak).
- Testler: `tests/antrenman.test.ts` (program üretimi, değerlendirme, ipuçları), uçtan uca `araclar/antrenman_testi.py` (yapay sensörle 8 görev, biri bilerek yanlış → %88, doğru ipucu, 6 etiketli kayıt).

### Doğrulanmayanlar
- Gerçek telefonda deneyim (süreler, ipuçlarının işe yarayıp yaramadığı).

## 8 karakter özeti
- 8 kurgusal karakter, her birine özel yetenek (demir gard, seri katil, kontra, dirsek kroşe, öfke, balyoz, hayalet, demir çene).

## 8. aşama özeti
- WebAudio sesler (darbe, blok, savurma, zil, seyirci, nakavt; V ile aç/kapat), raund açılış çekimi, ağır darbede yakın çekim, seyirci flaşları, darbe halkası, yüz kızarması, otomatik kalite.

## 7. aşama özeti
- Stamina, 3 × 60 sn raund + 10 sn dinlenme, hakem kararı, tam blok, kaçma (telefonu yana yatırma + butonlar), kombolar, ayrıntılı istatistik.

## 4. aşama özeti
- Telefonu sallayarak yumruk: vuruş durum makinesi, 3 düz yumrukla ileri öğrenme, düz/kroşe/aparkat sınıflandırma, güce göre hasar, gerçek kayıt değerlendirme düzeneği. Gerçek kayıtlarla ayarlanmadı.

## 3. aşama özeti
- Sensör okuma, kalibrasyon (yukarı yönü, iOS/Android işaret farkı, Hz), sensör lab (grafik, kayıt, indirme), kumandada sensör izni ve hareket göstergesi.

## 2. aşama özeti
- PeerJS + MQTT (3 sunucu yarışır) + yerel test modu; lobi, QR, köşe atama, yeniden bağlanma, izleyici yerleştirme; butonlu kumanda.
- Gerçek internette doğrudan yol ~4 ms (aynı bilgisayar), MQTT yedek yol ~270–340 ms.

## Sıradaki
- Kullanıcı antrenmanı telefonda deneyip `antrenman-kayitlari-*.json` gönderecek → `tests/kayitlar/`'a koy, `npm test` doğruluk tablosuna bak, eşikleri ayarla.
- Gecikme ölçümü (önerildi), CPU zorluk seviyesi, turnuva modu, ana ekrana ekleme (PWA).
- 9. aşama: son test ve yayın kontrolleri (gerçek cihaz turu, gecikme ölçümü).

## Bilinen eksikler / fikirler
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Yumruk gecikme düzeltmesi (atış anına göre karar) henüz yok; telefon mesajı geldiği an işleniyor.
- Sensörle yumrukta "SOL" butonu sadece etiket: hareketi yine telefonu tutan el yapar.
- Kaçma, tam blok (parry), kombolar, stamina, 3 raund: sonraki aşamalar.
- Ses yok (8. aşama).
