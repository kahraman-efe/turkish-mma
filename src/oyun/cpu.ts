// Basit bilgisayar rakibi: telefonsuz test için.
// Rastgele aralıklarla yumruk atar, ara sıra gard alır. Rastgelelik dışarıdan verilir (testlerde sabitlenebilir).

import type { Dovus, Kose } from './dovus';
import { YUMRUK_TURLERI } from './yumruklar';

export class Cpu {
  private bekleme = 800;
  private gardSuresi = 0;

  constructor(
    private readonly dovus: Dovus,
    private readonly kose: Kose,
    private readonly rastgele: () => number = Math.random,
  ) {}

  ilerle(dt: number): void {
    if (this.dovus.bitti) return;
    const ben = this.dovus.dovusculer[this.kose];
    if (this.gardSuresi > 0) {
      this.gardSuresi -= dt;
      if (this.gardSuresi <= 0) this.dovus.gardAyarla(this.kose, false);
      return;
    }
    this.bekleme -= dt;
    if (this.bekleme > 0 || ben.aksiyon || ben.sersem > 0) return;
    const r = this.rastgele();
    if (r < 0.12) {
      this.dovus.kac(this.kose, this.rastgele() < 0.5 ? 'sol' : 'sag');
    } else if (r < 0.32) {
      this.dovus.gardAyarla(this.kose, true);
      this.gardSuresi = 500 + this.rastgele() * 700;
    } else {
      const tur = YUMRUK_TURLERI[Math.floor(this.rastgele() * YUMRUK_TURLERI.length)] ?? 'jab';
      this.dovus.yumrukAt(this.kose, tur);
    }
    this.bekleme = 500 + this.rastgele() * 900;
  }
}
