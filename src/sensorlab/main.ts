// Sensör laboratuvarı: izin, kalibrasyon, canlı grafik, etiketli hareket kaydı ve indirme.
import '../ortak/stil.css';
import qrcode from 'qrcode-generator';
import { SensorOkuyucu, izinIste, izinMesaji } from '../sensor/okuyucu';
import { DogrusalIvme, type Kalibrasyon, type Ornek } from '../sensor/kalibrasyon';
import { SensorGrafigi } from '../sensor/grafik';
import { ETIKETLER, KayitTutucu, type Etiket } from '../sensor/kayit';
import { uzunluk } from '../sensor/vektor';
import { YumrukTakip, HAREKET_ADI, type TakipOlayi } from '../hareket/yumrukTakip';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

const okuyucu = new SensorOkuyucu();
const grafik = new SensorGrafigi($<HTMLCanvasElement>('#grafik'));
const kayitci = new KayitTutucu();
let dogrusal = new DogrusalIvme();
let kalibrasyon: Kalibrasyon | null = null;
let takip: YumrukTakip | null = null;
let etiket: Etiket = 'duz';
let el: 'sag' | 'sol' = 'sag';
let tepeIvme = 0;
let tepeDonus = 0;
const isaretler: { t: number; renk: string }[] = [];
const hzOrnekleri: number[] = [];

okuyucu.dinle((o: Ornek) => {
  if (takip) {
    const olay = takip.ekle(o);
    if (olay) takipOlayi(olay);
  }
  const a = dogrusal.hesapla(o);
  const d = uzunluk(o.donus);
  grafik.ekle(o.t, a, d);
  kayitci.ekle(o);
  tepeIvme = Math.max(tepeIvme * 0.995, uzunluk(a));
  tepeDonus = Math.max(tepeDonus * 0.995, d);
  hzOrnekleri.push(o.t);
  while (hzOrnekleri.length > 1 && o.t - hzOrnekleri[0]! > 1000) hzOrnekleri.shift();
  if (!kayitci.kaydediyor && $('#kaydetDugmesi').classList.contains('basili')) kayitBitti(); // en uzun süre doldu
});

function kare() {
  grafik.ciz(isaretler);
  $('#tepeIvme').textContent = tepeIvme.toFixed(1);
  $('#tepeDonus').textContent = String(Math.round(tepeDonus));
  if (hzOrnekleri.length > 1) $('#hz').textContent = `${hzOrnekleri.length - 1} Hz`;
  requestAnimationFrame(kare);
}
requestAnimationFrame(kare);

// ---------------------------------------------------------------- 1. İzin

$('#izinDugmesi').addEventListener('click', async () => {
  const sonuc = await izinIste();
  const durum = $('#izinDurumu');
  if (sonuc !== 'verildi') {
    durum.textContent = izinMesaji(sonuc);
    durum.className = 'durum hata';
    return;
  }
  okuyucu.baslat();
  durum.textContent = 'Sensörler bekleniyor…';
  durum.className = 'durum';
  const geliyor = await okuyucu.veriGeliyorMu(2000);
  if (!geliyor) {
    durum.textContent = 'Sensör verisi gelmiyor. Bu cihazda hareket sensörü yok gibi görünüyor.';
    durum.className = 'durum hata';
    telefondaAcGoster();
    return;
  }
  durum.textContent = `Sensörler açık. Doğrusal ivme: ${okuyucu.sonOrnek?.ivme ? 'cihazdan geliyor' : 'hesaplanıyor'}.`;
  durum.className = 'durum tamam';
  $<HTMLButtonElement>('#izinDugmesi').disabled = true;
  $<HTMLButtonElement>('#kalibreDugmesi').disabled = false;
  $<HTMLButtonElement>('#kaydetDugmesi').disabled = false;
});

/** Sensörsüz cihazda (bilgisayar) sayfayı telefonda açmak için QR gösterir. */
function telefondaAcGoster() {
  const qr = qrcode(0, 'M');
  qr.addData(location.href.split('#')[0]!);
  qr.make();
  $('#labQr').innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
  $('#telefondaAc').classList.remove('gizli');
}

