// Hareket kayıt aracı (saf mantık). Etiketli yumruk kayıtları 4. aşamada sınıflandırıcıyı ayarlamak ve test etmek için kullanılır.
// Kayıt düğmesine basılmadan hemen önceki kısa an da (ön tampon) kayda eklenir, çünkü insanlar düğmeye genelde hareketle birlikte basar.

import type { Kalibrasyon, Ornek } from './kalibrasyon';

export type Etiket = 'duz' | 'krose' | 'aparkat' | 'gurultu';
export const ETIKETLER: Record<Etiket, string> = {
  duz: 'Düz',
  krose: 'Kroşe',
  aparkat: 'Aparkat',
  gurultu: 'Yumruk değil',
};

export interface Kayit {
  etiket: Etiket;
  el: 'sag' | 'sol';
  /** Kayıt başlangıcı (ms, ilk örneğin zamanı). */
  baslangic: number;
  /** [t(ms, kayıt başına göre), ivme x,y,z | null, ivmeG x,y,z, dönüş a,b,g] */
  ornekler: (number | null)[][];
}

export interface KayitDosyasi {
  surum: 1;
  tarih: string;
  cihaz: string;
  hz: number;
  kalibrasyon: Kalibrasyon | null;
  kayitlar: Kayit[];
}

const yuvarla = (x: number) => Math.round(x * 1000) / 1000;

export function ornekSatiri(o: Ornek, t0: number): (number | null)[] {
  return [
    Math.round(o.t - t0),
    o.ivme ? yuvarla(o.ivme[0]) : null,
    o.ivme ? yuvarla(o.ivme[1]) : null,
    o.ivme ? yuvarla(o.ivme[2]) : null,
    yuvarla(o.ivmeG[0]),
    yuvarla(o.ivmeG[1]),
    yuvarla(o.ivmeG[2]),
    yuvarla(o.donus[0]),
    yuvarla(o.donus[1]),
    yuvarla(o.donus[2]),
  ];
}

export class KayitTutucu {
  readonly kayitlar: Kayit[] = [];
  private tampon: Ornek[] = [];
  private aktif: { etiket: Etiket; el: 'sag' | 'sol'; ornekler: Ornek[] } | null = null;

  constructor(
    /** Basmadan önce kayda eklenecek süre (ms). */
    private readonly onTampon = 400,
    /** En uzun kayıt (ms); basılı unutulursa kendiliğinden biter. */
    private readonly maksSure = 4000,
  ) {}

  get kaydediyor(): boolean {
    return this.aktif !== null;
  }

  ekle(o: Ornek): void {
    if (this.aktif) {
      this.aktif.ornekler.push(o);
      const ilk = this.aktif.ornekler[0]!;
      if (o.t - ilk.t > this.maksSure + this.onTampon) this.bitir();
      return;
    }
    this.tampon.push(o);
    while (this.tampon.length > 1 && o.t - this.tampon[0]!.t > this.onTampon) this.tampon.shift();
  }

  baslat(etiket: Etiket, el: 'sag' | 'sol'): void {
    this.aktif = { etiket, el, ornekler: [...this.tampon] };
    this.tampon = [];
  }

  /** Kaydı bitirir. Çok kısa kayıtlar (10 örnekten az) atılır. Kaydedilen kaydı döner. */
  bitir(): Kayit | null {
    const a = this.aktif;
    this.aktif = null;
    if (!a || a.ornekler.length < 10) return null;
    const t0 = a.ornekler[0]!.t;
    const kayit: Kayit = { etiket: a.etiket, el: a.el, baslangic: Math.round(t0), ornekler: a.ornekler.map((o) => ornekSatiri(o, t0)) };
    this.kayitlar.push(kayit);
    return kayit;
  }

  sonuncuyuSil(): void {
    this.kayitlar.pop();
  }

  sayilar(): Record<string, number> {
    const s: Record<string, number> = {};
    for (const k of this.kayitlar) {
      const anahtar = `${k.etiket}-${k.el}`;
      s[anahtar] = (s[anahtar] ?? 0) + 1;
    }
    return s;
  }

  dosya(cihaz: string, hz: number, kalibrasyon: Kalibrasyon | null, tarih = new Date()): KayitDosyasi {
    return { surum: 1, tarih: tarih.toISOString(), cihaz, hz, kalibrasyon, kayitlar: this.kayitlar };
  }
}
