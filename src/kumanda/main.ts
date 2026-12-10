// Telefon kumandası: katılma, sensör izni + kalibrasyon + ileri öğrenme, sensörle yumruk, yedek butonlar.
import '../ortak/stil.css';
import { kumandaBaglan, type KumandaBaglantisi, type Yol } from '../ag/tasima';
import { ekranMesajiMi, isimTemizle, type Hareket, type SensorDurumu } from '../ag/mesajlar';
import { SensorOkuyucu, izinIste, izinMesaji } from '../sensor/okuyucu';
import { DogrusalIvme, type Kalibrasyon } from '../sensor/kalibrasyon';
import { YumrukTakip, HAREKET_ADI, type TakipOlayi } from '../hareket/yumrukTakip';
import { KARAKTERLER, KARAKTER_SIRASI, karakterMi, puanlar, type KarakterId } from '../oyun/karakterler';
import { uzunluk } from '../sensor/vektor';
import { odaKoduGecerliMi } from '../ag/lobi';
import type { Kose } from '../oyun/dovus';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

const params = new URLSearchParams(location.search);
const yerel = params.get('yerel') === '1';
// Test için: ?yol=mqtt ya da ?yol=p2p sadece o yolu kullanır.
const sadeceYol = params.get('yol') === 'mqtt' ? 'mqtt' : params.get('yol') === 'p2p' ? 'p2p' : undefined;
let oda = params.get('oda') ?? '';

// Telefon kimliği ve gizli oturum anahtarı: sekmeye özel (sayfa yenilense de aynı köşeye döner).
function rastgeleDize(boy = 12): string {
  try {
    const d = new Uint8Array(boy);
    crypto.getRandomValues(d);
    return Array.from(d, (b) => (b % 36).toString(36)).join('');
  } catch {
    return Math.random().toString(36).slice(2, 2 + boy);
  }
}
function oturumDegeri(ad: string, boy: number): string {
  try {
    let v = sessionStorage.getItem(ad);
    if (!v) {
      v = rastgeleDize(boy);
      sessionStorage.setItem(ad, v);
    }
    return v;
  } catch {
    return rastgeleDize(boy);
  }
}
const cid = oturumDegeri('tmma.cid', 10);
const anahtar = oturumDegeri('tmma.anahtar', 16);

let ad = '';
try {
  ad = localStorage.getItem('tmma.ad') ?? '';
} catch {
  /* gizli mod */
}

let baglanti: KumandaBaglantisi | null = null;
let kose: Kose | null = null;
let faz: 'lobi' | 'mac' | 'sonuc' = 'lobi';
let gecikme = -1;
let sonPing = 0;
let solBasili = false;

// ---------------------------------------------------------------- Katılma

const isimAlani = $<HTMLInputElement>('#isimAlani');
const odaAlani = $<HTMLInputElement>('#odaAlani');
isimAlani.value = ad;
if (odaKoduGecerliMi(oda)) $('#odaEtiketi').classList.add('gizli');
else odaAlani.value = '';

$<HTMLFormElement>('#katilFormu').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!odaKoduGecerliMi(oda)) {
    const girilen = odaAlani.value.trim();
    if (!odaKoduGecerliMi(girilen)) {
      odaAlani.focus();
      odaAlani.classList.add('hatali');
      return;
    }
    oda = girilen;
  }
  ad = isimTemizle(isimAlani.value, 'Oyuncu');
  try {
    localStorage.setItem('tmma.ad', ad);
  } catch {
    /* gizli mod */
  }
  (document.activeElement as HTMLElement | null)?.blur();
  $('#katilEkrani').remove(); // yazı alanı kalmasın
  ekranGoster('bekle');
  $('#odaGoster').textContent = oda;
  $<HTMLAnchorElement>('#antrenmanLinki').href = `./antrenman.html?oda=${encodeURIComponent(oda)}`;
  ekranAcikKalsin();
  baglan();
});

// ---------------------------------------------------------------- Bağlantı

function baglan() {
  baglanti = kumandaBaglan(
    oda,
    cid,
    {
      yolAcildi: (yol) => {
        baglanti?.gonder({ t: 'merhaba', cid, ad });
        baglanti?.gonder({ t: 'karakter', id: karakter });
        sensorGonder();
        baglantiYaz(yol);
      },
      mesaj: mesajAl,
      koptu: () => baglantiYaz(null),
    },
    { yerel, sadece: sadeceYol, anahtar },
  );
  baglantiYaz(null);
  // Ekrandan ping gelmezse "koptu" göster.
  window.setInterval(() => {
    if (sonPing && performance.now() - sonPing > 4000) baglantiYaz(null);
  }, 1000);
}

