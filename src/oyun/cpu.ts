// Bilgisayar rakibi: üç zorluk seviyesi (kolay / orta / zor).
// Rakibin hazırlıktaki yumruğuna tepki verir (tam blok ya da kaçış), sersemleyen rakibe ağır yumruk/kombo indirir,
// kendi staminası azaldığında dinlenir. Rastgelelik dışarıdan verilebilir (testlerde sabitlenebilir).

import { YORGUNLUK_ESIGI, type Dovus, type Kose } from './dovus';
import { YUMRUKLAR, YUMRUK_TURLERI, type YumrukTuru } from './yumruklar';

export type Zorluk = 'kolay' | 'orta' | 'zor';

export const ZORLUK_SIRASI: Zorluk[] = ['kolay', 'orta', 'zor'];
export const ZORLUK_ADI: Record<Zorluk, string> = { kolay: 'Kolay', orta: 'Orta', zor: 'Zor' };

interface Profil {
  /** İki hamle arası bekleme aralığı [min, maks] (ms). */
  aralik: [number, number];
  /** Rakibin gelen yumruğunu fark edip savunma yapma olasılığı. */
  tepkiOlasiligi: number;
  /** Rakip yumruğu başladıktan en az bu kadar (ms) sonra tepki verebilir (insani refleks gecikmesi). */
  refleksMs: number;
  /** Başlattığı saldırıyı komboyla sürdürme olasılığı. */
  komboOlasiligi: number;
  /** Sersemleyen rakibi ağır vuruşla cezalandırma olasılığı. */
  cezaOlasiligi: number;
}

const PROFILLER: Record<Zorluk, Profil> = {
  kolay: { aralik: [900, 1650], tepkiOlasiligi: 0.18, refleksMs: 150, komboOlasiligi: 0.1, cezaOlasiligi: 0.25 },
  orta: { aralik: [520, 1050], tepkiOlasiligi: 0.5, refleksMs: 105, komboOlasiligi: 0.45, cezaOlasiligi: 0.65 },
  zor: { aralik: [280, 620], tepkiOlasiligi: 0.82, refleksMs: 65, komboOlasiligi: 0.78, cezaOlasiligi: 0.92 },
};

const KOMBO_DIZILERI: YumrukTuru[][] = [
  ['jab', 'cross'],
  ['jab', 'cross', 'solKrose'],
  ['solKrose', 'sagKrose'],
  ['solAparkat', 'sagKrose'],
];

const AGIR_YUMRUKLAR: YumrukTuru[] = ['sagKrose', 'solAparkat', 'sagAparkat', 'cross'];

export class Cpu {
  private bekleme: number;
  private gardSuresi = 0;
  private siradakiKombo: YumrukTuru[] = [];
  /** Aynı rakip yumruğuna birden fazla kez refleks zar atmamak için. */
  private sonGorulenSaldiri = -1;

  constructor(
    private readonly dovus: Dovus,
    private readonly kose: Kose,
    private readonly rastgele: () => number = Math.random,
    readonly zorluk: Zorluk = 'orta',
  ) {
    this.bekleme = PROFILLER[zorluk].aralik[0];
  }

  private aralik(min: number, maks: number): number {
    return min + (maks - min) * this.rastgele();
  }

