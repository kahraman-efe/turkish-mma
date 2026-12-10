// Ekrandaki lobi paneli: oda kodu, QR, iki köşe, bağlantı durumu.
import qrcode from 'qrcode-generator';
import type { EkranAgi } from './ag';
import type { Kose } from '../oyun/dovus';
import { KARAKTERLER, type KarakterId } from '../oyun/karakterler';
import { ZORLUK_ADI, type Zorluk } from '../oyun/cpu';

const panel = () => document.querySelector<HTMLElement>('#lobi')!;
let sonQrAdresi = '';

function yolYazisi(yol: string): string {
  return yol === 'p2p' ? 'doğrudan' : yol === 'mqtt' ? 'aktarma' : 'yerel test';
}

function pingSinifi(rtt: number | null): string {
  if (rtt === null) return '';
  if (rtt < 60) return 'iyi';
  if (rtt < 150) return 'orta';
  return 'kotu';
}

export function lobiCiz(ag: EkranAgi, cpuAcik: boolean, karakterler: [KarakterId, KarakterId], cpuZorluk: Zorluk = 'orta') {
  const kok = panel();
  kok.querySelector<HTMLElement>('#odaKodu')!.textContent = ag.kod;
  const adres = ag.kumandaAdresi();
  if (adres !== sonQrAdresi) {
    sonQrAdresi = adres;
    const qr = qrcode(0, 'M');
    qr.addData(adres);
    qr.make();
    kok.querySelector<HTMLElement>('#qr')!.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
    const link = kok.querySelector<HTMLAnchorElement>('#kumandaLinki')!;
    link.href = adres;
    link.textContent = adres.replace(/^https?:\/\//, '');
  }

  for (const k of [0, 1] as Kose[]) {
    const kart = kok.querySelector<HTMLElement>(`#slot${k}`)!;
    const u = ag.lobi.koseSahibi(k);
    const ad = kart.querySelector<HTMLElement>('.ad')!;
    const bilgi = kart.querySelector<HTMLElement>('.bilgi')!;
    // Karakter: telefon varsa telefondan seçilir; yoksa ekrandaki ◀ ▶ ile.
    const k_ = KARAKTERLER[karakterler[k]];
    const sec = kart.querySelector<HTMLElement>('.karakter-sec')!;
    sec.querySelector<HTMLElement>('.karakter-adi')!.innerHTML = `${k_.ad} <small>${k_.tip} · ${k_.ozelAd}</small>`;
    sec.classList.toggle('telefonda', !!u);
    sec.title = u ? 'Karakteri oyuncu telefonundan seçiyor' : '';
    kart.classList.toggle('dolu', !!u && u.bagli);
    kart.classList.toggle('kopuk', !!u && !u.bagli);
    if (!u) {
      ad.textContent = k === 1 && cpuAcik ? `Bilgisayar (${ZORLUK_ADI[cpuZorluk]})` : 'Bekleniyor…';
      bilgi.textContent = k === 1 && cpuAcik ? 'Telefon bağlanırsa yerini alır · B: zorluk' : 'Telefonla QR kodu okut';
    } else {
      ad.textContent = u.ad;
      if (!u.bagli) {
        bilgi.textContent = 'Bağlantı koptu, yeniden bağlanıyor…';
      } else {
        const ms = u.rtt === null ? '…' : `${Math.round(u.rtt)} ms`;
        const s = u.sensor;
        const sensor =
          !s || s.durum === 'kapali'
            ? 'sensör kapalı'
            : s.durum === 'yok'
              ? 'sensör yok'
              : s.durum === 'hazir'
                ? `sensörle yumruk hazır · ${s.hz} Hz`
                : `sensör açık · ${s.hz} Hz (ayar sürüyor)`;
        bilgi.innerHTML = `<span class="ping ${pingSinifi(u.rtt)}"></span>${yolYazisi(u.yol)} · ${ms} · ${sensor}`;
      }
    }
  }

  const izleyici = [...ag.lobi.uyeler.values()].filter((u) => u.kose === null && u.bagli).length;
  kok.querySelector<HTMLElement>('#izleyici')!.textContent = izleyici ? `${izleyici} telefon izleyici olarak bağlı` : '';

  const y = ag.yollar;
  const yaz = (d?: string) => (d === 'hazir' ? 'hazır' : d === 'hata' ? 'hata' : 'bağlanıyor…');
  kok.querySelector<HTMLElement>('#yolDurumu')!.textContent = ag.yerel
    ? 'Yerel test modu (aynı tarayıcı)'
    : `Doğrudan bağlantı: ${yaz(y.p2p)} · Yedek yol: ${yaz(y.mqtt)}`;

  const oyuncuVar = [...ag.lobi.uyeler.values()].some((u) => u.kose !== null && u.bagli);
  const baslat = kok.querySelector<HTMLButtonElement>('#macBaslat')!;
  baslat.disabled = !oyuncuVar;
  baslat.textContent = oyuncuVar ? 'Maçı başlat' : 'Maçı başlat (telefon bekleniyor)';
}
