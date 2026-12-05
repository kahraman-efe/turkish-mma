// 7. aşama kuralları: stamina, raundlar ve karar, tam blok, kaçma, kombolar.
import { describe, expect, it } from 'vitest';
import {
  Dovus,
  KACIS_BEKLEME,
  KACIS_SURESI,
  MAKS_CAN,
  MAKS_STAMINA,
  STAMINA_YENILENME,
  TAM_BLOK_SERSEMLETME,
  YORGUNLUK_ESIGI,
  yorgunlukCarpani,
  type Olay,
} from '../src/oyun/dovus';
import { YUMRUKLAR, toplamSure } from '../src/oyun/yumruklar';
import { komboBul, KOMBO_ARALIGI } from '../src/oyun/kombolar';

function adimla(d: Dovus, ms: number, adim = 10) {
  for (let t = 0; t < ms; t += adim) d.ilerle(adim);
}
function olaylar(d: Dovus): Olay[] {
  const l: Olay[] = [];
  d.dinle((o) => l.push(o));
  return l;
}

describe('stamina', () => {
  it('yumruk stamina harcar, boşta yenilenir', () => {
    const d = new Dovus();
    d.yumrukAt(0, 'cross');
    expect(d.dovusculer[0].stamina).toBe(MAKS_STAMINA - YUMRUKLAR.cross.stamina);
    adimla(d, toplamSure('cross')); // yumruk sürerken yenilenme yok
    expect(d.dovusculer[0].stamina).toBe(MAKS_STAMINA - YUMRUKLAR.cross.stamina);
    adimla(d, 500);
    expect(d.dovusculer[0].stamina).toBeCloseTo(MAKS_STAMINA - YUMRUKLAR.cross.stamina + STAMINA_YENILENME * 0.5, 0);
  });

  it('gardda stamina yavaşça düşer', () => {
    const d = new Dovus();
    d.gardAyarla(1, true);
    adimla(d, 2000);
    expect(d.dovusculer[1].stamina).toBeLessThan(MAKS_STAMINA);
    expect(d.dovusculer[1].stamina).toBeGreaterThan(MAKS_STAMINA - 5);
  });

  it('yorgunken yumruklar zayıflar (staminasız yarı hasar)', () => {
    expect(yorgunlukCarpani(100)).toBe(1);
    expect(yorgunlukCarpani(YORGUNLUK_ESIGI)).toBe(1);
    expect(yorgunlukCarpani(0)).toBe(0.5);
    const d = new Dovus();
    d.dovusculer[0].stamina = 0;
    d.yumrukAt(0, 'cross');
    adimla(d, toplamSure('cross'));
    expect(MAKS_CAN - d.dovusculer[1].can).toBeCloseTo(YUMRUKLAR.cross.hasar * 0.5);
  });

  it('rastgele sürekli yumruk atan (spam) oyuncu yorulur', () => {
    const d = new Dovus();
    for (let i = 0; i < 20; i++) {
      d.yumrukAt(0, 'jab');
      adimla(d, toplamSure('jab') + 10);
    }
    expect(d.dovusculer[0].stamina).toBeLessThan(YORGUNLUK_ESIGI);
  });
});

describe('raundlar ve karar', () => {
  const kisa = { raundSuresi: 1000, dinlenme: 500, raundSayisi: 3 };

  it('raund biter, dinlenme gelir, sonraki raund başlar', () => {
    const d = new Dovus(['A', 'B'], kisa);
    const l = olaylar(d);
    d.dovusculer[0].stamina = 20;
    adimla(d, 1000);
    expect(d.raundFazi).toBe('dinlenme');
    expect(l).toContainEqual({ tip: 'raundBitti', raund: 1 });
    expect(d.dovusculer[0].stamina).toBe(MAKS_STAMINA); // dinlenmede stamina dolar
    expect(d.yumrukAt(0, 'jab')).toBe(false); // dinlenmede yumruk yok
    adimla(d, 500);
    expect(d.raund).toBe(2);
    expect(d.raundFazi).toBe('raund');
    expect(l).toContainEqual({ tip: 'raundBasladi', raund: 2 });
  });

  it('dinlenmede biraz can geri gelir', () => {
    const d = new Dovus(['A', 'B'], kisa);
    d.dovusculer[1].can = 50;
    adimla(d, 1000);
    expect(d.dovusculer[1].can).toBe(58);
  });

  it('3 raund sonunda nakavt yoksa çok hasar veren kararla kazanır', () => {
    const d = new Dovus(['A', 'B'], kisa);
    const l = olaylar(d);
    d.yumrukAt(1, 'cross');
    adimla(d, 1000 * 3 + 500 * 2 + 50);
    expect(d.bitti).toBe(true);
    expect(d.sonuc).toEqual({ kazanan: 1, sebep: 'karar' });
    expect(l.filter((o) => o.tip === 'macBitti')).toHaveLength(1);
  });

  it('eşit hasarda berabere', () => {
    const d = new Dovus(['A', 'B'], kisa);
    adimla(d, 1000 * 3 + 500 * 2 + 50);
    expect(d.sonuc).toEqual({ kazanan: null, sebep: 'berabere' });
  });

  it('nakavt maçı hemen bitirir ve macBitti yayar', () => {
    const d = new Dovus();
    const l = olaylar(d);
    d.dovusculer[1].can = 1;
    d.yumrukAt(0, 'jab');
    adimla(d, 200);
    expect(d.sonuc).toEqual({ kazanan: 0, sebep: 'nakavt' });
    expect(l.map((o) => o.tip)).toContain('nakavt');
    expect(l.map((o) => o.tip)).toContain('macBitti');
  });
});

