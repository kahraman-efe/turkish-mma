// Saf dövüş mantığı: isabet, hasar, gard, tam blok, kaçma, kombolar, stamina, sersemleme, raundlar, nakavt ve karar.
// Three.js ya da DOM kullanmaz; node testlerinde çalışır. Çizim katmanı bu durumu sadece okur.

import { YUMRUKLAR, toplamSure, type YumrukTuru } from './yumruklar';
import { komboBul, type Kombo } from './kombolar';
import { KARAKTERLER, STANDART, type Karakter, type KarakterId } from './karakterler';

export type Kose = 0 | 1; // 0 = Kırmızı, 1 = Mavi

export type Faz = 'hazirlik' | 'vurma' | 'toparlanma';
export type Yon = 'sol' | 'sag';

export interface Aksiyon {
  tur: YumrukTuru;
  /** Yumruk başladığından beri geçen süre (ms). */
  t: number;
  /** Bu yumruk isabet hesabından geçti mi (bir yumruk en fazla bir kez vurur). */
  sonuclandi: boolean;
  /** Hasar çarpanı: telefondan gelen güç (0.6–1.2; klavyede 1) × yorgunluk. */
  carpan: number;
  /** Bu yumrukla tamamlanan kombo (varsa). */
  kombo?: Kombo;
}

export interface Kacis {
  yon: Yon;
  t: number;
}

export interface Istatistik {
  atilan: number;
  isabet: number;
  /** Rakibin gardına gelen yumruklar. */
  bloklanan: number;
  /** Rakibin kaçtığı yumruklar. */
  kacilan: number;
  /** Verilen toplam hasar. */
  hasar: number;
  kombo: number;
  /** Yapılan tam bloklar (savunma). */
  tamBlok: number;
  /** Başarılı kaçışlar (savunma). */
  kacis: number;
  /** En yüksek tek vuruş hasarı. */
  enGuclu: number;
}

export interface BekleyenYumruk {
  tur: YumrukTuru;
  guc?: number;
  /** Kalan ömür (ms). Sıfırlanınca düşer. */
  kalan: number;
  /** Gecikme düzeltmesi (ms). */
  gecikme: number;
}

export interface Dovuscu {
  kose: Kose;
  ad: string;
  karakter: Karakter;
  can: number;
  stamina: number;
  gard: boolean;
  /** Oyuncu gard tuşunu basılı tutuyor mu (yumruk bitince gard geri gelsin diye). */
  gardIstegi: boolean;
  /** Gardın açıldığı an (tam blok penceresi için). */
  gardZamani: number;
  aksiyon: Aksiyon | null;
  kacis: Kacis | null;
  /** Kaçıştan sonra yeni kaçış için kalan bekleme (ms). */
  kacisBekleme: number;
  /** Kalan sersemleme süresi (ms). Sıfırdan büyükken yumruk atılamaz. */
  sersem: number;
  /** Son alınan darbenin türü ve zamanı; çizim tepki animasyonu için okur. */
  sonDarbe: { tur: YumrukTuru; zaman: number; bloklandi: boolean } | null;
  /** Kombo tespiti için son atılan yumruklar. */
  sonYumruklar: { tur: YumrukTuru; zaman: number }[];
  /** Toparlanma sonlarında gelen seri yumruk için kısa tampon. */
  bekleyenYumruk: BekleyenYumruk | null;
  /** Öfke yeteneği bu maçta bildirildi mi. */
  ofkeBildirildi: boolean;
  istatistik: Istatistik;
}

export type MacSonucu = { kazanan: Kose | null; sebep: 'nakavt' | 'karar' | 'berabere' };

