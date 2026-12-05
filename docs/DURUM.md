# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: 8 karakter + özel yetenekler

### Bitenler
- `src/oyun/karakterler.ts`: 8 kurgusal karakter (gerçek kişilere dayanmaz), her birinin bir özel yeteneği var. Seçilemeyen nötr `STANDART` karakter testlerde ve varsayılan olarak kullanılır.

| Karakter | Tip | Güç | Hız | Can | Stamina (yenilenme) | Özel yetenek |
|---|---|---|---|---|---|---|
| Pehlivan Polat | Güreşçi | 1.05 | 0.92 | 112 | 100 (×1.0) | Demir gard: gardda yarı hasar (%10), tam blok penceresi 300 ms |
| Kasırga Kaya | Kick boksçu | 0.92 | 1.12 | 95 | 112 (×1.12) | Seri katil: kombo ek hasarı ×1.7 |
| Sessiz Sinan | Kontracı solak | 1.05 | 1.05 | 96 | 96 (×1.0) | Kontra: rakip yumruk hazırlarken vurursa +%50 |
| Fırtına Figen | Muay Thai | 0.95 | 1.12 | 92 | 105 (×1.05) | Dirsek kroşe: kroşe +%25 (kombo ×1.15) |
| Sokak Kurdu Sarp | Sokak kavgacısı | 1.05 | 1.0 | 100 | 95 (×0.95) | Öfke: canı %30 altında +%35 |
| Deli Dumrul | Ağır siklet | 1.25 | 0.83 | 122 | 90 (×0.85) | Balyoz: aparkat +%30 |
| Gölge Gizem | Kaçak | 0.85 | 1.2 | 88 | 108 (×1.1) | Hayalet: kaçış beklemesi yok, kaçış yarı stamina |
| Demir Çene Deniz | Dayanıklı kavgacı | 1.0 | 0.93 | 128 | 95 (×1.0) | Demir çene: sersemleme ×0.6 |

- Yetenek devreye girince `ozel` olayı (KONTRA!, ÖFKE!, BALYOZ!) ekranda ve telefonda bildirim + tezahürat.
- Görünüş: yeni saç stilleri (uzun, bandana) ve bıyık; eldiven ve kemer köşe renginde.
- Telefonda 8 kart (★ özel yetenek adı) ve seçili karakterin açıklaması; ekran lobisinde "ad · tip · yetenek".
- Testler: 98 birim testi (her yetenek ayrı test), `araclar/karakter_testi.py`.

### Doğrulanmayanlar
- Denge oynanışla ayarlanacak.
- Kullanıcı gerçek UFC dövüşçülerinin isimlerini istedi; izin/lisans gerektirdiği ve site herkese açık olduğu için kullanılmadı, kullanıcı "rastgele, değişik olsun" dedi (bkz. KARARLAR).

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