function baglantiYaz(yol: Yol | null) {
  const metin =
    yol === null
      ? '<span class="ping kotu"></span>bağlanıyor…'
      : `<span class="ping ${gecikme < 0 ? '' : gecikme < 60 ? 'iyi' : gecikme < 150 ? 'orta' : 'kotu'}"></span>${
          yol === 'p2p' ? 'doğrudan' : yol === 'mqtt' ? 'aktarma' : 'yerel'
        }${gecikme >= 0 ? ` · ${gecikme} ms` : ''}`;
  $('#baglanti1').innerHTML = metin;
  $('#baglanti2').innerHTML = metin;
}

function mesajAl(m: unknown) {
  if (!ekranMesajiMi(m)) return;
  switch (m.t) {
    case 'hosgeldin':
      kose = m.kose;
      document.body.dataset.kose = kose === null ? 'izleyici' : String(kose);
      $('#koseRozeti').textContent = kose === 0 ? 'KIRMIZI KÖŞE' : kose === 1 ? 'MAVİ KÖŞE' : 'İZLEYİCİ';
      $('#benAd').textContent = m.ad.toLocaleUpperCase('tr');
      fazUygula();
      break;
    case 'faz':
      faz = m.faz;
      fazUygula();
      break;
    case 'ping':
      sonPing = performance.now();
      gecikme = m.gecikme;
      baglanti?.gonder({ t: 'pong', z: m.z });
      baglantiYaz(baglanti?.yol() ?? null);
      break;
    case 'durum':
      $('#benCan').style.width = `${m.can}%`;
      $('#benSta').style.width = `${m.stamina}%`;
      $('#benSta').classList.toggle('yorgun', m.stamina < 30);
      {
        const saat = `${Math.floor(m.kalan / 60)}:${String(m.kalan % 60).padStart(2, '0')}`;
        $('#raundYazi').textContent =
          m.raundFazi === 'bitti' ? 'MAÇ BİTTİ' : m.raundFazi === 'dinlenme' ? `DİNLENME ${saat}` : `${m.raund}. RAUND ${saat}`;
        const dk = $('#kDinlenme');
        dk.classList.toggle('gizli', m.raundFazi !== 'dinlenme');
        if (m.raundFazi === 'dinlenme') dk.innerHTML = `DİNLENME <b>${saat}</b><small>${m.raund + 1}. raund geliyor · nefeslen!</small>`;
      }
      $('#rakipCan').style.width = `${m.rakipCan}%`;
      $('#rakipCanYazi').textContent = String(m.rakipCan);
      $('#rakipAd').textContent = m.rakipAd.toLocaleUpperCase('tr');
      break;
    case 'darbe':
      if (m.aldin) {
        titret(m.bloklandi ? 30 : 110);
        flas(m.bloklandi ? 'blok' : 'darbe');
      } else {
        titret(m.bloklandi ? 15 : 40);
        flas('isabet');
      }
      break;
    case 'bildirim':
      algilananGoster(m.metin, m.iyi ? 'iyi' : 'zayif');
      if (m.iyi) titret([30, 40, 30]);
      break;
    case 'sonuc': {
      const s = $('#kSonuc');
      s.textContent = m.berabere
        ? 'BERABERE'
        : m.kazandin
          ? m.sebep === 'nakavt'
            ? 'NAKAVTLA KAZANDIN!'
            : 'KARARLA KAZANDIN!'
          : m.sebep === 'nakavt'
            ? 'NAKAVT OLDUN'
            : 'KARARLA KAYBETTİN';
      s.className = 'k-sonuc ' + (m.kazandin ? 'kazandi' : 'kaybetti');
      $('#kDinlenme').classList.add('gizli');
      titret(m.kazandin ? [60, 60, 60] : 400);
      break;
    }
  }
}