export type Olay =
  | { tip: 'yumruk'; kose: Kose; tur: YumrukTuru }
  | { tip: 'isabet'; saldiran: Kose; tur: YumrukTuru; hasar: number }
  | { tip: 'blok'; saldiran: Kose; tur: YumrukTuru; hasar: number }
  | { tip: 'tamBlok'; savunan: Kose; tur: YumrukTuru }
  | { tip: 'kacis'; kose: Kose; yon: Yon }
  | { tip: 'kacti'; kacan: Kose; tur: YumrukTuru }
  | { tip: 'kombo'; kose: Kose; ad: string }
  | { tip: 'ozel'; kose: Kose; metin: string }
  | { tip: 'raundBitti'; raund: number }
  | { tip: 'raundBasladi'; raund: number }
  | { tip: 'nakavt'; kazanan: Kose }
  | { tip: 'macBitti'; sonuc: MacSonucu };

export const MAKS_CAN = 100;
export const MAKS_STAMINA = 100;
/** Gard açıkken alınan hasarın oranı. */
export const GARD_HASAR_ORANI = 0.2;
/** Gard yumruk gelmeden en fazla bu kadar önce alındıysa tam blok (ms). */
export const TAM_BLOK_PENCERESI = 200;
/** Tam bloklanan saldırganın sersemleme süresi (ms). */
export const TAM_BLOK_SERSEMLETME = 450;
/** Kaçış animasyonu süresi ve yumruklardan korunulan aralık (ms). */
export const KACIS_SURESI = 400;
export const KACIS_PENCERESI: [number, number] = [50, 330];
export const KACIS_BEKLEME = 250;
export const KACIS_STAMINA = 8;
/** Stamina yenilenmesi (birim/sn): boşta, gardda (negatif = düşer). */
export const STAMINA_YENILENME = 12;
export const STAMINA_GARDDA = -1.5;
/** Stamina bunun altındayken yumruklar zayıflar. */
export const YORGUNLUK_ESIGI = 30;
/** Toparlanma bitimine en fazla bu kadar (ms) kalmışsa yeni yumruk tampona alınır. */
export const YUMRUK_TAMPON_SURESI = 180;
/** Ağ/algılama gecikmesi için hazırlıktan düşülecek en büyük pay (oran ve üst sınır ms). */
export const MAKS_GECIKME_TELAFISI = 140;
/** İki dövüşçünün merkezleri arasındaki mesafe (m). İlk sürümde sabit. */
export const DOVUS_MESAFESI = 1.05;

export interface MacAyari {
  raundSayisi: number;
  /** ms */
  raundSuresi: number;
  /** ms */
  dinlenme: number;
  /** Dinlenmede geri kazanılan can. */
  dinlenmeCan: number;
}

export const VARSAYILAN_MAC: MacAyari = { raundSayisi: 3, raundSuresi: 60000, dinlenme: 10000, dinlenmeCan: 8 };

/** Yorgunluğun hasara etkisi: stamina eşiğin üstündeyse 1, 0'da 0.5. */
export function yorgunlukCarpani(stamina: number): number {
  return stamina >= YORGUNLUK_ESIGI ? 1 : 0.5 + (0.5 * Math.max(0, stamina)) / YORGUNLUK_ESIGI;
}

export class Dovus {
  readonly dovusculer: [Dovuscu, Dovuscu];
  readonly ayar: MacAyari;
  /** Maç başından beri geçen süre (ms). */
  zaman = 0;
  raund = 1;
  raundFazi: 'raund' | 'dinlenme' = 'raund';
  /** İçinde bulunulan raundun ya da dinlenmenin kalan süresi (ms). */
  kalan: number;
  sonuc: MacSonucu | null = null;
  private dinleyiciler: ((o: Olay) => void)[] = [];

  constructor(
    adlar: [string, string] = ['Kırmızı', 'Mavi'],
    ayar: Partial<MacAyari> = {},
    /** Verilmezse "standart" (tüm özellikleri 1, özel yeteneksiz; testler ve klavye varsayılanı). */
    karakterler?: [KarakterId, KarakterId],
  ) {
    this.ayar = { ...VARSAYILAN_MAC, ...ayar };
    this.kalan = this.ayar.raundSuresi;
    const k = (i: 0 | 1) => (karakterler ? KARAKTERLER[karakterler[i]] : STANDART);
    this.dovusculer = [yeniDovuscu(0, adlar[0], k(0)), yeniDovuscu(1, adlar[1], k(1))];
  }

