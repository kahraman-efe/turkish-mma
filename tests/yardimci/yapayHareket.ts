// Yapay hareket üreticisi: farklı tutuşlarda düz / kroşe / aparkat ve yumruk olmayan hareketler.
// Fiziğe göre basitleştirilmiş: itme (ileri ivme) + fren evresi, kroşede yatay yay ve dikey eksende dönüş,
// aparkatta yukarı itme ve yan eksende dönüş. Gerçek kayıtların yerini tutmaz; sınıflandırıcının mantığını sınar.
import type { Ornek } from '../../src/sensor/kalibrasyon';
import { birim, type V3 } from '../../src/sensor/vektor';
import type { Hareket } from '../../src/oyun/kontrol';

export interface Tutus {
  ad: string;
  yukari: V3;
  ileri: V3;
}

const capraz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function tutus(ad: string, yukari: V3, ileriKaba: V3): Tutus {
  const u = birim(yukari);
  const d = ileriKaba[0] * u[0] + ileriKaba[1] * u[1] + ileriKaba[2] * u[2];
  const i = birim([ileriKaba[0] - d * u[0], ileriKaba[1] - d * u[1], ileriKaba[2] - d * u[2]]);
  return { ad, yukari: u, ileri: i };
}

export const TUTUSLAR: Tutus[] = [
  tutus('dik, arka yüz ileri', [0, 1, 0], [0, 0, -1]),
  tutus('dik, yan kenar ileri', [0, 1, 0], [1, 0, 0]),
  tutus('üst kenar ileri', [0, 0, 1], [0, 1, 0]),
  tutus('eğik tutuş', [0.3, 0.9, 0.3], [0.2, -0.4, -0.9]),
  tutus('ters eğik', [-0.5, 0.7, -0.4], [0.8, 0.5, 0]),
];

export class Rastgele {
  constructor(private tohum = 12345) {}
  sayi(): number {
    this.tohum = (this.tohum * 16807) % 2147483647;
    return this.tohum / 2147483647;
  }
  aralik(a: number, b: number) {
    return a + (b - a) * this.sayi();
  }
}

export interface UretimAyari {
  hz: number;
  /** Cihaz yerçekimsiz ivmeyi de veriyor mu? */
  dogrusalVer: boolean;
  /** -1: eski iOS gibi ters işaret. */
  isaret: 1 | -1;
  gurultu: number;
}

const G = 9.81;

export class Uretici {
  readonly ornekler: Ornek[] = [];
  t = 0;
  private yan: V3;
  constructor(
    readonly tut: Tutus,
    readonly ayar: UretimAyari,
    readonly r = new Rastgele(),
  ) {
    this.yan = birim(capraz(tut.yukari, tut.ileri));
  }

  private cihaz(f: number, l: number, u: number): V3 {
    const { ileri: i, yukari: y } = this.tut;
    const s = this.yan;
    return [i[0] * f + s[0] * l + y[0] * u, i[1] * f + s[1] * l + y[1] * u, i[2] * f + s[2] * l + y[2] * u];
  }

  private n() {
    return (this.r.sayi() - 0.5) * 2 * this.ayar.gurultu;
  }

  /** Kullanıcı ekseninde (ileri, yan, yukarı) ivme ve dönüş hızıyla bir örnek ekler. */
  ornek(a: V3, donus: V3 = [0, 0, 0], yukari: V3 = this.tut.yukari) {
    const lin = this.cihaz(a[0], a[1], a[2]);
    const linN: V3 = [lin[0] + this.n(), lin[1] + this.n(), lin[2] + this.n()];
    const k = this.ayar.isaret;
    const ivmeG: V3 = [k * (linN[0] + G * yukari[0]), k * (linN[1] + G * yukari[1]), k * (linN[2] + G * yukari[2])];
    const r = this.cihaz(donus[0], donus[1], donus[2]); // cihazın x, y, z eksenlerinde °/s
    this.ornekler.push({
      t: this.t,
      ivme: this.ayar.dogrusalVer ? [k * linN[0], k * linN[1], k * linN[2]] : null,
      ivmeG,
      donus: [r[2] + this.n() * 5, r[0] + this.n() * 5, r[1] + this.n() * 5], // alpha=z, beta=x, gamma=y
    });
    this.t += 1000 / this.ayar.hz;
  }

  sakin(ms: number) {
    const bitis = this.t + ms;
    while (this.t < bitis) this.ornek([0, 0, 0]);
  }

  /**
   * el: +1 sağ el (kroşe sola doğru yay çizer), -1 sol el.
   * geriCek: gerçek yumrukta olduğu gibi kol, vuruştan sonra gard pozisyonuna geri çekilir
   * (ters yönde ivme + ters dönüş, yaklaşık vuruş süresi kadar).
   */
  vurus(tur: Hareket, genlik: number, sure: number, el: 1 | -1 = 1, geriCek = true) {
    this.vurusIleri(tur, genlik, sure, el);
    if (geriCek) this.geriCek(tur, genlik * 0.75, sure * 1.1, el);
  }

