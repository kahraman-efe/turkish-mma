// Küçük 3B vektör yardımcıları (Three.js'e bağımlı olmadan, telefon sayfası hafif kalsın diye).
export type V3 = readonly [number, number, number];

export const uzunluk = (v: V3) => Math.hypot(v[0], v[1], v[2]);
export const nokta = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cikar = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const olcekle = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const topla = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export function birim(v: V3): V3 {
  const u = uzunluk(v);
  return u > 1e-9 ? olcekle(v, 1 / u) : [0, 0, 0];
}

/** Ortalama ve standart sapma. */
export function istatistik(sayilar: number[]): { ort: number; sapma: number } {
  if (sayilar.length === 0) return { ort: 0, sapma: 0 };
  const ort = sayilar.reduce((a, b) => a + b, 0) / sayilar.length;
  const v = sayilar.reduce((a, b) => a + (b - ort) ** 2, 0) / sayilar.length;
  return { ort, sapma: Math.sqrt(v) };
}