function fazUygula() {
  if (kose === null) {
    ekranGoster('bekle');
    $('#bekleBaslik').textContent = 'İki köşe de dolu';
    $('#bekleYazi').innerHTML = `Oda <b>${oda}</b> · izleyici olarak bağlısın`;
    return;
  }
  if (faz === 'lobi') {
    $('#kSonuc').classList.add('gizli');
    ekranGoster('bekle');
    $('#bekleBaslik').textContent = 'Bağlandın!';
    $('#bekleYazi').innerHTML = `Oda <b>${oda}</b> · Maçın başlamasını bekle`;
  } else {
    ekranGoster('mac');
    if (faz === 'mac') $('#kSonuc').classList.add('gizli');
  }
}

function ekranGoster(hangi: 'bekle' | 'mac') {
  $('#bekleEkrani').classList.toggle('gizli', hangi !== 'bekle');
  $('#macEkrani').classList.toggle('gizli', hangi !== 'mac');
}

// ---------------------------------------------------------------- Kontroller

function basiliTut(el: HTMLElement, bas: () => void, birak: () => void) {
  const b = (e: Event) => {
    e.preventDefault();
    el.classList.add('basili');
    bas();
  };
  const k = (e: Event) => {
    e.preventDefault();
    if (!el.classList.contains('basili')) return;
    el.classList.remove('basili');
    birak();
  };
  el.addEventListener('pointerdown', b);
  el.addEventListener('pointerup', k);
  el.addEventListener('pointercancel', k);
  el.addEventListener('pointerleave', k);
}

for (const el of document.querySelectorAll<HTMLElement>('[data-hareket]')) {
  basiliTut(
    el,
    () => {
      if (faz !== 'mac') return;
      baglanti?.gonder({ t: 'yumruk', hareket: el.dataset.hareket as Hareket, sol: solBasili });
      titret(15);
    },
    () => {},
  );
}
for (const el of document.querySelectorAll<HTMLElement>('[data-kac]')) {
  basiliTut(
    el,
    () => {
      if (faz !== 'mac') return;
      baglanti?.gonder({ t: 'kac', yon: el.dataset.kac as 'sol' | 'sag' });
      titret(15);
    },
    () => {},
  );
}
basiliTut(
  $('#solDugmesi'),
  () => (solBasili = true),
  () => (solBasili = false),
);
basiliTut(
  $('#gardDugmesi'),
  () => baglanti?.gonder({ t: 'gard', acik: true }),
  () => baglanti?.gonder({ t: 'gard', acik: false }),
);

document.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------------------------------------------------------------- Karakter seçimi

let karakter: KarakterId = 'pehlivan';
try {
  const kayitli = localStorage.getItem('tmma.karakter');
  if (karakterMi(kayitli)) karakter = kayitli;
} catch {
  /* gizli mod */
}

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
function karakterleriCiz() {
  const liste = $('#karakterListesi');
  liste.innerHTML = KARAKTER_SIRASI.map((id) => {
    const k = KARAKTERLER[id];
    const p = puanlar(k);
    const cubuk = (ad: string, n: number) =>
      `<div class="puan"><span>${ad}</span><i>${'<b></b>'.repeat(n)}${'<b class="bos"></b>'.repeat(5 - n)}</i></div>`;
    return `<button class="karakter-kart${id === karakter ? ' secili' : ''}" data-id="${id}" title="${k.ozelAciklama}">
      <div class="avatar" style="background:${hex(k.gorunum.ten)}"><span style="background:${hex(k.gorunum.sac)}" class="sac ${k.gorunum.sacStili}"></span>${
        k.gorunum.sakal ? `<span class="sakal" style="background:${hex(k.gorunum.sac)}"></span>` : ''
      }</div>
      <div class="kart-yazi"><b>${k.ad}</b><small>${k.tip}</small><em class="ozel">★ ${k.ozelAd}</em>
      ${cubuk('Güç', p.guc)}${cubuk('Hız', p.hiz)}${cubuk('Dayanıklılık', p.dayaniklilik)}${cubuk('Nefes', p.nefes)}</div>
    </button>`;
  }).join('');
  const secili = KARAKTERLER[karakter];
  $('#ozelAciklama').innerHTML = `<b>${secili.ad}</b> · ${secili.aciklama} <b>★ ${secili.ozelAd}:</b> ${secili.ozelAciklama}`;
  for (const b of liste.querySelectorAll<HTMLButtonElement>('.karakter-kart')) {
    b.addEventListener('click', () => {
      karakter = b.dataset.id as KarakterId;
      try {
        localStorage.setItem('tmma.karakter', karakter);
      } catch {
        /* gizli mod */
      }
      baglanti?.gonder({ t: 'karakter', id: karakter });
      titret(20);
      karakterleriCiz();
    });
  }
}
karakterleriCiz();

