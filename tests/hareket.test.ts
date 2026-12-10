import { describe, expect, it } from 'vitest';
import { VARSAYILAN_AYAR, YumrukDedektoru, type Vurus } from '../src/hareket/dedektor';
import { IleriOgrenici, MIN_GUVEN, siniflandir, type Eksenler } from '../src/hareket/siniflandirici';
import { nokta } from '../src/sensor/vektor';
import type { Hareket } from '../src/oyun/kontrol';
import { Rastgele, TUTUSLAR, Uretici, type Tutus, type UretimAyari } from './yardimci/yapayHareket';
import { KayitTutucu, type Etiket } from '../src/sensor/kayit';
import { dosyayiDegerlendir } from '../src/hareket/kayitOynat';

const AYAR: UretimAyari = { hz: 60, dogrusalVer: true, isaret: 1, gurultu: 0.25 };

function vuruslar(u: Uretici, d: YumrukDedektoru): Vurus[] {
  const sonuc: Vurus[] = [];
  for (const o of u.ornekler) {
    const v = d.ekle(o);
    if (v) sonuc.push(v);
  }
  return sonuc;
}

/** Kalibre et, 3 düz yumrukla ileriyi öğren, eksenleri dön. */
function ogren(tut: Tutus, ayar: UretimAyari, r: Rastgele): { eksen: Eksenler; d: YumrukDedektoru; u: Uretici } {
  const u = new Uretici(tut, ayar, r);
  const d = new YumrukDedektoru({ yukari: tut.yukari, isaret: ayar.isaret });
  u.sakin(500);
  for (let i = 0; i < 3; i++) {
    u.vurus('duz', r.aralik(18, 30), r.aralik(180, 280));
    u.sakin(350);
  }
  const ogrenici = new IleriOgrenici(tut.yukari);
  let eksen: Eksenler | null = null;
  for (const v of vuruslar(u, d)) eksen = ogrenici.ekle(v) ?? eksen;
  if (!eksen) throw new Error('ileri öğrenilemedi');
  return { eksen, d, u: new Uretici(tut, ayar, r) };
}

describe('ileri ekseni öğrenme', () => {
  it.each(TUTUSLAR.map((t) => [t.ad, t] as const))('%s: 3 düz yumruktan ileri yön doğru bulunur', (_ad, tut) => {
    const { eksen } = ogren(tut, AYAR, new Rastgele(3));
    expect(nokta(eksen.ileri, tut.ileri)).toBeGreaterThan(0.95);
  });
});

describe('yumruk sınıflandırma (yapay hareketler)', () => {
  const durumlar: [string, UretimAyari][] = [
    ['60 Hz, cihaz doğrusal ivme veriyor', AYAR],
    ['60 Hz, doğrusal ivme hesaplanıyor', { ...AYAR, dogrusalVer: false }],
    ['100 Hz, ters işaret (eski iOS)', { ...AYAR, hz: 100, isaret: -1 }],
  ];

  it.each(durumlar)('%s: her tutuşta en az %%95 doğru, hiç kaçırma yok', (_ad, ayar) => {
    let dogru = 0;
    let toplam = 0;
    const hatalar: string[] = [];
    for (const tut of TUTUSLAR) {
      const r = new Rastgele(99);
      const { eksen, d, u } = ogren(tut, ayar, r);
      const sira: Hareket[] = [];
      for (let i = 0; i < 8; i++) sira.push('duz', 'krose', 'aparkat');
      // karışık sıra
      for (let i = sira.length - 1; i > 0; i--) {
        const j = Math.floor(r.sayi() * (i + 1));
        [sira[i], sira[j]] = [sira[j]!, sira[i]!];
      }
      u.sakin(400);
      for (const tur of sira) {
        u.vurus(tur, r.aralik(16, 34), r.aralik(180, 320), r.sayi() < 0.8 ? 1 : -1);
        u.sakin(r.aralik(250, 450));
      }
      const bulunan = vuruslar(u, d);
      expect(bulunan.length, `${tut.ad}: algılanan sayısı`).toBe(sira.length);
      bulunan.forEach((v, i) => {
        const s = siniflandir(v, eksen);
        toplam++;
        if (s.hareket === sira[i] && s.guven >= MIN_GUVEN) dogru++;
        else hatalar.push(`${tut.ad}: ${sira[i]} → ${s.hareket} (güven ${s.guven}) ${JSON.stringify(s.ozellik)}`);
      });
    }
    expect(dogru / toplam, hatalar.slice(0, 5).join('\n')).toBeGreaterThanOrEqual(0.95);
  });

  it('güç zirveyle artar ve 0.3–1 arasındadır', () => {
    const tut = TUTUSLAR[0]!;
    const r = new Rastgele(5);
    const { d, u } = ogren(tut, AYAR, r);
    u.sakin(400);
    u.vurus('duz', 14, 220);
    u.sakin(400);
    u.vurus('duz', 40, 220);
    u.sakin(400);
    const [zayif, guclu] = vuruslar(u, d);
    expect(zayif!.guc).toBeGreaterThanOrEqual(0.3);
    expect(guclu!.guc).toBeGreaterThan(zayif!.guc);
    expect(guclu!.guc).toBeLessThanOrEqual(1);
  });
});