// Dokunmatik olmayan cihazda baştan göster: bilgisayarda açan kişi telefona geçebilsin.
if (!matchMedia('(pointer: coarse)').matches) telefondaAcGoster();

// ---------------------------------------------------------------- 2. Kalibrasyon

$('#kalibreDugmesi').addEventListener('click', async () => {
  const dugme = $<HTMLButtonElement>('#kalibreDugmesi');
  const durum = $('#kalibreDurumu');
  const cubuk = $('#kalibreIlerleme');
  dugme.disabled = true;
  for (let i = 3; i > 0; i--) {
    durum.textContent = `Gard pozisyonu… ${i}`;
    durum.className = 'durum';
    await new Promise((r) => setTimeout(r, 700));
  }
  durum.textContent = 'Kıpırdama…';
  const sonuc = await okuyucu.kalibreEt((oran) => (cubuk.style.width = `${oran * 100}%`));
  dugme.disabled = false;
  if (!sonuc.tamam) {
    durum.textContent = sonuc.sebep;
    durum.className = 'durum hata';
    cubuk.style.width = '0';
    return;
  }
  kalibrasyon = sonuc.kal;
  dogrusal = new DogrusalIvme(kalibrasyon.isaret === -1 ? -1 : 1);
  takip = new YumrukTakip(kalibrasyon);
  ogrenmeGoster(0);
  $('#canliAlgilama').textContent = '3 düz yumruk bekleniyor…';
  const isaret = kalibrasyon.isaret === 1 ? 'normal' : kalibrasyon.isaret === -1 ? 'ters (düzeltildi)' : 'tespit edilemedi';
  durum.innerHTML = `Hazır · <b>${kalibrasyon.hz} Hz</b> · ivme işareti: ${isaret} · sallantı ${kalibrasyon.sallanti} m/s²`;
  durum.className = 'durum tamam';
  dugme.textContent = 'Yeniden kalibre et';
});

function ogrenmeGoster(sayi: number) {
  const adim = $('#ogrenmeAdimi');
  adim.classList.toggle('gizli', !takip || !takip.ogreniyor);
  adim.querySelectorAll('i').forEach((n, i) => n.classList.toggle('dolu', i < sayi));
}

function takipOlayi(o: TakipOlayi) {
  const canli = $('#canliAlgilama');
  const ayrinti = $('#algilamaAyrinti');
  if (o.tip === 'ogrenme') {
    ogrenmeGoster(o.sayi);
    return;
  }
  if (o.tip === 'ogrenildi') {
    if (kalibrasyon) kalibrasyon.eksenler = o.eksenler;
    ogrenmeGoster(3);
    canli.textContent = 'Hazır: yumruk at!';
    canli.className = 'algilanan iyi';
    return;
  }
  if (o.tip === 'kacis') {
    canli.textContent = `KAÇIŞ ${o.yon === 'sol' ? '◀ SOL' : 'SAĞ ▶'} (${o.aci}°)`;
    canli.className = 'algilanan iyi';
    return;
  }
  const f = o.sonuc.ozellik;
  ayrinti.textContent = `ileri ${f.ileri} · yan ${f.yan} · yukarı ${f.yukari} · dikey dönüş ${f.dikeyDonus}° · yan dönüş ${f.yanDonus}° · ${o.vurus.sure} ms · tepe ${o.vurus.tepe}`;
  if (o.tip === 'yumruk') {
    canli.textContent = `${HAREKET_ADI[o.hareket]} · güven %${Math.round(o.guven * 100)} · güç %${Math.round(o.guc * 100)}`;
    canli.className = 'algilanan iyi';
  } else {
    canli.textContent = `Anlaşılamadı (${HAREKET_ADI[o.sonuc.hareket]}? güven %${Math.round(o.sonuc.guven * 100)})`;
    canli.className = 'algilanan zayif';
  }
}

// ---------------------------------------------------------------- 3. Kayıt

function secimBagla(kok: string, nitelik: string, sec: (deger: string) => void) {
  const butonlar = document.querySelectorAll<HTMLButtonElement>(`${kok} button`);
  for (const b of butonlar) {
    b.addEventListener('click', () => {
      for (const x of butonlar) x.classList.toggle('secili', x === b);
      sec(b.dataset[nitelik]!);
    });
  }
}
secimBagla('#etiketSecimi', 'etiket', (d) => (etiket = d as Etiket));
secimBagla('#elSecimi', 'el', (d) => (el = d as 'sag' | 'sol'));

