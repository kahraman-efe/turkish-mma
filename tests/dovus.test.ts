import { describe, expect, it } from 'vitest';
import { Dovus, DOVUS_MESAFESI, GARD_HASAR_ORANI, MAKS_CAN, yumrukFazi, type Olay } from '../src/oyun/dovus';
import { YUMRUKLAR, YUMRUK_TURLERI, toplamSure } from '../src/oyun/yumruklar';
import { Cpu } from '../src/oyun/cpu';

function adimla(d: Dovus, ms: number, adim = 10) {
  for (let t = 0; t < ms; t += adim) d.ilerle(adim);
}

describe('yumruk zamanlaması', () => {
  it.each(YUMRUK_TURLERI)('%s dövüş mesafesinden rakibe ulaşır', (tur) => {
    expect(YUMRUKLAR[tur].menzil).toBeGreaterThanOrEqual(DOVUS_MESAFESI);
    const d = new Dovus();
    d.yumrukAt(0, tur);
    adimla(d, toplamSure(tur));
    expect(d.dovusculer[1].can).toBe(MAKS_CAN - YUMRUKLAR[tur].hasar);
  });

  it('jab hazırlık bitmeden vurmaz, bitince vurur', () => {
    const d = new Dovus();
    d.yumrukAt(0, 'jab');
    adimla(d, YUMRUKLAR.jab.hazirlik - 10);
    expect(d.dovusculer[1].can).toBe(MAKS_CAN);
    adimla(d, 20);
    expect(d.dovusculer[1].can).toBe(MAKS_CAN - YUMRUKLAR.jab.hasar);
  });

  it('bir yumruk sadece bir kez hasar verir', () => {
    const d = new Dovus();
    d.yumrukAt(0, 'cross');
    adimla(d, toplamSure('cross') + 100);
    expect(d.dovusculer[1].can).toBe(MAKS_CAN - YUMRUKLAR.cross.hasar);
  });

  it('yumruk bitmeden yenisi atılamaz, bitince atılabilir', () => {
    const d = new Dovus();
    expect(d.yumrukAt(0, 'jab')).toBe(true);
    adimla(d, 50);
    expect(d.yumrukAt(0, 'cross')).toBe(false);
    adimla(d, toplamSure('jab'));
    expect(d.yumrukAt(0, 'cross')).toBe(true);
  });

  it('faz hesabı sınırlarda doğru', () => {
    const y = YUMRUKLAR.jab;
    const a = (t: number) => ({ tur: 'jab' as const, t, sonuclandi: false, carpan: 1 });
    expect(yumrukFazi(a(0)).faz).toBe('hazirlik');
    expect(yumrukFazi(a(y.hazirlik)).faz).toBe('vurma');
    expect(yumrukFazi(a(y.hazirlik + y.vurma)).faz).toBe('toparlanma');
    expect(yumrukFazi(a(99999)).u).toBe(1);
  });
});

describe('güç', () => {
  it('telefondan gelen güç hasarı 0.6–1.2 kat ölçekler, klavye tam hasar verir', () => {
    const hasar = (guc?: number) => {
      const d = new Dovus();
      d.yumrukAt(0, 'cross', guc);
      adimla(d, toplamSure('cross'));
      return MAKS_CAN - d.dovusculer[1].can;
    };
    expect(hasar()).toBe(YUMRUKLAR.cross.hasar);
    expect(hasar(0)).toBeCloseTo(YUMRUKLAR.cross.hasar * 0.6);
    expect(hasar(1)).toBeCloseTo(YUMRUKLAR.cross.hasar * 1.2);
    expect(hasar(5)).toBeCloseTo(YUMRUKLAR.cross.hasar * 1.2); // sınırlanır
  });
});

