# Durum

Son güncelleme: 2026-12-11

## Son güncelleme (2026-12-11): gecikme, seri yumruk tamponu, güvenlik, paket boyutu ve CPU zekâsı

- **Erken yumruk bildirimi (`src/hareket/dedektor.ts`):** Önceden yumruk ancak kol geri çekilip ivme tamamen söndüğünde (~500–900 ms) bildiriliyordu. Artık ilk itme evresi biter bitmez (+ kroşe dönüşü için 80 ms, toplam ~150–250 ms) bildiriliyor; kolun geri çekilmesi yeni `geri` durumunda sessizce tüketiliyor. Bedeli: telefonu hızlıca sallamanın ilk itmesi 1 yumruk sayılabilir (devamında yumruk yağdırmaz). Testlerde doğrulandı, gerçek telefonda denenmedi.
- **Seri yumruk tamponu ve gecikme telafisi (`src/oyun/dovus.ts`, `src/ekran/ag.ts`):** Toparlanmanın son 180 ms'sinde gelen yumruk düşürülmek yerine tampona alınıp mevcut yumruk biter bitmez başlatılıyor (hızlı 1-2 serileri kaybolmaz). Ayrıca telefon yumruk mesajına `yas` (vuruş başlangıcından gönderime geçen ms) ekliyor; ekran `yas + RTT/2` kadar süreyi yumruğun hazırlık diliminden düşerek ağ ve algılama gecikmesini telafi ediyor (en çok 140 ms ve hazırlığın %70'i).
- **Oturum anahtarı ve hafif kumanda (`src/ag/lobi.ts`, `src/ag/tasima.ts`):** Her telefon sekmesi gizli bir oturum anahtarı (`tmma.anahtar`) üretip zarf içinde gönderir; açık MQTT kanalında `cid` görülse bile başka bir istemcinin aynı oyuncu adına mesaj atması veya köşeyi çalması engellendi. PeerJS ve MQTT dinamik `import()` ile ayrıldı; kumandanın başlangıç paketi ~127 KB gzip'ten ~13 KB gzip'e indi (P2P bağlanırsa 100 KB'lık MQTT hiç indirilmez).
- **CPU zorluk seviyeleri (`src/oyun/cpu.ts`, `src/ekran/main.ts`):** Kolay / Orta / Zor seviyeleri eklendi (ekranda `B` tuşuyla değiştirilir). CPU artık rakibin hazırlıktaki yumruğuna tam blok ya da kaçışla tepki veriyor, sersemleyen rakibi ağır yumrukla cezalandırıyor, kombo dizileri kuruyor ve staminası azaldığında nefesleniyor.
- **Doğrulanmayanlar:** Erken yumruk bildirimi ve gecikme telafisi testlerde geçti, gerçek telefonda henüz denenmedi.

## Son düzeltme (2026-12-05): gerçek telefonda yumruklar algılanmıyordu

Kullanıcı ilk gerçek denemede (antrenman) "zar zor 1 tane algıladı" dedi. Muhtemel sebepler ve yapılanlar:
- **Süre sınırı:** dedektör yumruğun 0.5 sn içinde sönmesini bekliyordu; gerçek yumruk (it + geri çek) 0.5–0.9 sn sürer ve reddediliyordu. → `maksSure` 1000 ms.
- **Yön ve dönüş:** fren/geri çekme evresi ters yönde ivme ve dönüş üretip itme yönünü ve kroşe dönüşünü bozuyordu. → `itmeEvresi()`: yön ve dönüş sadece ilk itme evresinden (+80 ms) hesaplanır.
- Eşikler gevşetildi: sakin 4 m/s², başla 6, bitiş 4, güç eşiği 9, tam güç 30, sakinlik 60 ms, gard açısı 65°, sakin dönüş 100 °/s, bekleme 60 ms (sönme anı sakinliğin başı sayılır).
- Yapay yumruklara kolu geri çekme evresi eklendi (ilk sürümde yoktu; olsaydı testler bu hatayı yakalardı).
- **Teşhis:** antrenman ve sensör lab'da canlı "neden saymadı" satırı (`src/hareket/durumYazisi.ts`): Hazır, vur! / Bir an sabit dur / Telefon gard açısından X° uzak / Sayılmadı: çok yavaş, çok kısa, çok uzun.
- Gerçek telefonda tekrar denenmedi; kullanıcının antrenman kayıt dosyası bekleniyor.
- Kullanıcının telefonu **iPhone**. iPhone için: hareket ve yön izinleri artık aynı dokunuşta, arada beklemeden isteniyor (önceden yön izni ilk iznin cevabından sonra isteniyordu; iOS bunu reddedebilir).
- Şüphe (doğrulanmadı): iOS Safari'nin `rotationRate` alpha/beta/gamma eksenlerini spec'ten farklı eşlediğine dair raporlar var. Algılamayı etkilemez (büyüklük kullanılıyor) ama kroşe/aparkat ayrımını bozabilir. Kullanıcının kayıt dosyasında kroşe sırasında hangi eksenin döndüğüne bakılarak doğrulanacak.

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
- Kullanıcı antrenmanı ve maçı telefonda deneyip `antrenman-kayitlari-*.json` gönderecek → `tests/kayitlar/`'a koy, `npm test` doğruluk tablosuna bak, eşikleri gerçek veriye göre ayarla.
- Turnuva modu, dövüşçü ileri/geri adımlama, ana ekrana ekleme (PWA).
- 9. aşama: gerçek cihaz turu ve uçtan uca gecikme ölçümü.

## Bilinen eksikler / fikirler
- Gerçek telefon sensör kayıtlarıyla (`tests/kayitlar/`) eşik kalibrasyonu henüz yapılmadı.
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Sensörle yumrukta "SOL" butonu sadece etiket: hareketi yine telefonu tutan el yapar.