  get bitti(): boolean {
    return this.sonuc !== null;
  }

  get kazanan(): Kose | null {
    return this.sonuc?.kazanan ?? null;
  }

  /** Yumruk, gard ve kaçış ancak raund sürerken yapılabilir. */
  get dovusSuruyor(): boolean {
    return !this.bitti && this.raundFazi === 'raund';
  }

  dinle(fn: (o: Olay) => void): () => void {
    this.dinleyiciler.push(fn);
    return () => {
      this.dinleyiciler = this.dinleyiciler.filter((d) => d !== fn);
    };
  }

  private yay(o: Olay) {
    for (const d of this.dinleyiciler) d(o);
  }

  /**
   * Yumruk atmayı dener. Hemen atılabildiyse ya da kısa tampona alındıysa true döner.
   * guc (0–1, telefondan): hasar çarpanı 0.6 + 0.6 × güç. Verilmezse (klavye) çarpan 1.
   * gecikmeMs: yumruğun atılmasından ekrana ulaşmasına kadar geçen süre (hazırlıktan telafi edilir).
   */
  yumrukAt(kose: Kose, tur: YumrukTuru, guc?: number, gecikmeMs = 0): boolean {
    const d = this.dovusculer[kose];
    if (!this.dovusSuruyor || d.kacis || d.sersem > 0) return false;
    if (d.aksiyon) {
      const kalan = (toplamSure(d.aksiyon.tur) - d.aksiyon.t) / d.karakter.hiz;
      if (d.aksiyon.sonuclandi && kalan <= YUMRUK_TAMPON_SURESI) {
        d.bekleyenYumruk = { tur, guc, kalan: kalan + 60, gecikme: Math.max(0, gecikmeMs) };
        return true;
      }
      return false;
    }
    this.yumrukBaslat(d, tur, guc, gecikmeMs);
    return true;
  }

  private yumrukBaslat(d: Dovuscu, tur: YumrukTuru, guc?: number, gecikmeMs = 0): void {
    const y = YUMRUKLAR[tur];
    const gucCarpani = guc === undefined ? 1 : 0.6 + 0.6 * Math.max(0, Math.min(1, guc));
    const carpan = gucCarpani * yorgunlukCarpani(d.stamina);
    d.stamina = Math.max(0, d.stamina - y.stamina);
    d.sonYumruklar.push({ tur, zaman: this.zaman });
    if (d.sonYumruklar.length > 4) d.sonYumruklar.shift();
    const kombo = komboBul(d.sonYumruklar) ?? undefined;
    const telafi = Math.min(MAKS_GECIKME_TELAFISI, y.hazirlik * 0.7, Math.max(0, gecikmeMs));
    d.aksiyon = { tur, t: telafi, sonuclandi: false, carpan, kombo };
    d.bekleyenYumruk = null;
    d.gard = false; // yumruk atarken gard düşer
    d.istatistik.atilan++;
    this.yay({ tip: 'yumruk', kose: d.kose, tur });
  }

  /** Gard açar ya da kapatır. Yumruk ya da kaçış sırasında gard alınamaz. */
  gardAyarla(kose: Kose, acik: boolean): void {
    const d = this.dovusculer[kose];
    if (this.bitti) return;
    const onceki = d.gard;
    d.gard = acik && d.aksiyon === null && d.kacis === null && this.raundFazi === 'raund';
    if (d.gard && !onceki) d.gardZamani = this.zaman;
    d.gardIstegi = acik;
  }

