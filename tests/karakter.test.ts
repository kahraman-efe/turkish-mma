import { describe, expect, it } from 'vitest';
import { Dovus, STAMINA_YENILENME } from '../src/oyun/dovus';
import { KARAKTERLER, KARAKTER_SIRASI, karakterMi, puanlar } from '../src/oyun/karakterler';
import { YUMRUKLAR, toplamSure } from '../src/oyun/yumruklar';

function adimla(d: Dovus, ms: number, adim = 10) {
  for (let t = 0; t < ms; t += adim) d.ilerle(adim);
}

describe('karakter listesi', () => {
  it('6 karakter, hepsinin adı ve tipi var, kimlikler doğrulanır', () => {
    expect(KARAKTER_SIRASI).toHaveLength(6);
    for (const id of KARAKTER_SIRASI) {
      const k = KARAKTERLER[id];
      expect(k.id).toBe(id);
      expect(k.ad.length).toBeGreaterThan(2);
      expect(karakterMi(id)).toBe(true);
    }
    expect(karakterMi('mcgregor')).toBe(false);
  });

  it('puanlar 1–5 arasında; ağır siklet en güçlü, çevik en hızlı', () => {
    for (const id of KARAKTER_SIRASI) {
      for (const v of Object.values(puanlar(KARAKTERLER[id]))) {
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(5);
      }
    }
    expect(puanlar(KARAKTERLER.agir).guc).toBe(5);
    expect(puanlar(KARAKTERLER.cevik).hiz).toBe(5);
  });

  it('hiçbir karakter her alanda en iyi değil (denge)', () => {
    for (const id of KARAKTER_SIRASI) {
      const p = puanlar(KARAKTERLER[id]);
      const toplam = p.guc + p.hiz + p.dayaniklilik + p.nefes;
      expect(toplam, id).toBeLessThanOrEqual(14);
      expect(toplam, id).toBeGreaterThanOrEqual(9);
    }
  });
});

describe('karakterlerin dövüşe etkisi', () => {
  it('can ve stamina karakterden gelir', () => {
    const d = new Dovus(['A', 'B'], {}, ['agir', 'cevik']);
    expect(d.dovusculer[0].can).toBe(KARAKTERLER.agir.maksCan);
    expect(d.dovusculer[1].stamina).toBe(KARAKTERLER.cevik.maksStamina);
  });

  it('güç hasarı ölçekler', () => {
    const d = new Dovus(['A', 'B'], {}, ['agir', 'dengeli']);
    d.yumrukAt(0, 'cross');
    adimla(d, 1000);
    expect(KARAKTERLER.dengeli.maksCan - d.dovusculer[1].can).toBeCloseTo(YUMRUKLAR.cross.hasar * KARAKTERLER.agir.guc);
  });

  it('hızlı karakterin yumruğu daha erken iner', () => {
    const hizli = new Dovus(['A', 'B'], {}, ['cevik', 'dengeli']);
    const yavas = new Dovus(['A', 'B'], {}, ['agir', 'dengeli']);
    hizli.yumrukAt(0, 'cross');
    yavas.yumrukAt(0, 'cross');
    const an = YUMRUKLAR.cross.hazirlik / KARAKTERLER.cevik.hiz + 15; // çevik vurdu, ağır henüz değil
    adimla(hizli, an);
    adimla(yavas, an);
    expect(hizli.dovusculer[1].can).toBeLessThan(100);
    expect(yavas.dovusculer[1].can).toBe(100);
    adimla(yavas, toplamSure('cross'));
    expect(yavas.dovusculer[1].can).toBeLessThan(100);
  });

  it('demir çene daha kısa sersemler', () => {
    const d = new Dovus(['A', 'B'], {}, ['dengeli', 'demirCene']);
    d.yumrukAt(0, 'jab');
    adimla(d, YUMRUKLAR.jab.hazirlik + 5);
    expect(d.dovusculer[1].sersem).toBeLessThan(YUMRUKLAR.jab.sersemletme * 0.7);
  });

  it('baskıcı boksörün kombosu daha çok ek hasar verir', () => {
    const kombo = (id: 'baskici' | 'dengeli') => {
      const d = new Dovus(['A', 'B'], {}, [id, 'dengeli']);
      d.yumrukAt(0, 'jab');
      adimla(d, 400);
      const once = d.dovusculer[1].can;
      d.yumrukAt(0, 'cross');
      adimla(d, 600);
      return (once - d.dovusculer[1].can) / (YUMRUKLAR.cross.hasar * KARAKTERLER[id].guc);
    };
    expect(kombo('dengeli')).toBeCloseTo(1.3, 1);
    expect(kombo('baskici')).toBeCloseTo(1 + 0.3 * 1.6, 1);
  });

  it('stamina yenilenmesi karaktere göre değişir', () => {
    const d = new Dovus(['A', 'B'], {}, ['baskici', 'agir']);
    d.dovusculer[0].stamina = 0;
    d.dovusculer[1].stamina = 0;
    adimla(d, 1000);
    expect(d.dovusculer[0].stamina).toBeCloseTo(STAMINA_YENILENME * KARAKTERLER.baskici.staminaYenilenme, 0);
    expect(d.dovusculer[1].stamina).toBeCloseTo(STAMINA_YENILENME * KARAKTERLER.agir.staminaYenilenme, 0);
  });
});
