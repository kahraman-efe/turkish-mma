# Durum

Son güncelleme: 2026-12-05

## Şu anki aşama: 1. aşama tamamlandı (bilgisayarda 3D oktagon ve karakterler)

### Bitenler
- Proje iskeleti: Vite + TypeScript + Three.js, üç sayfa (`index.html`, `ekran.html`, `kumanda.html`).
- Test ve yayın hattı: `npm test` (vitest), GitHub Actions → GitHub Pages.
- Oyun mantığı (`src/oyun/dovus.ts`): 6 yumruk türü, hazırlık/vurma/toparlanma zamanlaması, isabet, gard (%20 hasar), sersemleme, kontra (hazırlıktaki yumruk darbe yiyince iptal), nakavt, istatistik. 17 test.
- Basit bilgisayar rakibi (`src/oyun/cpu.ts`) telefonsuz test için.
- 3D sahne: oktagon zemin ve logo, tel kafes, direkler, ışıklar, ~900 kişilik seyirci (instancing), sis.
- Çizgi film tarzı iki dövüşçü (`src/cizim/dovuscu3d.ts`): kollar ters kinematikle (IK) çiziliyor, her yumruğun kendi yörüngesi ve gövde dönüşü var; darbe tepkisi (düz, kroşe, aparkat için farklı), gard pozu, nakavtta düşme, kazananın kollarını kaldırması.
- Efektler: darbe ışığı, ter damlaları, kamera sarsıntısı, ağır darbede kısa yavaş çekim, nakavtta yavaş çekim ve kamera yaklaşması.
- HUD: can çubukları, "DÖVÜŞ!" / "NAKAVT!" yazıları, maç sonu istatistik tablosu.
- Klavye test modu (iki oyuncu ya da CPU'ya karşı).

### Doğrulananlar
- Testler ve derleme geçiyor.
- Headless Chrome'da (yazılımsal WebGL) ekran görüntüleriyle bakıldı: jab, cross, kroşe, aparkat, gard, darbe tepkisi, nakavt ve sonuç ekranı doğru görünüyor. Konsolda hata yok.

### Doğrulanmayanlar
- Gerçek bir bilgisayarda FPS ölçülmedi.
- Telefon tarafı henüz yok.

## Sıradaki: 2. aşama — telefon ile bilgisayar bağlantısı
1. `src/ag/`: PeerJS + MQTT aktarma + `?yerel=1` BroadcastChannel test modu, mesaj tipleri.
2. Ekranda oda kodu ve QR, lobi (iki köşe).
3. Kumanda: katılma, isim, bağlantı durumu ve gecikme göstergesi, test butonlarıyla yumruk gönderme (sensörsüz).
4. Gecikme ölçümü (ping/pong).

## Bilinen eksikler / fikirler
- Dövüşçüler sabit mesafede duruyor; hareket (ileri/geri) yok.
- Kaçma, tam blok (parry), kombolar, stamina, 3 raund: sonraki aşamalar.
- Ses yok (8. aşama).