describe('yanlış pozitifler', () => {
  const kur = () => {
    const tut = TUTUSLAR[0]!;
    const u = new Uretici(tut, AYAR, new Rastgele(8));
    const d = new YumrukDedektoru({ yukari: tut.yukari, isaret: 1 });
    u.sakin(500);
    return { u, d };
  };

  it('yürümek yumruk sayılmaz', () => {
    const { u, d } = kur();
    u.yurume(5000);
    expect(vuruslar(u, d)).toHaveLength(0);
  });

  it('telefonu hızlıca sallamak (2 sn) en fazla ilk itmeyi sayar, yumruk yağdırmaz (erken:false ile 0)', () => {
    const { u, d } = kur();
    u.sallama(2000);
    u.sakin(500);
    expect(vuruslar(u, d).length).toBeLessThanOrEqual(1);

    const tut = TUTUSLAR[0]!;
    const dTam = new YumrukDedektoru({ yukari: tut.yukari, isaret: 1 }, { ...VARSAYILAN_AYAR, erken: false });
    expect(vuruslar(u, dTam)).toHaveLength(0);
  });

  it('erken bildirim geri çekmeyi beklemez (~250 ms altında bildirir) ve aynı yumruğu iki kez saymaz', () => {
    const { u, d } = kur();
    const basT = u.t;
    u.vurus('krose', 26, 260); // toplam hareket ~550 ms sürer
    u.sakin(400);
    let bildirimT: number | null = null;
    let sayac = 0;
    for (const o of u.ornekler) {
      const v = d.ekle(o);
      if (v) {
        sayac++;
        if (bildirimT === null) bildirimT = o.t - basT;
      }
    }
    expect(sayac).toBe(1);
    expect(bildirimT!).toBeLessThan(260);
  });

  it('telefonu cebe koymak yumruk sayılmaz', () => {
    const { u, d } = kur();
    u.cebeKoy(1500);
    for (let i = 0; i < 30; i++) u.ornek([0, 0, 0], [0, 0, 0], [0, 0, 1]); // cepte yan yatmış
    expect(vuruslar(u, d)).toHaveLength(0);
  });

  it('hafif kıpırdama (zirve eşiğin altında) yumruk sayılmaz', () => {
    const { u, d } = kur();
    for (let i = 0; i < 5; i++) {
      u.vurus('duz', 8, 250);
      u.sakin(300);
    }
    expect(vuruslar(u, d)).toHaveLength(0);
  });

  it('gard açısından çok sapmış telefonla atılan hareket sayılmaz', () => {
    const tut = TUTUSLAR[0]!;
    const yatik: Tutus = { ...tut, yukari: [0, 0, 1] }; // telefon 90° yatmış
    const u = new Uretici(yatik, AYAR, new Rastgele(2));
    const d = new YumrukDedektoru({ yukari: tut.yukari, isaret: 1 });
    u.sakin(500);
    u.vurus('duz', 30, 220);
    u.sakin(400);
    expect(vuruslar(u, d)).toHaveLength(0);
  });

  it('hızlı ardışık yumruklar (jab-cross, 250 ms arayla) ikisi de sayılır, biri iki kez sayılmaz', () => {
    const { u, d } = kur();
    u.vurus('duz', 25, 200);
    u.sakin(150);
    u.vurus('duz', 28, 220);
    u.sakin(400);
    expect(vuruslar(u, d)).toHaveLength(2);
  });
});

describe('kayıt dosyası değerlendirme (sensör lab biçimi)', () => {
  it('lab ile kaydedilmiş gibi bir dosyayı doğru değerlendirir', () => {
    const tut = TUTUSLAR[3]!;
    const r = new Rastgele(21);
    const u = new Uretici(tut, { ...AYAR, dogrusalVer: false }, r);
    const k = new KayitTutucu(400);
    const etiketler: Etiket[] = [];
    for (let i = 0; i < 6; i++) etiketler.push('duz', 'krose', 'aparkat');
    etiketler.push('gurultu', 'gurultu');
    u.sakin(600);
    for (const e of etiketler) {
      // Kullanıcı KAYDET'e basar, hareketi yapar, bırakır.
      const bas = u.ornekler.length;
      u.sakin(300);
      for (const o of u.ornekler.slice(bas)) k.ekle(o);
      k.baslat(e, 'sag');
      const ara = u.ornekler.length;
      if (e === 'gurultu') u.yurume(900);
      else u.vurus(e, r.aralik(18, 32), r.aralik(190, 300));
      u.sakin(250);
      for (const o of u.ornekler.slice(ara)) k.ekle(o);
      k.bitir();
    }
    const dosya = k.dosya('test', 60, { yukari: tut.yukari, isaret: 1, hz: 60, sallanti: 0.1, dogrusalIvmeVar: false });
    const rapor = dosyayiDegerlendir(JSON.parse(JSON.stringify(dosya)));
    expect(rapor.eksenOgrenildi).toBe(true);
    expect(rapor.yumrukSayisi).toBe(18);
    expect(rapor.dogruluk).toBeGreaterThanOrEqual(0.9);
    expect(rapor.gurultuYanlis).toBe(0);
  });
});

