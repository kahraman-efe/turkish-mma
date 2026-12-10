// Yumruk algılama (saf mantık, telefonda çalışır). Tek bir ivme zirvesine bakmaz; bir vuruşun sayılması için:
//   1. HAZIR: el sakin (doğrusal ivme düşük) ve telefon gard pozisyonuna yakın açıda olmalı,
//   2. VURUŞ: ivme başlangıç eşiğini geçer, zirve yapar, sonra söner,
//   3. Zirve güç eşiğinin üstünde olmalı,
//   4. BEKLEME: kısa bir süre ve yeniden sakinleşme beklenir (aynı yumruk iki kez sayılmasın).
// Erken bildirim (varsayılan): yumruk, kolun geri çekilmesi beklenmeden ilk itme evresi biter bitmez
// (+ kroşe dönüşü için 80 ms) bildirilir; geri çekme GERİ durumunda sessizce tüketilir.
// Böylece yumruk ~0.5–1 sn yerine ~0.15–0.25 sn'de ekrana gider. Bedeli: telefonu sallamanın ilk
// itmesi de bir yumruk sayılır (sürekli sallama yumruk yağdırmaz; yeni yumruk için yeniden sakinlik gerekir).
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
  /** Yumruğu itme evresi bitince bildir (geri çekmeyi bekleme). */
  erken: boolean;
}

/** Kroşenin yay çizmesi itme bitince de sürer: dönüş bu kadar ms daha toplanır. */
export const DONUS_EK_SURE = 80;

export const VARSAYILAN_AYAR: DedektorAyari = {
  sakin: 4,
  basla: 6,
  bitis: 4,
  gucEsigi: 9,
  tamGuc: 30,
  sakinSure: 60,
  maksAci: 65,
  sakinDonus: 100,
  minSure: 40,
  // Gerçek yumruk (it + geri çek) 0.5–0.9 sn sürer. Bundan uzun kesintisiz hareket (sallama) yumruk sayılmaz.
  maksSure: 1000,
  bekleme: 60,
  erken: true,
};

