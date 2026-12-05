// Sensör lab kayıt dosyalarını yumruk algılamadan geçirir (testlerde ve geliştirmede kullanılır).
import type { Kayit, KayitDosyasi } from '../sensor/kayit';
import type { Ornek } from '../sensor/kalibrasyon';
import type { V3 } from '../sensor/vektor';
import type { Hareket } from '../oyun/kontrol';
import { YumrukDedektoru, type Vurus } from './dedektor';
import { IleriOgrenici, MIN_GUVEN, siniflandir, type Eksenler } from './siniflandirici';

export function kayittanOrnekler(k: Kayit): Ornek[] {
  return k.ornekler.map((s) => ({
    t: (s[0] as number) + k.baslangic,
    ivme: s[1] === null ? null : [s[1] as number, s[2] as number, s[3] as number],
    ivmeG: [s[4] as number, s[5] as number, s[6] as number],
    donus: [s[7] as number, s[8] as number, s[9] as number],
  }));
}

/** Bir kaydın içindeki en güçlü vuruş (yoksa null). Kaydın başına kısa bir sakin an eklenir. */
export function enGucluVurus(k: Kayit, kal: { yukari: V3; isaret: 1 | -1 | 0 }): Vurus | null {
  const d = new YumrukDedektoru({ yukari: kal.yukari, isaret: kal.isaret });
  const ornekler = kayittanOrnekler(k);
  const ilk = ornekler[0];
  if (!ilk) return null;
  // Kayıt öncesi gard: ilk örneğin yerçekimiyle 200 ms sakin an (dedektör "hazır" olabilsin).
  for (let t = ilk.t - 200; t < ilk.t; t += 16) d.ekle({ t, ivme: ilk.ivme ? [0, 0, 0] : null, ivmeG: ilk.ivmeG, donus: [0, 0, 0] });
  let enIyi: Vurus | null = null;
  for (const o of ornekler) {
    const v = d.ekle(o);
    if (v && (!enIyi || v.tepe > enIyi.tepe)) enIyi = v;
  }
  // Kayıt vuruş ortasında bittiyse sönmesi için sakin örnekler
  const son = ornekler[ornekler.length - 1]!;
  for (let t = son.t + 16; t < son.t + 600; t += 16) {
    const v = d.ekle({ t, ivme: son.ivme ? [0, 0, 0] : null, ivmeG: son.ivmeG, donus: [0, 0, 0] });
    if (v && (!enIyi || v.tepe > enIyi.tepe)) enIyi = v;
  }
  return enIyi;
}

export interface KayitRaporu {
  eksenOgrenildi: boolean;
  /** satır: gerçek etiket, sütun: tahmin ('yok' = algılanmadı, 'dusuk' = güven düşük) */
  tablo: Record<string, Record<string, number>>;
  dogruluk: number;
  yumrukSayisi: number;
  gurultuYanlis: number;
}

export function dosyayiDegerlendir(dosya: KayitDosyasi): KayitRaporu {
  const kal = dosya.kalibrasyon;
  const tablo: KayitRaporu['tablo'] = {};
  if (!kal) return { eksenOgrenildi: false, tablo, dogruluk: 0, yumrukSayisi: 0, gurultuYanlis: 0 };
  // İleri yön: önce kalibrasyonda kaydedilmişse o, yoksa sağ el düz yumruklarından öğren.
  let eksen: Eksenler | null = (kal as { eksenler?: Eksenler }).eksenler ?? null;
  if (!eksen) {
    const og = new IleriOgrenici(kal.yukari, 3);
    for (const k of dosya.kayitlar.filter((x) => x.etiket === 'duz')) {
      const v = enGucluVurus(k, kal);
      if (v) eksen = og.ekle(v) ?? eksen;
      if (eksen) break;
    }
  }
  let dogru = 0;
  let yumruk = 0;
  let gurultuYanlis = 0;
  for (const k of dosya.kayitlar) {
    const v = enGucluVurus(k, kal);
    let tahmin: Hareket | 'yok' | 'dusuk' = 'yok';
    if (v && eksen) {
      const s = siniflandir(v, eksen);
      tahmin = s.guven >= MIN_GUVEN ? s.hareket : 'dusuk';
    } else if (v) tahmin = 'dusuk';
    const satir = (tablo[k.etiket] ??= {});
    satir[tahmin] = (satir[tahmin] ?? 0) + 1;
    if (k.etiket === 'gurultu') {
      if (tahmin !== 'yok' && tahmin !== 'dusuk') gurultuYanlis++;
    } else {
      yumruk++;
      if (tahmin === k.etiket) dogru++;
    }
  }
  return { eksenOgrenildi: !!eksen, tablo, dogruluk: yumruk ? dogru / yumruk : 0, yumrukSayisi: yumruk, gurultuYanlis };
}
