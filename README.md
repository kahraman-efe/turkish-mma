# Türkiye MMA

Telefonunu dövüş kumandasına çeviren, tarayıcıda çalışan 3D MMA oyunu. Oktagon bilgisayar ekranında açılır, oyuncular telefonlarıyla QR kodu okutup katılır ve telefonu yumruk gibi savurarak dövüşür.

**Oyna:** https://kahraman-efe.github.io/turkish-mma/

> Durum: 8. aşama + 8 karakter (her birinin özel yeteneği var, telefondan seçilir). Telefonu sallayarak yumruk (düz, kroşe, aparkat + SOL), yana yatırarak kaçma; stamina, 3 raund, tam blok, kombolar ve hakem kararı var. Algılama henüz gerçek kayıtlarla ayarlanmadı; butonlar yedek.
>
> [Antrenman](https://kahraman-efe.github.io/turkish-mma/antrenman.html): telefonla dövüşmeyi adım adım öğren.
>
> [Sensör lab](https://kahraman-efe.github.io/turkish-mma/sensor.html): telefonunun sensörlerini dene ve yumruklarını kaydet.

## Nasıl oynanır

1. Bilgisayarda [ekranı aç](https://kahraman-efe.github.io/turkish-mma/ekran.html).
2. Telefonla ekrandaki QR kodu okut, ismini yaz, Katıl'a bas.
3. Telefonda Sensörleri aç → gard pozisyonunda Kalibre et → 3 kez düz yumruk at.
4. İkinci oyuncu da katılsın (ya da Mavi köşeyi bilgisayar oynasın) ve Maçı başlat. Telefonu yumruk gibi savur!

## Klavye test modu

| | Jab | Cross | Sol / sağ kroşe | Sol / sağ aparkat | Gard (basılı tut) |
|---|---|---|---|---|---|
| Kırmızı | Q | W | E / R | D / F | A |
| Mavi | U | I | O / P | J / K | L |

Kaçma: Kırmızı `Z` / `X`, Mavi `N` / `M`. Ses: `V`.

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
