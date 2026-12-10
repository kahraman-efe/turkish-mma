// Bilgisayar ekranı: 3D sahne, lobi (oda kodu + QR), dövüş döngüsü.
// Telefonlar src/ekran/ag.ts üzerinden bağlanır; telefonu olmayan köşe klavyeyle ya da CPU ile oynar.

import '../ortak/stil.css';
import * as THREE from 'three';
import { Dovus, DOVUS_MESAFESI, type Kose, type Olay, type Yon } from '../oyun/dovus';
import { Cpu, ZORLUK_ADI, ZORLUK_SIRASI, type Zorluk } from '../oyun/cpu';
import { YUMRUKLAR, type YumrukTuru } from '../oyun/yumruklar';
import { arenaOlustur } from '../cizim/arena';
import { Dovuscu3D } from '../cizim/dovuscu3d';
import { Efektler } from '../cizim/efektler';
import { EkranAgi, type Faz } from './ag';
import { lobiCiz } from './lobiArayuzu';
import { SesMotoru } from '../ses/ses';
import { KARAKTER_SIRASI, type KarakterId } from '../oyun/karakterler';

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

// Telefonu olmayan köşeler için ekranda seçilen karakterler (klavye / bilgisayar rakibi).
const ekranSecimi: [KarakterId, KarakterId] = ['pehlivan', 'dev'];
const dovusculer3d: [Dovuscu3D, Dovuscu3D] = [new Dovuscu3D(0, ekranSecimi[0]), new Dovuscu3D(1, ekranSecimi[1])];
function dovusculeriYerlestir() {
  dovusculer3d[0].kok.position.set(-DOVUS_MESAFESI / 2, 0, 0);
  dovusculer3d[0].kok.rotation.y = Math.PI / 2;
  dovusculer3d[1].kok.position.set(DOVUS_MESAFESI / 2, 0, 0);
  dovusculer3d[1].kok.rotation.y = -Math.PI / 2;
  for (const d of dovusculer3d) sahne.add(d.kok);
}
dovusculeriYerlestir();

/** Seçili karakterler değiştiyse 3D dövüşçüleri yeniden kurar. */
function dovusculeriGuncelle(karakterler: [KarakterId, KarakterId]) {
  for (const k of [0, 1] as const) {
    if (dovusculer3d[k].karakterId === karakterler[k]) continue;
    sahne.remove(dovusculer3d[k].kok);
    dovusculer3d[k] = new Dovuscu3D(k, karakterler[k]);
  }
  dovusculeriYerlestir();
}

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
let cpuZorluk: Zorluk = 'orta';
let faz: Faz = 'lobi';
let olayAboneligi: () => void = () => {};
let zamanOlcegi = 1;
let yavasCekimBitis = 0;
let heyecan = 0;
let nakavtGercekZaman: number | null = null;
let duraklatildi = false; // sadece test/hata ayıklama için

// --- Ses ---
const ses = new SesMotoru();
const sesDugmesi = document.querySelector<HTMLButtonElement>('#sesDugmesi')!;
function sesDegistir() {
  ses.baslat();
  ses.sesAyarla(!ses.acik);
  sesDugmesi.textContent = ses.acik ? 'SES: AÇIK' : 'SES: KAPALI';
}
sesDugmesi.addEventListener('click', sesDegistir);
// Tarayıcı sesi ilk etkileşimde başlatır.
window.addEventListener('pointerdown', () => ses.baslat());
window.addEventListener('keydown', () => ses.baslat());

// --- Ağ ve lobi ---
let arayuzHazir = false; // ağ olayları arayüz kurulmadan gelebilir
const ag = new EkranAgi({
  lobiDegisti: () => {
    if (!arayuzHazir) return;
    if (faz === 'lobi') {
      dovusculeriGuncelle(secilenKarakterler());
      lobiCiz(ag, cpuAcik, secilenKarakterler(), cpuZorluk);
    }
    hudGuncelle();
  },
  yumruk: (kose, tur, guc, gecikmeMs) => dovus.yumrukAt(kose, tur, guc, gecikmeMs),
  gard: (kose, acik) => dovus.gardAyarla(kose, acik),
  kac: (kose, yon) => dovus.kac(kose, yon),
});
const lobiPaneli = document.querySelector<HTMLElement>('#lobi')!;

