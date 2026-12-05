import { describe, expect, it } from 'vitest';
import { Dovus, GARD_HASAR_ORANI, KACIS_SURESI, KACIS_STAMINA, STAMINA_YENILENME, type Olay } from '../src/oyun/dovus';
import { KARAKTERLER, KARAKTER_SIRASI, karakterMi, puanlar, rastgeleKarakter, type KarakterId } from '../src/oyun/karakterler';
import { YUMRUKLAR, toplamSure } from '../src/oyun/yumruklar';

function adimla(d: Dovus, ms: number, adim = 10) {
  for (let t = 0; t < ms; t += adim) d.ilerle(adim);
}
const olaylar = (d: Dovus) => {
  const l: Olay[] = [];
  d.dinle((o) => l.push(o));
  return l;
};
/** Kırmızı = a, Mavi = b; Mavi'nin hasarını ölçmek için yardımcı. */
const mac = (a: KarakterId, b: KarakterId = 'demirCene') => new Dovus(['A', 'B'], {}, [a, b]);

describe('karakter listesi', () => {
  it('8 karakter; hepsinin adı, tipi ve farklı bir özel yeteneği var', () => {
    expect(KARAKTER_SIRASI).toHaveLength(8);
    const yetenekler = new Set(KARAKTER_SIRASI.map((id) => KARAKTERLER[id].ozel));
    expect(yetenekler.size).toBe(8);
    for (const id of KARAKTER_SIRASI) {
      const k = KARAKTERLER[id];
      expect(k.id).toBe(id);
      expect(k.ad.length).toBeGreaterThan(3);
      expect(k.ozelAd.length).toBeGreaterThan(2);
      expect(karakterMi(id)).toBe(true);
    }
    expect(karakterMi('mcgregor')).toBe(false);
    expect(karakterMi(rastgeleKarakter())).toBe(true);
  });

  it('puanlar 1–5; hiçbir karakter her alanda en iyi değil', () => {
    for (const id of KARAKTER_SIRASI) {
      const p = puanlar(KARAKTERLER[id]);
      for (const v of Object.values(p)) expect(v).toBeGreaterThanOrEqual(1);
      const toplam = p.guc + p.hiz + p.dayaniklilik + p.nefes;
      expect(toplam, id).toBeLessThanOrEqual(14);
      expect(toplam, id).toBeGreaterThanOrEqual(8);
    }
    expect(puanlar(KARAKTERLER.dev).guc).toBe(5);
    expect(puanlar(KARAKTERLER.golge).hiz).toBe(5);
  });
});

describe('temel özellikler', () => {
  it('can ve stamina karakterden gelir', () => {
    const d = mac('dev', 'golge');
    expect(d.dovusculer[0].can).toBe(KARAKTERLER.dev.maksCan);
    expect(d.dovusculer[1].stamina).toBe(KARAKTERLER.golge.maksStamina);
  });

  it('güç hasarı ölçekler', () => {
    const d = mac('sokak');
    d.yumrukAt(0, 'cross');
    adimla(d, 1000);
    expect(KARAKTERLER.demirCene.maksCan - d.dovusculer[1].can).toBeCloseTo(YUMRUKLAR.cross.hasar * KARAKTERLER.sokak.guc);
  });

  it('hızlı karakterin yumruğu daha erken iner', () => {
    const hizli = mac('golge');
    const yavas = mac('dev');
    hizli.yumrukAt(0, 'cross');
    yavas.yumrukAt(0, 'cross');
    const an = YUMRUKLAR.cross.hazirlik / KARAKTERLER.golge.hiz + 15;
    adimla(hizli, an);
    adimla(yavas, an);
    expect(hizli.dovusculer[1].can).toBeLessThan(KARAKTERLER.demirCene.maksCan);
    expect(yavas.dovusculer[1].can).toBe(KARAKTERLER.demirCene.maksCan);
    adimla(yavas, toplamSure('cross'));
    expect(yavas.dovusculer[1].can).toBeLessThan(KARAKTERLER.demirCene.maksCan);
  });

  it('stamina yenilenmesi karaktere göre değişir', () => {
    const d = mac('kasirga', 'dev');
    d.dovusculer[0].stamina = 0;
    d.dovusculer[1].stamina = 0;
    adimla(d, 1000);
    expect(d.dovusculer[0].stamina).toBeCloseTo(STAMINA_YENILENME * KARAKTERLER.kasirga.staminaYenilenme, 0);
    expect(d.dovusculer[1].stamina).toBeCloseTo(STAMINA_YENILENME * KARAKTERLER.dev.staminaYenilenme, 0);
  });
});