  ilerle(dt: number): void {
    if (!this.dovus.dovusSuruyor) {
      this.siradakiKombo = [];
      this.gardSuresi = 0;
      return;
    }
    const p = PROFILLER[this.zorluk];
    const ben = this.dovus.dovusculer[this.kose];
    const rakip = this.dovus.dovusculer[this.kose === 0 ? 1 : 0];

    if (this.gardSuresi > 0) {
      this.gardSuresi -= dt;
      if (this.gardSuresi <= 0) this.dovus.gardAyarla(this.kose, false);
    }

    if (ben.aksiyon || ben.kacis || ben.sersem > 0) return;

    // 1. Savunma refleksi: rakip yumruk hazırlığındaysa ve refleks süresi geçtiyse
    if (rakip.aksiyon && !rakip.aksiyon.sonuclandi) {
      const hazirlik = YUMRUKLAR[rakip.aksiyon.tur].hazirlik;
      const yeniSaldiri = rakip.istatistik.atilan !== this.sonGorulenSaldiri;
      if (yeniSaldiri && rakip.aksiyon.t >= Math.min(p.refleksMs, hazirlik * 0.6)) {
        this.sonGorulenSaldiri = rakip.istatistik.atilan;
        if (this.rastgele() < p.tepkiOlasiligi) {
          this.siradakiKombo = [];
          // Stamina yeterliyse yarı yarıya kaç ya da gard al (tam blok penceresine denk gelir)
          if (ben.stamina > 25 && ben.kacisBekleme <= 0 && this.rastgele() < 0.45) {
            this.dovus.gardAyarla(this.kose, false);
            this.dovus.kac(this.kose, this.rastgele() < 0.5 ? 'sol' : 'sag');
            this.bekleme = this.aralik(120, 260); // kaçıştan hemen sonra kontra fırsatı
          } else {
            this.dovus.gardAyarla(this.kose, true);
            this.gardSuresi = this.aralik(240, 460);
            this.bekleme = this.aralik(150, 320);
          }
          return;
        }
      }
    }

    if (this.gardSuresi > 0) return;

    // 2. Devam eden kombo varsa beklemeksizin sıradaki yumruğu indir
    if (this.siradakiKombo.length > 0 && ben.stamina >= 15) {
      const tur = this.siradakiKombo.shift()!;
      this.dovus.yumrukAt(this.kose, tur);
      if (this.siradakiKombo.length === 0) this.bekleme = this.aralik(p.aralik[0], p.aralik[1]);
      return;
    }
    this.siradakiKombo = [];

    // 3. Fırsat cezası: rakip sersemlemişse (ör. tam blok sonrası) beklemeden ağır vuruş
    if (rakip.sersem > 140 && ben.stamina >= YORGUNLUK_ESIGI && this.bekleme > 120) {
      if (this.rastgele() < p.cezaOlasiligi) this.bekleme = 60;
    }

    this.bekleme -= dt;
    if (this.bekleme > 0) return;

    // 4. Stamina yönetimi: yorgunsa saldırıyı ertele, nefeslen (gardda stamina düştüğü için açıkta kısa bekleme)
    if (ben.stamina < YORGUNLUK_ESIGI - 5 && this.rastgele() < 0.7) {
      this.dovus.gardAyarla(this.kose, false);
      this.bekleme = this.aralik(420, 750);
      return;
    }

    // 5. Normal hamle seçimi
    const r = this.rastgele();
    if (rakip.sersem > 100 && r < p.cezaOlasiligi) {
      const agir = AGIR_YUMRUKLAR[Math.floor(this.rastgele() * AGIR_YUMRUKLAR.length)]!;
      this.dovus.yumrukAt(this.kose, agir);
    } else if (r < 0.1) {
      this.dovus.kac(this.kose, this.rastgele() < 0.5 ? 'sol' : 'sag');
    } else if (r < 0.24) {
      this.dovus.gardAyarla(this.kose, true);
      this.gardSuresi = this.aralik(380, 750);
    } else if (ben.stamina > 40 && this.rastgele() < p.komboOlasiligi) {
      const dizi = KOMBO_DIZILERI[Math.floor(this.rastgele() * KOMBO_DIZILERI.length)]!;
      this.siradakiKombo = dizi.slice(1);
      this.dovus.yumrukAt(this.kose, dizi[0]!);
      return;
    } else {
      // Rakip garddaysa gard kırmak/ağır vurmak için kroşe-aparkat ağırlıklı, değilse dengeli
      const havuz = rakip.gard && this.zorluk !== 'kolay' ? AGIR_YUMRUKLAR : YUMRUK_TURLERI;
      const tur = havuz[Math.floor(this.rastgele() * havuz.length)] ?? 'jab';
      this.dovus.yumrukAt(this.kose, tur);
    }
    this.bekleme = this.aralik(p.aralik[0], p.aralik[1]);
  }
}