  /** Sağa ya da sola kaçar. Kaçabildiyse true. */
  kac(kose: Kose, yon: Yon): boolean {
    const d = this.dovusculer[kose];
    if (!this.dovusSuruyor || d.aksiyon || d.kacis || d.sersem > 0 || d.kacisBekleme > 0) return false;
    d.kacis = { yon, t: 0 };
    d.gard = false;
    d.stamina = Math.max(0, d.stamina - (d.karakter.ozel === 'kacak' ? KACIS_STAMINA / 2 : KACIS_STAMINA));
    this.yay({ tip: 'kacis', kose, yon });
    return true;
  }

  /** Simülasyonu dt milisaniye ilerletir. */
  ilerle(dt: number): void {
    if (dt <= 0) return;
    this.zaman += dt;
    for (const d of this.dovusculer) {
      if (d.sersem > 0) d.sersem = Math.max(0, d.sersem - dt);
      if (d.kacisBekleme > 0) d.kacisBekleme = Math.max(0, d.kacisBekleme - dt);
      if (d.bekleyenYumruk) {
        d.bekleyenYumruk.kalan -= dt;
        if (d.bekleyenYumruk.kalan <= 0) d.bekleyenYumruk = null;
      }
      if (d.aksiyon) d.aksiyon.t += dt * d.karakter.hiz; // hızlı karakterin yumruğu daha çabuk ilerler
      if (d.kacis) {
        d.kacis.t += dt;
        if (d.kacis.t >= KACIS_SURESI) {
          d.kacis = null;
          d.kacisBekleme = d.karakter.ozel === 'kacak' ? 0 : KACIS_BEKLEME;
          if (d.gardIstegi) this.gardAyarla(d.kose, true);
        }
      }
    }
    if (this.bitti) {
      // Maç bittikten sonra kalan yumruklar sadece animasyon için biter.
      for (const d of this.dovusculer) if (d.aksiyon && d.aksiyon.t >= toplamSure(d.aksiyon.tur)) d.aksiyon = null;
      return;
    }

    if (this.raundFazi === 'dinlenme') {
      this.kalan -= dt;
      if (this.kalan <= 0) {
        this.raund++;
        this.raundFazi = 'raund';
        this.kalan = this.ayar.raundSuresi;
        this.yay({ tip: 'raundBasladi', raund: this.raund });
      }
      return;
    }

    // Stamina
    for (const d of this.dovusculer) {
      const hiz = d.aksiyon || d.kacis ? 0 : d.gard ? STAMINA_GARDDA : STAMINA_YENILENME * d.karakter.staminaYenilenme;
      d.stamina = Math.max(0, Math.min(d.karakter.maksStamina, d.stamina + (hiz * dt) / 1000));
    }

    // İsabetler: vurma dilimine giren yumruklar sonuçlandırılır.
    for (const d of this.dovusculer) {
      const a = d.aksiyon;
      if (!a || a.sonuclandi) continue;
      if (a.t >= YUMRUKLAR[a.tur].hazirlik) this.sonuclandir(d, a);
      if (this.bitti) return;
    }
    // Biten yumruklar temizlenir; tamponda seri yumruk varsa hemen başlar, yoksa istenen gard geri gelir.
    for (const d of this.dovusculer) {
      if (d.aksiyon && d.aksiyon.t >= toplamSure(d.aksiyon.tur)) {
        d.aksiyon = null;
        if (d.bekleyenYumruk && d.sersem <= 0 && !d.kacis) {
          const b = d.bekleyenYumruk;
          this.yumrukBaslat(d, b.tur, b.guc, b.gecikme);
        } else if (d.gardIstegi) {
          d.gard = true;
          d.gardZamani = -Infinity;
        }
      }
    }

    // Raund saati
    this.kalan -= dt;
    if (this.kalan <= 0) this.raundBitir();
  }