describe('özel yetenekler', () => {
  it('Demir gard (Pehlivan): gardda yarı hasar, tam blok penceresi 300 ms', () => {
    const d = new Dovus(['A', 'B'], {}, ['solak', 'pehlivan']);
    d.gardAyarla(1, true);
    adimla(d, 600);
    d.yumrukAt(0, 'cross');
    adimla(d, 600);
    const beklenen = YUMRUKLAR.cross.hasar * KARAKTERLER.solak.guc * GARD_HASAR_ORANI * 0.5;
    expect(KARAKTERLER.pehlivan.maksCan - d.dovusculer[1].can).toBeCloseTo(beklenen, 1);
    // 260 ms önce alınan gard: normalde geç, Pehlivan için tam blok
    const t = new Dovus(['A', 'B'], {}, ['solak', 'pehlivan']);
    t.yumrukAt(0, 'cross');
    t.gardAyarla(1, true);
    adimla(t, 400);
    expect(t.dovusculer[1].istatistik.tamBlok).toBe(1);
  });

  it('Seri katil (Kasırga): kombo ek hasarı ×1.7', () => {
    const d = mac('kasirga');
    d.yumrukAt(0, 'jab');
    adimla(d, 400);
    const once = d.dovusculer[1].can;
    d.yumrukAt(0, 'cross');
    adimla(d, 600);
    const oran = (once - d.dovusculer[1].can) / (YUMRUKLAR.cross.hasar * KARAKTERLER.kasirga.guc);
    expect(oran).toBeCloseTo(1 + 0.3 * 1.7, 1);
  });

  it('Kontra (Sessiz Sinan): rakip yumruk hazırlarken vurursa +%50 ve KONTRA! olayı', () => {
    const d = new Dovus(['A', 'B'], {}, ['solak', 'dev']);
    const l = olaylar(d);
    d.yumrukAt(1, 'sagAparkat'); // yavaş
    adimla(d, 20);
    d.yumrukAt(0, 'jab');
    adimla(d, 120);
    const hasar = KARAKTERLER.dev.maksCan - d.dovusculer[1].can;
    expect(hasar).toBeCloseTo(YUMRUKLAR.jab.hasar * KARAKTERLER.solak.guc * 1.5, 1);
    expect(l).toContainEqual({ tip: 'ozel', kose: 0, metin: 'KONTRA!' });
  });

  it('Dirsek kroşe (Fırtına Figen): kroşe +%25, düz normal', () => {
    const krose = mac('muayThai');
    krose.yumrukAt(0, 'sagKrose');
    adimla(krose, 800);
    expect(KARAKTERLER.demirCene.maksCan - krose.dovusculer[1].can).toBeCloseTo(
      YUMRUKLAR.sagKrose.hasar * KARAKTERLER.muayThai.guc * 1.25,
      1,
    );
    const duz = mac('muayThai');
    duz.yumrukAt(0, 'cross');
    adimla(duz, 800);
    expect(KARAKTERLER.demirCene.maksCan - duz.dovusculer[1].can).toBeCloseTo(YUMRUKLAR.cross.hasar * KARAKTERLER.muayThai.guc, 1);
  });

  it('Öfke (Sokak Kurdu): canı %30 altındayken +%35, ÖFKE! bir kez bildirilir', () => {
    const d = mac('sokak');
    const l = olaylar(d);
    d.dovusculer[0].can = 20;
    for (let i = 0; i < 2; i++) {
      d.yumrukAt(0, 'jab');
      adimla(d, 400);
    }
    const hasar = KARAKTERLER.demirCene.maksCan - d.dovusculer[1].can;
    expect(hasar).toBeCloseTo(2 * YUMRUKLAR.jab.hasar * KARAKTERLER.sokak.guc * 1.35, 0); // her vuruş 0.1'e yuvarlanır
    expect(l.filter((o) => o.tip === 'ozel')).toHaveLength(1);
  });

  it('Balyoz (Deli Dumrul): aparkat +%30', () => {
    const d = mac('dev');
    d.yumrukAt(0, 'sagAparkat');
    adimla(d, 900);
    expect(KARAKTERLER.demirCene.maksCan - d.dovusculer[1].can).toBeCloseTo(YUMRUKLAR.sagAparkat.hasar * KARAKTERLER.dev.guc * 1.3, 1);
  });

  it('Hayalet (Gölge Gizem): kaçış beklemesi yok, yarı stamina', () => {
    const d = mac('golge');
    d.kac(0, 'sol');
    expect(d.dovusculer[0].stamina).toBe(KARAKTERLER.golge.maksStamina - KACIS_STAMINA / 2);
    adimla(d, KACIS_SURESI + 10);
    expect(d.kac(0, 'sag')).toBe(true);
  });

  it('Demir çene (Deniz): sersemleme ×0.6', () => {
    const d = new Dovus(['A', 'B'], {}, ['solak', 'demirCene']);
    d.yumrukAt(0, 'jab');
    adimla(d, YUMRUKLAR.jab.hazirlik / KARAKTERLER.solak.hiz + 5);
    expect(d.dovusculer[1].sersem).toBeLessThanOrEqual(YUMRUKLAR.jab.sersemletme * 0.6);
    expect(d.dovusculer[1].sersem).toBeGreaterThan(0);
  });
});
