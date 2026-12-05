# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: Karakter seçimi tamamlandı (8. aşamadan sonra)

### Bitenler
- `src/oyun/karakterler.ts`: 6 kurgusal karakter (gerçek kişilere dayanmaz; tipler gerçek dövüş stillerinden):

| Karakter | Tip | Güç | Hız | Can | Stamina (yenilenme) | Özel |
|---|---|---|---|---|---|---|
| Kara Murat | Dengeli | 1.0 | 1.0 | 100 | 100 (×1.0) | – |
| Sol El Selim | Solak vurucu | 1.2 | 1.05 | 92 | 88 (×0.9) | – |
| Baskıcı Baran | Baskıcı boksör | 0.92 | 1.12 | 95 | 115 (×1.15) | kombo bonusu ×1.6 |
| Ağır Atlas | Ağır siklet | 1.3 | 0.85 | 120 | 90 (×0.85) | sersemleme ×0.9 |
| Çevik Ece | Hızlı karateci | 0.82 | 1.22 | 88 | 105 (×1.1) | kombo ×1.2 |
| Demir Çene Deniz | Dayanıklı kavgacı | 1.0 | 0.93 | 128 | 95 (×1.0) | sersemleme ×0.65 |

- Dövüşe etkisi: güç hasarı çarpar; hız yumruğun tüm fazlarını hızlandırır; can/stamina üst sınırları ve yenilenme karakterden; kombo bonusu ve alınan sersemleme süresi karakterle çarpılır.
- Görünüş: ten, saç stili (kısa, kel, mohikan, at kuyruğu, kıvırcık), sakal, gövde genişliği, şort rengi. Eldiven ve kemer köşe renginde (Kırmızı/Mavi) kalır; aynı karakteri iki oyuncu da seçebilir.
- Seçim: telefonda lobide 6 kart (avatar, tip, 1–5 puan: güç, hız, dayanıklılık, nefes); seçim telefonda saklanır, bağlanınca ekrana gider (`karakter` mesajı). Telefonu olmayan köşe (klavye/CPU) için ekran lobisinde ◀ ▶. Lobide seçim değişince arkadaki 3D dövüşçü hemen değişir.
- Ekran ve telefondaki can/stamina çubukları karakterin en yüksek değerine göre yüzde gösterir.
- Testler: 93 birim testi (`tests/karakter.test.ts`), uçtan uca `araclar/karakter_testi.py` (iki telefon farklı karakter seçer, maç onlarla başlar; 6 karakterin ekran görüntüleri).

### Doğrulanmayanlar
- Denge (hangi karakter fazla güçlü) oynanışla ayarlanacak.
- Kullanıcı gerçek dövüşçü isimleri istedi; izin/lisans gerektirdiği ve site herkese açık olduğu için kullanılmadı (bkz. KARARLAR).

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
- Gerçek telefon denemesi + kayıtlarla eşik ayarı (yumruk tanıma ve kaçış açısı).
- 9. aşama: son test ve yayın kontrolleri (gerçek cihaz turu, gecikme ölçümü).

## Bilinen eksikler / fikirler
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Yumruk gecikme düzeltmesi (atış anına göre karar) henüz yok; telefon mesajı geldiği an işleniyor.
- Sensörle yumrukta "SOL" butonu sadece etiket: hareketi yine telefonu tutan el yapar.
- Kaçma, tam blok (parry), kombolar, stamina, 3 raund: sonraki aşamalar.
- Ses yok (8. aşama).
