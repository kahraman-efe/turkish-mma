# Kararlar

Kullanıcıyla birlikte verilen kararlar. Yeni karar en alta, tarihiyle eklenir.

## 2026-12-05 — Başlangıç kararları

| # | Konu | Karar | Not |
|---|---|---|---|
| 1 | Tek telefonla iki el | **SOL butonu**: butona basılıyken atılan yumruk sol elin yumruğu sayılır | İleride oyuncu başına iki telefon modu açılabilir; mimari buna hazır tutulur |
| 2 | 3D karakterler | **Çizgi film tarzı**, lisans riski olmayan | 1. aşamada karakterler kodla üretildi (dış dosya yok). İstenirse CC0 modellerle değiştirilebilir |
| 3 | Dil ve derleme | **TypeScript + Vite** | Derlemeyi GitHub Actions yapar |
| 4 | Yedek bağlantı | **Halka açık MQTT sunucuları** | Ana yol PeerJS (WebRTC); ikisi aynı anda denenir |
| 5 | Kaçma | **Gard pozisyonunda telefonu yana yatırmak** | Gerçek telefonda kafa karıştırırsa ekranda kaydırmaya geçilebilir |
| 6 | Repo ve commit | `kahraman-efe/turkish-mma`, commit'ler `kahraman-efe` adıyla, **Co-Authored-By yok** | Contributors listesinde sadece kullanıcı görünecek |

Ek kurallar:
- UFC adı, logoları ve gerçek dövüşçüler kullanılmaz.
- Telefonla oynarken bilek askısı uyarısı gösterilir.

## 2026-12-05 — 7. aşama varsayılanları (Claude önerdi, kullanıcı "sonra değiştiririz" dedi)

| Konu | Değer |
|---|---|
| Raund | 3 × 60 sn, 10 sn dinlenme (dinlenmede stamina dolar, can +8) |
| Karar | Nakavt yoksa daha çok hasar veren kazanır; fark < 0.5 berabere |
| Stamina | Yumruk 6–12, kaçış 8; boşta +12/sn, gardda −1.5/sn; 30 altı hasar düşer (0'da yarı) |
| Tam blok | Gard yumruktan ≤ 200 ms önce alınırsa: hasar yok, saldırgan 450 ms sersem |
| Kaçış | Telefonu ≥ 28° yana yatırma (yedek: butonlar); 400 ms, korunma 50–330 ms |
| Kombolar | 1-2, Çifte jab, 1-2-3, Kroşe ikilisi, Aparkat-kroşe, Cross-kroşe (%30–50 ek hasar) |

## 2026-12-05 — Karakter seçimi

| Konu | Karar |
|---|---|
| Fark | Görünüş + dövüş özellikleri (güç, hız, can, stamina, kombo, sersemleme) |
| Sayı | 6 karakter |
| Seçim yeri | Telefonda; telefonu olmayan köşe için ekranda ◀ ▶ |
| Gerçek dövüşçüler | Kullanıcı gerçek isimler (ör. ünlü UFC dövüşçüleri) istedi. Gerçek kişilerin adı ve görünüşü izin/lisans gerektirir ve site herkese açık; bu yüzden kullanılmadı. Karakterler kurgusal, tipleri gerçek dövüş stillerinden esinli. |

## 2026-12-05 — Karakterler yenilendi

Kullanıcı gerçek isim ısrarından sonra "rastgele yap, değişik olsun" dedi. 6 karakter yerine 8 kurgusal karakter yapıldı; her birine bir özel yetenek verildi (demir gard, seri katil, kontra, dirsek kroşe, öfke, balyoz, hayalet, demir çene). İsim ve tipler istenirse değiştirilebilir.