  private raundBitir() {
    for (const d of this.dovusculer) {
      d.aksiyon = null;
      d.kacis = null;
      d.gard = false;
      d.sersem = 0;
      d.sonYumruklar = [];
      d.bekleyenYumruk = null;
    }
    this.yay({ tip: 'raundBitti', raund: this.raund });
    if (this.raund >= this.ayar.raundSayisi) {
      // Karar: daha çok hasar veren kazanır.
      const [a, b] = this.dovusculer;
      const fark = a.istatistik.hasar - b.istatistik.hasar;
      this.sonuc = Math.abs(fark) < 0.5 ? { kazanan: null, sebep: 'berabere' } : { kazanan: fark > 0 ? 0 : 1, sebep: 'karar' };
      this.kalan = 0;
      this.yay({ tip: 'macBitti', sonuc: this.sonuc });
      return;
    }
    this.raundFazi = 'dinlenme';
    this.kalan = this.ayar.dinlenme;
    for (const d of this.dovusculer) {
      d.stamina = d.karakter.maksStamina;
      d.can = Math.min(d.karakter.maksCan, d.can + this.ayar.dinlenmeCan);
    }
  }

  /** Özel yeteneklerin saldırı çarpanı (isabet hesaplanmadan önce; kontra için savunanın yumruğu henüz iptal edilmemişken). */
  private ozelCarpan(saldiran: Dovuscu, savunan: Dovuscu, tur: YumrukTuru): { carpan: number; metin?: string } {
    switch (saldiran.karakter.ozel) {
      case 'dirsek':
        return tur === 'solKrose' || tur === 'sagKrose' ? { carpan: 1.25 } : { carpan: 1 };
      case 'balyoz':
        return tur === 'solAparkat' || tur === 'sagAparkat' ? { carpan: 1.3, metin: 'BALYOZ!' } : { carpan: 1 };
      case 'kontra':
        return savunan.aksiyon && !savunan.aksiyon.sonuclandi && !savunan.gard ? { carpan: 1.5, metin: 'KONTRA!' } : { carpan: 1 };
      case 'ofke':
        if (saldiran.can < saldiran.karakter.maksCan * 0.3) {
          const ilk = !saldiran.ofkeBildirildi;
          saldiran.ofkeBildirildi = true;
          return { carpan: 1.35, metin: ilk ? 'ÖFKE!' : undefined };
        }
        return { carpan: 1 };
      default:
        return { carpan: 1 };
    }
  }