function secilenKarakterler(): [KarakterId, KarakterId] {
  return [ag.lobi.koseSahibi(0)?.karakter ?? ekranSecimi[0], ag.lobi.koseSahibi(1)?.karakter ?? ekranSecimi[1]];
}

for (const b of document.querySelectorAll<HTMLButtonElement>('.karakter-sec button')) {
  b.addEventListener('click', () => {
    const k = Number(b.dataset.kose) as Kose;
    if (ag.lobi.koseSahibi(k)) return; // telefondaki oyuncu kendi seçer
    const i = KARAKTER_SIRASI.indexOf(ekranSecimi[k]);
    ekranSecimi[k] = KARAKTER_SIRASI[(i + Number(b.dataset.yon) + KARAKTER_SIRASI.length) % KARAKTER_SIRASI.length]!;
    dovusculeriGuncelle(secilenKarakterler());
    lobiCiz(ag, cpuAcik, secilenKarakterler(), cpuZorluk);
  });
}

function telefonuVar(kose: Kose): boolean {
  return !!ag.lobi.koseSahibi(kose);
}

function cpuKur() {
  cpu = cpuAcik && !telefonuVar(1) ? new Cpu(dovus, 1, Math.random, cpuZorluk) : null;
}

function yeniMac() {
  olayAboneligi();
  const ad0 = ag.lobi.koseSahibi(0)?.ad ?? 'Kırmızı';
  const ad1 = ag.lobi.koseSahibi(1)?.ad ?? (cpuAcik ? `Bilgisayar (${ZORLUK_ADI[cpuZorluk]})` : 'Mavi');
  const karakterler = secilenKarakterler();
  dovusculeriGuncelle(karakterler);
  dovus = new Dovus([ad0, ad1], {}, karakterler);
  cpuKur();
  olayAboneligi = dovus.dinle(olayIsle);
  for (const d of dovusculer3d) d.sifirla();
  nakavtGercekZaman = null;
  zamanOlcegi = 1;
  faz = 'mac';
  ag.fazAyarla('mac');
  lobiPaneli.classList.add('gizli');
  mesajGoster('DÖVÜŞ!', 1100);
  acilisBaslangic = performance.now();
  yakinCekim = null;
  ses.baslat();
  ses.zil(1);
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
  lobiCiz(ag, cpuAcik, secilenKarakterler(), cpuZorluk);
  hudGuncelle();
}

document.querySelector('#macBaslat')!.addEventListener('click', () => yeniMac());
document.querySelector('#klavyeyleOyna')!.addEventListener('click', () => yeniMac());
window.setInterval(() => {
  ag.saniyelik();
  if (faz === 'lobi') lobiCiz(ag, cpuAcik, secilenKarakterler(), cpuZorluk);
  else hudGuncelle();
}, 1000);
window.setInterval(() => {
  if (faz !== 'lobi') ag.durumGonder(dovus);
}, 200);

