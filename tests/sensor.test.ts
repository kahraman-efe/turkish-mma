import { describe, expect, it } from 'vitest';
import { DogrusalIvme, durustanYukari, kalibreEt, ornekHizi, YERCEKIMI, type Ornek } from '../src/sensor/kalibrasyon';
import { KayitTutucu } from '../src/sensor/kayit';
import type { V3 } from '../src/sensor/vektor';

/** Sabit tutulan telefonun örneklerini üretir (60 Hz, küçük gürültü). */
function sabitOrnekler(yukari: V3, adet = 120, isaret: 1 | -1 = 1, gurultu = 0.05, hz = 60): Ornek[] {
  let tohum = 7;
  const r = () => {
    tohum = (tohum * 16807) % 2147483647;
    return (tohum / 2147483647 - 0.5) * 2 * gurultu;
  };
  return Array.from({ length: adet }, (_, i) => ({
    t: (i * 1000) / hz,
    ivme: null,
    ivmeG: [isaret * yukari[0] * YERCEKIMI + r(), isaret * yukari[1] * YERCEKIMI + r(), isaret * yukari[2] * YERCEKIMI + r()] as V3,
    donus: [r(), r(), r()] as V3,
  }));
}

describe('duruştan yukarı yönü', () => {
  it('düz masada ekran yukarı: +z', () => {
    const y = durustanYukari({ beta: 0, gamma: 0 });
    expect(y[2]).toBeCloseTo(1);
  });
  it('dik tutulan telefon (portre): +y', () => {
    const y = durustanYukari({ beta: 90, gamma: 0 });
    expect(y[1]).toBeCloseTo(1);
    expect(Math.abs(y[2])).toBeLessThan(1e-9);
  });
  it('sağa yatık telefon: -x', () => {
    const y = durustanYukari({ beta: 0, gamma: 90 });
    expect(y[0]).toBeCloseTo(-1);
  });
});

describe('kalibrasyon', () => {
  const dik: V3 = [0, 1, 0];

  it('sabit telefonda yukarıyı, hızı ve işareti bulur (Android tipi)', () => {
    const s = kalibreEt(sabitOrnekler(dik), { beta: 90, gamma: 0 });
    expect(s.tamam).toBe(true);
    if (!s.tamam) return;
    expect(s.kal.yukari[1]).toBeCloseTo(1, 2);
    expect(s.kal.isaret).toBe(1);
    expect(s.kal.hz).toBe(60);
    expect(s.kal.dogrusalIvmeVar).toBe(false);
  });

  it('ters işaretli cihazı (eski iOS) tespit edip düzeltir', () => {
    const s = kalibreEt(sabitOrnekler(dik, 120, -1), { beta: 90, gamma: 0 });
    expect(s.tamam).toBe(true);
    if (!s.tamam) return;
    expect(s.kal.isaret).toBe(-1);
    expect(s.kal.yukari[1]).toBeCloseTo(1, 2);
  });

  it('duruş bilgisi yoksa işaret bilinmiyor (0) olarak işaretlenir', () => {
    const s = kalibreEt(sabitOrnekler(dik), null);
    expect(s.tamam && s.kal.isaret).toBe(0);
  });

  it('sallanan telefonu reddeder', () => {
    const s = kalibreEt(sabitOrnekler(dik, 120, 1, 3), { beta: 90, gamma: 0 });
    expect(s.tamam).toBe(false);
  });

  it('az veriyle kalibre etmez', () => {
    expect(kalibreEt(sabitOrnekler(dik, 5), null).tamam).toBe(false);
  });

  it('örnekleme hızını ölçer', () => {
    expect(Math.round(ornekHizi(sabitOrnekler(dik, 100, 1, 0, 100)))).toBe(100);
  });
});

describe('doğrusal ivme', () => {
  it('cihaz veriyorsa onu kullanır', () => {
    const d = new DogrusalIvme();
    expect(d.hesapla({ t: 0, ivme: [1, 2, 3], ivmeG: [1, 2, 13], donus: [0, 0, 0] })).toEqual([1, 2, 3]);
  });

  it('vermiyorsa yerçekimini süzüp ani hareketi gösterir', () => {
    const d = new DogrusalIvme();
    let son: V3 = [0, 0, 0];
    for (let i = 0; i < 120; i++) son = d.hesapla({ t: i * 16, ivme: null, ivmeG: [0, YERCEKIMI, 0], donus: [0, 0, 0] });
    expect(Math.abs(son[1])).toBeLessThan(0.05); // sabitken ~0
    const ani = d.hesapla({ t: 120 * 16, ivme: null, ivmeG: [0, YERCEKIMI, 15], donus: [0, 0, 0] });
    expect(ani[2]).toBeGreaterThan(10); // ileri itme görünür
  });
});

describe('kayıt tutucu', () => {
  const o = (t: number): Ornek => ({ t, ivme: null, ivmeG: [0, 9.81, 0], donus: [0, 0, 0] });

  it('basmadan önceki 400 ms kayda eklenir', () => {
    const k = new KayitTutucu(400);
    for (let t = 0; t <= 1000; t += 16) k.ekle(o(t));
    k.baslat('duz', 'sag');
    for (let t = 1016; t <= 1500; t += 16) k.ekle(o(t));
    const kayit = k.bitir()!;
    expect(kayit.etiket).toBe('duz');
    expect(kayit.ornekler[0]![0]).toBe(0);
    const sure = kayit.ornekler[kayit.ornekler.length - 1]![0] as number;
    expect(sure).toBeGreaterThanOrEqual(850);
    expect(sure).toBeLessThanOrEqual(920);
  });

  it('çok kısa kayıtları atar', () => {
    const k = new KayitTutucu(0);
    k.baslat('krose', 'sol');
    k.ekle(o(0));
    expect(k.bitir()).toBeNull();
    expect(k.kayitlar).toHaveLength(0);
  });

  it('basılı unutulan kayıt en fazla süre sonra kendiliğinden biter', () => {
    const k = new KayitTutucu(0, 1000);
    k.baslat('aparkat', 'sag');
    for (let t = 0; t <= 2000; t += 16) k.ekle(o(t));
    expect(k.kaydediyor).toBe(false);
    expect(k.kayitlar).toHaveLength(1);
  });

  it('sayıları ve dosya biçimini üretir', () => {
    const k = new KayitTutucu(0);
    for (const [e, el] of [
      ['duz', 'sag'],
      ['duz', 'sag'],
      ['krose', 'sol'],
    ] as const) {
      k.baslat(e, el);
      for (let t = 0; t < 400; t += 16) k.ekle(o(t));
      k.bitir();
    }
    expect(k.sayilar()).toEqual({ 'duz-sag': 2, 'krose-sol': 1 });
    k.sonuncuyuSil();
    const d = k.dosya('test', 60, null, new Date('2026-12-05T12:00:00Z'));
    expect(d.surum).toBe(1);
    expect(d.kayitlar).toHaveLength(2);
    expect(d.kayitlar[0]!.ornekler[0]).toHaveLength(10);
    expect(JSON.parse(JSON.stringify(d))).toEqual(d);
  });
});