describe('gard ve sersemleme', () => {
  it('gard hasarı azaltır ve blok olayı yayar', () => {
    const d = new Dovus();
    const olaylar: Olay[] = [];
    d.dinle((o) => olaylar.push(o));
    d.gardAyarla(1, true);
    adimla(d, 500); // tam blok penceresi geçsin
    d.yumrukAt(0, 'sagKrose');
    adimla(d, toplamSure('sagKrose'));
    expect(d.dovusculer[1].can).toBeCloseTo(MAKS_CAN - YUMRUKLAR.sagKrose.hasar * GARD_HASAR_ORANI);
    expect(olaylar.some((o) => o.tip === 'blok')).toBe(true);
    expect(d.dovusculer[1].sersem).toBe(0);
  });

  it('yumruk atarken gard düşer, tuş basılıysa yumruktan sonra geri gelir', () => {
    const d = new Dovus();
    d.gardAyarla(0, true);
    expect(d.dovusculer[0].gard).toBe(true);
    d.yumrukAt(0, 'jab');
    expect(d.dovusculer[0].gard).toBe(false);
    adimla(d, toplamSure('jab') + 20);
    expect(d.dovusculer[0].gard).toBe(true);
  });

  it('darbe alan dövüşçü sersemken yumruk atamaz', () => {
    const d = new Dovus();
    d.yumrukAt(0, 'jab');
    adimla(d, YUMRUKLAR.jab.hazirlik + 10);
    expect(d.dovusculer[1].sersem).toBeGreaterThan(0);
    expect(d.yumrukAt(1, 'jab')).toBe(false);
    adimla(d, YUMRUKLAR.jab.sersemletme);
    expect(d.yumrukAt(1, 'jab')).toBe(true);
  });

  it('hazırlıktaki yumruk darbe yiyince iptal olur (kontra)', () => {
    const d = new Dovus();
    d.yumrukAt(1, 'sagAparkat'); // yavaş
    d.yumrukAt(0, 'jab'); // hızlı
    adimla(d, YUMRUKLAR.jab.hazirlik + 10);
    expect(d.dovusculer[1].aksiyon).toBeNull();
    adimla(d, 500);
    expect(d.dovusculer[0].can).toBe(MAKS_CAN);
  });
});

describe('nakavt', () => {
  it('can sıfırlanınca maç biter ve kazanan belirlenir', () => {
    const d = new Dovus();
    let nakavt: Olay | null = null;
    d.dinle((o) => {
      if (o.tip === 'nakavt') nakavt = o;
    });
    let guvenlik = 0;
    while (!d.bitti && guvenlik++ < 100) {
      d.yumrukAt(0, 'sagAparkat');
      adimla(d, toplamSure('sagAparkat') + 10);
    }
    expect(d.bitti).toBe(true);
    expect(d.kazanan).toBe(0);
    expect(d.dovusculer[1].can).toBe(0);
    expect(nakavt).toEqual({ tip: 'nakavt', kazanan: 0 });
    expect(d.yumrukAt(0, 'jab')).toBe(false);
  });

  it('istatistikler tutulur', () => {
    const d = new Dovus();
    d.yumrukAt(0, 'jab');
    adimla(d, toplamSure('jab') + 10);
    d.gardAyarla(1, true);
    adimla(d, 500);
    d.yumrukAt(0, 'jab');
    adimla(d, toplamSure('jab') + 10);
    expect(d.dovusculer[0].istatistik).toMatchObject({ atilan: 2, isabet: 1, bloklanan: 1, hasar: YUMRUKLAR.jab.hasar * (1 + GARD_HASAR_ORANI) });
  });
});

describe('bilgisayar rakibi', () => {
  it('bir dakikada yumruk atar ve kurallara uyar', () => {
    const d = new Dovus();
    let tohum = 42;
    const rastgele = () => {
      tohum = (tohum * 1103515245 + 12345) % 2 ** 31;
      return tohum / 2 ** 31;
    };
    const cpu = new Cpu(d, 1, rastgele);
    for (let t = 0; t < 60000 && !d.bitti; t += 16) {
      cpu.ilerle(16);
      d.ilerle(16);
    }
    expect(d.dovusculer[1].istatistik.atilan).toBeGreaterThanOrEqual(5);
    expect(d.dovusculer[0].can).toBeLessThan(MAKS_CAN);
  });
});
