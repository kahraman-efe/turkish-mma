# Mimari

Ayrıntılı gerekçeler için plan dokümanı: "Motion MMA – Teknik Mimari ve Geliştirme Planı" (claude.ai Docs). Bu dosya kodun güncel haritasıdır.

## Genel yapı

```
Telefon 1 ─┐                        ┌─ Lobi (oda kodu, QR)
           ├─ Bağlantı (oda 4821) ──┤─ Oyun mantığı = hakem (isabet, hasar, raund)
Telefon 2 ─┘  PeerJS + MQTT yedek   └─ 3D çizim (Three.js)
                                       Bilgisayar (ekran.html)
```

- Bilgisayar tek otoritedir; kimin vurduğuna, hasara ve raunda sadece o karar verir.
- Telefon hareketi kendi içinde tanır, sonucu tek mesajla yollar (`punch{tur, el, guc, guven, yas}`).
- Sunucu yok: site GitHub Pages'te statik olarak yayınlanır.

## Dosya haritası

```
index.html              giriş sayfası
ekran.html              bilgisayar: sahne + HUD
kumanda.html            telefon kumandası (2. aşamada dolacak)
src/oyun/yumruklar.ts   yumruk türleri, zamanlama, hasar, menzil
src/oyun/dovus.ts       Dovus sınıfı: saf dövüş mantığı, olaylar (yumruk, isabet, blok, nakavt)
src/oyun/kombolar.ts    kombo listesi ve tanıma
src/oyun/karakterler.ts 8 karakter + STANDART: özellikler, özel yetenek, görünüş, 1–5 puanlar
src/oyun/cpu.ts         bilgisayar rakibi: kolay/orta/zor zorluk, savunma refleksi, kombo ve fırsat cezası
src/cizim/arena.ts      oktagon, kafes, ışıklar, seyirci
src/cizim/dovuscu3d.ts  kodla üretilen çizgi film dövüşçü, IK kollar, yumruk yörüngeleri, tepkiler
src/cizim/efektler.ts   darbe ışığı, ter damlaları, kamera sarsıntısı
src/cizim/malzeme.ts    toon (çizgi film) malzemeleri
src/ses/ses.ts          WebAudio ses motoru (darbe, blok, savurma, zil, seyirci, nakavt)
src/ekran/main.ts       ekran: döngü, lobi/maç fazları, klavye, kamera, HUD, window.__mma test yardımcıları
src/ekran/ag.ts         ekranın ağ tarafı: oda kodu, lobi, mesaj yönlendirme, ping, telefonlara durum
src/ekran/lobiArayuzu.ts lobi paneli: QR, oda kodu, köşe kartları
src/ag/tasima.ts        bağlantı: PeerJS + MQTT + yerel (BroadcastChannel) test modu
src/ag/lobi.ts          köşe atama, yeniden bağlanma, oda kodu (saf mantık)
src/ag/mesajlar.ts      mesaj tipleri ve doğrulama
src/oyun/kontrol.ts     hareket + SOL → yumruk türü
src/kumanda/main.ts     telefon kumandası: katılma, butonlar, sensör izni + kalibrasyon, hareket göstergesi, titreşim
src/sensor/okuyucu.ts   DeviceMotion/Orientation okuma, iPhone izni, kalibrasyon toplama
src/sensor/kalibrasyon.ts yerçekimi yönü, iOS/Android işaret tespiti, Hz, doğrusal ivme (saf mantık)
src/sensor/kayit.ts     etiketli hareket kaydı ve JSON dosya biçimi (saf mantık)
src/sensor/grafik.ts    canlı sensör grafiği (canvas)
src/sensor/vektor.ts    küçük vektör yardımcıları
sensor.html + src/sensorlab/main.ts  Sensör lab: izin, kalibrasyon, grafik, kayıt, indir
antrenman.html + src/antrenman/      Antrenman: kalibrasyon → ısınma → görevler → sonuç (program.ts saf mantık)
src/sensor/indir.ts     kayıt dosyasını paylaş / indir
src/ortak/stil.css      tüm sayfaların stilleri
tests/                  vitest testleri
.github/workflows/      test → derleme → GitHub Pages
```

src/hareket/dedektor.ts      vuruş bölütleme (durum makinesi)
src/hareket/siniflandirici.ts oyuncu eksenleri, ileri öğrenme, düz/kroşe/aparkat
src/hareket/yumrukTakip.ts   öğren → sınıflandır akışı (kumanda ve lab)
src/hareket/kayitOynat.ts    lab kayıt dosyalarını algılamadan geçirir

## Dövüş mantığı (src/oyun/dovus.ts)

