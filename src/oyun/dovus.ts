// Saf dövüş mantığı: isabet, hasar, gard, sersemleme, nakavt.
// Three.js ya da DOM kullanmaz; node testlerinde çalışır. Çizim katmanı bu durumu sadece okur.

import { YUMRUKLAR, toplamSure, type YumrukTuru } from './yumruklar';

export type Kose = 0 | 1; // 0 = Kırmızı, 1 = Mavi

export type Faz = 'hazirlik' | 'vurma' | 'toparlanma';

export interface Aksiyon {
  tur: YumrukTuru;
  /** Yumruk başladığından beri geçen süre (ms). */
  t: number;
  /** Bu yumruk isabet hesabından geçti mi (bir yumruk en fazla bir kez vurur). */
  sonuclandi: boolean;
  /** Hasar çarpanı (telefondan gelen güce göre 0.6–1.2; klavyede 1). */
  carpan: number;
}

export interface Dovuscu {
  kose: Kose;
  ad: string;
  can: number;
  gard: boolean;
  /** Oyuncu gard tuşunu basılı tutuyor mu (yumruk bitince gard geri gelsin diye). */
  gardIstegi: boolean;
  aksiyon: Aksiyon | null;
  /** Kalan sersemleme süresi (ms). Sıfırdan büyükken yumruk atılamaz. */
  sersem: number;
  /** Son alınan darbenin türü ve zamanı; çizim tepki animasyonu için okur. */
  sonDarbe: { tur: YumrukTuru; zaman: number; bloklandi: boolean } | null;
  istatistik: { atilan: number; isabet: number; bloklanan: number };
}

export type Olay =
  | { tip: 'yumruk'; kose: Kose; tur: YumrukTuru }
  | { tip: 'isabet'; saldiran: Kose; tur: YumrukTuru; hasar: number }
  | { tip: 'blok'; saldiran: Kose; tur: YumrukTuru; hasar: number }
  | { tip: 'nakavt'; kazanan: Kose };

export const MAKS_CAN = 100;
/** Gard açıkken alınan hasarın oranı. */
export const GARD_HASAR_ORANI = 0.2;
/** İki dövüşçünün merkezleri arasındaki mesafe (m). İlk sürümde sabit. */
export const DOVUS_MESAFESI = 1.05;

export class Dovus {
  readonly dovusculer: [Dovuscu, Dovuscu];
  /** Oyun başlangıcından beri geçen süre (ms). */
  zaman = 0;
  kazanan: Kose | null = null;
  private dinleyiciler: ((o: Olay) => void)[] = [];

  constructor(adlar: [string, string] = ['Kırmızı', 'Mavi']) {
    this.dovusculer = [yeniDovuscu(0, adlar[0]), yeniDovuscu(1, adlar[1])];
  }

