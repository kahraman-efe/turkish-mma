# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: 8. aşama tamamlandı (sesler ve görsel cilalama)

### 8. aşamada bitenler
- `src/ses/ses.ts`: WebAudio ile kodla üretilen sesler (dosya yok): darbe (güce göre şaplak + güm), blok, savurma (kaçış / boşa giden yumruk), raund zili, sürekli seyirci uğultusu (heyecanla yükselir), tezahürat (kombo, tam blok, karar), nakavt. Ses ilk tıklama/tuşla başlar (tarayıcı kuralı); sağ alttaki SES düğmesi ya da `V` ile açılıp kapanır.
- Kamera: geçişler yumuşak (hedefe süzülür); maç ve her raund başında 1.8 sn dönen açılış çekimi; ≥ 10 hasarlı darbede 0.65 sn yakın çekim (en fazla 2.5 sn'de bir); nakavt/karar sonrası kazanana yaklaşma.
- Seyirci fotoğraf flaşları (heyecanla sıklaşır), ağır darbede genişleyen darbe halkası.
- Yüz rengi: can azaldıkça ve darbe anında yüz kızarır (sadece kafa; gövde etkilenmez).
- Otomatik kalite: maç başında kare hızı ölçülür; < 45 FPS ise önce çözünürlük 1×'e, yine düşükse gölgeler ve flaşlar kapanır (konsola `[kalite]` yazar).

### Doğrulananlar
- Ekran görüntüleri: yakın çekim ve yüz kızarması doğru; açılış çekiminde kamera konumu kare kare ölçüldü (yandan-yukarıdan başlayıp ~1.5 sn'de normale iniyor). Ses motoru tarayıcıda hatasız çalışıyor, V ile kapanıyor. Konsol temiz.

### Doğrulanmayanlar
- Seslerin kulağa nasıl geldiği (test ortamında dinlenemiyor) — kullanıcı dinleyip söyleyecek.
- Gerçek bilgisayarda FPS ve otomatik kalitenin devreye girip girmediği.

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
- Karakter seçimi (plan dokümanında vardı, henüz yok).
- 9. aşama: son test ve yayın kontrolleri (gerçek cihaz turu, gecikme ölçümü).

## Bilinen eksikler / fikirler
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Yumruk gecikme düzeltmesi (atış anına göre karar) henüz yok; telefon mesajı geldiği an işleniyor.
- Sensörle yumrukta "SOL" butonu sadece etiket: hareketi yine telefonu tutan el yapar.
- Kaçma, tam blok (parry), kombolar, stamina, 3 raund: sonraki aşamalar.
- Ses yok (8. aşama).