function olayIsle(o: Olay) {
  ag.dovusOlayi(o);
  sesCal(o);
  switch (o.tip) {
    case 'kacti':
      bildirimGoster(o.kacan, 'KAÇTI!');
      break;
    case 'tamBlok': {
      bildirimGoster(o.savunan, 'TAM BLOK!');
      const sav = dovusculer3d[o.savunan];
      efektler.darbe(sav.eldivenKonumu('sol').lerp(sav.eldivenKonumu('sag'), 0.5), 6, true);
      heyecan = Math.min(1, heyecan + 0.2);
      break;
    }
    case 'kombo':
      bildirimGoster(o.kose, `${o.ad.toLocaleUpperCase('tr')} KOMBO!`);
      heyecan = Math.min(1, heyecan + 0.2);
      break;
    case 'ozel':
      bildirimGoster(o.kose, o.metin);
      heyecan = Math.min(1, heyecan + 0.25);
      break;
    case 'raundBasladi':
      mesajGoster(`${o.raund}. RAUND`, 1400);
      acilisBaslangic = performance.now();
      break;
    case 'raundBitti':
      if (o.raund < dovus.ayar.raundSayisi) mesajGoster('RAUND BİTTİ', 1600);
      break;
    case 'macBitti':
      faz = 'sonuc';
      ag.fazAyarla('sonuc');
      nakavtGercekZaman ??= performance.now();
      if (o.sonuc.sebep !== 'nakavt') mesajGoster(o.sonuc.sebep === 'berabere' ? 'BERABERE' : 'KARAR', 2000);
      heyecan = 1;
      break;
  }
  if (o.tip === 'isabet' || o.tip === 'blok') {
    const saldiran = dovusculer3d[o.saldiran];
    const savunan = dovusculer3d[o.saldiran === 0 ? 1 : 0];
    const el = YUMRUKLAR[o.tur].el;
    const konum = saldiran.eldivenKonumu(el).lerp(savunan.kafaKonumu(), 0.35);
    efektler.darbe(konum, YUMRUKLAR[o.tur].hasar, o.tip === 'blok');
    heyecan = Math.min(1, heyecan + (o.tip === 'isabet' ? 0.25 : 0.05));
    if (o.tip === 'isabet' && o.hasar >= 10) yakinCekimIste(o.saldiran === 0 ? 1 : 0);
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
  }
  hudGuncelle();
}

function sesCal(o: Olay) {
  switch (o.tip) {
    case 'isabet':
      ses.darbe(o.hasar, false);
      break;
    case 'blok':
      ses.darbe(o.hasar, true);
      break;
    case 'tamBlok':
      ses.darbe(6, true);
      ses.tezahurat(0.8, 0.4);
      break;
    case 'kacti':
    case 'kacis':
      ses.savurma();
      break;
    case 'kombo':
    case 'ozel':
      ses.tezahurat(1, 0.6);
      break;
    case 'raundBasladi':
      ses.zil(1);
      break;
    case 'raundBitti':
      ses.zil(2);
      break;
    case 'nakavt':
      ses.nakavt();
      break;
    case 'macBitti':
      if (o.sonuc.sebep !== 'nakavt') ses.tezahurat(2.5, 0.8);
      break;
  }
}

// --- Klavye ---
const KACIS_TUSLARI: Record<string, { kose: Kose; yon: Yon }> = {
  KeyZ: { kose: 0, yon: 'sol' },
  KeyX: { kose: 0, yon: 'sag' },
  KeyN: { kose: 1, yon: 'sol' },
  KeyM: { kose: 1, yon: 'sag' },
};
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
  if (e.code === 'KeyV') {
    sesDegistir();
    return;
  }
  if (e.code === 'KeyB') {
    cpuZorluk = ZORLUK_SIRASI[(ZORLUK_SIRASI.indexOf(cpuZorluk) + 1) % ZORLUK_SIRASI.length]!;
    if (faz === 'lobi') lobiCiz(ag, cpuAcik, secilenKarakterler(), cpuZorluk);
    else cpuKur();
    hudGuncelle();
    return;
  }
  if (e.code === 'KeyC') {
    cpuAcik = !cpuAcik;
    if (faz === 'lobi') lobiCiz(ag, cpuAcik, secilenKarakterler(), cpuZorluk);
    else {
      cpuKur();
      if (!cpu) dovus.gardAyarla(1, false);
    }
    hudGuncelle();
    return;
  }
  if (faz !== 'mac') return;
  const k = KACIS_TUSLARI[e.code];
  if (k && !(k.kose === 1 && cpu)) {
    dovus.kac(k.kose, k.yon);
    return;
  }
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
const staminaCubuklari = [document.querySelector<HTMLElement>('#sta0')!, document.querySelector<HTMLElement>('#sta1')!];
const raundYazisi = document.querySelector<HTMLElement>('#raund')!;
const dinlenmeKutusu = document.querySelector<HTMLElement>('#dinlenme')!;
const bildirimler = [document.querySelector<HTMLElement>('#bildirim0')!, document.querySelector<HTMLElement>('#bildirim1')!];
const bildirimZamanlayici = [0, 0];
let mesajZamanlayici = 0;

