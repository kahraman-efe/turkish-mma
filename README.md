# Türkiye MMA

Telefonunu dövüş kumandasına çeviren, tarayıcıda çalışan 3D MMA oyunu. Oktagon bilgisayar ekranında açılır, oyuncular telefonlarıyla QR kodu okutup katılır ve telefonu yumruk gibi savurarak dövüşür.

**Oyna:** https://kahraman-efe.github.io/turkish-mma/

> Durum: 3. aşama. Telefonlar QR ile bağlanıp butonlarla dövüşebiliyor; sensörler okunuyor ve kalibre ediliyor. Telefonu sallayarak yumruk atma 4. aşamada.
>
> [Sensör lab](https://kahraman-efe.github.io/turkish-mma/sensor.html): telefonunun sensörlerini dene ve yumruklarını kaydet.

## Nasıl oynanır

1. Bilgisayarda [ekranı aç](https://kahraman-efe.github.io/turkish-mma/ekran.html).
2. Telefonla ekrandaki QR kodu okut, ismini yaz, Katıl'a bas.
3. İkinci oyuncu da katılsın (ya da Mavi köşeyi bilgisayar oynasın) ve Maçı başlat.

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
