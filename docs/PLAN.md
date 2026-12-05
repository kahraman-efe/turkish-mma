# Geliştirme planı

| Aşama | İçerik | Tahmin | Durum |
|---|---|---|---|
| 1 | 3D oktagon ve iki karakter | 1–2 gün | Bitti (2026-12-05) |
| 2 | Telefon – bilgisayar bağlantısı (oda kodu, QR, lobi, gecikme) | 1 gün | Bitti (2026-12-05), telefonda denenecek |
| 3 | Sensörlerin okunması (izin, kalibrasyon, canlı grafik, kayıt aracı) | 1 gün | Bitti (2026-12-05), telefonda denenecek |
| 4 | Yumruk sınıflandırma (durum makinesi, kurallar, kayıtlarla testler) | 2–4 gün | Bitti (2026-12-05), gerçek kayıtlarla ayarlanacak |
| 5 | Hareketlerin animasyona aktarılması | 1–2 gün | Büyük ölçüde hazır (her tür kendi animasyonuyla oynuyor, güç hasara yansıyor); gecikme düzeltmesi yok |
| 6 | İki oyunculu sistem | 0.5–1 gün | Hazır (2. aşamada lobiyle geldi) |
| 7 | Hasar, stamina, 3 raund, dinlenme, istatistik (+ kaçma, tam blok, kombolar) | 1–2 gün | Bitti (2026-12-05), değerler oynanışla ayarlanacak |
| 8 | Görsel kalite ve sesler | 2–4 gün | Bitti (2026-12-05), sesler kullanıcı tarafından dinlenecek |
| 9 | Test ve yayın kontrolleri | 1 gün + sürekli | Yayın hattı kuruldu; gerçek cihaz turu bekleniyor |

## İlk oynanabilir prototip

Olacaklar: QR ile iki telefon, sensör izni ve kalibrasyon, düz / kroşe / aparkat + SOL butonu ile 6 yumruk, gard butonu, can çubuğu, tek raund, kazanan yazısı, telefonda bağlantı ve algılanan yumruk göstergesi, klavye test modu, sensör kayıt aracı, canlı link.

Olmayacaklar: kaçma, tam blok, kombolar, stamina, 3 raund, karakter seçimi, sesler.

Bitti sayılma ölçütleri:
- [ ] İki telefon aynı Wi-Fi'da 10 sn'den kısa sürede maça bağlanıyor
- [ ] Düz, kroşe, aparkat gerçek telefonda 10 denemenin en az 8'inde doğru tanınıyor
- [ ] Telefonu masada sallamak ya da cebe koymak yumruk sayılmıyor
- [ ] Yumruktan ekrandaki tepkiye gecikme 150 ms'nin altında (ölçülmüş)
- [ ] Bir maç baştan sona hatasız oynanabiliyor
