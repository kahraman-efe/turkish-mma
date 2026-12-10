// Ekranın ağ tarafı: oda kodu, telefonları lobiye alma, mesajları dövüşe yönlendirme, ping.
import { ekranBaslat, type EkranBaglantisi, type Yol } from '../ag/tasima';
import { Lobi, odaKoduGecerliMi, odaKoduUret, type Uye } from '../ag/lobi';
import { isimTemizle, telefonMesajiMi, type EkrandanMesaj } from '../ag/mesajlar';
import type { Dovus, Kose, Olay } from '../oyun/dovus';
import { hareketiYumrugaCevir } from '../oyun/kontrol';
import type { YumrukTuru } from '../oyun/yumruklar';

export type Faz = 'lobi' | 'mac' | 'sonuc';
export type YolDurumu = Partial<Record<Yol, 'bekliyor' | 'hazir' | 'hata'>>;

export interface AgOlaylari {
  lobiDegisti(): void;
  yumruk(kose: Kose, tur: YumrukTuru, guc?: number, gecikmeMs?: number): void;
  gard(kose: Kose, acik: boolean): void;
  kac(kose: Kose, yon: 'sol' | 'sag'): void;
}

const ZAMAN_ASIMI = 5000; // bu kadar ses gelmeyen telefon "koptu" sayılır
const LOBIDEN_SIL = 20000; // lobide bu kadar kopuk kalan telefon silinir
const ODA_ANAHTARI = 'tmma.oda';

export class EkranAgi {
  readonly lobi = new Lobi();
  readonly yerel: boolean;
  kod: string;
  yollar: YolDurumu = {};
  private baglanti: EkranBaglantisi | null = null;
  private faz: Faz = 'lobi';

  constructor(private readonly olaylar: AgOlaylari) {
    const params = new URLSearchParams(location.search);
    this.yerel = params.get('yerel') === '1';
    let kayitli: string | null = null;
    try {
      kayitli = sessionStorage.getItem(ODA_ANAHTARI);
    } catch {
      /* gizli mod */
    }
    const istenen = params.get('oda');
    this.kod = istenen && odaKoduGecerliMi(istenen) ? istenen : kayitli && odaKoduGecerliMi(kayitli) ? kayitli : odaKoduUret();
    this.baslat();
  }

  private baslat() {
    try {
      sessionStorage.setItem(ODA_ANAHTARI, this.kod);
    } catch {
      /* gizli mod */
    }
    this.baglanti?.kapat();
    this.yollar = {};
    this.baglanti = ekranBaslat(
      this.kod,
      {
        mesaj: (cid, m, yol, anahtar) => this.mesajAl(cid, m, yol, anahtar),
        durum: (y) => {
          this.yollar = y;
          this.olaylar.lobiDegisti();
        },
        kodAlinmis: () => {
          this.kod = odaKoduUret();
          this.baslat();
          this.olaylar.lobiDegisti();
        },
      },
      { yerel: this.yerel },
    );
  }

  kumandaAdresi(): string {
    const u = new URL('kumanda.html', location.href);
    u.search = '';
    u.searchParams.set('oda', this.kod);
    if (this.yerel) u.searchParams.set('yerel', '1');
    return u.toString();
  }

  private gonder(u: Uye, m: EkrandanMesaj) {
    if (u.bagli) this.baglanti?.gonder(u.cid, m);
  }

  private herkese(m: EkrandanMesaj) {
    for (const u of this.lobi.uyeler.values()) this.gonder(u, m);
  }

  private mesajAl(cid: string, m: unknown, yol: Yol, anahtar = '') {
    if (!telefonMesajiMi(m)) return;
    const simdi = performance.now();
    let u = this.lobi.uyeler.get(cid);
    if (m.t === 'merhaba') {
      if (m.cid !== cid) return;
      const varsayilan = 'Oyuncu';
      u = this.lobi.katil(cid, isimTemizle(m.ad, varsayilan), yol, simdi, anahtar) ?? undefined;
      if (!u) return; // yanlış oturum anahtarıyla kimlik taklidi reddedildi
      this.gonder(u, { t: 'hosgeldin', kose: u.kose, ad: u.ad, oda: this.kod });
      this.gonder(u, { t: 'faz', faz: this.faz });
      this.olaylar.lobiDegisti();
      return;
    }
    if (!u || !this.lobi.anahtarGecerliMi(cid, anahtar)) return; // merhaba dememiş ya da anahtarı uyuşmayan telefon
    const kopuktu = !u.bagli;
    u.sonSes = simdi;
    u.bagli = true;
    u.yol = yol;
    if (kopuktu) this.olaylar.lobiDegisti();
    switch (m.t) {
      case 'pong': {
        const rtt = simdi - m.z;
        if (rtt >= 0 && rtt < 10000) u.rtt = u.rtt === null ? rtt : u.rtt * 0.7 + rtt * 0.3;
        break;
      }
      case 'yumruk':
        if (this.faz === 'mac' && u.kose !== null) {
          const agGecikmesi = u.rtt !== null ? Math.min(300, u.rtt / 2) : 0;
          const toplamGecikme = Math.round((m.yas ?? 0) + agGecikmesi);
          this.olaylar.yumruk(u.kose, hareketiYumrugaCevir(m.hareket, m.sol), m.guc, toplamGecikme);
        }
        break;
      case 'gard':
        if (this.faz === 'mac' && u.kose !== null) this.olaylar.gard(u.kose, m.acik);
        break;
      case 'kac':
        if (this.faz === 'mac' && u.kose !== null) this.olaylar.kac(u.kose, m.yon);
        break;
      case 'karakter':
        u.karakter = m.id;
        this.olaylar.lobiDegisti();
        break;
      case 'sensor':
        u.sensor = { durum: m.durum, hz: Math.round(m.hz) };
        this.olaylar.lobiDegisti();
        break;
    }
  }

