// Telefon kumandası (2. aşama: butonlu). Sensörle yumruk algılama 3–4. aşamada eklenecek.
import '../ortak/stil.css';
import { kumandaBaglan, type KumandaBaglantisi, type Yol } from '../ag/tasima';
import { ekranMesajiMi, isimTemizle, type Hareket } from '../ag/mesajlar';
import { odaKoduGecerliMi } from '../ag/lobi';
import type { Kose } from '../oyun/dovus';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

const params = new URLSearchParams(location.search);
const yerel = params.get('yerel') === '1';
// Test için: ?yol=mqtt ya da ?yol=p2p sadece o yolu kullanır.
const sadeceYol = params.get('yol') === 'mqtt' ? 'mqtt' : params.get('yol') === 'p2p' ? 'p2p' : undefined;
let oda = params.get('oda') ?? '';

// Telefon kimliği: sekmeye özel (sayfa yenilense de aynı köşeye döner).
function kimlik(): string {
  try {
    let c = sessionStorage.getItem('tmma.cid');
    if (!c) {
      c = Math.random().toString(36).slice(2, 12);
      sessionStorage.setItem('tmma.cid', c);
    }
    return c;
  } catch {
    return Math.random().toString(36).slice(2, 12);
  }
}
const cid = kimlik();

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
        baglantiYaz(yol);
      },
      mesaj: mesajAl,
      koptu: () => baglantiYaz(null),
    },
    { yerel, sadece: sadeceYol },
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
    case 'sonuc': {
      const s = $('#kSonuc');
      s.textContent = m.kazandin ? 'KAZANDIN!' : 'NAKAVT OLDUN';
      s.className = 'k-sonuc ' + (m.kazandin ? 'kazandi' : 'kaybetti');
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
    __kumanda: { kose: () => Kose | null; faz: () => string; yol: () => Yol | null; sunucu: () => string };
  }
}
window.__kumanda = {
  kose: () => kose,
  faz: () => faz,
  yol: () => baglanti?.yol() ?? null,
  sunucu: () => baglanti?.sunucu() ?? '',
};