  private geriCek(tur: Hareket, genlik: number, sure: number, el: 1 | -1) {
    const bas = this.t;
    while (this.t < bas + sure) {
      const tau = (this.t - bas) / sure;
      // Geri çekme: önce geriye ivmelenme, sonra gard pozisyonunda fren
      const s = tau < 0.5 ? -Math.sin((Math.PI * tau) / 0.5) : 0.8 * Math.sin((Math.PI * (tau - 0.5)) / 0.5);
      const egri = Math.sin(Math.PI * tau);
      let yon: V3;
      let donus: V3;
      if (tur === 'duz') {
        yon = [1, 0, 0];
        donus = [-150 * egri, 0, 0];
      } else if (tur === 'krose') {
        yon = [0.5, el * 0.85, 0];
        donus = [0, 0, el * 400 * egri]; // kroşe dönüşü geri açılır
      } else {
        yon = [0.4, 0, 0.9];
        donus = [0, -300 * egri, 0];
      }
      const b = birim(yon);
      this.ornek([b[0] * genlik * s, b[1] * genlik * s, b[2] * genlik * s], donus);
    }
  }

  private vurusIleri(tur: Hareket, genlik: number, sure: number, el: 1 | -1) {
    const bas = this.t;
    while (this.t < bas + sure) {
      const tau = (this.t - bas) / sure;
      const itmeOrani = 0.55;
      const s = tau < itmeOrani ? Math.sin((Math.PI * tau) / itmeOrani) : -0.7 * Math.sin((Math.PI * (tau - itmeOrani)) / (1 - itmeOrani));
      const egri = Math.sin(Math.PI * tau);
      let yon: V3;
      let donus: V3;
      if (tur === 'duz') {
        yon = [1, 0.06 * Math.sin(7 * tau), 0.05];
        donus = [180 * egri, 0, 15 * egri]; // bilek ileri eksende döner (pronasyon)
      } else if (tur === 'krose') {
        const aci = ((20 + 65 * tau) * Math.PI) / 180;
        yon = [Math.sin(aci), el * Math.cos(aci), 0.08];
        donus = [60 * egri, 40 * egri, -el * 650 * egri]; // dikey eksende güçlü dönüş
      } else {
        yon = [0.45, 0.05, 0.9];
        donus = [40 * egri, 380 * egri, 20 * egri]; // yan eksende dönüş
      }
      const b = birim(yon);
      this.ornek([b[0] * genlik * s, b[1] * genlik * s, b[2] * genlik * s], donus);
    }
  }

  /** Gard pozisyonunda telefonu yana yatırma (sola: yukarı yönü telefonun "yan" eksenine göre eksiye kayar). */
  egil(yon: 'sol' | 'sag', derece: number, tutma: number) {
    const isaret = yon === 'sol' ? -1 : 1;
    const u = this.tut.yukari;
    const s = this.yan;
    const adim = (aci: number) => {
      const r = (aci * Math.PI) / 180;
      const y: V3 = birim([
        u[0] * Math.cos(r) + isaret * s[0] * Math.sin(r),
        u[1] * Math.cos(r) + isaret * s[1] * Math.sin(r),
        u[2] * Math.cos(r) + isaret * s[2] * Math.sin(r),
      ]);
      this.ornek([0, 0, 0], [0, 0, 0], y);
    };
    const bas = this.t;
    while (this.t < bas + 150) adim((derece * (this.t - bas)) / 150); // yatır
    const tut = this.t;
    while (this.t < tut + tutma) adim(derece); // tut
    const don = this.t;
    while (this.t < don + 150) adim(derece * (1 - (this.t - don) / 150)); // geri dön
  }

  /** Yürüme: düşük genlikli tekrarlayan ivme. */
  yurume(ms: number) {
    const bas = this.t;
    while (this.t < bas + ms) {
      const sn = (this.t - bas) / 1000;
      this.ornek([0.8 * Math.sin(2 * Math.PI * 1.8 * sn), 1.2 * Math.sin(2 * Math.PI * 0.9 * sn), 2.4 * Math.sin(2 * Math.PI * 1.8 * sn)]);
    }
  }

  /** Telefonu elde hızlıca sallama. */
  sallama(ms: number, genlik = 14, frekans = 7) {
    const bas = this.t;
    const eksen = birim([this.r.aralik(-1, 1), this.r.aralik(-1, 1), this.r.aralik(-1, 1)]);
    while (this.t < bas + ms) {
      const sn = (this.t - bas) / 1000;
      const s = genlik * Math.sin(2 * Math.PI * frekans * sn);
      this.ornek([eksen[0] * s, eksen[1] * s, eksen[2] * s], [200 * Math.sin(2 * Math.PI * frekans * sn), 0, 0]);
    }
  }

  /** Telefonu cebe koyma: telefon 90° döner, araya sarsıntılar karışır. */
  cebeKoy(ms: number) {
    const bas = this.t;
    const y0 = this.tut.yukari;
    const yatay = this.tut.ileri;
    while (this.t < bas + ms) {
      const tau = Math.min(1, (this.t - bas) / (ms * 0.6));
      const aci = (tau * Math.PI) / 2;
      const yukari = birim([
        y0[0] * Math.cos(aci) + yatay[0] * Math.sin(aci),
        y0[1] * Math.cos(aci) + yatay[1] * Math.sin(aci),
        y0[2] * Math.cos(aci) + yatay[2] * Math.sin(aci),
      ]);
      const sarsinti = tau > 0.5 && tau < 1 ? 14 * Math.sin(Math.PI * ((this.t - bas) / 120)) : 0;
      this.ornek([sarsinti * 0.3, 0, sarsinti], [0, 120, 0], yukari);
    }
  }
}
