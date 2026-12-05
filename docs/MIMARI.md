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
src/oyun/cpu.ts         basit bilgisayar rakibi (test için)
src/cizim/arena.ts      oktagon, kafes, ışıklar, seyirci
src/cizim/dovuscu3d.ts  kodla üretilen çizgi film dövüşçü, IK kollar, yumruk yörüngeleri, tepkiler
src/cizim/efektler.ts   darbe ışığı, ter damlaları, kamera sarsıntısı
src/cizim/malzeme.ts    toon (çizgi film) malzemeleri
src/ekran/main.ts       ekran: döngü, klavye test modu, kamera, HUD, window.__mma test yardımcıları
src/kumanda/main.ts     telefon kumandası (2. aşama)
src/ortak/stil.css      tüm sayfaların stilleri
tests/                  vitest testleri
.github/workflows/      test → derleme → GitHub Pages
```

Planlanan klasörler: `src/ag/` (bağlantı, 2. aşama), `src/sensor/` (3. aşama), `src/hareket/` (4. aşama).

## Dövüş mantığı (src/oyun/dovus.ts)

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

## Ağ (2. aşamada yazılacak)

- PeerJS kimliği / MQTT konusu: `turkishmma-v1-<oda kodu>`.
- Mesajlar: telefon → ekran `hello`, `punch`, `guard`, `dodge`, `pong`; ekran → telefon `welcome`, `state`, `hit`, `ping`.
- Gecikme: ekran her saniye ping ölçer; yakın zamanlı yumruklarda gecikme düzeltilmiş atış anı esas alınır.
