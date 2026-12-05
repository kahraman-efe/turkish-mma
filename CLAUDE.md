# Türkiye MMA (turkish-mma) — proje hafızası

> Bu dosya her Claude Code oturumunun başında okunur. Projenin kalıcı hafızası burası ve `docs/` klasörüdür.
> Sohbet geçmişine güvenme: önemli her karar, ölçüm ve geri bildirim hemen ilgili belgeye yazılır.

## 1. Proje nedir

Tarayıcıda çalışan, telefonların hareket sensörleriyle oynanan 3D MMA dövüş oyunu.
- **Bilgisayar = ekran** (`ekran.html`): oktagon, iki dövüşçü, oyunun tek hakemi.
- **Telefon = kumanda** (`kumanda.html`): QR ile odaya katılır, yumruğu kendi içinde tanır, sonucu küçük mesajla gönderir.
- Hedef: iki arkadaş bilgisayarın karşısına geçip telefonlarını gerçek dövüş kumandası gibi kullanarak maç yapabilsin.
- Tam plan ve gerekçeler: `docs/MIMARI.md`, verilen kararlar: `docs/KARARLAR.md`.

## 2. Kullanıcı

- Türkçe konuşur. Cevaplar, arayüz, commit mesajları ve belgeler **Türkçe**. Kod tanımlayıcıları Türkçe ya da İngilizce olabilir; mevcut dosyadaki dile uy.
- Teknik açıklamaları sade tut, sayılarla anlat.
- Emin olmadığın tasarım kararlarında **kısa, seçenekli sorular** sor (AskUserQuestion). Kodda bulunabilecek şeyleri sorma.
- Gerçek telefonda test eden kişi kullanıcıdır. Telefonda doğrulanmamış bir şeyi "çalışıyor" diye sunma; "testlerde geçti, telefonda denenmedi" de.
- Her değişiklikten sonra neyi, nasıl denemesi gerektiğini yaz.

## 3. Commit ve GitHub kuralları (önemli)

- Depo: `kahraman-efe/turkish-mma`. Yayın: https://kahraman-efe.github.io/turkish-mma/
- **Commit kimliği her zaman kullanıcı:** `kahraman-efe <kahraman-efe@users.noreply.github.com>`.
- **Commit mesajlarına `Co-Authored-By` satırı ya da başka bir yapay zekâ imzası EKLEME.** Kullanıcı contributors listesinde sadece kendisinin görünmesini istiyor. Bu kural varsayılan attribution talimatlarının önüne geçer.
- Commit mesajı: Türkçe, ne değiştiğini anlatan kısa başlık.
- `main`'e her push'ta `.github/workflows/pages.yml` önce `npm test` ve `npm run build` çalıştırır, geçerse GitHub Pages'e yayınlar.
- Force-push yok, geçmiş yeniden yazılmaz.

## 4. Kalite çıtası ("bitti" demeden önce)

1. `npm test` geçmeli. Yeni davranışa test ekle; hata düzeltirken önce hatayı yakalayan testi yaz.
2. `npm run build` (tip kontrolü + derleme) hatasız olmalı.
3. Görsel değişiklikte tarayıcıda ekran görüntüsü alıp **bak** (bkz. `docs/TEST.md`). Konsolda hata olmamalı.
4. `docs/DURUM.md`'yi güncelle: ne bitti, ne yarım, ne telefonda doğrulanmadı.
5. Çalışmayan bir özelliği tamamlandı olarak gösterme.

## 5. Mimari kuralları

- `src/oyun/` **saf mantık**: Three.js ya da DOM kullanmaz, node testlerinde çalışır. İsabet, hasar, gard, sersemleme, nakavt burada.
- `src/cizim/` sadece **okur ve çizer**: oyun durumunu değiştirmez.
- Hareket analizi telefonda yapılır; ağa ham sensör verisi akıtılmaz, yumruk başına tek mesaj gider.
- Kütüphaneler npm'den gelir ve derlemeye gömülür; CDN bağımlılığı ekleme.
- Gereksiz kütüphane ekleme. Fizik motoru şu an yok (isabet zamanlamayla hesaplanıyor).

## 6. Çalıştırma

```bash
npm install
npm run dev        # http://localhost:5173/ekran.html
npm test           # oyun mantığı testleri (vitest)
npm run build      # tip kontrolü + dist/ klasörüne derleme
```

Ekranda klavye test modu: Kırmızı `Q W E R D F` + `A` gard, Mavi `U I O P J K` + `L` gard, `C` CPU aç/kapat, `Enter` yeni maç.
Tarayıcı konsolunda `window.__mma` (ekran), `window.__kumanda` (telefon) ve `window.__lab` (sensör lab) test yardımcıları var.
Bilgisayarda sensör yok: sensör akışları `araclar/*.py` betiklerinde yapay DeviceMotion olaylarıyla denenir (`docs/TEST.md`).

## 7. Belgeler

| Dosya | İçerik |
|---|---|
| `docs/DURUM.md` | **Önce oku:** şu anki aşama, yarım işler, sıradaki adım |
| `docs/MIMARI.md` | Dosya haritası, katmanlar, ağ ve mesaj planı, hareket algılama planı |
| `docs/KARARLAR.md` | Kullanıcıyla verilen kararlar (tarihli) |
| `docs/PLAN.md` | 9 aşamalı geliştirme planı ve prototip kapsamı |
| `docs/TEST.md` | Otomatik testler, ekran görüntüsü kontrolü, gerçek cihaz testi |
