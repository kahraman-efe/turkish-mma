// Bilgisayar ekranı: 3D sahne, lobi (oda kodu + QR), dövüş döngüsü.
// Telefonlar src/ekran/ag.ts üzerinden bağlanır; telefonu olmayan köşe klavyeyle ya da CPU ile oynar.

import '../ortak/stil.css';
import * as THREE from 'three';
import { Dovus, MAKS_CAN, DOVUS_MESAFESI, type Kose, type Olay } from '../oyun/dovus';
import { Cpu } from '../oyun/cpu';
import { YUMRUKLAR, type YumrukTuru } from '../oyun/yumruklar';
import { arenaOlustur } from '../cizim/arena';
import { Dovuscu3D } from '../cizim/dovuscu3d';
import { Efektler } from '../cizim/efektler';
import { EkranAgi, type Faz } from './ag';
import { lobiCiz } from './lobiArayuzu';

// --- Sahne ---
const tuval = document.querySelector<HTMLCanvasElement>('#sahne')!;
const cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
cizici.setPixelRatio(Math.min(window.devicePixelRatio, 2));
cizici.shadowMap.enabled = true;
cizici.shadowMap.type = THREE.PCFShadowMap;
cizici.toneMapping = THREE.ACESFilmicToneMapping;
cizici.toneMappingExposure = 1.05;
cizici.outputColorSpace = THREE.SRGBColorSpace;

const sahne = new THREE.Scene();
sahne.background = new THREE.Color(0x05060a);
sahne.fog = new THREE.Fog(0x05060a, 11, 26);

const kamera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
const arena = arenaOlustur(sahne);
const efektler = new Efektler(sahne);

const dovusculer3d: [Dovuscu3D, Dovuscu3D] = [new Dovuscu3D(0), new Dovuscu3D(1)];
dovusculer3d[0].kok.position.set(-DOVUS_MESAFESI / 2, 0, 0);
dovusculer3d[0].kok.rotation.y = Math.PI / 2;
dovusculer3d[1].kok.position.set(DOVUS_MESAFESI / 2, 0, 0);
dovusculer3d[1].kok.rotation.y = -Math.PI / 2;
for (const d of dovusculer3d) sahne.add(d.kok);

function boyutla() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  cizici.setSize(w, h, false);
  kamera.aspect = w / h;
  kamera.updateProjectionMatrix();
}
window.addEventListener('resize', boyutla);
boyutla();

// --- Dövüş durumu ---
let dovus = new Dovus(['Kırmızı', 'Mavi']);
let cpu: Cpu | null = null;
let cpuAcik = true; // Mavi köşede telefon yoksa bilgisayar oynar
let faz: Faz = 'lobi';
let olayAboneligi: () => void = () => {};
let zamanOlcegi = 1;
let yavasCekimBitis = 0;
let heyecan = 0;
let nakavtGercekZaman: number | null = null;
let duraklatildi = false; // sadece test/hata ayıklama için

// --- Ağ ve lobi ---
let arayuzHazir = false; // ağ olayları arayüz kurulmadan gelebilir
const ag = new EkranAgi({
  lobiDegisti: () => {
    if (!arayuzHazir) return;
    if (faz === 'lobi') lobiCiz(ag, cpuAcik);
    hudGuncelle();
  },
  yumruk: (kose, tur, guc) => dovus.yumrukAt(kose, tur, guc),
  gard: (kose, acik) => dovus.gardAyarla(kose, acik),
});
const lobiPaneli = document.querySelector<HTMLElement>('#lobi')!;

function telefonuVar(kose: Kose): boolean {
  return !!ag.lobi.koseSahibi(kose);
}

function cpuKur() {
  cpu = cpuAcik && !telefonuVar(1) ? new Cpu(dovus, 1) : null;
}

