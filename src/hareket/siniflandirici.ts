// Vuruşu düz / kroşe / aparkat olarak sınıflandırır (saf mantık).
// Telefonun eldeki tutuşu kişiden kişiye değişir; bu yüzden önce oyuncunun eksenleri bulunur:
//   yukarı: kalibrasyondaki yerçekimi yönü,
//   ileri:  ilk birkaç düz yumruğun itme yönü (yukarıya dik bileşeni),
//   yan:    yukarı × ileri (oyuncunun soluna bakar).
// Sonra itme yönü ve dönüş bu eksenlere izdüşürülür:
//   düz:     ileri baskın, az dönüş
//   kroşe:   yana baskın ve/veya dikey eksen etrafında güçlü dönüş (yay çizer)
//   aparkat: yukarı baskın ve/veya yan eksen etrafında dönüş

import type { Hareket } from '../oyun/kontrol';
import { birim, cikar, nokta, olcekle, uzunluk, type V3 } from '../sensor/vektor';
import type { Vurus } from './dedektor';

export interface Eksenler {
  yukari: V3;
  ileri: V3;
  yan: V3;
}

const capraz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Yukarı ve kabaca ileri yönden dik eksen takımı kurar. */
export function eksenlerKur(yukari: V3, kabaIleri: V3): Eksenler | null {
  const u = birim(yukari);
  const yatay = cikar(kabaIleri, olcekle(u, nokta(kabaIleri, u)));
  if (uzunluk(yatay) < 1e-3) return null;
  const ileri = birim(yatay);
  return { yukari: u, ileri, yan: birim(capraz(u, ileri)) };
}

/** İlk düz yumruklardan ileri yönünü öğrenir. */
export class IleriOgrenici {
  private itmeler: V3[] = [];
  constructor(
    private readonly yukari: V3,
    readonly gereken = 3,
  ) {}

  get sayi(): number {
    return this.itmeler.length;
  }

  /** Bir düz yumruk vuruşu ekler. Yeterli sayıya ulaşınca eksenleri döner. */
  ekle(v: Vurus): Eksenler | null {
    // Yukarıya dik bileşeni çok küçük olan (ör. aparkat gibi) vuruşları sayma.
    const d = birim(v.itme);
    const dik = cikar(d, olcekle(this.yukari, nokta(d, this.yukari)));
    if (uzunluk(dik) < 0.5) return null;
    this.itmeler.push(birim(dik));
    if (this.itmeler.length < this.gereken) return null;
    const ort = this.itmeler.reduce<V3>((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]);
    // Tutarsız itmeler (ortalama boyu küçük) güvenilmez: baştan başla.
    if (uzunluk(ort) / this.itmeler.length < 0.7) {
      this.itmeler = [];
      return null;
    }
    return eksenlerKur(this.yukari, ort);
  }
}

export interface SinifSonucu {
  hareket: Hareket;
  /** 0–1 */
  guven: number;
  puanlar: Record<Hareket, number>;
  /** Hata ayıklama için: itme yönünün ileri/yan/yukarı payları, dönüşler (derece). */
  ozellik: { ileri: number; yan: number; yukari: number; dikeyDonus: number; yanDonus: number };
}

export const MIN_GUVEN = 0.2;

export function siniflandir(v: Vurus, e: Eksenler): SinifSonucu {
  const d = birim(v.itme);
  const fi = nokta(d, e.ileri);
  const fy = nokta(d, e.yan);
  const fu = nokta(d, e.yukari);
  const dikeyDonus = Math.abs(nokta(v.donus, e.yukari)); // kroşede gövde/kol yatay yay çizer
  const yanDonus = Math.abs(nokta(v.donus, e.yan)); // aparkatta kol aşağıdan yukarı döner

  const puanlar: Record<Hareket, number> = {
    duz: Math.max(0, fi) - 0.7 * Math.abs(fy) - 0.6 * Math.max(0, fu) - dikeyDonus / 120,
    krose: Math.abs(fy) * 1.1 + Math.min(1, dikeyDonus / 70) * 0.6 - 0.4 * Math.max(0, fu),
    aparkat: Math.max(0, fu) * 1.15 + Math.min(1, yanDonus / 90) * 0.3 - 0.4 * Math.abs(fy),
  };
  const sirali = (Object.entries(puanlar) as [Hareket, number][]).sort((a, b) => b[1] - a[1]);
  const [enIyi, ikinci] = [sirali[0]!, sirali[1]!];
  const fark = enIyi[1] - ikinci[1];
  const guven = Math.max(0, Math.min(1, enIyi[1] <= 0 ? 0 : fark / Math.max(0.35, enIyi[1])));
  return {
    hareket: enIyi[0],
    guven: Math.round(guven * 100) / 100,
    puanlar,
    ozellik: {
      ileri: Math.round(fi * 100) / 100,
      yan: Math.round(fy * 100) / 100,
      yukari: Math.round(fu * 100) / 100,
      dikeyDonus: Math.round(dikeyDonus),
      yanDonus: Math.round(yanDonus),
    },
  };
}
