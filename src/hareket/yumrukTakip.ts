// Kalibrasyondan sonra telefonda çalışan yumruk takibi: önce 3 düz yumrukla "ileri" öğrenilir,
// sonra her vuruş sınıflandırılır; gard pozisyonunda telefon yana yatırılırsa kaçış bildirilir.
// Kumanda ve sensör lab aynı sınıfı kullanır (saf mantık).

import type { Kalibrasyon, Ornek } from '../sensor/kalibrasyon';
import type { Hareket } from '../oyun/kontrol';
import { nokta } from '../sensor/vektor';
import { YumrukDedektoru, type Vurus } from './dedektor';
import { IleriOgrenici, MIN_GUVEN, siniflandir, type Eksenler, type SinifSonucu } from './siniflandirici';

/** Kaçış için telefonun yana yatma açısı (derece). */
export const KACIS_ACISI = 28;
/** Açı bunun altına inince yeni kaçışa hazır. */
const KACIS_BIRAK = 12;
/** Açının en az bu kadar korunması gerekir (ms). */
const KACIS_TUTMA = 60;
/** Yumruktan sonra bu süre kaçış algılanmaz (bilek dönüşü kaçış sanılmasın). */
const YUMRUK_SONRASI = 400;

export type TakipOlayi =
  | { tip: 'ogrenme'; sayi: number; gereken: number }
  | { tip: 'ogrenildi'; eksenler: Eksenler }
  | { tip: 'yumruk'; hareket: Hareket; guc: number; guven: number; vurus: Vurus; sonuc: SinifSonucu }
  | { tip: 'belirsiz'; vurus: Vurus; sonuc: SinifSonucu }
  | { tip: 'kacis'; yon: 'sol' | 'sag'; aci: number };

export class YumrukTakip {
  readonly dedektor: YumrukDedektoru;
  eksenler: Eksenler | null;
  /** Son ölçülen yana yatma açısı (derece; eksi = sola). */
  yanAci = 0;
  private ogrenici: IleriOgrenici;
  private kacisHazir = true;
  private egimBaslangic: number | null = null;
  private sonVurus = -Infinity;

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
    if (!v) return this.kacisKontrol(o.t);
    this.sonVurus = o.t;
    this.egimBaslangic = null;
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

  /** Telefon gard pozisyonunda yana yatırılınca kaçış (yumruk ve hızlı hareket sırasında değil). */
  private kacisKontrol(t: number): TakipOlayi | null {
    const g = this.dedektor.yercekimi;
    if (!this.eksenler || !g) return null;
    const aci = (Math.asin(Math.max(-1, Math.min(1, nokta(g, this.eksenler.yan)))) * 180) / Math.PI;
    this.yanAci = aci;
    if (Math.abs(aci) < KACIS_BIRAK) this.kacisHazir = true;
    const uygun =
      this.kacisHazir &&
      Math.abs(aci) >= KACIS_ACISI &&
      this.dedektor.durum !== 'vurus' &&
      this.dedektor.durum !== 'geri' &&
      this.dedektor.ivme < 6 &&
      t - this.sonVurus > YUMRUK_SONRASI;
    if (!uygun) {
      this.egimBaslangic = null;
      return null;
    }
    if (this.egimBaslangic === null) this.egimBaslangic = t;
    if (t - this.egimBaslangic < KACIS_TUTMA) return null;
    this.kacisHazir = false;
    this.egimBaslangic = null;
    // Telefon sola yatınca yerçekimi, telefonun "yan" (oyuncunun solu) eksenine göre eksi tarafa düşer.
    return { tip: 'kacis', yon: aci < 0 ? 'sol' : 'sag', aci: Math.round(aci) };
  }
}

export const HAREKET_ADI: Record<Hareket, string> = { duz: 'DÜZ', krose: 'KROŞE', aparkat: 'APARKAT' };