  get bitti(): boolean {
    return this.kazanan !== null;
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
   * Yumruk atmayı dener. Atılabildiyse true döner.
   * guc (0–1, telefondan): hasar çarpanı 0.6 + 0.6 × güç. Verilmezse (klavye) çarpan 1.
   */
  yumrukAt(kose: Kose, tur: YumrukTuru, guc?: number): boolean {
    const d = this.dovusculer[kose];
    if (this.bitti || d.aksiyon || d.sersem > 0) return false;
    const carpan = guc === undefined ? 1 : 0.6 + 0.6 * Math.max(0, Math.min(1, guc));
    d.aksiyon = { tur, t: 0, sonuclandi: false, carpan };
    d.gard = false; // yumruk atarken gard düşer
    d.istatistik.atilan++;
    this.yay({ tip: 'yumruk', kose, tur });
    return true;
  }

  /** Gard açar ya da kapatır. Yumruk sırasında gard alınamaz. */
  gardAyarla(kose: Kose, acik: boolean): void {
    const d = this.dovusculer[kose];
    if (this.bitti) return;
    d.gard = acik && d.aksiyon === null;
    d.gardIstegi = acik;
  }

  /** Simülasyonu dt milisaniye ilerletir. */
  ilerle(dt: number): void {
    if (dt <= 0) return;
    this.zaman += dt;
    for (const d of this.dovusculer) {
      if (d.sersem > 0) d.sersem = Math.max(0, d.sersem - dt);
      if (d.aksiyon) d.aksiyon.t += dt;
    }
    if (this.bitti) {
      // Nakavttan sonra kalan yumruklar sadece animasyon için biter.
      for (const d of this.dovusculer) if (d.aksiyon && d.aksiyon.t >= toplamSure(d.aksiyon.tur)) d.aksiyon = null;
      return;
    }
    // İsabetler: vurma dilimine giren yumruklar sonuçlandırılır.
    for (const d of this.dovusculer) {
      const a = d.aksiyon;
      if (!a || a.sonuclandi) continue;
      if (a.t >= YUMRUKLAR[a.tur].hazirlik) this.sonuclandir(d, a);
      if (this.bitti) return;
    }
    // Biten yumruklar temizlenir, istenen gard geri gelir.
    for (const d of this.dovusculer) {
      if (d.aksiyon && d.aksiyon.t >= toplamSure(d.aksiyon.tur)) {
        d.aksiyon = null;
        if (d.gardIstegi) d.gard = true;
      }
    }
  }

  private sonuclandir(saldiran: Dovuscu, a: Aksiyon) {
    a.sonuclandi = true;
    const y = YUMRUKLAR[a.tur];
    const savunan = this.dovusculer[saldiran.kose === 0 ? 1 : 0];
    if (DOVUS_MESAFESI > y.menzil) return; // menzil dışı: boşa yumruk
    const tamHasar = Math.round(y.hasar * a.carpan * 10) / 10;
    if (savunan.gard) {
      const hasar = Math.round(tamHasar * GARD_HASAR_ORANI * 10) / 10;
      savunan.can = Math.max(0, savunan.can - hasar);
      savunan.sonDarbe = { tur: a.tur, zaman: this.zaman, bloklandi: true };
      saldiran.istatistik.bloklanan++;
      this.yay({ tip: 'blok', saldiran: saldiran.kose, tur: a.tur, hasar });
    } else {
      savunan.can = Math.max(0, savunan.can - tamHasar);
      savunan.sersem = y.sersemletme;
      savunan.sonDarbe = { tur: a.tur, zaman: this.zaman, bloklandi: false };
      // Hazırlık aşamasındaki yumruk darbe yiyince iptal olur (kontra).
      if (savunan.aksiyon && !savunan.aksiyon.sonuclandi) savunan.aksiyon = null;
      saldiran.istatistik.isabet++;
      this.yay({ tip: 'isabet', saldiran: saldiran.kose, tur: a.tur, hasar: tamHasar });
    }
    if (savunan.can <= 0) {
      this.kazanan = saldiran.kose;
      savunan.aksiyon = null;
      savunan.gard = false;
      this.yay({ tip: 'nakavt', kazanan: saldiran.kose });
    }
  }
}

function yeniDovuscu(kose: Kose, ad: string): Dovuscu {
  return {
    kose,
    ad,
    can: MAKS_CAN,
    gard: false,
    gardIstegi: false,
    aksiyon: null,
    sersem: 0,
    sonDarbe: null,
    istatistik: { atilan: 0, isabet: 0, bloklanan: 0 },
  };
}

/** Bir yumruğun o anki fazı ve o faz içindeki ilerlemesi (0–1). Çizim katmanı kullanır. */
export function yumrukFazi(a: Aksiyon): { faz: Faz; u: number } {
  const y = YUMRUKLAR[a.tur];
  if (a.t < y.hazirlik) return { faz: 'hazirlik', u: a.t / y.hazirlik };
  if (a.t < y.hazirlik + y.vurma) return { faz: 'vurma', u: (a.t - y.hazirlik) / y.vurma };
  return { faz: 'toparlanma', u: Math.min(1, (a.t - y.hazirlik - y.vurma) / y.toparlanma) };
}
