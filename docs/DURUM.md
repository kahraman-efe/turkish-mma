# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: 7. aşama tamamlandı (stamina, raundlar, kaçma, tam blok, kombolar)

### 7. aşamada bitenler
- **Stamina** (`src/oyun/dovus.ts`): yumruk harcar (jab 6, cross 9, kroşe 11, aparkat 12), kaçış 8; boşta 12/sn yenilenir, gardda 1.5/sn düşer, gardlı blok yemek de düşürür. 30'un altında yumruk hasarı azalır (0'da yarı hasar). Rastgele sallama (spam) bu yüzden yorar.
- **Raundlar:** 3 × 60 sn, aralarda 10 sn dinlenme (stamina dolar, can +8). Nakavt yoksa **hakem kararı**: daha çok hasar veren kazanır, fark < 0.5 ise berabere.
- **Tam blok:** gard, yumruk inmeden en fazla 200 ms önce alındıysa hasar yok, saldırgan 450 ms sersemler. Yumruktan sonra kendiliğinden geri gelen gard tam blok sayılmaz.
- **Kaçma:** `kac(kose, 'sol'|'sag')` 400 ms sürer, 50–330 ms arası gelen yumruk boşa gider; sonra 250 ms bekleme. Telefonda: gard pozisyonunda telefonu **28°'den fazla yana yatırmak** (60 ms tutma; yumruktan sonraki 400 ms ve hızlı hareket sırasında algılanmaz) ya da ◀ KAÇ / KAÇ ▶ butonları. Klavyede Z/X (Kırmızı), N/M (Mavi).
- **Kombolar** (`src/oyun/kombolar.ts`): ardışık yumruklar arası en fazla 800 ms; 1-2 (%30), Çifte jab (%40), 1-2-3 (%50), Kroşe ikilisi (%35), Aparkat-kroşe (%40), Cross-kroşe (%30). Darbe yiyenin dizisi sıfırlanır.
- **İstatistik:** atılan, isabet (%), verilen hasar, en güçlü vuruş, kombo, rakip gardına gelen, rakibin kaçtığı, tam blok, başarılı kaçış. Sonuç ekranında sebep (nakavt / hakem kararı / berabere).
- Ekran: stamina çubukları, raund saati, dinlenme sayacı, "KOMBO / TAM BLOK / KAÇTI" bildirimleri, kaçış eğilmesi, kararda kaybeden başını eğer, kazanan kollarını kaldırır. CPU ara sıra kaçar.
- Telefon: stamina çubuğu, raund saati, dinlenme ekranı, bildirimler (kombo, tam blok, kaçtın), sonuç (nakavtla / kararla / berabere), kaçış.
- Testler: 84 birim testi (`tests/kurallar.test.ts` + kaçış algılama testleri), uçtan uca: telefonu yatırınca dövüşçü kaçıyor (`araclar/sensorle_yumruk.py`), görsel kontrol `araclar/gorsel_kurallar.py`.

### Doğrulanmayanlar
- Hepsi gerçek telefonda denenmedi. Özellikle yana yatırma açısı (28°) ile yumruk tanıma eşikleri gerçek kayıtlarla ayarlanacak.
- Raund süresi, dinlenme, stamina ve kombo değerleri oynanışa göre değiştirilecek (kullanıcı: "sonra değiştiririz").

## 4. aşama özeti
- Telefonu sallayarak yumruk: vuruş durum makinesi, 3 düz yumrukla ileri öğrenme, düz/kroşe/aparkat sınıflandırma, güce göre hasar, gerçek kayıt değerlendirme düzeneği. Gerçek kayıtlarla ayarlanmadı.

## 3. aşama özeti
- Sensör okuma, kalibrasyon (yukarı yönü, iOS/Android işaret farkı, Hz), sensör lab (grafik, kayıt, indirme), kumandada sensör izni ve hareket göstergesi.

## 2. aşama özeti
- PeerJS + MQTT (3 sunucu yarışır) + yerel test modu; lobi, QR, köşe atama, yeniden bağlanma, izleyici yerleştirme; butonlu kumanda.
- Gerçek internette doğrudan yol ~4 ms (aynı bilgisayar), MQTT yedek yol ~270–340 ms.

## Sıradaki
- Gerçek telefon denemesi + kayıtlarla eşik ayarı (yumruk tanıma ve kaçış açısı).
- 8. aşama: görsel kalite ve sesler (seyirci sesi, darbe sesleri, zil, ışık efektleri, kamera açıları).
- Karakter seçimi (plan dokümanında vardı, henüz yok).

## Bilinen eksikler / fikirler
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Yumruk gecikme düzeltmesi (atış anına göre karar) henüz yok; telefon mesajı geldiği an işleniyor.
- Sensörle yumrukta "SOL" butonu sadece etiket: hareketi yine telefonu tutan el yapar.
- Kaçma, tam blok (parry), kombolar, stamina, 3 raund: sonraki aşamalar.
- Ses yok (8. aşama).
