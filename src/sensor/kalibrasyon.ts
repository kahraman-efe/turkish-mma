// Kalibrasyon ve sensör verisi işleme. Saf mantık: tarayıcıya bağımlı değil, testlerle sınanır.
//
// Oyuncu gard pozisyonunda telefonu ~2 sn sabit tutar. Bu sürede:
//   - yerçekiminin telefona göre yönü ("yukarı" ekseni) bulunur,
//   - iOS / Android ivme işaret farkı tespit edilir,
//   - örnekleme hızı (Hz) ölçülür,
//   - elin yeterince sabit durup durmadığı kontrol edilir.
// "İleri" ekseni (yumruğun yönü) tek başına yerçekiminden bulunamaz; 4. aşamada ilk düz yumruktan öğrenilecek.

import { birim, istatistik, nokta, uzunluk, cikar, olcekle, type V3 } from './vektor';

export const YERCEKIMI = 9.81;

/** Tek sensör örneği (telefonun kendi eksenlerinde). */
export interface Ornek {
  /** Zaman (ms). */
  t: number;
  /** Yerçekimi çıkarılmış ivme (m/s²). Bazı cihazlarda yok (null). */
  ivme: V3 | null;
  /** Yerçekimi dahil ivme (m/s²). */
  ivmeG: V3;
  /** Dönüş hızı (°/s): [alpha (z), beta (x), gamma (y)]. */
  donus: V3;
}

/** Telefonun duruş açıları (deviceorientation, derece). */
export interface Durus {
  beta: number;
  gamma: number;
}

export interface Kalibrasyon {
  /** Telefon eksenlerinde birim "yukarı" vektörü (işaret düzeltmesi uygulanmış). */
  yukari: V3;
  /** 1: spec'e uygun (sabitken ivmeG yukarıyı gösterir), -1: ters (eski iOS), 0: tespit edilemedi (1 varsayıldı). */
  isaret: 1 | -1 | 0;
  hz: number;
  /** Yerçekimi dahil ivme büyüklüğünün sapması (m/s²). Küçükse el sabitti. */
  sallanti: number;
  /** Cihaz yerçekimi çıkarılmış ivme veriyor mu? */
  dogrusalIvmeVar: boolean;
  /** İlk düz yumruklardan öğrenilen oyuncu eksenleri (telefon eksenlerinde). */
  eksenler?: { yukari: V3; ileri: V3; yan: V3 };
}

export type KalibrasyonSonucu = { tamam: true; kal: Kalibrasyon } | { tamam: false; sebep: string };

export const KALIBRASYON_SURESI = 2000; // ms, sabit tutulması gereken süre
const MIN_ORNEK = 20;
const MAKS_SALLANTI = 0.8; // m/s²
const MAKS_DONUS = 35; // °/s ortalama

/** Örneklerin zaman aralığından ölçülen örnekleme hızı. */
export function ornekHizi(ornekler: Ornek[]): number {
  if (ornekler.length < 2) return 0;
  const sure = ornekler[ornekler.length - 1]!.t - ornekler[0]!.t;
  return sure > 0 ? ((ornekler.length - 1) * 1000) / sure : 0;
}

/** deviceorientation açılarından telefonun eksenlerinde "yukarı" yönü (W3C dönüş sırası Z-X'-Y''). */
export function durustanYukari(d: Durus): V3 {
  const b = (d.beta * Math.PI) / 180;
  const g = (d.gamma * Math.PI) / 180;
  return [-Math.sin(g) * Math.cos(b), Math.sin(b), Math.cos(g) * Math.cos(b)];
}

export function kalibreEt(ornekler: Ornek[], durus: Durus | null): KalibrasyonSonucu {
  if (ornekler.length < MIN_ORNEK) return { tamam: false, sebep: 'Yeterli sensör verisi gelmedi.' };
  const buyuklukler = ornekler.map((o) => uzunluk(o.ivmeG));
  const { ort, sapma } = istatistik(buyuklukler);
  if (ort < 7 || ort > 12.5) return { tamam: false, sebep: 'Sensör değerleri beklenmedik. Telefonu sabit tut ve tekrar dene.' };
  if (sapma > MAKS_SALLANTI) return { tamam: false, sebep: 'Telefon sabit durmadı. Gard pozisyonunda kıpırdamadan bekle.' };
  const donusOrt = istatistik(ornekler.map((o) => uzunluk(o.donus))).ort;
  if (donusOrt > MAKS_DONUS) return { tamam: false, sebep: 'Telefon dönüyordu. Elini sabit tut ve tekrar dene.' };

  // Ortalama yerçekimi yönü (ölçülen işaretle)
  const toplam = ornekler.reduce<V3>((a, o) => [a[0] + o.ivmeG[0], a[1] + o.ivmeG[1], a[2] + o.ivmeG[2]], [0, 0, 0]);
  const olculen = birim(toplam);

  let isaret: 1 | -1 | 0 = 0;
  if (durus) {
    const beklenen = durustanYukari(durus);
    const benzerlik = nokta(olculen, beklenen);
    if (benzerlik > 0.7) isaret = 1;
    else if (benzerlik < -0.7) isaret = -1;
  }
  const yukari = isaret === -1 ? olcekle(olculen, -1) : olculen;
  return {
    tamam: true,
    kal: {
      yukari,
      isaret,
      hz: Math.round(ornekHizi(ornekler)),
      sallanti: Math.round(sapma * 100) / 100,
      dogrusalIvmeVar: ornekler.some((o) => o.ivme !== null),
    },
  };
}

/**
 * Yerçekimi çıkarılmış (doğrusal) ivme. Cihaz kendisi veriyorsa onu kullanır;
 * vermiyorsa yerçekimini alçak geçiren filtreyle tahmin edip çıkarır.
 */
export class DogrusalIvme {
  private g: V3 | null = null;
  private sonT = 0;

  constructor(
    private readonly isaret: 1 | -1 = 1,
    /** Yerçekimi tahmininin zaman sabiti (ms). */
    private readonly zamanSabiti = 250,
  ) {}

  hesapla(o: Ornek): V3 {
    if (o.ivme) return olcekle(o.ivme, this.isaret);
    const ag = olcekle(o.ivmeG, this.isaret);
    if (!this.g) {
      this.g = ag;
      this.sonT = o.t;
      return [0, 0, 0];
    }
    const dt = Math.max(0, o.t - this.sonT);
    this.sonT = o.t;
    const k = dt / (this.zamanSabiti + dt);
    this.g = [this.g[0] + (ag[0] - this.g[0]) * k, this.g[1] + (ag[1] - this.g[1]) * k, this.g[2] + (ag[2] - this.g[2]) * k];
    return cikar(ag, this.g);
  }
}