function yeniMac() {
  olayAboneligi();
  const ad0 = ag.lobi.koseSahibi(0)?.ad ?? 'Kırmızı';
  const ad1 = ag.lobi.koseSahibi(1)?.ad ?? (cpuAcik ? 'Bilgisayar' : 'Mavi');
  dovus = new Dovus([ad0, ad1]);
  cpuKur();
  olayAboneligi = dovus.dinle(olayIsle);
  for (const d of dovusculer3d) d.sifirla();
  nakavtGercekZaman = null;
  zamanOlcegi = 1;
  faz = 'mac';
  ag.fazAyarla('mac');
  lobiPaneli.classList.add('gizli');
  mesajGoster('DÖVÜŞ!', 1100);
  hudGuncelle();
  ag.durumGonder(dovus);
}

function lobiyeDon() {
  olayAboneligi();
  dovus = new Dovus(['Kırmızı', 'Mavi']);
  cpu = null;
  olayAboneligi = dovus.dinle(olayIsle);
  for (const d of dovusculer3d) d.sifirla();
  nakavtGercekZaman = null;
  zamanOlcegi = 1;
  faz = 'lobi';
  ag.fazAyarla('lobi');
  lobiPaneli.classList.remove('gizli');
  lobiCiz(ag, cpuAcik);
  hudGuncelle();
}

document.querySelector('#macBaslat')!.addEventListener('click', () => yeniMac());
document.querySelector('#klavyeyleOyna')!.addEventListener('click', () => yeniMac());
window.setInterval(() => {
  ag.saniyelik();
  if (faz === 'lobi') lobiCiz(ag, cpuAcik);
  else hudGuncelle();
}, 1000);
window.setInterval(() => {
  if (faz !== 'lobi') ag.durumGonder(dovus);
}, 200);

function olayIsle(o: Olay) {
  ag.dovusOlayi(o);
  if (o.tip === 'isabet' || o.tip === 'blok') {
    const saldiran = dovusculer3d[o.saldiran];
    const savunan = dovusculer3d[o.saldiran === 0 ? 1 : 0];
    const el = YUMRUKLAR[o.tur].el;
    const konum = saldiran.eldivenKonumu(el).lerp(savunan.kafaKonumu(), 0.35);
    efektler.darbe(konum, YUMRUKLAR[o.tur].hasar, o.tip === 'blok');
    heyecan = Math.min(1, heyecan + (o.tip === 'isabet' ? 0.25 : 0.05));
    if (o.tip === 'isabet' && YUMRUKLAR[o.tur].hasar >= 10) {
      zamanOlcegi = 0.35;
      yavasCekimBitis = performance.now() + 160;
    }
  }
  if (o.tip === 'nakavt') {
    zamanOlcegi = 0.3;
    yavasCekimBitis = performance.now() + 1300;
    heyecan = 1;
    nakavtGercekZaman = performance.now();
    mesajGoster('NAKAVT!', 2200);
    faz = 'sonuc';
    ag.fazAyarla('sonuc');
  }
  hudGuncelle();
}

// --- Klavye ---
const TUSLAR: Record<string, { kose: Kose; tur: YumrukTuru | 'gard' }> = {
  KeyQ: { kose: 0, tur: 'jab' },
  KeyW: { kose: 0, tur: 'cross' },
  KeyE: { kose: 0, tur: 'solKrose' },
  KeyR: { kose: 0, tur: 'sagKrose' },
  KeyD: { kose: 0, tur: 'solAparkat' },
  KeyF: { kose: 0, tur: 'sagAparkat' },
  KeyA: { kose: 0, tur: 'gard' },
  KeyU: { kose: 1, tur: 'jab' },
  KeyI: { kose: 1, tur: 'cross' },
  KeyO: { kose: 1, tur: 'solKrose' },
  KeyP: { kose: 1, tur: 'sagKrose' },
  KeyJ: { kose: 1, tur: 'solAparkat' },
  KeyK: { kose: 1, tur: 'sagAparkat' },
  KeyL: { kose: 1, tur: 'gard' },
};

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Enter' && (faz === 'sonuc' || faz === 'lobi')) {
    yeniMac();
    return;
  }
  if (e.code === 'Escape' && faz !== 'lobi') {
    lobiyeDon();
    return;
  }
  if (e.code === 'KeyC') {
    cpuAcik = !cpuAcik;
    if (faz === 'lobi') lobiCiz(ag, cpuAcik);
    else {
      cpuKur();
      if (!cpu) dovus.gardAyarla(1, false);
    }
    hudGuncelle();
    return;
  }
  if (faz !== 'mac') return;
  const t = TUSLAR[e.code];
  if (!t) return;
  if (t.kose === 1 && cpu) return; // Mavi'yi CPU yönetiyor
  if (t.tur === 'gard') dovus.gardAyarla(t.kose, true);
  else dovus.yumrukAt(t.kose, t.tur);
});
window.addEventListener('keyup', (e) => {
  const t = TUSLAR[e.code];
  if (t && t.tur === 'gard') dovus.gardAyarla(t.kose, false);
});

