// Yumruk algılama (saf mantık, telefonda çalışır). Tek bir ivme zirvesine bakmaz; bir vuruşun sayılması için:
//   1. HAZIR: el sakin (doğrusal ivme düşük) ve telefon gard pozisyonuna yakın açıda olmalı,
//   2. VURUŞ: ivme başlangıç eşiğini geçer, zirve yapar, sonra söner,
//   3. Süre 50–500 ms arasında ve zirve güç eşiğinin üstünde olmalı,
//   4. BEKLEME: kısa bir süre ve yeniden sakinleşme beklenir (aynı yumruk iki kez sayılmasın).
// Çıkan "vuruş" telefonun kendi eksenlerindedir; türünü siniflandirici.ts belirler.

import { DogrusalIvme, type Kalibrasyon, type Ornek } from '../sensor/kalibrasyon';
import { birim, nokta, olcekle, uzunluk, type V3 } from '../sensor/vektor';

export interface DedektorAyari {
  /** Bu ivmenin altı "sakin" sayılır (m/s²). */
  sakin: number;
  /** Vuruş başlangıcı (m/s²). */
  basla: number;
  /** Vuruşun bittiği kabul edilen ivme (m/s²). */
  bitis: number;
  /** Sayılması için gereken en düşük zirve (m/s²). */
  gucEsigi: number;
  /** Güç 1.0'a karşılık gelen zirve (m/s²). */
  tamGuc: number;
  /** HAZIR olmak için gereken sakinlik süresi (ms). */
  sakinSure: number;
  /** Telefon gard açısından en fazla bu kadar sapabilir (derece). */
  maksAci: number;
  /** "Sakin" sayılmak için telefonun dönüş hızı bunun altında olmalı (°/s): telefon dönerken (cebe koyma vb.) yumruk başlamaz. */
  sakinDonus: number;
  minSure: number;
  maksSure: number;
  /** Vuruştan sonra en az bekleme (ms). */
  bekleme: number;
}

export const VARSAYILAN_AYAR: DedektorAyari = {
  sakin: 3,
  basla: 5,
  bitis: 3.5,
  gucEsigi: 11,
  tamGuc: 35,
  sakinSure: 90,
  maksAci: 55,
  sakinDonus: 90,
  minSure: 50,
  maksSure: 500,
  bekleme: 120,
};

/** Bölütlenmiş bir vuruş (telefon eksenlerinde). */
export interface Vurus {
  /** Başlangıç zamanı (ms). */
  t: number;
  /** Başlangıçtan sönmeye kadar süre (ms). */
  sure: number;
  /** En yüksek doğrusal ivme (m/s²). */
  tepe: number;
  /** Başlangıçtan zirveye kadar ortalama ivme: hareketin "itme" yönü. */
  itme: V3;
  /** Vuruş boyunca toplam dönüş (derece, eksen×açı yaklaşımı). */
  donus: V3;
  /** 0–1 güç. */
  guc: number;
}

export type DedektorDurumu = 'hazir-degil' | 'hazir' | 'vurus' | 'bekleme';

/** rotationRate (alpha: z, beta: x, gamma: y) → telefon x, y, z eksenlerinde dönüş hızı (°/s). */
export const donusVektoru = (d: V3): V3 => [d[1], d[2], d[0]];

export class YumrukDedektoru {
  durum: DedektorDurumu = 'hazir-degil';
  /** Telefonun gard açısından sapması (derece), son ölçüm. */
  aci = 0;
  /** Son ölçülen doğrusal ivme büyüklüğü. */
  ivme = 0;
  private readonly dogrusal: DogrusalIvme;
  private readonly isaret: 1 | -1;
  private sakinBaslangic: number | null = null;
  private donusBaslangic: number | null = null;
  private gYonu: V3 | null = null;
  private sonT: number | null = null;
  private beklemeBitis = 0;
  private onceki: { t: number; a: V3; r: V3 }[] = [];
  private vurus: { t0: number; tepe: number; tepeT: number; ivmeler: { t: number; a: V3 }[]; donus: V3; sonGuclu: number } | null = null;

  constructor(
    private readonly kal: Pick<Kalibrasyon, 'yukari' | 'isaret'>,
    private readonly ayar: DedektorAyari = VARSAYILAN_AYAR,
  ) {
    this.isaret = kal.isaret === -1 ? -1 : 1;
    this.dogrusal = new DogrusalIvme(this.isaret);
  }

  /** Süzülmüş yerçekimi ("yukarı") yönü, telefon eksenlerinde (birim). */
  get yercekimi(): V3 | null {
    return this.gYonu ? birim(this.gYonu) : null;
  }