  /** Her saniye: ping gönder, sessiz kalan telefonları kopuk say. */
  saniyelik() {
    const simdi = performance.now();
    let degisti = false;
    for (const u of [...this.lobi.uyeler.values()]) {
      const sessiz = simdi - u.sonSes;
      if (u.bagli && sessiz > ZAMAN_ASIMI) {
        this.lobi.koptu(u.cid);
        degisti = true;
      }
      if (!u.bagli && this.faz === 'lobi' && sessiz > LOBIDEN_SIL) {
        this.lobi.cikar(u.cid);
        degisti = true;
      }
      this.gonder(u, { t: 'ping', z: simdi, gecikme: Math.round(u.rtt ?? -1) });
    }
    if (this.faz === 'lobi') {
      for (const u of this.lobi.izleyicileriYerlestir()) {
        this.gonder(u, { t: 'hosgeldin', kose: u.kose, ad: u.ad, oda: this.kod });
        this.gonder(u, { t: 'faz', faz: this.faz });
        degisti = true;
      }
    }
    if (degisti) this.olaylar.lobiDegisti();
  }

  fazAyarla(faz: Faz) {
    this.faz = faz;
    if (faz === 'lobi') this.lobi.koparilanlariTemizle();
    this.herkese({ t: 'faz', faz });
    this.olaylar.lobiDegisti();
  }

  /** Maç sırasında telefonlara can bilgisi. */
  durumGonder(dovus: Dovus) {
    for (const u of this.lobi.uyeler.values()) {
      if (u.kose === null) continue;
      const ben = dovus.dovusculer[u.kose];
      const rakip = dovus.dovusculer[u.kose === 0 ? 1 : 0];
      this.gonder(u, {
        t: 'durum',
        // Telefona yüzde olarak gider (karakterlerin en yüksek canı farklı).
        can: Math.ceil((ben.can / ben.karakter.maksCan) * 100),
        rakipCan: Math.ceil((rakip.can / rakip.karakter.maksCan) * 100),
        rakipAd: rakip.ad,
        stamina: Math.round((ben.stamina / ben.karakter.maksStamina) * 100),
        raund: dovus.raund,
        raundFazi: dovus.bitti ? 'bitti' : dovus.raundFazi,
        kalan: Math.max(0, Math.ceil(dovus.kalan / 1000)),
      });
    }
  }

  /** Dövüş olaylarını telefonlara iletir (titreşim, sonuç). */
  dovusOlayi(o: Olay) {
    if (o.tip === 'isabet' || o.tip === 'blok') {
      const savunan: Kose = o.saldiran === 0 ? 1 : 0;
      const bloklandi = o.tip === 'blok';
      const s = this.lobi.koseSahibi(savunan);
      const a = this.lobi.koseSahibi(o.saldiran);
      if (s) this.gonder(s, { t: 'darbe', aldin: true, bloklandi });
      if (a) this.gonder(a, { t: 'darbe', aldin: false, bloklandi });
    }
    const bildir = (k: Kose, metin: string, iyi: boolean) => {
      const u = this.lobi.koseSahibi(k);
      if (u) this.gonder(u, { t: 'bildirim', metin, iyi });
    };
    const rakip = (k: Kose): Kose => (k === 0 ? 1 : 0);
    switch (o.tip) {
      case 'kombo':
        bildir(o.kose, `${o.ad.toLocaleUpperCase('tr')} KOMBO!`, true);
        break;
      case 'ozel':
        bildir(o.kose, o.metin, true);
        break;
      case 'tamBlok':
        bildir(o.savunan, 'TAM BLOK!', true);
        bildir(rakip(o.savunan), 'Tam bloklandın', false);
        break;
      case 'kacti':
        bildir(o.kacan, 'KAÇTIN!', true);
        bildir(rakip(o.kacan), 'Rakip kaçtı', false);
        break;
      case 'macBitti':
        for (const k of [0, 1] as const) {
          const u = this.lobi.koseSahibi(k);
          if (u)
            this.gonder(u, {
              t: 'sonuc',
              kazandin: o.sonuc.kazanan === k,
              berabere: o.sonuc.kazanan === null,
              sebep: o.sonuc.sebep,
            });
        }
        break;
    }
  }
}