// --- HUD ---
const canCubuklari = [document.querySelector<HTMLElement>('#can0')!, document.querySelector<HTMLElement>('#can1')!];
const canYazilari = [document.querySelector<HTMLElement>('#canYazi0')!, document.querySelector<HTMLElement>('#canYazi1')!];
const mesajKutusu = document.querySelector<HTMLElement>('#mesaj')!;
const cpuEtiketi = document.querySelector<HTMLElement>('#cpuDurum')!;
const isimler = [document.querySelector<HTMLElement>('#isim0')!, document.querySelector<HTMLElement>('#isim1')!];
const sonucKutusu = document.querySelector<HTMLElement>('#sonuc')!;
let mesajZamanlayici = 0;

function mesajGoster(yazi: string, sure: number) {
  mesajKutusu.textContent = yazi;
  mesajKutusu.classList.remove('gizli');
  mesajKutusu.classList.remove('animasyon');
  void mesajKutusu.offsetWidth;
  mesajKutusu.classList.add('animasyon');
  window.clearTimeout(mesajZamanlayici);
  mesajZamanlayici = window.setTimeout(() => mesajKutusu.classList.add('gizli'), sure);
}

function hudGuncelle() {
  dovus.dovusculer.forEach((d, i) => {
    canCubuklari[i]!.style.width = `${(d.can / MAKS_CAN) * 100}%`;
    canYazilari[i]!.textContent = String(Math.ceil(d.can));
  });
  isimler.forEach((el, i) => (el.textContent = dovus.dovusculer[i as Kose].ad.toLocaleUpperCase('tr')));
  const kontrol = (k: Kose) => {
    const u = ag.lobi.koseSahibi(k);
    if (u) return u.bagli ? `telefon (${u.ad})` : 'telefon (bağlantı koptu)';
    if (k === 1 && cpuAcik) return 'bilgisayar';
    return 'klavye';
  };
  cpuEtiketi.textContent = `Kırmızı: ${kontrol(0)} · Mavi: ${kontrol(1)} · C: bilgisayar rakibi ${cpuAcik ? 'açık' : 'kapalı'} · Esc: lobi`;
  if (dovus.bitti && dovus.kazanan !== null) {
    const k = dovus.dovusculer[dovus.kazanan];
    sonucKutusu.innerHTML = `
      <h2 class="kose${k.kose}">${k.ad.toLocaleUpperCase('tr')} KAZANDI</h2>
      <table>
        <tr><th></th><th>${dovus.dovusculer[0].ad}</th><th>${dovus.dovusculer[1].ad}</th></tr>
        <tr><td>Atılan yumruk</td><td>${dovus.dovusculer[0].istatistik.atilan}</td><td>${dovus.dovusculer[1].istatistik.atilan}</td></tr>
        <tr><td>İsabet</td><td>${dovus.dovusculer[0].istatistik.isabet}</td><td>${dovus.dovusculer[1].istatistik.isabet}</td></tr>
        <tr><td>Gardda kalan</td><td>${dovus.dovusculer[0].istatistik.bloklanan}</td><td>${dovus.dovusculer[1].istatistik.bloklanan}</td></tr>
      </table>
      <p>Rövanş için <kbd>Enter</kbd> · Lobiye dönmek için <kbd>Esc</kbd></p>`;
    window.setTimeout(() => {
      if (dovus.bitti) sonucKutusu.classList.remove('gizli');
    }, 2200);
  } else {
    sonucKutusu.classList.add('gizli');
  }
}

