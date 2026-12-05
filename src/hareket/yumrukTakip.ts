// Kalibrasyondan sonra telefonda çalışan yumruk takibi: önce 3 düz yumrukla "ileri" öğrenilir,
// sonra her vuruş sınıflandırılır. Kumanda ve sensör lab aynı sınıfı kullanır (saf mantık).

import type { Kalibrasyon, Ornek } from '../sensor/kalibrasyon';
import type { Hareket } from '../oyun/kontrol';
import { YumrukDedektoru, type Vurus } from './dedektor';
import { IleriOgrenici, MIN_GUVEN, siniflandir, type Eksenler, type SinifSonucu } from './siniflandirici';

export type TakipOlayi =
  | { tip: 'ogrenme'; sayi: number; gereken: number }
  | { tip: 'ogrenildi'; eksenler: Eksenler }
  | { tip: 'yumruk'; hareket: Hareket; guc: number; guven: number; vurus: Vurus; sonuc: SinifSonucu }
  | { tip: 'belirsiz'; vurus: Vurus; sonuc: SinifSonucu };

export class YumrukTakip {
  readonly dedektor: YumrukDedektoru;
  eksenler: Eksenler | null;
  private ogrenici: IleriOgrenici;

  constructor(kal: Kalibrasyon, eksenler: Eksenler | null = null) {
    this.dedektor = new YumrukDedektoru(kal);
    this.eksenler = eksenler;
    this.ogrenici = new IleriOgrenici(kal.yukari);
  }

  get ogreniyor(): boolean {
    return this.eksenler === null;
  }

  get ogrenilen(): number {
    return this.ogrenici.sayi;
  }

  get gereken(): number {
    return this.ogrenici.gereken;
  }

  ekle(o: Ornek): TakipOlayi | null {
    const v = this.dedektor.ekle(o);
    if (!v) return null;
    if (!this.eksenler) {
      const e = this.ogrenici.ekle(v);
      if (e) {
        this.eksenler = e;
        return { tip: 'ogrenildi', eksenler: e };
      }
      return { tip: 'ogrenme', sayi: this.ogrenici.sayi, gereken: this.ogrenici.gereken };
    }
    const s = siniflandir(v, this.eksenler);
    if (s.guven < MIN_GUVEN) return { tip: 'belirsiz', vurus: v, sonuc: s };
    return { tip: 'yumruk', hareket: s.hareket, guc: v.guc, guven: s.guven, vurus: v, sonuc: s };
  }
}

export const HAREKET_ADI: Record<Hareket, string> = { duz: 'DÜZ', krose: 'KROŞE', aparkat: 'APARKAT' };