  /** Her sensör örneğinde çağrılır. Bir vuruş bittiyse onu döner. */
  ekle(o: Ornek): Vurus | null {
    const a = this.dogrusal.hesapla(o);
    const m = uzunluk(a);
    this.ivme = m;
    const r = donusVektoru(o.donus);
    const dt = this.sonT === null ? 16 : Math.min(60, Math.max(0, o.t - this.sonT));
    this.sonT = o.t;

    // Telefonun duruşu: yerçekimi yönü (yavaş süzülmüş) ile kalibrasyondaki "yukarı" arasındaki açı.
    const g = olcekle(o.ivmeG, this.isaret);
    this.gYonu = this.gYonu ? [this.gYonu[0] * 0.85 + g[0] * 0.15, this.gYonu[1] * 0.85 + g[1] * 0.15, this.gYonu[2] * 0.85 + g[2] * 0.15] : g;
    this.aci = (Math.acos(Math.max(-1, Math.min(1, nokta(birim(this.gYonu), this.kal.yukari)))) * 180) / Math.PI;

    // Sakinlik takibi: ivme düşük VE telefon dönmüyor
    if (m < this.ayar.sakin && uzunluk(r) < this.ayar.sakinDonus) {
      if (this.sakinBaslangic === null) this.sakinBaslangic = o.t;
    } else this.sakinBaslangic = null;
    const sakinMs = this.sakinBaslangic === null ? 0 : o.t - this.sakinBaslangic;
    // İvmesiz dönüş süresi: telefon çevriliyor ama itilmiyor (cebe koyma, ekrana bakma…)
    if (uzunluk(r) >= this.ayar.sakinDonus && m < this.ayar.basla) {
      if (this.donusBaslangic === null) this.donusBaslangic = o.t;
    } else this.donusBaslangic = null;
    const ivmesizDonusMs = this.donusBaslangic === null ? 0 : o.t - this.donusBaslangic;

    this.onceki.push({ t: o.t, a, r });
    if (this.onceki.length > 3) this.onceki.shift();

    switch (this.durum) {
      case 'bekleme':
      case 'hazir-degil':
        if (o.t >= this.beklemeBitis && sakinMs >= this.ayar.sakinSure && this.aci <= this.ayar.maksAci) this.durum = 'hazir';
        return null;

      case 'hazir':
        if (this.aci > this.ayar.maksAci || ivmesizDonusMs > 150) {
          this.durum = 'hazir-degil';
          return null;
        }
        if (m >= this.ayar.basla) {
          // Vuruş başladı; başlangıcı yakalamak için önceki örnek de eklenir.
          const ilk = this.onceki.length >= 2 ? this.onceki[this.onceki.length - 2]! : null;
          this.vurus = {
            t0: ilk ? ilk.t : o.t,
            tepe: m,
            tepeT: o.t,
            ivmeler: ilk ? [{ t: ilk.t, a: ilk.a }, { t: o.t, a }] : [{ t: o.t, a }],
            donus: olcekle(r, dt / 1000),
            sonGuclu: o.t,
          };
          this.durum = 'vurus';
        }
        return null;

      case 'vurus': {
        const v = this.vurus!;
        v.donus = [v.donus[0] + (r[0] * dt) / 1000, v.donus[1] + (r[1] * dt) / 1000, v.donus[2] + (r[2] * dt) / 1000];
        if (m > v.tepe) {
          v.tepe = m;
          v.tepeT = o.t;
        }
        v.ivmeler.push({ t: o.t, a });
        if (m >= this.ayar.bitis) v.sonGuclu = o.t;
        const sure = o.t - v.t0;
        const sondu = o.t - v.sonGuclu >= 40 && o.t > v.tepeT;
        if (!sondu && sure <= this.ayar.maksSure) return null;
        // Vuruş bitti
        this.vurus = null;
        this.durum = 'bekleme';
        this.beklemeBitis = o.t + this.ayar.bekleme;
        this.sakinBaslangic = m < this.ayar.sakin ? o.t : null;
        const gecerli = v.tepe >= this.ayar.gucEsigi && sure >= this.ayar.minSure && sure <= this.ayar.maksSure;
        if (!gecerli) return null;
        const guc = Math.max(0, Math.min(1, (v.tepe - this.ayar.gucEsigi) / (this.ayar.tamGuc - this.ayar.gucEsigi)));
        // İtme yönü: zirveye kadar olan ivmelerin ortalaması (fren evresi karışmasın).
        const itmeler = v.ivmeler.filter((x) => x.t <= v.tepeT);
        const toplam = itmeler.reduce<V3>((s, x) => [s[0] + x.a[0], s[1] + x.a[1], s[2] + x.a[2]], [0, 0, 0]);
        return {
          t: v.t0,
          sure: Math.round(sure),
          tepe: Math.round(v.tepe * 10) / 10,
          itme: olcekle(toplam, 1 / itmeler.length),
          donus: v.donus,
          guc: Math.round((0.3 + 0.7 * guc) * 100) / 100,
        };
      }
    }
  }
}
