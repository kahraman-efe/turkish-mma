# Türkiye MMA

Telefonunu dövüş kumandasına çeviren, tarayıcıda çalışan 3D MMA oyunu. Oktagon bilgisayar ekranında açılır, oyuncular telefonlarıyla QR kodu okutup katılır ve telefonu yumruk gibi savurarak dövüşür.

**Oyna:** https://kahraman-efe.github.io/turkish-mma/

> Durum: 1. aşama. 3D oktagon ve dövüşçüler hazır, şimdilik klavyeyle oynanıyor. Telefon kumandası sıradaki aşamada.

## Klavye test modu

| | Jab | Cross | Sol / sağ kroşe | Sol / sağ aparkat | Gard (basılı tut) |
|---|---|---|---|---|---|
| Kırmızı | Q | W | E / R | D / F | A |
| Mavi | U | I | O / P | J / K | L |

`C` bilgisayar rakibini açar/kapatır, `Enter` maç bitince yeni maç başlatır.

## Geliştirme

```bash
npm install
npm run dev     # http://localhost:5173/ekran.html
npm test
npm run build
```

Teknolojiler: TypeScript, Vite, Three.js. Sunucu yok; `main` dalına her push'ta GitHub Actions testleri çalıştırıp siteyi GitHub Pages'e yayınlar.

Güvenlik: telefonla oynarken bileğine askı tak ve rakibinle arana mesafe koy.