Olaylar: `yumruk`, `isabet`, `blok`, `tamBlok`, `kacis`, `kacti`, `kombo`, `ozel` (özel yetenek), `raundBitti`, `raundBasladi`, `nakavt`, `macBitti {kazanan, sebep}`.
Maç: `raund`, `raundFazi` ('raund' | 'dinlenme'), `kalan` (ms), `sonuc`. Ayarlar `MacAyari` (raund sayısı/süresi, dinlenme) ile değiştirilebilir.
Hasar = yumruk hasarı × güç çarpanı (telefon 0.6–1.2) × yorgunluk çarpanı × karakter gücü × (1 + kombo bonusu × karakter kombo) × özel yetenek çarpanı; gardda %20 (demir gardda %10); tam blokta 0; kaçış penceresinde 0.

- Her yumruk: **hazırlık → vurma → toparlanma** (ms değerleri `yumruklar.ts`'de).
- Yumruk vurma dilimine girdiği anda bir kez sonuçlandırılır:
  - menzil < dövüş mesafesi → boşa
  - rakip gardda → hasarın %20'si, `blok` olayı, sersemleme yok
  - değilse → tam hasar, rakip `sersemletme` ms boyunca yumruk atamaz, hazırlıktaki yumruğu iptal olur (kontra)
- Can 0 → `nakavt` olayı, maç biter.
- Yumruk atarken gard düşer; gard tuşu basılı kalırsa yumruk bitince geri gelir.
- `ilerle(dt)` ile dışarıdan ilerletilir; ekran gerçek zamanı, testler sabit adımları kullanır.

## Çizim (src/cizim/dovuscu3d.ts)

- Dövüşçü yerel ekseni: +z ileri (rakibe), +x dövüşçünün solu, orijin ayak ortası.
- Kollar iki kemikli IK: omuz + eldiven hedefi → dirsek konumu (dirsek aşağı-dışarı bakar).
- Yumruk pozu: başlangıç (gard) → [kontrol noktası, kroşe ve aparkatta yay] → bitiş noktası; gövde dönüşü, öne eğilme, dizden çökme.
- Darbe tepkisi `sonDarbe` alanından okunur: düz yumruk kafayı geri, kroşe yana, aparkat yukarı savurur.

## Ağ (src/ag/)

- Ekran PeerJS kimliği: `turkishmma-v1-<oda>`. MQTT konuları: `turkishmma/v1/<oda>/e` (ekrana), `turkishmma/v1/<oda>/t/<cid>` (telefona).
- Ekran üç MQTT sunucusunun hepsine bağlanır; telefon sırayla dener ve ilk bağlananı kullanır. Ekran cevabı, telefonun mesajının geldiği yoldan yollar (P2P açıksa P2P).
- Her mesaj `{ c: cid, k?: anahtar, m: mesaj }` zarfında. `cid` ve gizli `anahtar` telefon sekmesine özel (`sessionStorage`); yenilenen sayfa aynı köşeye döner, açık MQTT kanalında `cid` taklidi reddedilir.
- PeerJS ve MQTT dinamik `import()` ile yüklenir; P2P hızlı bağlanırsa telefon büyük MQTT paketini hiç indirmez.
- Mesajlar (`src/ag/mesajlar.ts`):

| Yön | Mesaj | İçerik |
|---|---|---|
| Telefon → Ekran | `merhaba` | cid, ad (her yeni yol açıldığında tekrar gönderilir) |
| Telefon → Ekran | `yumruk` | hareket (duz/krose/aparkat), sol, guc, guven, yas (ms) |
| Telefon → Ekran | `gard` | acik |
| Telefon → Ekran | `kac` | yon (sol/sag) |
| Telefon → Ekran | `karakter` | id (her yeni yolda ve seçim değişince) |
| Telefon → Ekran | `pong` | z (ping'in zamanı) |
| Telefon → Ekran | `sensor` | durum (kapali/acik/hazir/yok), hz |
| Ekran → Telefon | `hosgeldin` | kose (0/1/null), ad, oda |
| Ekran → Telefon | `faz` | lobi / mac / sonuc |
| Ekran → Telefon | `ping` | z, gecikme (ekranın ölçtüğü ms) |
| Ekran → Telefon | `durum` | can %, rakipCan %, rakipAd, stamina %, raund, raundFazi, kalan sn (200 ms'de bir) |
| Ekran → Telefon | `bildirim` | metin, iyi (kombo, tam blok, kaçtın…) |
| Ekran → Telefon | `darbe` | aldin, bloklandi |
| Ekran → Telefon | `sonuc` | kazandin, berabere, sebep |

- Zaman aşımı: 5 sn ses yoksa "koptu"; lobide 20 sn sonra silinir.
- Gecikme düzeltmesi ve seri tamponu: telefon yumruğun atışından gönderime kadar geçen süreyi (`yas`) yollar; ekran buna `RTT/2` ekleyip yumruk hazırlık süresinden telafi eder (en çok 140 ms ve hazırlığın %70'i). Toparlanmanın son 180 ms'sinde gelen seri yumruk tampona alınır ve yumruk biter bitmez ateşlenir.

## Sensörler (src/sensor/)

- Örnek: `{ t (ms), ivme [x,y,z] | null (yerçekimsiz), ivmeG [x,y,z] (yerçekimli), donus [alpha,beta,gamma] (°/s) }`, telefonun kendi eksenlerinde.
- Kalibrasyon (gard pozisyonu, 2 sn): ortalama ivmeG → "yukarı"; deviceorientation'dan beklenen yukarı ile karşılaştırılır: benzerlik > 0.7 → işaret +1, < −0.7 → −1 (eski iOS), arası → 0 (bilinmiyor, +1 varsayılır). Ret sebepleri: < 20 örnek, |ivmeG| ortalaması 7–12.5 dışı, sallantı > 0.8 m/s², ortalama dönüş > 35 °/s.
- "İleri" ekseni yerçekiminden bulunamaz; 4. aşamada ilk düz yumruklardan öğrenilecek.
- Kayıt dosyası (`surum: 1`): `{ tarih, cihaz (userAgent), hz, kalibrasyon, kayitlar: [{ etiket, el, baslangic, ornekler: [[t, ax, ay, az, gx, gy, gz, ra, rb, rg], …] }] }`. `ax..az` cihaz vermiyorsa null.

## Yumruk algılama (src/hareket/)

```
sensör örneği → doğrusal ivme + dönüş (°/s) + gard açısı
   → YumrukDedektoru: hazır-değil ⇄ hazır → vuruş → (erken bildirim) geri → bekleme
   → Vurus { süre, tepe, itme yönü (zirveye kadar ortalama ivme), toplam dönüş, güç }
   → (öğrenme) IleriOgrenici: 3 düz yumruk → eksenler {yukarı, ileri, yan}
   → siniflandir(): itme · ileri / yan / yukarı, |dönüş · yukarı| (kroşe), |dönüş · yan| (aparkat) → puanlar → tür + güven
```

| Ayar | Değer | Anlamı |
|---|---|---|
| sakin | 4 m/s² | altı sakin sayılır |
| sakinDonus | 100 °/s | sakinken telefon dönmemeli |
| sakinSure | 60 ms | hazır olmak için sakinlik |
| maksAci | 65° | gard açısından en fazla sapma |
| basla / bitis | 6 / 4 m/s² | vuruş başlangıç / bitiş |
| gucEsigi / tamGuc | 9 / 30 m/s² | en düşük zirve / güç 1.0 |
| min/maksSure | 40 / 1000 ms | vuruş süresi penceresi (it + geri çek dahil) |
| bekleme | 60 ms | vuruştan sonra |

Yön ve dönüş sadece ilk itme evresinden hesaplanır (`itmeEvresi`: ivme ilk belirgin zirvesinden sonra %55'in altına inene kadar; dönüş +80 ms). Fren ve geri çekme ters yönde olduğu için dahil edilmez.
Erken bildirim (`erken: true`, varsayılan): yumruk kolun geri çekilmesi beklenmeden ilk itme evresi + 80 ms sonunda (~150–250 ms) bildirilir; geri çekme `geri` durumunda tüketilir.
Reddedilen hareket `sonRed` (zayıf / kısa / uzun) olarak tutulur; `durumYazisi.ts` bunu oyuncuya anlatır.
| MIN_GUVEN | 0.2 | altı "anlaşılamadı" |

Değerler yapay hareketlere göre seçildi, ilk gerçek denemeden sonra gevşetildi (2026-12-05); gerçek kayıtlarla ayarlanacak (`tests/gercekKayit.test.ts`).
Kroşede yön (sağdan sola / soldan sağa) önemsenmez; hangi elin vurduğunu SOL butonu belirler.

Kaçış algılama (`yumrukTakip.ts`): süzülmüş yerçekimi yönünün oyuncunun "yan" eksenine izdüşümünden yana yatma açısı; |açı| ≥ 28° en az 60 ms, dedektör vuruşta değil, ivme < 6 m/s², son yumruktan > 400 ms → kaçış (eksi açı = sol). Açı 12°'nin altına inmeden yenisi yok.
