// Yumruk türleri ve zamanlama değerleri.
// Her yumruk üç dilimden oluşur: hazırlık (startup), vurma (active), toparlanma (recovery).
// Süreler milisaniye. Değerler ilk sürüm içindir; oynanış testleriyle ayarlanacak.

export type El = 'sol' | 'sag';

export type YumrukTuru = 'jab' | 'cross' | 'solKrose' | 'sagKrose' | 'solAparkat' | 'sagAparkat';

export interface YumrukOzellik {
  ad: string;
  el: El;
  hazirlik: number;
  vurma: number;
  toparlanma: number;
  hasar: number;
  /** Rakibin merkezine olan en uzun mesafe (metre). */
  menzil: number;
  /** Darbe alan rakibin sersemleme süresi (ms). */
  sersemletme: number;
  /** Yumruğun harcadığı stamina. */
  stamina: number;
}

export const YUMRUKLAR: Record<YumrukTuru, YumrukOzellik> = {
  jab: { ad: 'Jab', el: 'sol', hazirlik: 90, vurma: 60, toparlanma: 170, hasar: 4, menzil: 1.25, sersemletme: 180, stamina: 6 },
  cross: { ad: 'Cross', el: 'sag', hazirlik: 140, vurma: 70, toparlanma: 250, hasar: 8, menzil: 1.3, sersemletme: 260, stamina: 9 },
  solKrose: { ad: 'Sol kroşe', el: 'sol', hazirlik: 170, vurma: 80, toparlanma: 290, hasar: 10, menzil: 1.15, sersemletme: 320, stamina: 11 },
  sagKrose: { ad: 'Sağ kroşe', el: 'sag', hazirlik: 180, vurma: 80, toparlanma: 300, hasar: 11, menzil: 1.15, sersemletme: 330, stamina: 11 },
  solAparkat: { ad: 'Sol aparkat', el: 'sol', hazirlik: 190, vurma: 80, toparlanma: 320, hasar: 12, menzil: 1.1, sersemletme: 360, stamina: 12 },
  sagAparkat: { ad: 'Sağ aparkat', el: 'sag', hazirlik: 200, vurma: 80, toparlanma: 330, hasar: 13, menzil: 1.1, sersemletme: 370, stamina: 12 },
};

export const YUMRUK_TURLERI = Object.keys(YUMRUKLAR) as YumrukTuru[];

export function toplamSure(t: YumrukTuru): number {
  const y = YUMRUKLAR[t];
  return y.hazirlik + y.vurma + y.toparlanma;
}
