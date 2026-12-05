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
src/ekran/main.ts       ekran: döngü, lobi/maç fazları, klavye, kamera, HUD, window.__mma test yardımcıları
src/ekran/ag.ts         ekranın ağ tarafı: oda kodu, lobi, mesaj yönlendirme, ping, telefonlara durum
src/ekran/lobiArayuzu.ts lobi paneli: QR, oda kodu, köşe kartları
src/ag/tasima.ts        bağlantı: PeerJS + MQTT + yerel (BroadcastChannel) test modu
src/ag/lobi.ts          köşe atama, yeniden bağlanma, oda kodu (saf mantık)
src/ag/mesajlar.ts      mesaj tipleri ve doğrulama
src/oyun/kontrol.ts     hareket + SOL → yumruk türü
src/kumanda/main.ts     telefon kumandası: katılma, butonlar, durum, titreşim
src/ortak/stil.css      tüm sayfaların stilleri
tests/                  vitest testleri
.github/workflows/      test → derleme → GitHub Pages
```

Planlanan klasörler: `src/sensor/` (3. aşama), `src/hareket/` (4. aşama).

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

## Ağ (src/ag/)

- Ekran PeerJS kimliği: `turkishmma-v1-<oda>`. MQTT konuları: `turkishmma/v1/<oda>/e` (ekrana), `turkishmma/v1/<oda>/t/<cid>` (telefona).
- Ekran üç MQTT sunucusunun hepsine bağlanır; telefon sırayla dener ve ilk bağlananı kullanır. Ekran cevabı, telefonun mesajının geldiği yoldan yollar (P2P açıksa P2P).
- Her mesaj `{ c: cid, m: mesaj }` zarfında. `cid` telefon sekmesine özel (sessionStorage); yenilenen sayfa aynı köşeye döner.
- Mesajlar (`src/ag/mesajlar.ts`):

| Yön | Mesaj | İçerik |
|---|---|---|
| Telefon → Ekran | `merhaba` | cid, ad (her yeni yol açıldığında tekrar gönderilir) |
| Telefon → Ekran | `yumruk` | hareket (duz/krose/aparkat), sol |
| Telefon → Ekran | `gard` | acik |
| Telefon → Ekran | `pong` | z (ping'in zamanı) |
| Ekran → Telefon | `hosgeldin` | kose (0/1/null), ad, oda |
| Ekran → Telefon | `faz` | lobi / mac / sonuc |
| Ekran → Telefon | `ping` | z, gecikme (ekranın ölçtüğü ms) |
| Ekran → Telefon | `durum` | can, rakipCan, rakipAd (200 ms'de bir) |
| Ekran → Telefon | `darbe` | aldin, bloklandi |
| Ekran → Telefon | `sonuc` | kazandin |

- Zaman aşımı: 5 sn ses yoksa "koptu"; lobide 20 sn sonra silinir.
- Henüz yok: yumruk mesajına atış anı (`yas`) eklenip gecikme düzeltmesi yapılması.
