// Antrenman modu: izin → kalibrasyon → 3 düz yumrukla ısınma → karışık görevler → sonuç ve ipuçları.
// Görevler sırasında yapılan yumruklar istenen etiketle otomatik kaydedilir (yumruk tanımayı ayarlamak için).
import '../ortak/stil.css';
import qrcode from 'qrcode-generator';
import { SensorOkuyucu, izinIste, izinMesaji } from '../sensor/okuyucu';
import { DogrusalIvme, type Kalibrasyon } from '../sensor/kalibrasyon';
import { KayitTutucu } from '../sensor/kayit';
import { kayitDosyasiVer } from '../sensor/indir';
import { uzunluk } from '../sensor/vektor';
import { YumrukTakip, type TakipOlayi } from '../hareket/yumrukTakip';
import { durumYazisi } from '../hareket/durumYazisi';
import { ALGILANAN_ADI, GOREV_ADI, GOREV_IPUCU, degerlendir, programOlustur, type Algilanan, type Deneme, type Gorev } from './program';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const params = new URLSearchParams(location.search);
const KISA = params.get('kisa') === '1'; // testler için kısa program

/** Bir görev için en uzun bekleme (ms). */
const GOREV_SURESI = 4000;
/** Görev gösterildikten sonra bu süre içindeki algılamalar sayılmaz (önceki hareketin artığı). */
const OLU_SURE = 250;
/** Sonucun ekranda kalma süresi (ms). */
const SONUC_SURESI = 1100;

type Faz = 'giris' | 'hazirlik' | 'gorev' | 'sonuc';
let faz: Faz = 'giris';

const okuyucu = new SensorOkuyucu();
const kayitci = new KayitTutucu(400, 4000);
let kalibrasyon: Kalibrasyon | null = null;
let takip: YumrukTakip | null = null;
let dogrusal = new DogrusalIvme();
let hareket = 0;

let program: Gorev[] = [];
let sira = 0;
let denemeler: Deneme[] = [];
let aktif: { gorev: Gorev; t0: number; zamanlayici: number } | null = null;

function ekran(ad: Faz) {
  faz = ad;
  $('#girisEkrani').classList.toggle('gizli', ad !== 'giris');
  $('#hazirlikEkrani').classList.toggle('gizli', ad !== 'hazirlik');
  $('#gorevEkrani').classList.toggle('gizli', ad !== 'gorev');
  $('#sonucEkrani').classList.toggle('gizli', ad !== 'sonuc');
}

function titret(desen: number | number[]) {
  try {
    navigator.vibrate?.(desen);
  } catch {
    /* iPhone desteklemiyor */
  }
}

// Sensörden gelen her örnek
okuyucu.dinle((o) => {
  kayitci.ekle(o);
  hareket = uzunluk(dogrusal.hesapla(o));
  if (!takip) return;
  const olay = takip.ekle(o);
  if (olay) takipOlayi(olay);
});

function kare() {
  if (takip && (faz === 'gorev' || faz === 'hazirlik')) {
    const d = durumYazisi(takip.dedektor);
    for (const id of ['#algilamaDurumu', '#hazirlikDurumu']) {
      const el = $(id);
      el.textContent = d.metin;
      el.className = 'algilama-durumu ' + d.tur;
    }
  }
  if (faz === 'gorev') {
    $('#hareketCubugu').style.width = `${Math.min(100, (hareket / 30) * 100)}%`;
    $('#egimYazi').textContent = `${Math.round(takip?.yanAci ?? 0)}°`;
    if (aktif) {
      const kalan = 1 - (performance.now() - aktif.t0) / GOREV_SURESI;
      $('#gorevSuresi').style.width = `${Math.max(0, kalan) * 100}%`;
    }
  }
  requestAnimationFrame(kare);
}
requestAnimationFrame(kare);

// ---------------------------------------------------------------- Giriş

// Bilgisayarda açıldıysa telefona geçmek için QR
if (!matchMedia('(pointer: coarse)').matches) telefondaAcGoster();
function telefondaAcGoster() {
  const qr = qrcode(0, 'M');
  qr.addData(location.href.split('#')[0]!);
  qr.make();
  $('#antQr').innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
  $('#telefondaAc').classList.remove('gizli');
}

