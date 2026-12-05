// Kombinasyonlar: kısa aralıklarla atılan belirli yumruk dizileri son yumruğa ek hasar verir.
import type { YumrukTuru } from './yumruklar';

export interface Kombo {
  ad: string;
  dizi: YumrukTuru[];
  /** Son yumruğun hasarına eklenen oran (0.3 = %30). */
  bonus: number;
}

/** Ardışık iki yumruk arasında en fazla bu kadar süre olabilir (ms). */
export const KOMBO_ARALIGI = 800;

export const KOMBOLAR: Kombo[] = [
  { ad: '1-2', dizi: ['jab', 'cross'], bonus: 0.3 },
  { ad: 'Çifte jab', dizi: ['jab', 'jab', 'cross'], bonus: 0.4 },
  { ad: '1-2-3', dizi: ['jab', 'cross', 'solKrose'], bonus: 0.5 },
  { ad: 'Kroşe ikilisi', dizi: ['solKrose', 'sagKrose'], bonus: 0.35 },
  { ad: 'Aparkat-kroşe', dizi: ['sagAparkat', 'solKrose'], bonus: 0.4 },
  { ad: 'Aparkat-kroşe', dizi: ['solAparkat', 'sagKrose'], bonus: 0.4 },
  { ad: 'Cross-kroşe', dizi: ['cross', 'solKrose'], bonus: 0.3 },
];

/**
 * Atılan yumrukların geçmişine bakar (en sondaki yeni atılan) ve biten en uzun komboyu döner.
 * Geçmiş: zaman sırasıyla { tur, zaman }.
 */
export function komboBul(gecmis: { tur: YumrukTuru; zaman: number }[]): Kombo | null {
  let enIyi: Kombo | null = null;
  for (const k of KOMBOLAR) {
    const n = k.dizi.length;
    if (gecmis.length < n) continue;
    const son = gecmis.slice(-n);
    let uyar = true;
    for (let i = 0; i < n; i++) {
      if (son[i]!.tur !== k.dizi[i]) uyar = false;
      if (i > 0 && son[i]!.zaman - son[i - 1]!.zaman > KOMBO_ARALIGI) uyar = false;
    }
    if (uyar && (!enIyi || n > enIyi.dizi.length)) enIyi = k;
  }
  return enIyi;
}
