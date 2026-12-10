// Lobi: telefonları köşelere atar. Saf mantık (ağdan bağımsız), testlerle sınanır.
import type { Kose } from '../oyun/dovus';
import type { SensorDurumu } from './mesajlar';
import type { KarakterId } from '../oyun/karakterler';

export interface Uye {
  cid: string;
  ad: string;
  /** İlk katılımda kilitlenen gizli oturum anahtarı (açık MQTT kanalında cid taklidini önler). */
  anahtar: string;
  kose: Kose | null; // null = izleyici (iki köşe doluysa)
  bagli: boolean;
  /** Ölçülen gidiş-dönüş süresi (ms). */
  rtt: number | null;
  yol: string; // 'p2p' | 'mqtt' | 'yerel'
  sonSes: number; // son mesaj zamanı (ms)
  sensor: { durum: SensorDurumu; hz: number } | null;
  karakter: KarakterId;
}

export class Lobi {
  readonly uyeler = new Map<string, Uye>();

  /** Bir telefon katılır ya da yeniden bağlanır. Aynı cid ve geçerli anahtar köşesini korur; yanlış anahtar reddedilir (null). */
  katil(cid: string, ad: string, yol: string, simdi: number, anahtar = ''): Uye | null {
    let u = this.uyeler.get(cid);
    if (u) {
      if (u.anahtar && u.anahtar !== anahtar) return null;
      if (!u.anahtar && anahtar) u.anahtar = anahtar;
      u.ad = ad;
      u.bagli = true;
      u.yol = yol;
      u.sonSes = simdi;
      if (u.kose === null) u.kose = this.bosKose();
      return u;
    }
    u = { cid, ad, anahtar, kose: this.bosKose(), bagli: true, rtt: null, yol, sonSes: simdi, sensor: null, karakter: 'pehlivan' };
    this.uyeler.set(cid, u);
    return u;
  }

  /** Üyenin oturum anahtarını doğrular. */
  anahtarGecerliMi(cid: string, anahtar = ''): boolean {
    const u = this.uyeler.get(cid);
    if (!u) return false;
    return !u.anahtar || u.anahtar === anahtar;
  }

  /** Bağlantı koptu: köşe korunur (yeniden bağlanabilsin diye), ama bağlı değil sayılır. */
  koptu(cid: string): void {
    const u = this.uyeler.get(cid);
    if (u) u.bagli = false;
  }

  /** Oyuncuyu tamamen çıkarır, köşesi boşalır. */
  cikar(cid: string): void {
    this.uyeler.delete(cid);
  }

  /** Bağlı olmayan oyuncuları lobi aşamasında temizler (maç sırasında köşe korunur). */
  koparilanlariTemizle(): void {
    for (const [cid, u] of this.uyeler) if (!u.bagli) this.uyeler.delete(cid);
  }

  /** Boş köşe varsa bağlı izleyicileri (katılma sırasıyla) köşelere yerleştirir. Yerleşenleri döner. */
  izleyicileriYerlestir(): Uye[] {
    const yerlesen: Uye[] = [];
    for (const u of this.uyeler.values()) {
      if (u.kose !== null || !u.bagli) continue;
      const k = this.bosKose();
      if (k === null) break;
      u.kose = k;
      yerlesen.push(u);
    }
    return yerlesen;
  }

  koseSahibi(kose: Kose): Uye | null {
    for (const u of this.uyeler.values()) if (u.kose === kose) return u;
    return null;
  }

  private bosKose(): Kose | null {
    if (!this.koseSahibi(0)) return 0;
    if (!this.koseSahibi(1)) return 1;
    return null;
  }
}

/** 4 haneli oda kodu (1000–9999). */
export function odaKoduUret(rastgele: () => number = Math.random): string {
  return String(1000 + Math.floor(rastgele() * 9000));
}

export function odaKoduGecerliMi(kod: string): boolean {
  return /^\d{4}$/.test(kod);
}