function bildirimGoster(kose: Kose, yazi: string) {
  const el = bildirimler[kose]!;
  el.textContent = yazi;
  el.classList.remove('goster');
  void el.offsetWidth;
  el.classList.add('goster');
  window.clearTimeout(bildirimZamanlayici[kose]);
  bildirimZamanlayici[kose] = window.setTimeout(() => el.classList.remove('goster'), 1200);
}

const saat = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
let sonSaatYazisi = '';
/** Her karede: raund saati, stamina çubukları, dinlenme sayacı. */
function canliHud() {
  dovus.dovusculer.forEach((d, i) => {
    staminaCubuklari[i]!.style.width = `${(d.stamina / d.karakter.maksStamina) * 100}%`;
    staminaCubuklari[i]!.classList.toggle('yorgun', d.stamina < 30);
  });
  let yazi: string;
  if (faz === 'lobi') yazi = 'LOBİ';
  else if (dovus.bitti) yazi = 'MAÇ BİTTİ';
  else if (dovus.raundFazi === 'dinlenme') yazi = `DİNLENME · ${saat(dovus.kalan)}`;
  else yazi = `${dovus.raund}. RAUND · ${saat(dovus.kalan)}`;
  if (yazi !== sonSaatYazisi) {
    sonSaatYazisi = yazi;
    raundYazisi.textContent = yazi;
    const dinlenmede = faz !== 'lobi' && !dovus.bitti && dovus.raundFazi === 'dinlenme';
    dinlenmeKutusu.classList.toggle('gizli', !dinlenmede);
    if (dinlenmede) dinlenmeKutusu.innerHTML = `DİNLENME <b>${saat(dovus.kalan)}</b><small>${dovus.raund + 1}. raund geliyor · stamina doldu, can +${dovus.ayar.dinlenmeCan}</small>`;
  }
}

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
    canCubuklari[i]!.style.width = `${(d.can / d.karakter.maksCan) * 100}%`;
    canYazilari[i]!.textContent = String(Math.ceil(d.can));
  });
  isimler.forEach((el, i) => (el.textContent = dovus.dovusculer[i as Kose].ad.toLocaleUpperCase('tr')));
  const kontrol = (k: Kose) => {
    const u = ag.lobi.koseSahibi(k);
    if (u) return u.bagli ? `telefon (${u.ad})` : 'telefon (bağlantı koptu)';
    if (k === 1 && cpuAcik) return `bilgisayar (${ZORLUK_ADI[cpuZorluk].toLocaleLowerCase('tr')})`;
    return 'klavye';
  };
  cpuEtiketi.textContent = `Kırmızı: ${kontrol(0)} · Mavi: ${kontrol(1)} · C: bilgisayar ${cpuAcik ? 'açık' : 'kapalı'} · B: zorluk · Esc: lobi`;
  if (dovus.sonuc) {
    const s = dovus.sonuc;
    const [a, b] = dovus.dovusculer;
    const baslik =
      s.kazanan === null
        ? '<h2>BERABERE</h2>'
        : `<h2 class="kose${s.kazanan}">${dovus.dovusculer[s.kazanan].ad.toLocaleUpperCase('tr')} KAZANDI</h2>`;
    const sebep = s.sebep === 'nakavt' ? `Nakavt · ${dovus.raund}. raund` : s.sebep === 'karar' ? 'Hakem kararı (verilen hasara göre)' : 'Hakem kararı: eşit hasar';
    const yuzde = (x: { atilan: number; isabet: number }) => (x.atilan ? `%${Math.round((x.isabet / x.atilan) * 100)}` : '–');
    const satir = (ad: string, f: (i: typeof a.istatistik) => string | number) =>
      `<tr><td>${ad}</td><td>${f(a.istatistik)}</td><td>${f(b.istatistik)}</td></tr>`;
    sonucKutusu.innerHTML = `
      ${baslik}
      <p class="sebep">${sebep}</p>
      <table>
        <tr><th></th><th class="kose0">${a.ad}</th><th class="kose1">${b.ad}</th></tr>
        ${satir('Atılan yumruk', (i) => i.atilan)}
        ${satir('İsabet', (i) => `${i.isabet} (${yuzde(i)})`)}
        ${satir('Verilen hasar', (i) => Math.round(i.hasar))}
        ${satir('En güçlü vuruş', (i) => Math.round(i.enGuclu))}
        ${satir('Kombo', (i) => i.kombo)}
        ${satir('Rakip gardına gelen', (i) => i.bloklanan)}
        ${satir('Rakibin kaçtığı', (i) => i.kacilan)}
        ${satir('Tam blok', (i) => i.tamBlok)}
        ${satir('Başarılı kaçış', (i) => i.kacis)}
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
// Normalde yavaşça salınan geniş açı; raund başında dönen açılış çekimi; ağır darbede kısa yakın çekim; nakavtta kazanana yaklaşma.
const bakis = new THREE.Vector3(0, 1.15, 0);
const kameraTaban = new THREE.Vector3(0, 1.65, 3.9);
let yakinCekim: { bitis: number; savunan: Kose } | null = null;
let sonYakinCekim = 0;
let acilisBaslangic: number | null = null;
const ACILIS_SURESI = 1800;

function yakinCekimIste(savunan: Kose) {
  const simdi = performance.now();
  if (simdi - sonYakinCekim < 2500 || nakavtGercekZaman !== null) return;
  sonYakinCekim = simdi;
  yakinCekim = { bitis: simdi + 650, savunan };
}

function kameraGuncelle(zamanSn: number) {
  const simdi = performance.now();
  let yaricap = 3.9;
  let aci = Math.sin(zamanSn * 0.12) * 0.35;
  let yukseklik = 1.65;
  const bakisHedef = new THREE.Vector3(0, 1.15, 0);
  let yumusaklik = 0.08;
  if (nakavtGercekZaman !== null) {
    const t = (simdi - nakavtGercekZaman) / 1000;
    const z = Math.min(1, t / 1.8);
    yaricap = 3.9 - 1.2 * z;
    yukseklik = 1.65 - 0.3 * z;
    aci += t * 0.25;
    const kazanan = dovus.kazanan === 0 ? -0.5 : dovus.kazanan === 1 ? 0.5 : 0;
    bakisHedef.set(kazanan * z, 1.15, 0);
    yumusaklik = 0.05;
  } else if (acilisBaslangic !== null && simdi - acilisBaslangic < ACILIS_SURESI) {
    const p = (simdi - acilisBaslangic) / ACILIS_SURESI;
    const e = 1 - (1 - p) ** 3;
    aci += (1 - e) * 2.4;
    yaricap = 5.2 - 1.3 * e;
    yukseklik = 2.8 - 1.15 * e;
    yumusaklik = 1;
  } else if (yakinCekim && simdi < yakinCekim.bitis) {
    const x = yakinCekim.savunan === 0 ? -0.5 : 0.5;
    yaricap = 2.3;
    aci += x > 0 ? 0.55 : -0.55;
    yukseklik = 1.5;
    bakisHedef.set(x * 0.7, 1.45, 0);
    yumusaklik = 0.25;
  }
  const hedef = new THREE.Vector3(bakisHedef.x + Math.sin(aci) * yaricap, yukseklik, Math.cos(aci) * yaricap);
  kameraTaban.lerp(hedef, yumusaklik);
  bakis.lerp(bakisHedef, yumusaklik);
  kamera.position.copy(kameraTaban);
  const sarsinti = efektler.sarsinti;
  if (sarsinti > 0) kamera.position.add(new THREE.Vector3((Math.random() - 0.5) * 0.05 * sarsinti, (Math.random() - 0.5) * 0.05 * sarsinti, 0));
  kamera.lookAt(bakis);
}

// --- Otomatik kalite ---
// Maçın ilk saniyelerinde kare hızı ölçülür; düşükse önce çözünürlük, sonra gölgeler ve flaşlar kapatılır.
let kalite: 'yuksek' | 'orta' | 'dusuk' = 'yuksek';
let kareSureleri: number[] = [];
function kaliteOlc(dtGercek: number) {
  if (faz === 'lobi' || kalite === 'dusuk') return;
  kareSureleri.push(dtGercek);
  if (kareSureleri.length < 150) return;
  const ort = kareSureleri.slice(20).reduce((a, b) => a + b, 0) / (kareSureleri.length - 20);
  kareSureleri = [];
  const fps = 1 / ort;
  if (fps >= 45) return;
  if (kalite === 'yuksek') {
    kalite = 'orta';
    cizici.setPixelRatio(1);
    boyutla();
  } else {
    kalite = 'dusuk';
    cizici.shadowMap.enabled = false;
    arena.flaslar.visible = false;
    sahne.traverse((n) => {
      const m = (n as THREE.Mesh).material as THREE.Material | undefined;
      if (m) m.needsUpdate = true;
    });
  }
  console.info(`[kalite] ${Math.round(fps)} FPS ölçüldü → ${kalite}`);
}

// --- Ana döngü ---
let onceki = performance.now();
const baslangic = onceki;
function kare(simdi: number) {
  const dtGercek = Math.min(0.1, (simdi - onceki) / 1000);
  onceki = simdi;
  if (zamanOlcegi < 1 && simdi > yavasCekimBitis) zamanOlcegi = Math.min(1, zamanOlcegi + dtGercek * 3);
  kaliteOlc(dtGercek);
  const dtSim = duraklatildi ? 0 : dtGercek * 1000 * zamanOlcegi;
  cpu?.ilerle(dtSim);
  dovus.ilerle(dtSim);
  const zamanSn = (simdi - baslangic) / 1000;
  for (const d of dovusculer3d) d.guncelle(dovus, zamanSn);
  heyecan = Math.max(dovus.bitti ? 0.6 : 0, heyecan - dtGercek * 0.35);
  arena.guncelle(zamanSn, heyecan);
  ses.kalabalik(faz === 'lobi' ? 0.1 : heyecan);
  efektler.guncelle(dtGercek * zamanOlcegi);
  kameraGuncelle(zamanSn);
  canliHud();
  cizici.render(sahne, kamera);
  requestAnimationFrame(kare);
}

olayAboneligi = dovus.dinle(olayIsle);
arayuzHazir = true;
lobiCiz(ag, cpuAcik, secilenKarakterler(), cpuZorluk);
hudGuncelle();
requestAnimationFrame(kare);

// Testler ve hata ayıklama için
declare global {
  interface Window {
    __mma: {
      dovus: () => Dovus;
      yumruk: (k: Kose, t: YumrukTuru) => boolean;
      gard: (k: Kose, acik: boolean) => void;
      cpu: (acik: boolean, zorluk?: Zorluk) => void;
      duraklat: (d: boolean) => void;
      adim: (ms: number) => void;
      basla: () => void;
      kalite: () => string;
      kamera: () => number[];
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
  cpu: (acik, zorluk) => {
    cpuAcik = acik;
    if (zorluk) cpuZorluk = zorluk;
    if (faz !== 'lobi') cpuKur();
    else lobiCiz(ag, cpuAcik, secilenKarakterler(), cpuZorluk);
    hudGuncelle();
  },
  basla: () => yeniMac(),
  kalite: () => kalite,
  kamera: () => kamera.position.toArray(),
  faz: () => faz,
  ag,
};