// ---------------------------------------------------------------- Sensörler

const okuyucu = new SensorOkuyucu();
let sensorDurumu: SensorDurumu = 'kapali';
let kalibrasyon: Kalibrasyon | null = null;
let dogrusal = new DogrusalIvme();
let takip: YumrukTakip | null = null;
let hareket = 0;
let hareketTepe = 0;
const ornekZamanlari: number[] = [];

function olculenHz(): number {
  return Math.max(0, ornekZamanlari.length - 1);
}

function sensorGonder() {
  baglanti?.gonder({ t: 'sensor', durum: sensorDurumu, hz: kalibrasyon?.hz ?? olculenHz() });
}

function sensorYaz(metin: string, tur: '' | 'tamam' | 'hata' = '') {
  const d = $('#sensorDurumu');
  d.textContent = metin;
  d.className = 'durum ' + tur;
  const kisa =
    sensorDurumu === 'hazir'
      ? `sensör hazır · ${kalibrasyon?.hz ?? olculenHz()} Hz`
      : sensorDurumu === 'acik'
        ? takip
          ? '3 düz yumruk bekleniyor'
          : 'kalibre edilmedi'
        : sensorDurumu === 'yok'
          ? 'sensör yok'
          : 'sensör kapalı';
  $('#sensorKisa').textContent = kisa;
}

okuyucu.dinle((o) => {
  if (takip) {
    const olay = takip.ekle(o);
    if (olay) takipOlayi(olay);
  }
  const a = dogrusal.hesapla(o);
  hareket = uzunluk(a);
  hareketTepe = Math.max(hareketTepe, hareket);
  ornekZamanlari.push(o.t);
  while (ornekZamanlari.length > 1 && o.t - ornekZamanlari[0]! > 1000) ornekZamanlari.shift();
});

function hareketCiz() {
  hareketTepe = Math.max(0, hareketTepe - 0.4);
  $('#hareketCubugu').style.width = `${Math.min(100, (hareket / 30) * 100)}%`;
  $('#hareketTepe').style.left = `${Math.min(99, (hareketTepe / 30) * 100)}%`;
  requestAnimationFrame(hareketCiz);
}
requestAnimationFrame(hareketCiz);

$('#sensorDugmesi').addEventListener('click', async () => {
  const sonuc = await izinIste(); // iPhone: bu dokunuşun içinde istenmeli
  if (sonuc !== 'verildi') {
    sensorYaz(izinMesaji(sonuc), 'hata');
    return;
  }
  okuyucu.baslat();
  sensorYaz('Sensörler bekleniyor…');
  if (!(await okuyucu.veriGeliyorMu(2000))) {
    sensorDurumu = 'yok';
    sensorYaz('Sensör verisi gelmiyor. Bu cihazda hareket sensörü olmayabilir; butonlarla oynayabilirsin.', 'hata');
    sensorGonder();
    return;
  }
  sensorDurumu = 'acik';
  $('#sensorDugmesi').classList.add('gizli');
  $('#kalibreDugmesi').classList.remove('gizli');
  sensorYaz('Sensörler açık. Şimdi telefonu sağ yumruğunda tut, gard al ve Kalibre et\'e bas.');
  sensorGonder();
});

$('#kalibreDugmesi').addEventListener('click', async () => {
  const dugme = $<HTMLButtonElement>('#kalibreDugmesi');
  const cubuk = $('#kalibreCubugu');
  const dolgu = $('#kalibreIlerleme');
  dugme.disabled = true;
  cubuk.classList.remove('gizli');
  dolgu.style.width = '0';
  for (let i = 3; i > 0; i--) {
    sensorYaz(`Gard pozisyonunu al… ${i}`);
    titret(30);
    await new Promise((r) => setTimeout(r, 700));
  }
  sensorYaz('Kıpırdama…');
  const sonuc = await okuyucu.kalibreEt((oran) => (dolgu.style.width = `${oran * 100}%`));
  dugme.disabled = false;
  if (!sonuc.tamam) {
    sensorYaz(sonuc.sebep, 'hata');
    dolgu.style.width = '0';
    return;
  }
  kalibrasyon = sonuc.kal;
  dogrusal = new DogrusalIvme(kalibrasyon.isaret === -1 ? -1 : 1);
  takip = new YumrukTakip(kalibrasyon);
  sensorDurumu = 'acik';
  titret([40, 60, 40]);
  dugme.textContent = 'Yeniden kalibre et';
  sensorYaz(`Kalibre edildi · ${kalibrasyon.hz} Hz.`, 'tamam');
  ogrenmeGoster(0);
  sensorGonder();
});