  private sonuclandir(saldiran: Dovuscu, a: Aksiyon) {
    a.sonuclandi = true;
    const y = YUMRUKLAR[a.tur];
    const savunan = this.dovusculer[saldiran.kose === 0 ? 1 : 0];
    if (DOVUS_MESAFESI > y.menzil) return; // menzil dışı: boşa yumruk

    // Kaçış penceresindeyse yumruk boşa gider.
    if (savunan.kacis && savunan.kacis.t >= KACIS_PENCERESI[0] && savunan.kacis.t <= KACIS_PENCERESI[1]) {
      saldiran.istatistik.kacilan++;
      savunan.istatistik.kacis++;
      this.yay({ tip: 'kacti', kacan: savunan.kose, tur: a.tur });
      return;
    }

    const bonus = (a.kombo?.bonus ?? 0) * saldiran.karakter.kombo;
    const ozel = this.ozelCarpan(saldiran, savunan, a.tur);
    const tamHasar = Math.round(y.hasar * a.carpan * saldiran.karakter.guc * (1 + bonus) * ozel.carpan * 10) / 10;
    const demirGard = savunan.karakter.ozel === 'demirGard';
    if (savunan.gard) {
      if (this.zaman - savunan.gardZamani <= (demirGard ? 300 : TAM_BLOK_PENCERESI)) {
        // Tam blok: hasar yok, saldırgan sersemler.
        savunan.sonDarbe = { tur: a.tur, zaman: this.zaman, bloklandi: true };
        savunan.istatistik.tamBlok++;
        saldiran.istatistik.bloklanan++;
        saldiran.sersem = TAM_BLOK_SERSEMLETME * saldiran.karakter.sersemlenme;
        saldiran.sonYumruklar = [];
        saldiran.bekleyenYumruk = null;
        this.yay({ tip: 'tamBlok', savunan: savunan.kose, tur: a.tur });
        return;
      }
      const hasar = Math.round(tamHasar * (demirGard ? GARD_HASAR_ORANI / 2 : GARD_HASAR_ORANI) * 10) / 10;
      savunan.can = Math.max(0, savunan.can - hasar);
      savunan.stamina = Math.max(0, savunan.stamina - tamHasar * 0.5);
      savunan.sonDarbe = { tur: a.tur, zaman: this.zaman, bloklandi: true };
      saldiran.istatistik.bloklanan++;
      saldiran.istatistik.hasar += hasar;
      this.yay({ tip: 'blok', saldiran: saldiran.kose, tur: a.tur, hasar });
    } else {
      savunan.can = Math.max(0, savunan.can - tamHasar);
      savunan.sersem = y.sersemletme * savunan.karakter.sersemlenme;
      savunan.sonDarbe = { tur: a.tur, zaman: this.zaman, bloklandi: false };
      savunan.sonYumruklar = [];
      savunan.bekleyenYumruk = null;
      // Hazırlık aşamasındaki yumruk darbe yiyince iptal olur (kontra).
      if (savunan.aksiyon && !savunan.aksiyon.sonuclandi) savunan.aksiyon = null;
      const ist = saldiran.istatistik;
      ist.isabet++;
      ist.hasar += tamHasar;
      ist.enGuclu = Math.max(ist.enGuclu, tamHasar);
      if (a.kombo) {
        ist.kombo++;
        this.yay({ tip: 'kombo', kose: saldiran.kose, ad: a.kombo.ad });
      }
      if (ozel.metin) this.yay({ tip: 'ozel', kose: saldiran.kose, metin: ozel.metin });
      this.yay({ tip: 'isabet', saldiran: saldiran.kose, tur: a.tur, hasar: tamHasar });
    }
    if (savunan.can <= 0) {
      this.sonuc = { kazanan: saldiran.kose, sebep: 'nakavt' };
      savunan.aksiyon = null;
      savunan.gard = false;
      this.yay({ tip: 'nakavt', kazanan: saldiran.kose });
      this.yay({ tip: 'macBitti', sonuc: this.sonuc });
    }
  }
}

function yeniDovuscu(kose: Kose, ad: string, karakter: Karakter): Dovuscu {
  return {
    kose,
    ad,
    karakter,
    can: karakter.maksCan,
    stamina: karakter.maksStamina,
    gard: false,
    gardIstegi: false,
    gardZamani: -Infinity,
    aksiyon: null,
    kacis: null,
    kacisBekleme: 0,
    sersem: 0,
    sonDarbe: null,
    sonYumruklar: [],
    bekleyenYumruk: null,
    ofkeBildirildi: false,
    istatistik: { atilan: 0, isabet: 0, bloklanan: 0, kacilan: 0, hasar: 0, kombo: 0, tamBlok: 0, kacis: 0, enGuclu: 0 },
  };
}

/** Bir yumruğun o anki fazı ve o faz içindeki ilerlemesi (0–1). Çizim katmanı kullanır. */
export function yumrukFazi(a: Aksiyon): { faz: Faz; u: number } {
  const y = YUMRUKLAR[a.tur];
  if (a.t < y.hazirlik) return { faz: 'hazirlik', u: a.t / y.hazirlik };
  if (a.t < y.hazirlik + y.vurma) return { faz: 'vurma', u: (a.t - y.hazirlik) / y.vurma };
  return { faz: 'toparlanma', u: Math.min(1, (a.t - y.hazirlik - y.vurma) / y.toparlanma) };
}