describe('tam blok', () => {
  it('yumruk gelmeden hemen önce alınan gard hasarı sıfırlar ve saldırganı sersemletir', () => {
    const d = new Dovus();
    const l = olaylar(d);
    d.yumrukAt(0, 'cross');
    adimla(d, YUMRUKLAR.cross.hazirlik - 100);
    d.gardAyarla(1, true); // 100 ms önce
    adimla(d, 120);
    expect(d.dovusculer[1].can).toBe(MAKS_CAN);
    expect(d.dovusculer[0].sersem).toBeGreaterThan(TAM_BLOK_SERSEMLETME - 50);
    expect(l).toContainEqual({ tip: 'tamBlok', savunan: 1, tur: 'cross' });
    expect(d.dovusculer[1].istatistik.tamBlok).toBe(1);
  });

  it('erken alınan gard normal blok olur', () => {
    const d = new Dovus();
    d.gardAyarla(1, true);
    adimla(d, 600);
    d.yumrukAt(0, 'cross');
    adimla(d, toplamSure('cross'));
    expect(d.dovusculer[1].can).toBeLessThan(MAKS_CAN);
    expect(d.dovusculer[1].istatistik.tamBlok).toBe(0);
  });

  it('yumruktan sonra kendiliğinden geri gelen gard tam blok sayılmaz', () => {
    const d = new Dovus();
    d.gardAyarla(1, true);
    d.yumrukAt(1, 'jab'); // gard düşer, basılı tutulduğu için yumruk bitince geri gelir
    adimla(d, toplamSure('jab') + 10);
    d.yumrukAt(0, 'jab');
    adimla(d, toplamSure('jab'));
    expect(d.dovusculer[1].istatistik.tamBlok).toBe(0);
  });
});

describe('kaçma', () => {
  it('kaçış penceresinde gelen yumruk boşa gider', () => {
    const d = new Dovus();
    const l = olaylar(d);
    d.yumrukAt(0, 'cross');
    adimla(d, YUMRUKLAR.cross.hazirlik - 80);
    expect(d.kac(1, 'sol')).toBe(true);
    adimla(d, 200);
    expect(d.dovusculer[1].can).toBe(MAKS_CAN);
    expect(l).toContainEqual({ tip: 'kacti', kacan: 1, tur: 'cross' });
    expect(d.dovusculer[0].istatistik.kacilan).toBe(1);
  });

  it('kaçarken yumruk atılamaz; kaçış bitince bekleme süresi var', () => {
    const d = new Dovus();
    d.kac(0, 'sag');
    expect(d.yumrukAt(0, 'jab')).toBe(false);
    adimla(d, KACIS_SURESI + 10);
    expect(d.kac(0, 'sol')).toBe(false);
    adimla(d, KACIS_BEKLEME);
    expect(d.kac(0, 'sol')).toBe(true);
  });

  it('çok geç kaçış korumaz', () => {
    const d = new Dovus();
    d.yumrukAt(0, 'jab');
    adimla(d, YUMRUKLAR.jab.hazirlik - 20);
    d.kac(1, 'sol'); // pencere 50 ms'de açılır, yumruk 20 ms sonra iner
    adimla(d, 100);
    expect(d.dovusculer[1].can).toBeLessThan(MAKS_CAN);
  });
});

describe('kombolar', () => {
  it('kombo tanıma: dizi ve aralık', () => {
    expect(komboBul([{ tur: 'jab', zaman: 0 }, { tur: 'cross', zaman: 300 }])?.ad).toBe('1-2');
    expect(komboBul([{ tur: 'jab', zaman: 0 }, { tur: 'cross', zaman: KOMBO_ARALIGI + 1 }])).toBeNull();
    expect(
      komboBul([
        { tur: 'jab', zaman: 0 },
        { tur: 'cross', zaman: 300 },
        { tur: 'solKrose', zaman: 700 },
      ])?.ad,
    ).toBe('1-2-3');
    expect(komboBul([{ tur: 'cross', zaman: 0 }, { tur: 'jab', zaman: 300 }])).toBeNull();
  });

  it('1-2 kombosu son yumruğa %30 ek hasar verir ve olay yayar', () => {
    const d = new Dovus();
    const l = olaylar(d);
    d.dovusculer[1].sersem = 0;
    d.yumrukAt(0, 'jab');
    adimla(d, toplamSure('jab') + 10);
    const once = d.dovusculer[1].can;
    d.yumrukAt(0, 'cross');
    adimla(d, toplamSure('cross'));
    expect(once - d.dovusculer[1].can).toBeCloseTo(YUMRUKLAR.cross.hasar * 1.3);
    expect(l).toContainEqual({ tip: 'kombo', kose: 0, ad: '1-2' });
    expect(d.dovusculer[0].istatistik.kombo).toBe(1);
  });

  it('darbe yiyen oyuncunun kombo dizisi sıfırlanır', () => {
    const d = new Dovus();
    d.yumrukAt(0, 'jab');
    adimla(d, toplamSure('jab') + 10);
    d.yumrukAt(1, 'jab'); // Kırmızı darbe yer
    adimla(d, toplamSure('jab') + 10);
    d.yumrukAt(0, 'cross');
    expect(d.dovusculer[0].aksiyon?.kombo).toBeUndefined();
  });
});