$('#baslaDugmesi').addEventListener('click', async () => {
  const durum = $('#girisDurumu');
  const sonuc = await izinIste(); // iPhone: dokunuşun içinde istenmeli
  if (sonuc !== 'verildi') {
    durum.textContent = izinMesaji(sonuc);
    durum.className = 'durum hata';
    return;
  }
  okuyucu.baslat();
  durum.textContent = 'Sensörler bekleniyor…';
  durum.className = 'durum';
  if (!(await okuyucu.veriGeliyorMu(2000))) {
    durum.textContent = 'Sensör verisi gelmiyor. Antrenman telefonda yapılır.';
    durum.className = 'durum hata';
    telefondaAcGoster();
    return;
  }
  try {
    await navigator.wakeLock?.request('screen');
  } catch {
    /* desteklenmiyor */
  }
  void kalibreEt();
});

// ---------------------------------------------------------------- Hazırlık

async function kalibreEt() {
  ekran('hazirlik');
  takip = null;
  $('#tekrarKalibre').classList.add('gizli');
  $('#isinmaNoktalari').classList.add('gizli');
  const cubuk = $('#hazirlikIlerleme');
  cubuk.style.width = '0';
  $('#hazirlikBaslik').textContent = 'Gard pozisyonunu al';
  for (let i = 3; i > 0; i--) {
    $('#hazirlikYazi').textContent = `Telefon sağ yumruğunda, ekran avucuna bakıyor… ${i}`;
    titret(30);
    await new Promise((r) => setTimeout(r, 700));
  }
  $('#hazirlikYazi').textContent = 'Kıpırdama…';
  const sonuc = await okuyucu.kalibreEt((oran) => (cubuk.style.width = `${oran * 100}%`));
  if (!sonuc.tamam) {
    $('#hazirlikBaslik').textContent = 'Olmadı';
    $('#hazirlikYazi').textContent = sonuc.sebep;
    $('#tekrarKalibre').classList.remove('gizli');
    return;
  }
  kalibrasyon = sonuc.kal;
  dogrusal = new DogrusalIvme(kalibrasyon.isaret === -1 ? -1 : 1);
  takip = new YumrukTakip(kalibrasyon);
  titret([40, 60, 40]);
  $('#hazirlikBaslik').textContent = 'Isınma: 3 düz yumruk';
  $('#hazirlikYazi').textContent = 'Gard pozisyonundan dümdüz ileri 3 yumruk at. Her yumruktan sonra gard pozisyonuna dön.';
  $('#isinmaNoktalari').classList.remove('gizli');
  noktalar(0);
}
$('#tekrarKalibre').addEventListener('click', () => void kalibreEt());

function noktalar(n: number) {
  $('#isinmaNoktalari')
    .querySelectorAll('i')
    .forEach((x, i) => x.classList.toggle('dolu', i < n));
}

// ---------------------------------------------------------------- Görevler

function programBaslat() {
  program = KISA ? programOlustur({ duz: 2, krose: 2, aparkat: 2, kacis: 2 }) : programOlustur();
  sira = 0;
  denemeler = [];
  ekran('gorev');
  window.setTimeout(gorevGoster, 900);
}

function gorevGoster() {
  const gorev = program[sira]!;
  $('#gorevSayaci').textContent = `${sira + 1} / ${program.length}`;
  $('#gorevKomutu').textContent = GOREV_ADI[gorev];
  $('#gorevIpucu').textContent = GOREV_IPUCU[gorev];
  $('#gorevSonucu').textContent = '';
  $('#gorevSonucu').className = 'a-sonuc';
  $('#gorevEkrani').dataset.gorev = gorev;
  titret(25);
  // Yumruk görevleri istenen etiketle kaydedilir (basmadan önceki 400 ms dahil).
  if (gorev === 'duz' || gorev === 'krose' || gorev === 'aparkat') kayitci.baslat(gorev, 'sag');
  aktif = { gorev, t0: performance.now(), zamanlayici: window.setTimeout(() => sonuclandir('yok'), GOREV_SURESI) };
}