describe('yumruk takibi (kumanda akışı)', () => {
  it('önce 3 düz yumrukla öğrenir, sonra yumrukları türüyle bildirir', async () => {
    const { YumrukTakip } = await import('../src/hareket/yumrukTakip');
    const tut = TUTUSLAR[1]!;
    const r = new Rastgele(4);
    const u = new Uretici(tut, AYAR, r);
    const takip = new YumrukTakip({ yukari: tut.yukari, isaret: 1, hz: 60, sallanti: 0.1, dogrusalIvmeVar: true });
    u.sakin(500);
    for (let i = 0; i < 3; i++) {
      u.vurus('duz', 25, 230);
      u.sakin(350);
    }
    for (const tur of ['krose', 'aparkat', 'duz'] as const) {
      u.vurus(tur, 26, 260);
      u.sakin(350);
    }
    const olaylar = u.ornekler.map((o) => takip.ekle(o)).filter((x) => x !== null);
    expect(olaylar.map((o) => o!.tip)).toEqual(['ogrenme', 'ogrenme', 'ogrenildi', 'yumruk', 'yumruk', 'yumruk']);
    expect(olaylar.slice(3).map((o) => (o!.tip === 'yumruk' ? o!.hareket : '?'))).toEqual(['krose', 'aparkat', 'duz']);
  });
});

describe('yana yatırarak kaçış', () => {
  async function kur(tutIdx = 0) {
    const { YumrukTakip } = await import('../src/hareket/yumrukTakip');
    const tut = TUTUSLAR[tutIdx]!;
    const r = new Rastgele(6);
    const u = new Uretici(tut, AYAR, r);
    const takip = new YumrukTakip({ yukari: tut.yukari, isaret: 1, hz: 60, sallanti: 0.1, dogrusalIvmeVar: true });
    u.sakin(500);
    for (let i = 0; i < 3; i++) {
      u.vurus('duz', 25, 230);
      u.sakin(350);
    }
    u.sakin(300);
    return { u, takip };
  }
  const calistir = (u: Uretici, takip: { ekle: (o: Uretici['ornekler'][number]) => unknown }) =>
    u.ornekler.map((o) => takip.ekle(o)).filter((x): x is { tip: string; yon?: string } => x !== null).filter((x) => x.tip === 'kacis');

  it.each([0, 2, 3])('tutuş %i: sola ve sağa yatırma doğru yönde kaçış verir, her yatırma bir kez', async (i) => {
    const { u, takip } = await kur(i);
    u.egil('sol', 40, 300);
    u.sakin(300);
    u.egil('sag', 40, 300);
    u.sakin(300);
    const k = calistir(u, takip);
    expect(k.map((x) => x.yon)).toEqual(['sol', 'sag']);
  });

  it('hafif yatırma (15°) kaçış sayılmaz', async () => {
    const { u, takip } = await kur();
    u.egil('sol', 15, 400);
    u.sakin(300);
    expect(calistir(u, takip)).toHaveLength(0);
  });

  it('yumruklar kaçış sayılmaz', async () => {
    const { u, takip } = await kur();
    for (const t of ['duz', 'krose', 'aparkat', 'duz'] as const) {
      u.vurus(t, 28, 260);
      u.sakin(350);
    }
    expect(calistir(u, takip)).toHaveLength(0);
  });
});

describe('durum yazısı (neden saymadı?)', () => {
  it('zayıf hareketi ve hazır durumunu anlatır', async () => {
    const { durumYazisi } = await import('../src/hareket/durumYazisi');
    const tut = TUTUSLAR[0]!;
    const u = new Uretici(tut, AYAR, new Rastgele(3));
    const d = new YumrukDedektoru({ yukari: tut.yukari, isaret: 1 });
    u.sakin(400);
    for (const o of u.ornekler) d.ekle(o);
    expect(durumYazisi(d, u.t).metin).toBe('Hazır, vur!');
    const bas = u.ornekler.length;
    u.vurus('duz', 7, 250);
    u.sakin(200);
    for (const o of u.ornekler.slice(bas)) d.ekle(o);
    const y = durumYazisi(d, u.t);
    expect(y.tur).toBe('hata');
    expect(y.metin).toMatch(/çok yavaştı/);
  });
});