function ogrenmeGoster(sayi: number) {
  const adim = $('#ogrenmeAdimi');
  adim.classList.toggle('gizli', !takip || !takip.ogreniyor);
  adim.querySelectorAll('i').forEach((n, i) => n.classList.toggle('dolu', i < sayi));
}

function takipOlayi(o: TakipOlayi) {
  switch (o.tip) {
    case 'ogrenme':
      titret(40);
      ogrenmeGoster(o.sayi);
      break;
    case 'ogrenildi':
      if (kalibrasyon) kalibrasyon.eksenler = o.eksenler;
      sensorDurumu = 'hazir';
      titret([60, 60, 60]);
      ogrenmeGoster(3);
      sensorYaz(`Hazır · ${kalibrasyon?.hz ?? olculenHz()} Hz. Artık telefonu sallayarak yumruk atabilirsin; dene!`, 'tamam');
      sensorGonder();
      break;
    case 'yumruk': {
      const ad = `${solBasili ? 'SOL ' : ''}${HAREKET_ADI[o.hareket]}`;
      algilananGoster(`${ad} · güç %${Math.round(o.guc * 100)}`, 'iyi');
      if (faz === 'mac') {
        const yas = Math.max(0, Math.min(1500, Math.round(performance.now() - o.vurus.t)));
        baglanti?.gonder({ t: 'yumruk', hareket: o.hareket, sol: solBasili, guc: o.guc, guven: o.guven, yas });
        titret(25);
      }
      break;
    }
    case 'belirsiz':
      algilananGoster('Yumruk anlaşılamadı', 'zayif');
      break;
    case 'kacis':
      algilananGoster(o.yon === 'sol' ? '◀ KAÇIŞ' : 'KAÇIŞ ▶', 'iyi');
      if (faz === 'mac') {
        baglanti?.gonder({ t: 'kac', yon: o.yon });
        titret(20);
      }
      break;
  }
}

let algilananZamanlayici = 0;
function algilananGoster(metin: string, tur: 'iyi' | 'zayif') {
  for (const id of ['#denemeAlgilanan', '#algilananMac']) {
    const el = $(id);
    el.textContent = metin;
    el.className = (id === '#algilananMac' ? 'k-algilanan ' : 'algilanan ') + tur + ' goster';
  }
  window.clearTimeout(algilananZamanlayici);
  algilananZamanlayici = window.setTimeout(() => {
    $('#algilananMac').classList.remove('goster');
  }, 900);
}

// ---------------------------------------------------------------- Yardımcılar

function titret(desen: number | number[]) {
  try {
    navigator.vibrate?.(desen); // iPhone Safari desteklemiyor; ekran flaşı yeterli
  } catch {
    /* yok say */
  }
}

let flasZamanlayici = 0;
function flas(tur: 'darbe' | 'blok' | 'isabet') {
  const f = $('#kFlas');
  f.className = 'k-flas ' + tur;
  window.clearTimeout(flasZamanlayici);
  flasZamanlayici = window.setTimeout(() => (f.className = 'k-flas'), 140);
}

let kilit: { release(): Promise<void> } | null = null;
async function ekranAcikKalsin() {
  try {
    const wl = (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
    if (wl) kilit = await wl.request('screen');
  } catch {
    /* desteklenmiyor ya da izin yok */
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && kilit !== null) void ekranAcikKalsin();
});

// Testler için
declare global {
  interface Window {
    __kumanda: {
      kose: () => Kose | null;
      faz: () => string;
      yol: () => Yol | null;
      sunucu: () => string;
      sensor: () => { durum: SensorDurumu; kalibrasyon: Kalibrasyon | null; hareket: number; ogreniyor: boolean | null };
    };
  }
}
window.__kumanda = {
  kose: () => kose,
  faz: () => faz,
  yol: () => baglanti?.yol() ?? null,
  sunucu: () => baglanti?.sunucu() ?? '',
  sensor: () => ({ durum: sensorDurumu, kalibrasyon, hareket, ogreniyor: takip ? takip.ogreniyor : null }),
};
