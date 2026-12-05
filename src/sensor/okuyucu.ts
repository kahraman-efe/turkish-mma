// Tarayıcıdan hareket sensörlerini okur (DeviceMotion + DeviceOrientation).
// iPhone'da izin bir düğmeye dokunulduğunda istenmeli; Android izin istemez. İkisi de HTTPS ister.

import { KALIBRASYON_SURESI, kalibreEt, type Durus, type KalibrasyonSonucu, type Ornek } from './kalibrasyon';
import type { V3 } from './vektor';

export type IzinSonucu = 'verildi' | 'reddedildi' | 'desteklenmiyor' | 'guvensiz';

type IzinliOlay = { requestPermission?: () => Promise<'granted' | 'denied'> };

/** Bir dokunma olayının içinden çağrılmalı (iPhone kuralı). */
export async function izinIste(): Promise<IzinSonucu> {
  if (!window.isSecureContext) return 'guvensiz';
  if (typeof DeviceMotionEvent === 'undefined') return 'desteklenmiyor';
  const hareket = DeviceMotionEvent as unknown as IzinliOlay;
  const yon = (typeof DeviceOrientationEvent !== 'undefined' ? DeviceOrientationEvent : null) as unknown as IzinliOlay | null;
  if (typeof hareket.requestPermission === 'function') {
    // iPhone: iki izin de dokunuşun içinde, arada beklemeden istenmeli (await sonrası istek reddedilebilir).
    const hareketIzni = hareket.requestPermission();
    const yonIzni = yon && typeof yon.requestPermission === 'function' ? yon.requestPermission() : Promise.resolve('granted' as const);
    try {
      const [sonuc] = await Promise.all([hareketIzni, yonIzni.catch(() => 'denied' as const)]);
      return sonuc === 'granted' ? 'verildi' : 'reddedildi';
    } catch {
      return 'reddedildi';
    }
  }
  return 'verildi';
}

const v3 = (o: { x: number | null; y: number | null; z: number | null } | null | undefined): V3 | null =>
  o && o.x !== null && o.y !== null && o.z !== null ? [o.x, o.y, o.z] : null;

export class SensorOkuyucu {
  durus: Durus | null = null;
  sonOrnek: Ornek | null = null;
  private dinleyiciler: ((o: Ornek) => void)[] = [];
  private calisiyor = false;

  private hareketOlayi = (e: DeviceMotionEvent) => {
    const ivmeG = v3(e.accelerationIncludingGravity);
    if (!ivmeG) return;
    const r = e.rotationRate;
    const o: Ornek = {
      t: performance.now(),
      ivme: v3(e.acceleration),
      ivmeG,
      donus: r && r.alpha !== null && r.beta !== null && r.gamma !== null ? [r.alpha, r.beta, r.gamma] : [0, 0, 0],
    };
    this.sonOrnek = o;
    for (const d of this.dinleyiciler) d(o);
  };

  private yonOlayi = (e: DeviceOrientationEvent) => {
    if (e.beta !== null && e.gamma !== null) this.durus = { beta: e.beta, gamma: e.gamma };
  };

  baslat(): void {
    if (this.calisiyor) return;
    this.calisiyor = true;
    window.addEventListener('devicemotion', this.hareketOlayi);
    window.addEventListener('deviceorientation', this.yonOlayi);
  }

  durdur(): void {
    this.calisiyor = false;
    window.removeEventListener('devicemotion', this.hareketOlayi);
    window.removeEventListener('deviceorientation', this.yonOlayi);
  }

  dinle(fn: (o: Ornek) => void): () => void {
    this.dinleyiciler.push(fn);
    return () => {
      this.dinleyiciler = this.dinleyiciler.filter((d) => d !== fn);
    };
  }

  /** Verilen süre içinde en az bir örnek gelirse true. Masaüstü bilgisayarlarda genelde false. */
  veriGeliyorMu(ms = 1500): Promise<boolean> {
    if (this.sonOrnek && performance.now() - this.sonOrnek.t < 500) return Promise.resolve(true);
    return new Promise((coz) => {
      const birak = this.dinle(() => {
        birak();
        window.clearTimeout(z);
        coz(true);
      });
      const z = window.setTimeout(() => {
        birak();
        coz(false);
      }, ms);
    });
  }

  /** KALIBRASYON_SURESI boyunca örnek toplar ve kalibre eder. ilerleme: 0–1. */
  kalibreEt(ilerleme: (oran: number) => void): Promise<KalibrasyonSonucu> {
    return new Promise((coz) => {
      const ornekler: Ornek[] = [];
      const bas = performance.now();
      const birak = this.dinle((o) => {
        ornekler.push(o);
        const oran = (o.t - bas) / KALIBRASYON_SURESI;
        ilerleme(Math.min(1, oran));
        if (oran >= 1) {
          birak();
          window.clearTimeout(guvenlik);
          coz(kalibreEt(ornekler, this.durus));
        }
      });
      const guvenlik = window.setTimeout(() => {
        birak();
        coz(kalibreEt(ornekler, this.durus));
      }, KALIBRASYON_SURESI + 1500);
    });
  }
}

export function izinMesaji(s: IzinSonucu): string {
  switch (s) {
    case 'verildi':
      return '';
    case 'reddedildi':
      return 'Sensör izni verilmedi. iPhone\'da Safari\'yi kapatıp sayfayı yeniden aç ve izin ver.';
    case 'desteklenmiyor':
      return 'Bu tarayıcı hareket sensörlerini desteklemiyor.';
    case 'guvensiz':
      return 'Sensörler sadece https adresinde çalışır.';
  }
}