function takipOlayi(o: TakipOlayi) {
  if (faz === 'hazirlik') {
    if (o.tip === 'ogrenme') {
      noktalar(o.sayi);
      titret(40);
    } else if (o.tip === 'ogrenildi') {
      if (kalibrasyon) kalibrasyon.eksenler = o.eksenler;
      noktalar(3);
      titret([60, 60, 60]);
      $('#hazirlikBaslik').textContent = 'Hazırsın!';
      $('#hazirlikYazi').textContent = 'Görevler başlıyor…';
      window.setTimeout(programBaslat, 1000);
    }
    return;
  }
  if (faz !== 'gorev' || !aktif || performance.now() - aktif.t0 < OLU_SURE) return;
  if (o.tip === 'yumruk') sonuclandir(o.hareket, o.guc);
  else if (o.tip === 'belirsiz') sonuclandir('belirsiz');
  else if (o.tip === 'kacis') sonuclandir(o.yon === 'sol' ? 'kacisSol' : 'kacisSag');
}

function sonuclandir(algilanan: Algilanan, guc?: number) {
  if (!aktif) return;
  const { gorev, t0, zamanlayici } = aktif;
  window.clearTimeout(zamanlayici);
  aktif = null;
  denemeler.push({ gorev, algilanan, guc, sure: Math.round(performance.now() - t0) });
  // Kaydın sonuna hareketin kuyruğu da girsin
  window.setTimeout(() => {
    if (kayitci.kaydediyor) kayitci.bitir();
  }, 350);
  const kutu = $('#gorevSonucu');
  if (algilanan === gorev) {
    kutu.innerHTML = `✓ DOĞRU${guc !== undefined ? `<small>güç %${Math.round(guc * 100)}</small>` : ''}`;
    kutu.className = 'a-sonuc dogru';
    titret(50);
  } else {
    kutu.innerHTML = `✗ ${ALGILANAN_ADI[algilanan].toLocaleUpperCase('tr')}<small>${GOREV_IPUCU[gorev]}</small>`;
    kutu.className = 'a-sonuc yanlis';
    titret([30, 50, 30]);
  }
  $('#dogruSayaci').textContent = `${denemeler.filter((d) => d.algilanan === d.gorev).length} doğru`;
  window.setTimeout(() => {
    sira++;
    if (sira < program.length) gorevGoster();
    else sonucGoster();
  }, SONUC_SURESI);
}

// ---------------------------------------------------------------- Sonuç

function sonucGoster() {
  ekran('sonuc');
  const s = degerlendir(denemeler);
  $('#basariYuzde').textContent = `%${Math.round(s.basari * 100)}`;
  $('#basariSayi').textContent = `${s.dogru} / ${s.toplam} doğru`;
  $('#sonucYorum').textContent = s.yorum;
  $('#sonucTablo').innerHTML = s.gorevler
    .map(
      (g) => `<tr class="${g.dogru === g.toplam ? 'tam' : ''}">
        <td>${GOREV_ADI[g.gorev]}</td><td>${g.dogru} / ${g.toplam}</td>
        <td>${g.ipucu ?? '✓'}</td></tr>`,
    )
    .join('');
  $('#ortalamaGuc').textContent = s.ortalamaGuc === null ? '' : `Doğru yumruklarının ortalama gücü: %${Math.round(s.ortalamaGuc * 100)}`;
  $<HTMLButtonElement>('#indirDugmesi').disabled = kayitci.kayitlar.length === 0;
  // Kumandadan gelindiyse oyuna dönüş linki
  const oda = params.get('oda');
  if (oda) {
    const a = $<HTMLAnchorElement>('#oyunaDon');
    a.href = `./kumanda.html?oda=${encodeURIComponent(oda)}`;
    a.textContent = 'Oyuna dön';
  }
}

$('#tekrarDugmesi').addEventListener('click', () => programBaslat());
$('#indirDugmesi').addEventListener('click', () => {
  void kayitDosyasiVer(kayitci.dosya(navigator.userAgent, kalibrasyon?.hz ?? 0, kalibrasyon), 'antrenman-kayitlari');
});

// Testler için
declare global {
  interface Window {
    __antrenman: {
      faz: () => Faz;
      gorev: () => Gorev | null;
      denemeler: () => Deneme[];
      sonuc: () => ReturnType<typeof degerlendir>;
      kayitSayisi: () => number;
    };
  }
}
window.__antrenman = {
  faz: () => faz,
  gorev: () => aktif?.gorev ?? null,
  denemeler: () => denemeler,
  sonuc: () => degerlendir(denemeler),
  kayitSayisi: () => kayitci.kayitlar.length,
};
