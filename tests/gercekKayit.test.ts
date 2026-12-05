// Gerçek telefon kayıtları (tests/kayitlar/*.json) varsa yumruk algılamadan geçirir ve doğruluk tablosunu yazar.
// Kayıt yoksa test atlanır. Ayar değişikliklerinin gerçek hareketlerde ne yaptığını görmek için kullanılır.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dosyayiDegerlendir } from '../src/hareket/kayitOynat';
import type { KayitDosyasi } from '../src/sensor/kayit';

const klasor = join(__dirname, 'kayitlar');
const dosyalar = readdirSync(klasor).filter((f) => f.endsWith('.json'));

describe('gerçek kayıtlar', () => {
  it.skipIf(dosyalar.length === 0)('kayıt dosyaları değerlendirilir', () => {
    for (const ad of dosyalar) {
      const dosya = JSON.parse(readFileSync(join(klasor, ad), 'utf8')) as KayitDosyasi;
      const r = dosyayiDegerlendir(dosya);
      console.log(`\n${ad} (${dosya.hz} Hz, ${dosya.kayitlar.length} kayıt)`);
      console.log(`  ileri ekseni öğrenildi: ${r.eksenOgrenildi ? 'evet' : 'HAYIR'}`);
      console.log(`  yumruk doğruluğu: %${Math.round(r.dogruluk * 100)} (${r.yumrukSayisi} yumruk), yumruk sayılan gürültü: ${r.gurultuYanlis}`);
      console.table(r.tablo);
      expect(r.yumrukSayisi + (r.tablo.gurultu ? 1 : 0)).toBeGreaterThan(0);
    }
  });
});
