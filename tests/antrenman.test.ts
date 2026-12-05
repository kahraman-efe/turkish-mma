import { describe, expect, it } from 'vitest';
import { degerlendir, programOlustur, type Deneme } from '../src/antrenman/program';

describe('antrenman programı', () => {
  it('istenen sayıda görev üretir, kaçışlar iki yöne bölünür', () => {
    const p = programOlustur({ duz: 3, krose: 2, aparkat: 2, kacis: 4 });
    expect(p).toHaveLength(11);
    expect(p.filter((g) => g === 'duz')).toHaveLength(3);
    expect(p.filter((g) => g === 'kacisSol')).toHaveLength(2);
    expect(p.filter((g) => g === 'kacisSag')).toHaveLength(2);
  });

  it('aynı görev art arda üç kez gelmez', () => {
    let tohum = 1;
    const r = () => {
      tohum = (tohum * 16807) % 2147483647;
      return tohum / 2147483647;
    };
    for (let i = 0; i < 50; i++) {
      const p = programOlustur(undefined, r);
      for (let j = 2; j < p.length; j++) expect(p[j] === p[j - 1] && p[j] === p[j - 2]).toBe(false);
    }
  });
});

describe('değerlendirme', () => {
  it('başarı yüzdesini, görev bazında sonuçları ve ortalama gücü hesaplar', () => {
    const d: Deneme[] = [
      { gorev: 'duz', algilanan: 'duz', guc: 0.8 },
      { gorev: 'duz', algilanan: 'duz', guc: 0.6 },
      { gorev: 'krose', algilanan: 'duz', guc: 0.7 },
      { gorev: 'krose', algilanan: 'krose', guc: 0.5 },
      { gorev: 'aparkat', algilanan: 'yok' },
      { gorev: 'kacisSol', algilanan: 'kacisSol' },
    ];
    const s = degerlendir(d);
    expect(s.dogru).toBe(4);
    expect(s.toplam).toBe(6);
    expect(s.basari).toBeCloseTo(4 / 6);
    expect(s.ortalamaGuc).toBeCloseTo((0.8 + 0.6 + 0.5) / 3);
    const krose = s.gorevler.find((g) => g.gorev === 'krose')!;
    expect(krose).toMatchObject({ dogru: 1, toplam: 2, enSikHata: 'duz' });
    expect(krose.ipucu).toMatch(/dirseğini kaldır/);
    expect(s.gorevler.find((g) => g.gorev === 'aparkat')!.ipucu).toMatch(/algılanmadı/);
    expect(s.gorevler.find((g) => g.gorev === 'duz')!.ipucu).toBeNull();
  });

  it('yüksek başarıda övgü, düşük başarıda kalibrasyon önerir', () => {
    const iyi = degerlendir(Array.from({ length: 10 }, () => ({ gorev: 'duz' as const, algilanan: 'duz' as const })));
    expect(iyi.yorum).toMatch(/Harika/);
    const kotu = degerlendir(Array.from({ length: 10 }, () => ({ gorev: 'duz' as const, algilanan: 'yok' as const })));
    expect(kotu.yorum).toMatch(/Kalibrasyonu tekrarla/);
  });

  it('yumruk yerine kaçış algılanırsa bilek ipucu verir', () => {
    const s = degerlendir([{ gorev: 'aparkat', algilanan: 'kacisSag' }]);
    expect(s.gorevler[0]!.ipucu).toMatch(/bileğini/);
  });
});
