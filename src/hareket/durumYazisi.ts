// Dedektörün durumunu oyuncuya anlaşılır bir cümleyle anlatır ("neden saymadı?").
import type { YumrukDedektoru } from './dedektor';

export function durumYazisi(d: YumrukDedektoru, simdi: number = performance.now()): { metin: string; tur: 'iyi' | 'uyari' | 'hata' } {
  const r = d.sonRed;
  if (r && simdi - r.t < 1800) {
    const neden =
      r.sebep === 'zayif'
        ? `çok yavaştı (tepe ${r.tepe} m/s², en az 9 lazım) — daha sert vur`
        : r.sebep === 'kisa'
          ? 'çok kısaydı — yumruğu sonuna kadar uzat'
          : `çok uzun sürdü (${(r.sure / 1000).toFixed(1)} sn) — vur ve hemen gard pozisyonuna dön`;
    return { metin: `Sayılmadı: ${neden}`, tur: 'hata' };
  }
  switch (d.durum) {
    case 'hazir':
      return { metin: 'Hazır, vur!', tur: 'iyi' };
    case 'vurus':
      return { metin: 'Vuruş…', tur: 'iyi' };
    case 'geri':
      return { metin: 'Gard pozisyonuna dön…', tur: 'iyi' };
    default:
      if (d.aci > 65) return { metin: `Telefon gard açısından ${Math.round(d.aci)}° uzak — gard pozisyonuna dön`, tur: 'uyari' };
      if (d.ivme >= 4 || d.donusHizi >= 100) return { metin: 'Bir an sabit dur (gard pozisyonu)', tur: 'uyari' };
      return { metin: 'Hazırlanıyor…', tur: 'uyari' };
  }
}