// --- Kamera ---
const bakis = new THREE.Vector3(0, 1.15, 0);
function kameraGuncelle(zamanSn: number) {
  let yaricap = 3.9;
  let aci = Math.sin(zamanSn * 0.12) * 0.35;
  let yukseklik = 1.65;
  if (nakavtGercekZaman !== null) {
    const t = (performance.now() - nakavtGercekZaman) / 1000;
    const z = Math.min(1, t / 1.8);
    yaricap = 3.9 - 1.2 * z;
    yukseklik = 1.65 - 0.3 * z;
    aci += t * 0.25;
    const kazanan = dovus.kazanan === 0 ? -0.5 : 0.5;
    bakis.lerp(new THREE.Vector3(kazanan * z, 1.15, 0), 0.03);
  } else {
    bakis.lerp(new THREE.Vector3(0, 1.15, 0), 0.05);
  }
  kamera.position.set(Math.sin(aci) * yaricap, yukseklik, Math.cos(aci) * yaricap);
  const s = efektler.sarsinti;
  if (s > 0) kamera.position.add(new THREE.Vector3((Math.random() - 0.5) * 0.05 * s, (Math.random() - 0.5) * 0.05 * s, 0));
  kamera.lookAt(bakis);
}

// --- Ana döngü ---
let onceki = performance.now();
const baslangic = onceki;
function kare(simdi: number) {
  const dtGercek = Math.min(0.1, (simdi - onceki) / 1000);
  onceki = simdi;
  if (zamanOlcegi < 1 && simdi > yavasCekimBitis) zamanOlcegi = Math.min(1, zamanOlcegi + dtGercek * 3);
  const dtSim = duraklatildi ? 0 : dtGercek * 1000 * zamanOlcegi;
  cpu?.ilerle(dtSim);
  dovus.ilerle(dtSim);
  const zamanSn = (simdi - baslangic) / 1000;
  for (const d of dovusculer3d) d.guncelle(dovus, zamanSn);
  heyecan = Math.max(dovus.bitti ? 0.6 : 0, heyecan - dtGercek * 0.35);
  arena.guncelle(zamanSn, heyecan);
  efektler.guncelle(dtGercek * zamanOlcegi);
  kameraGuncelle(zamanSn);
  cizici.render(sahne, kamera);
  requestAnimationFrame(kare);
}

olayAboneligi = dovus.dinle(olayIsle);
arayuzHazir = true;
lobiCiz(ag, cpuAcik);
hudGuncelle();
requestAnimationFrame(kare);

// Testler ve hata ayıklama için
declare global {
  interface Window {
    __mma: {
      dovus: () => Dovus;
      yumruk: (k: Kose, t: YumrukTuru) => boolean;
      gard: (k: Kose, acik: boolean) => void;
      cpu: (acik: boolean) => void;
      duraklat: (d: boolean) => void;
      adim: (ms: number) => void;
      basla: () => void;
      faz: () => Faz;
      ag: EkranAgi;
    };
  }
}
window.__mma = {
  dovus: () => dovus,
  yumruk: (k, t) => dovus.yumrukAt(k, t),
  gard: (k, acik) => dovus.gardAyarla(k, acik),
  duraklat: (d) => {
    duraklatildi = d;
  },
  adim: (ms) => {
    for (let t = 0; t < ms; t += 10) dovus.ilerle(Math.min(10, ms - t));
  },
  cpu: (acik) => {
    cpuAcik = acik;
    if (faz !== 'lobi') cpuKur();
    hudGuncelle();
  },
  basla: () => yeniMac(),
  faz: () => faz,
  ag,
};