/** Bölütlenmiş bir vuruş (telefon eksenlerinde). */
export interface Vurus {
  /** Başlangıç zamanı (ms). */
  t: number;
  /** Başlangıçtan bildirime kadar süre (ms): erken bildirimde itme + 80 ms, değilse sönmeye kadar. */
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

/** geri: yumruk bildirildi, kolun geri çekilmesi bitene kadar bekleniyor. */
export type DedektorDurumu = 'hazir-degil' | 'hazir' | 'vurus' | 'geri' | 'bekleme';

/** Son reddedilen hareketin sebebi (ekranda "neden saymadı" göstermek için). */
export interface Red {
  sebep: 'zayif' | 'kisa' | 'uzun';
  tepe: number;
  sure: number;
  t: number;
}

/** rotationRate (alpha: z, beta: x, gamma: y) → telefon x, y, z eksenlerinde dönüş hızı (°/s). */
export const donusVektoru = (d: V3): V3 => [d[1], d[2], d[0]];

export class YumrukDedektoru {
  durum: DedektorDurumu = 'hazir-degil';
  /** Telefonun gard açısından sapması (derece), son ölçüm. */
  aci = 0;
  /** Son ölçülen doğrusal ivme büyüklüğü. */
  ivme = 0;
  /** Son reddedilen hareket. */
  sonRed: Red | null = null;
  /** Son ölçülen dönüş hızı büyüklüğü (°/s). */
  donusHizi = 0;
  private readonly dogrusal: DogrusalIvme;
  private readonly isaret: 1 | -1;
  private sakinBaslangic: number | null = null;
  private donusBaslangic: number | null = null;
  private gYonu: V3 | null = null;
  private sonT: number | null = null;
  private beklemeBitis = 0;
  private onceki: { t: number; a: V3; r: V3 }[] = [];
  private vurus: {
    t0: number;
    tepe: number;
    tepeT: number;
    ornekler: { t: number; a: V3; r: V3; dt: number }[];
    sonGuclu: number;
    /** İlk itme evresinin bittiği an (ivme zirvenin %55'inin altına indi). */
    itmeBitis: number | null;
  } | null = null;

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
    this.donusHizi = uzunluk(r);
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
            ornekler: ilk ? [{ t: ilk.t, a: ilk.a, r: ilk.r, dt }, { t: o.t, a, r, dt }] : [{ t: o.t, a, r, dt }],
            sonGuclu: o.t,
            itmeBitis: null,
          };
          this.durum = 'vurus';
        }
        return null;

      case 'vurus': {
        const v = this.vurus!;
        if (m > v.tepe) {
          v.tepe = m;
          v.tepeT = o.t;
        }
        v.ornekler.push({ t: o.t, a, r, dt });
        if (m >= this.ayar.bitis) v.sonGuclu = o.t;
        const sure = o.t - v.t0;
        const sondu = o.t - v.sonGuclu >= 40 && o.t > v.tepeT;
        if (!sondu && sure <= this.ayar.maksSure) {
          if (!this.ayar.erken) return null;
          // Erken bildirim: itme evresi bitti mi? (itmeEvresi() ile aynı ölçüt)
          if (v.itmeBitis === null && v.tepe >= this.ayar.basla * 1.5 && m < v.tepe * 0.55) v.itmeBitis = o.t;
          if (v.itmeBitis === null || o.t - v.itmeBitis < DONUS_EK_SURE || v.tepe < this.ayar.gucEsigi) return null;
          // Geri çekme GERİ durumunda tüketilir; vuruş verisi (sönme takibi için) tutulur.
          this.durum = 'geri';
          return this.vurusOlustur(v, sure);
        }
        // Vuruş bitti
        this.vurus = null;
        this.durum = 'bekleme';
        this.beklemeBitis = o.t + this.ayar.bekleme;
        // Sönme anı zaten sakinliğin başı: sakinlik takibi sıfırlanmaz, ardışık yumruklar kaçmasın.
        const tepe = Math.round(v.tepe * 10) / 10;
        if (v.tepe < this.ayar.gucEsigi) {
          this.sonRed = { sebep: 'zayif', tepe, sure: Math.round(sure), t: o.t };
          return null;
        }
        if (sure < this.ayar.minSure) {
          this.sonRed = { sebep: 'kisa', tepe, sure: Math.round(sure), t: o.t };
          return null;
        }
        if (sure > this.ayar.maksSure) {
          this.sonRed = { sebep: 'uzun', tepe, sure: Math.round(sure), t: o.t };
          return null;
        }
        return this.vurusOlustur(v, sure);
      }

      case 'geri': {
        // Yumruk bildirildi; kol geri çekilip hareket sönene kadar yeni vuruş başlamaz.
        const v = this.vurus!;
        if (m >= this.ayar.bitis) v.sonGuclu = o.t;
        const sondu = o.t - v.sonGuclu >= 40;
        // Hiç sönmeyen hareket (sallama): süre dolunca bırakılır, yeni yumruk için yine sakinlik gerekir.
        if (!sondu && o.t - v.t0 <= this.ayar.maksSure) return null;
        this.vurus = null;
        this.durum = 'bekleme';
        this.beklemeBitis = o.t + this.ayar.bekleme;
        if (!sondu) this.sakinBaslangic = null;
        return null;
      }
    }
  }

  private vurusOlustur(v: NonNullable<YumrukDedektoru['vurus']>, sure: number): Vurus {
    const tepe = Math.round(v.tepe * 10) / 10;
    const guc = Math.max(0, Math.min(1, (v.tepe - this.ayar.gucEsigi) / (this.ayar.tamGuc - this.ayar.gucEsigi)));
    const { itme, donus } = itmeEvresi(v.ornekler, this.ayar.basla);
    return { t: v.t0, sure: Math.round(sure), tepe, itme, donus, guc: Math.round((0.3 + 0.7 * guc) * 100) / 100 };
  }
}

/**
 * Yumruğun ilk "itme" evresi: ivme ilk kez belirgin bir zirve yapıp %55'inin altına düşene kadar.
 * Fren ve geri çekme evreleri ters yönde ivme ve dönüş ürettiği için yön ve dönüş sadece bu evreden hesaplanır.
 */
export function itmeEvresi(ornekler: { t: number; a: V3; r: V3; dt: number }[], esik: number): { itme: V3; donus: V3 } {
  let enYuksek = 0;
  let bitis = ornekler.length;
  for (let i = 0; i < ornekler.length; i++) {
    const m = uzunluk(ornekler[i]!.a);
    enYuksek = Math.max(enYuksek, m);
    if (enYuksek >= esik * 1.5 && m < enYuksek * 0.55) {
      bitis = i;
      break;
    }
  }
  const evre = ornekler.slice(0, Math.max(1, bitis));
  const itme = evre.reduce<V3>((s, x) => [s[0] + x.a[0], s[1] + x.a[1], s[2] + x.a[2]], [0, 0, 0]);
  // Dönüş: itme evresi + hemen ardından gelen kısa süre (kroşenin yay çizmesi itme sonunda da sürer)
  const sonT = (ornekler[Math.min(bitis, ornekler.length - 1)]?.t ?? 0) + DONUS_EK_SURE;
  const donus = ornekler
    .filter((x) => x.t <= sonT)
    .reduce<V3>((s, x) => [s[0] + (x.r[0] * x.dt) / 1000, s[1] + (x.r[1] * x.dt) / 1000, s[2] + (x.r[2] * x.dt) / 1000], [0, 0, 0]);
  return { itme: olcekle(itme, 1 / evre.length), donus };
}