const kaydet = $<HTMLButtonElement>('#kaydetDugmesi');
kaydet.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (kaydet.disabled) return;
  kaydet.classList.add('basili');
  kayitci.baslat(etiket, el);
  isaretler.push({ t: performance.now(), renk: 'rgba(255,255,255,0.5)' });
  try {
    navigator.vibrate?.(20);
  } catch {
    /* yok say */
  }
});
const birak = (e: Event) => {
  e.preventDefault();
  if (!kaydet.classList.contains('basili')) return;
  kayitBitti();
};
kaydet.addEventListener('pointerup', birak);
kaydet.addEventListener('pointercancel', birak);
kaydet.addEventListener('contextmenu', (e) => e.preventDefault());

function kayitBitti() {
  kaydet.classList.remove('basili');
  const k = kayitci.kaydediyor ? kayitci.bitir() : kayitci.kayitlar[kayitci.kayitlar.length - 1] ?? null;
  isaretler.push({ t: performance.now(), renk: k ? 'rgba(74,222,128,0.7)' : 'rgba(255,90,110,0.7)' });
  while (isaretler.length > 10) isaretler.shift();
  const durum = $('#kayitDurumu');
  if (k) {
    const sure = k.ornekler[k.ornekler.length - 1]![0] as number;
    durum.textContent = `Kaydedildi: ${ETIKETLER[k.etiket]} (${k.el === 'sag' ? 'sağ' : 'sol'}), ${k.ornekler.length} örnek, ${(sure / 1000).toFixed(1)} sn`;
    durum.className = 'durum tamam';
  } else {
    durum.textContent = 'Kayıt çok kısaydı, tekrar dene.';
    durum.className = 'durum hata';
  }
  sayilariYaz();
}

function sayilariYaz() {
  const s = kayitci.sayilar();
  const liste = $('#sayilar');
  liste.innerHTML = Object.entries(s)
    .map(([anahtar, n]) => {
      const [e, x] = anahtar.split('-') as [Etiket, string];
      return `<li>${ETIKETLER[e]} · ${x === 'sag' ? 'sağ' : 'sol'} <b>${n}</b></li>`;
    })
    .join('');
  const var_ = kayitci.kayitlar.length > 0;
  $<HTMLButtonElement>('#silDugmesi').disabled = !var_;
  $<HTMLButtonElement>('#indirDugmesi').disabled = !var_;
}

$('#silDugmesi').addEventListener('click', () => {
  kayitci.sonuncuyuSil();
  sayilariYaz();
});

$('#indirDugmesi').addEventListener('click', async () => {
  const hz = kalibrasyon?.hz ?? Math.max(0, hzOrnekleri.length - 1);
  const veri = kayitci.dosya(navigator.userAgent, hz, kalibrasyon);
  const metin = JSON.stringify(veri);
  const simdi = new Date();
  const ad = `hareket-kayitlari-${simdi.toISOString().slice(0, 16).replace(/[-:T]/g, '')}.json`;
  const dosya = new File([metin], ad, { type: 'application/json' });
  // Telefonlarda paylaşma menüsü daha kolay (Dosyalar'a kaydet, WhatsApp, e-posta…).
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [dosya] })) {
    try {
      await navigator.share({ files: [dosya], title: 'Hareket kayıtları' });
      return;
    } catch {
      /* iptal edildi ya da olmadı: indirmeye geç */
    }
  }
  const url = URL.createObjectURL(dosya);
  const a = document.createElement('a');
  a.href = url;
  a.download = ad;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
});

// Testler için
declare global {
  interface Window {
    __lab: { kayitci: KayitTutucu; kalibrasyon: () => Kalibrasyon | null; dosya: () => string };
  }
}
window.__lab = {
  kayitci,
  kalibrasyon: () => kalibrasyon,
  dosya: () => JSON.stringify(kayitci.dosya(navigator.userAgent, kalibrasyon?.hz ?? 0, kalibrasyon)),
};
