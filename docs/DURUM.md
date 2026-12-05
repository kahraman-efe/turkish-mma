# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: 2. aşama tamamlandı (telefon – bilgisayar bağlantısı)

### 2. aşamada bitenler
- `src/ag/tasima.ts`: PeerJS (doğrudan) ve MQTT (aktarma, 3 halka açık sunucu) aynı anda denenir; önce bağlanan kullanılır, doğrudan yol açılınca ona geçilir. `?yerel=1` ile aynı tarayıcıda BroadcastChannel test modu.
- `src/ag/lobi.ts`: ilk iki telefon Kırmızı/Mavi köşeye, sonrakiler izleyici. Aynı telefon (sekme kimliği) yeniden bağlanınca köşesini korur. 4 haneli oda kodu; kod doluysa yenisi üretilir.
- `src/ag/mesajlar.ts`: mesaj tipleri ve doğrulama (bozuk mesajlar reddedilir), isim temizleme.
- `src/oyun/kontrol.ts`: DÜZ/KROŞE/APARKAT + SOL → 6 yumruk türü (telefon sağ elde varsayımı).
- Ekran lobisi: QR, oda kodu, köşe kartları (isim, bağlantı yolu, gecikme), "Maçı başlat", "Telefonsuz dene (klavye)". Telefonu olmayan Mavi köşeyi bilgisayar oynar (C ile kapatılır). Maç sonunda Enter rövanş, Esc lobi.
- Ekran her saniye ping gönderir; 5 sn ses gelmeyen telefon "koptu" sayılır, lobide 20 sn sonra silinir. Maç sırasında köşesi korunur.
- Telefon kumandası: katılma (isim + gerekirse oda kodu; katılınca yazı alanı silinir), köşe rozeti, bağlantı ve gecikme göstergesi, can çubukları, DÜZ/KROŞE/APARKAT, basılı tutulan SOL ve GARD, darbe alınca titreşim (Android) + ekran flaşı, sonuç yazısı, ekranın kararmaması (Wake Lock).
- Testler: 26 birim testi + `araclar/uctan_uca.py` (ekran + iki kumanda, yerel mod).

- Lobide köşe boşalınca bekleyen izleyici telefon kendiliğinden o köşeye geçer.

### Doğrulananlar
- Birim testleri, tip kontrolü, derleme.
- Yerel modda uçtan uca: iki telefon doğru köşelere oturuyor, maç başlıyor, SOL+DÜZ = jab, DÜZ = cross, gardda blok doğru hesaplanıyor, konsol temiz.
- Gerçek internet üzerinden (yayındaki site, kullanıcının bilgisayarındaki tarayıcı, iki sekme): doğrudan yol (PeerJS) bağlandı, gecikme ~4 ms. Sadece MQTT'ye zorlanan kumanda da bağlandı; gecikme ilk sürümde ~560 ms idi, sunucular aynı anda denenince ~270–340 ms (broker.emqx.io kazandı). Yedek yol dövüş için yavaş; asıl hedef aynı Wi-Fi'da doğrudan yol.

### Doğrulanmayanlar
- Gerçek telefonlarla deneme (kullanıcı yapacak).
- Gerçek ağda gecikme değerleri, okul/misafir Wi-Fi'da P2P'nin açılıp açılmadığı.
- iPhone'da Wake Lock (iOS 16.4+ gerekir) ve titreşim yokluğu.

### Kullanıcının deneyeceği
1. Bilgisayarda https://kahraman-efe.github.io/turkish-mma/ekran.html aç.
2. Telefonla QR'ı okut, ismini yazıp Katıl'a bas. Ekranda Kırmızı köşede ismin görünmeli.
3. İkinci telefonla aynısını yap (ya da Mavi'yi bilgisayara bırak) → Maçı başlat.
4. Telefondaki DÜZ/KROŞE/APARKAT butonları yumruk attırmalı, SOL basılıyken sol el, GARD basılıyken gard.
5. Köşe kartındaki "doğrudan/aktarma · ms" değerini not et.

## Sıradaki: 3. aşama — sensörlerin okunması
1. Kumandada sensör izni (iOS butonu), 3 sn kalibrasyon (gard pozisyonu), canlı sensör grafiği.
2. Sensör kayıt aracı: yumruk türü seçilip hareket kaydedilir, etiketli dosya olarak indirilir (testler için).
3. Örnekleme hızı ve eksen farklarının (iOS/Android) ölçülmesi.

## Bilinen eksikler / fikirler
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Yumruk gecikme düzeltmesi (atış anına göre karar) henüz yok; telefon mesajı geldiği an işleniyor.
- Kaçma, tam blok (parry), kombolar, stamina, 3 raund: sonraki aşamalar.
- Ses yok (8. aşama).
