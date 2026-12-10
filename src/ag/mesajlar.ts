// Telefon ile ekran arasındaki mesajlar. Hepsi küçük JSON nesneleri.
import type { Kose } from '../oyun/dovus';
import type { Hareket } from '../oyun/kontrol';
import { karakterMi, type KarakterId } from '../oyun/karakterler';

/** Telefonun gördüğü yumruk hareketi (Hareket). Hangi elin vurduğu SOL butonundan gelir. */
export type { Hareket };

export type TelefondanMesaj =
  | { t: 'merhaba'; cid: string; ad: string }
  | { t: 'yumruk'; hareket: Hareket; sol: boolean; guc?: number; guven?: number; yas?: number }
  | { t: 'gard'; acik: boolean }
  | { t: 'kac'; yon: 'sol' | 'sag' }
  | { t: 'karakter'; id: KarakterId }
  | { t: 'pong'; z: number }
  | { t: 'sensor'; durum: SensorDurumu; hz: number };

/** Telefonun sensör durumu: kapalı (izin yok), açık (veri geliyor), hazır (kalibre edildi), yok (cihazda sensör yok). */
export type SensorDurumu = 'kapali' | 'acik' | 'hazir' | 'yok';

export type EkrandanMesaj =
  | { t: 'hosgeldin'; kose: Kose | null; ad: string; oda: string }
  | { t: 'ping'; z: number; gecikme: number }
  | { t: 'faz'; faz: 'lobi' | 'mac' | 'sonuc' }
  | {
      t: 'durum';
      can: number;
      rakipCan: number;
      rakipAd: string;
      stamina: number;
      raund: number;
      raundFazi: 'raund' | 'dinlenme' | 'bitti';
      /** Raundun ya da dinlenmenin kalan süresi (sn). */
      kalan: number;
    }
  | { t: 'darbe'; aldin: boolean; bloklandi: boolean }
  | { t: 'bildirim'; metin: string; iyi: boolean }
  | { t: 'sonuc'; kazandin: boolean; berabere: boolean; sebep: 'nakavt' | 'karar' | 'berabere' };

export function telefonMesajiMi(x: unknown): x is TelefondanMesaj {
  if (!x || typeof x !== 'object') return false;
  const m = x as Record<string, unknown>;
  switch (m.t) {
    case 'merhaba':
      return typeof m.cid === 'string' && m.cid.length > 0 && m.cid.length <= 64 && typeof m.ad === 'string';
    case 'yumruk':
      return (
        (m.hareket === 'duz' || m.hareket === 'krose' || m.hareket === 'aparkat') &&
        typeof m.sol === 'boolean' &&
        (m.guc === undefined || (typeof m.guc === 'number' && m.guc >= 0 && m.guc <= 1)) &&
        (m.yas === undefined || (typeof m.yas === 'number' && m.yas >= 0 && m.yas <= 2000))
      );
    case 'gard':
      return typeof m.acik === 'boolean';
    case 'kac':
      return m.yon === 'sol' || m.yon === 'sag';
    case 'karakter':
      return karakterMi(m.id);
    case 'pong':
      return typeof m.z === 'number';
    case 'sensor':
      return (m.durum === 'kapali' || m.durum === 'acik' || m.durum === 'hazir' || m.durum === 'yok') && typeof m.hz === 'number';
    default:
      return false;
  }
}

export function ekranMesajiMi(x: unknown): x is EkrandanMesaj {
  return !!x && typeof x === 'object' && typeof (x as { t?: unknown }).t === 'string';
}

/** İsmi temizler: boşlukları kırpar, en fazla 14 karakter, boşsa varsayılan. */
export function isimTemizle(ad: string, varsayilan: string): string {
  const temiz = ad.replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  return temiz || varsayilan;
}
