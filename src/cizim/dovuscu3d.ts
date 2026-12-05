// Çizgi film tarzı, kodla üretilen 3D dövüşçü.
// Kollar iki kemikli ters kinematik (IK) ile çizilir: her karede eldivenin gideceği nokta hesaplanır,
// dirsek bu noktaya göre yerleşir. Yumruk animasyonları bu hedef noktaların yörüngeleridir.
// Bu dosya oyun durumunu sadece OKUR, değiştirmez.

import * as THREE from 'three';
import { yumrukFazi, KACIS_SURESI, type Dovus, type Kose } from '../oyun/dovus';
import { YUMRUKLAR, type YumrukTuru } from '../oyun/yumruklar';
import { toonMalzeme } from './malzeme';
import { KARAKTERLER, type KarakterId } from '../oyun/karakterler';

// Dövüşçünün yerel ekseni: +z ileri (rakibe doğru), +x dövüşçünün solu, +y yukarı. Orijin ayakların ortası.
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const UST_KOL = 0.31;
const ON_KOL = 0.3;
const OMUZ_X = 0.23;
const OMUZ_Y = 0.39; // gövde pivotuna (bel) göre
const BEL_Y = 1.0;

/** Köşe rengi: eldivenler, kemer ve dişlik bu renkte (karakter ne olursa olsun köşe belli olsun). */
export const KOSE_RENGI: Record<Kose, number> = { 0: 0xd7263d, 1: 0x1f6fe5 };

// --- Poz tanımları (dövüşçü yerel uzayında, metre) ---

const GUARD = { sol: v(0.13, 1.47, 0.3), sag: v(-0.13, 1.5, 0.22) };
const YUKSEK_GARD = { sol: v(0.085, 1.6, 0.25), sag: v(-0.085, 1.6, 0.23) };

interface YumrukPozu {
  /** Hazırlıkta eldivenin geçtiği kontrol noktası (yay çizen yumruklar için). */
  kontrol: THREE.Vector3 | null;
  bitis: THREE.Vector3;
  /** Gövdenin dönüşü (radyan, + = sağ omuz öne). */
  donus: number;
  /** Gövdenin öne eğilmesi (radyan). */
  egilme: number;
  /** Dizlerden çökme (metre). */
  cokme: number;
}

const POZLAR: Record<YumrukTuru, YumrukPozu> = {
  jab: { kontrol: null, bitis: v(0.03, 1.56, 0.86), donus: -0.18, egilme: 0.08, cokme: 0.01 },
  cross: { kontrol: null, bitis: v(0.0, 1.55, 0.88), donus: 0.55, egilme: 0.14, cokme: 0.03 },
  solKrose: { kontrol: v(0.52, 1.53, 0.62), bitis: v(-0.02, 1.57, 0.82), donus: -0.55, egilme: 0.06, cokme: 0.04 },
  sagKrose: { kontrol: v(-0.52, 1.53, 0.6), bitis: v(0.02, 1.57, 0.82), donus: 0.65, egilme: 0.06, cokme: 0.04 },
  solAparkat: { kontrol: v(0.14, 1.12, 0.42), bitis: v(0.04, 1.68, 0.72), donus: -0.25, egilme: -0.05, cokme: 0.07 },
  sagAparkat: { kontrol: v(-0.14, 1.12, 0.42), bitis: v(-0.02, 1.68, 0.72), donus: 0.4, egilme: -0.05, cokme: 0.07 },
};

const egriGiris = (u: number) => u * u;
const egriCikis = (u: number) => 1 - (1 - u) * (1 - u);
const egriIkiYan = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

function bezier(a: THREE.Vector3, k: THREE.Vector3, b: THREE.Vector3, u: number, hedef: THREE.Vector3) {
  const m = 1 - u;
  return hedef.set(
    m * m * a.x + 2 * m * u * k.x + u * u * b.x,
    m * m * a.y + 2 * m * u * k.y + u * u * b.y,
    m * m * a.z + 2 * m * u * k.z + u * u * b.z,
  );
}

const YUKARI = v(0, 1, 0);

/** İki noktanın arasına bir kapsül mesh'i yerleştirir. */
function uzuvYerlestir(mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  const yon = b.clone().sub(a);
  const uzunluk = yon.length();
  mesh.position.copy(a).addScaledVector(yon, 0.5);
  mesh.quaternion.setFromUnitVectors(YUKARI, yon.normalize());
  mesh.scale.set(1, uzunluk / (mesh.userData.taban as number), 1);
}

function kapsul(yaricap: number, uzunluk: number, malzeme: THREE.Material) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(yaricap, uzunluk, 4, 10), malzeme);
  m.userData.taban = uzunluk;
  m.castShadow = true;
  return m;
}

class Kol {
  readonly ust: THREE.Mesh;
  readonly on: THREE.Mesh;
  readonly eldiven: THREE.Group;
  private dirsek = new THREE.Vector3();

  constructor(
    ebeveyn: THREE.Object3D,
    ten: THREE.Material,
    renk: THREE.Material,
    beyaz: THREE.Material,
    readonly taraf: 1 | -1,
  ) {
    this.ust = kapsul(0.058, UST_KOL, ten);
    this.on = kapsul(0.052, ON_KOL, ten);
    this.eldiven = new THREE.Group();
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), renk);
    top.scale.set(1, 0.92, 1.18);
    top.position.z = 0.02;
    top.castShadow = true;
    const bilek = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.07, 0.07, 16), beyaz);
    bilek.rotation.x = Math.PI / 2;
    bilek.position.z = -0.085;
    this.eldiven.add(top, bilek);
    ebeveyn.add(this.ust, this.on, this.eldiven);
  }

  /** Omuz ve hedef verildiğinde dirseği hesaplar ve kolu yerleştirir (hepsi gövde yerel uzayında). */
  coz(omuz: THREE.Vector3, hedef: THREE.Vector3) {
    const a = UST_KOL + 0.05;
    const b = ON_KOL + 0.05;
    const yon = hedef.clone().sub(omuz);
    let d = yon.length();
    const maks = a + b - 0.005;
    if (d > maks) {
      yon.setLength(maks);
      d = maks;
      hedef = omuz.clone().add(yon);
    }
    d = Math.max(d, 0.08);
    const n = yon.clone().normalize();
    const x = (a * a - b * b + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, a * a - x * x));
    // Dirsek aşağı ve dışarı bakar.
    const kutup = v(this.taraf * 0.7, -1, -0.25);
    kutup.addScaledVector(n, -kutup.dot(n)).normalize();
    this.dirsek.copy(omuz).addScaledVector(n, x).addScaledVector(kutup, h);
    uzuvYerlestir(this.ust, omuz, this.dirsek);
    uzuvYerlestir(this.on, this.dirsek, hedef);
    this.eldiven.position.copy(hedef);
    const bak = hedef.clone().sub(this.dirsek).normalize();
    this.eldiven.quaternion.setFromUnitVectors(v(0, 0, 1), bak);
  }
}

export class Dovuscu3D {
  readonly kok = new THREE.Group();
  private readonly dusme = new THREE.Group();
  private readonly govde = new THREE.Group();
  private readonly kafa = new THREE.Group();
  private readonly kollar: { sol: Kol; sag: Kol };
  private readonly solHedef = v(0, 0, 0);
  private readonly sagHedef = v(0, 0, 0);
  private nakavtBaslangic: number | null = null;
  private readonly yuzMalzeme: THREE.MeshToonMaterial;
  private readonly tenRengi: THREE.Color;
  private static readonly MORARTI = new THREE.Color(0xd2524a);

  constructor(
    readonly kose: Kose,
    readonly karakterId: KarakterId = 'pehlivan',
  ) {
    const g = KARAKTERLER[karakterId].gorunum;
    const ten = toonMalzeme(g.ten);
    this.tenRengi = new THREE.Color(g.ten);
    this.yuzMalzeme = ten.clone(); // yüz darbe aldıkça kızarır (gövdeyi etkilemez)
    const renk = toonMalzeme(KOSE_RENGI[kose]);
    const sortMalzeme = toonMalzeme(g.sort);
    const beyaz = toonMalzeme(0xf2f2f2);
    const koyu = toonMalzeme(0x1a1a1a);
    const sac = toonMalzeme(g.sac);

    this.kok.add(this.dusme);
    this.dusme.add(this.govde);
    this.govde.position.y = BEL_Y;

    // Bacaklar (duruş: sol ayak önde)
    const bacak = (kalca: THREE.Vector3, diz: THREE.Vector3, ayak: THREE.Vector3) => {
      const uyluk = kapsul(0.085, 0.3, ten);
      const baldir = kapsul(0.07, 0.3, ten);
      uzuvYerlestir(uyluk, kalca, diz);
      uzuvYerlestir(baldir, diz, ayak);
      const taban = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12, 4, 8), ten);
      taban.rotation.x = Math.PI / 2;
      taban.position.copy(ayak).add(v(0, -0.02, 0.06));
      taban.castShadow = true;
      this.dusme.add(uyluk, baldir, taban);
    };
    bacak(v(0.1, 0.95, 0.02), v(0.15, 0.52, 0.18), v(0.17, 0.07, 0.17));
    bacak(v(-0.1, 0.95, -0.02), v(-0.15, 0.5, -0.06), v(-0.18, 0.07, -0.2));

    // Şort ve kemer
    const sort = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.26, 20), sortMalzeme);
    sort.position.set(0, 0.9, 0);
    sort.scale.set(g.iri, 1, 0.8 * g.iri);
    sort.castShadow = true;
    const kemer = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 20), renk);
    kemer.position.set(0, 1.03, 0);
    kemer.scale.set(g.iri, 1, 0.8 * g.iri);
    this.dusme.add(sort, kemer);

    // Gövde (bel pivotunun üstünde)
    const govdeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.3, 6, 16), ten);
    govdeMesh.scale.set(1.3 * g.iri, 1, 0.82 * g.iri);
    govdeMesh.position.y = 0.22;
    govdeMesh.castShadow = true;
    const boyun = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12), ten);
    boyun.position.y = 0.5;
    this.govde.add(govdeMesh, boyun);

    // Kafa: büyükçe, çizgi film oranları
    this.kafa.position.y = 0.64;
    const kafaTop = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), this.yuzMalzeme);
    kafaTop.scale.set(1, 1.1, 1.02);
    kafaTop.castShadow = true;
    // Saç stili
    const sacParcalari: THREE.Object3D[] = [];
    if (g.sacStili === 'kisa' || g.sacStili === 'atkuyrugu' || g.sacStili === 'uzun' || g.sacStili === 'bandana') {
      const kapak = new THREE.Mesh(new THREE.SphereGeometry(0.162, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), sac);
      kapak.position.y = 0.025;
      kapak.rotation.x = -0.25;
      sacParcalari.push(kapak);
    }
    if (g.sacStili === 'atkuyrugu') {
      const kuyruk = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 4, 8), sac);
      kuyruk.position.set(0, 0.02, -0.17);
      kuyruk.rotation.x = 0.5;
      const toka = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 12), renk);
      toka.position.set(0, 0.075, -0.15);
      toka.rotation.x = 1.2;
      sacParcalari.push(kuyruk, toka);
    }
    if (g.sacStili === 'uzun') {
      // Omuzlara inen saç: başın arkasında yassı kapsül
      const arka = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.16, 4, 12), sac);
      arka.scale.set(1.15, 1, 0.55);
      arka.position.set(0, -0.06, -0.09);
      sacParcalari.push(arka);
    }
    if (g.sacStili === 'bandana') {
      const bant = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.022, 8, 28), toonMalzeme(g.aksesuar ?? 0xd7263d));
      bant.rotation.x = Math.PI / 2 - 0.25;
      bant.position.set(0, 0.06, 0.005);
      bant.scale.set(1, 1.04, 1);
      const uc = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.015), toonMalzeme(g.aksesuar ?? 0xd7263d));
      uc.position.set(0.03, 0.0, -0.17);
      uc.rotation.z = 0.4;
      sacParcalari.push(bant, uc);
    }
    if (g.biyik) {
      const biyik = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.08, 4, 8), sac);
      biyik.rotation.z = Math.PI / 2;
      biyik.position.set(0, -0.038, 0.15);
      const sol = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.04, 4, 6), sac);
      sol.position.set(0.05, -0.06, 0.142);
      const sag = sol.clone();
      sag.position.x = -0.05;
      sacParcalari.push(biyik, sol, sag);
    }
    if (g.sacStili === 'mohikan') {
      const serit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.28), sac);
      serit.position.set(0, 0.18, -0.01);
      serit.rotation.x = -0.15;
      sacParcalari.push(serit);
    }
    if (g.sacStili === 'kivircik') {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const yay = i % 2 === 0 ? 0.11 : 0.07;
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), sac);
        top.position.set(Math.cos(a) * yay, 0.13 + (i % 3) * 0.012, Math.sin(a) * yay - 0.02);
        sacParcalari.push(top);
      }
    }
    if (g.sakal) {
      const sakal = new THREE.Mesh(new THREE.SphereGeometry(0.152, 20, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), sac);
      sakal.scale.set(1.02, 1.12, 1.04);
      sakal.position.z = 0.012;
      sacParcalari.push(sakal);
    }
    const goz = (x: number) => {
      const ak = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), beyaz);
      ak.position.set(x, 0.025, 0.128);
      ak.scale.z = 0.6;
      const bebek = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), koyu);
      bebek.position.set(x, 0.025, 0.152);
      const kas = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.016, 0.02), sac);
      kas.position.set(x, 0.075, 0.135);
      kas.rotation.z = x > 0 ? -0.25 : 0.25; // kararlı, kaşları çatık
      this.kafa.add(ak, bebek, kas);
    };
    goz(0.055);
    goz(-0.055);
    const burun = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), this.yuzMalzeme);
    burun.position.set(0, -0.01, 0.158);
    const disLik = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.022, 0.02), renk);
    disLik.position.set(0, -0.075, 0.138);
    this.kafa.add(kafaTop, ...sacParcalari, burun, disLik);
    this.govde.add(this.kafa);

    this.kollar = {
      sol: new Kol(this.govde, ten, renk, beyaz, 1),
      sag: new Kol(this.govde, ten, renk, beyaz, -1),
    };
  }

  /** Eldivenin dünya konumunu verir (darbe efekti için). */
  eldivenKonumu(el: 'sol' | 'sag', hedef = new THREE.Vector3()) {
    return this.kollar[el].eldiven.getWorldPosition(hedef);
  }

  kafaKonumu(hedef = new THREE.Vector3()) {
    return this.kafa.getWorldPosition(hedef);
  }

  sifirla() {
    this.nakavtBaslangic = null;
  }

  /** Her karede çağrılır. zamanSn: gerçek zaman (saniye), dövüş durumu okunur. */
  guncelle(dovus: Dovus, zamanSn: number) {
    const d = dovus.dovusculer[this.kose];
    const garddaMi = d.gard;
    const temel = garddaMi ? YUKSEK_GARD : GUARD;
    this.solHedef.copy(temel.sol);
    this.sagHedef.copy(temel.sag);

    let donus = 0;
    let egilme = garddaMi ? 0.12 : 0.04;
    let cokme = garddaMi ? 0.04 : 0;
    let kafaEgilme = 0;
    let kafaDonus = 0;
    let kafaYatma = 0;

    // Hafif zıplama (boksör ritmi)
    const ritim = Math.sin(zamanSn * 5.2 + this.kose * 1.7);
    cokme += 0.012 * (ritim + 1);
    donus += 0.04 * Math.sin(zamanSn * 2.6 + this.kose);

    if (d.aksiyon) {
      const p = POZLAR[d.aksiyon.tur];
      const el = YUMRUKLAR[d.aksiyon.tur].el;
      const hedef = el === 'sol' ? this.solHedef : this.sagHedef;
      const baslangic = (el === 'sol' ? temel.sol : temel.sag).clone();
      const { faz, u } = yumrukFazi(d.aksiyon);
      let k: number;
      if (faz === 'hazirlik') {
        const e = egriGiris(u);
        if (p.kontrol) bezier(baslangic, p.kontrol, p.bitis, e, hedef);
        else hedef.lerpVectors(baslangic, p.bitis, e);
        k = egriCikis(u);
      } else if (faz === 'vurma') {
        hedef.copy(p.bitis);
        k = 1;
      } else {
        const e = egriIkiYan(u);
        hedef.lerpVectors(p.bitis, baslangic, e);
        k = 1 - e;
      }
      donus += p.donus * k;
      egilme += p.egilme * k;
      cokme += p.cokme * k;
      // Diğer el yüzü korur.
      const diger = el === 'sol' ? this.sagHedef : this.solHedef;
      diger.y += 0.06 * k;
      diger.z -= 0.03 * k;
    }

    // Darbe tepkisi
    if (d.sonDarbe) {
      const gecen = dovus.zaman - d.sonDarbe.zaman;
      const sure = d.sonDarbe.bloklandi ? 220 : 450;
      if (gecen >= 0 && gecen < sure) {
        const a = (1 - gecen / sure) ** 2;
        if (d.sonDarbe.bloklandi) {
          egilme -= 0.08 * a;
        } else {
          const tur = d.sonDarbe.tur;
          egilme -= 0.22 * a;
          if (tur === 'solKrose') {
            kafaDonus -= 0.6 * a;
            kafaYatma += 0.3 * a;
            donus -= 0.25 * a;
          } else if (tur === 'sagKrose') {
            kafaDonus += 0.6 * a;
            kafaYatma -= 0.3 * a;
            donus += 0.25 * a;
          } else if (tur === 'solAparkat' || tur === 'sagAparkat') {
            kafaEgilme -= 0.7 * a;
          } else {
            kafaEgilme -= 0.45 * a;
          }
        }
      }
    }

    // Yüz rengi: can azaldıkça kızarır, darbe anında kısa süre daha da kızarır.
    let kizarma = (1 - d.can / 100) * 0.45;
    if (d.sonDarbe && !d.sonDarbe.bloklandi) {
      const gecen = dovus.zaman - d.sonDarbe.zaman;
      if (gecen >= 0 && gecen < 250) kizarma += 0.35 * (1 - gecen / 250);
    }
    this.yuzMalzeme.color.copy(this.tenRengi).lerp(Dovuscu3D.MORARTI, Math.min(0.85, kizarma));

    // Kaçış: gövde yana kayar ve eğilir (yön dövüşçünün kendi solu/sağı)
    let yanKayma = 0;
    let yanYatma = 0;
    if (d.kacis) {
      const isaret = d.kacis.yon === 'sol' ? 1 : -1;
      const m = Math.sin(Math.PI * Math.min(1, d.kacis.t / KACIS_SURESI));
      yanKayma = isaret * 0.16 * m;
      yanYatma = -isaret * 0.32 * m;
      cokme += 0.07 * m;
      this.solHedef.x += yanKayma;
      this.sagHedef.x += yanKayma;
      this.solHedef.y -= 0.05 * m;
      this.sagHedef.y -= 0.05 * m;
    }

    // Maç sonu: nakavtta düşer, kararda kaybeden başını eğer, kazanan kollarını kaldırır
    let dusus = 0;
    const sonuc = dovus.sonuc;
    const kaybetti = !!sonuc && sonuc.kazanan !== null && sonuc.kazanan !== this.kose;
    const kazandi = !!sonuc && sonuc.kazanan === this.kose;
    if (sonuc && this.nakavtBaslangic === null) this.nakavtBaslangic = dovus.zaman;
    if (this.nakavtBaslangic !== null && sonuc?.sebep !== 'nakavt') {
      const t = (dovus.zaman - this.nakavtBaslangic) / 1000;
      const z = Math.min(1, t / 0.8);
      if (kaybetti) {
        kafaEgilme += 0.45 * z;
        this.solHedef.lerp(v(0.2, 1.15, 0.12), z);
        this.sagHedef.lerp(v(-0.2, 1.15, 0.12), z);
      } else if (kazandi && t > 0.6) {
        const k = Math.min(1, (t - 0.6) / 0.5);
        this.solHedef.lerp(v(0.3, 2.05, 0.05), k);
        this.sagHedef.lerp(v(-0.3, 2.05, 0.05), k);
        egilme -= 0.15 * k;
      } else if (!kazandi) {
        this.solHedef.lerp(v(0.18, 1.2, 0.15), z); // berabere: gard indirir
        this.sagHedef.lerp(v(-0.18, 1.2, 0.15), z);
      }
    } else if (this.nakavtBaslangic !== null) {
      const t = (dovus.zaman - this.nakavtBaslangic) / 1000;
      if (kaybetti) {
        dusus = Math.min(1, t / 0.75) ** 2;
        kafaEgilme -= 0.5 * Math.min(1, t / 0.3);
        this.solHedef.set(0.32, 1.2, 0.1);
        this.sagHedef.set(-0.32, 1.2, 0.1);
      } else if (kazandi && t > 1.1) {
        const z = Math.min(1, (t - 1.1) / 0.5);
        this.solHedef.lerp(v(0.3, 2.05, 0.05), z);
        this.sagHedef.lerp(v(-0.3, 2.05, 0.05), z);
        egilme -= 0.15 * z;
        donus *= 1 - z;
        cokme = cokme * (1 - z) - 0.05 * z * Math.abs(Math.sin(t * 6));
      }
    }

    this.dusme.rotation.x = -dusus * (Math.PI / 2 - 0.12);
    this.dusme.position.z = -dusus * 0.15;
    this.govde.position.set(yanKayma, BEL_Y - cokme, 0);
    this.govde.rotation.set(egilme, donus, yanYatma, 'YXZ');
    this.kafa.rotation.set(kafaEgilme - egilme * 0.6, kafaDonus - donus * 0.5, kafaYatma, 'YXZ');

    // IK: hedefler dövüşçü uzayında; gövde uzayına çevrilir.
    this.kok.updateMatrixWorld(true);
    const solOmuz = v(OMUZ_X, OMUZ_Y, 0);
    const sagOmuz = v(-OMUZ_X, OMUZ_Y, 0);
    const donustur = (p: THREE.Vector3) => this.govde.worldToLocal(this.dusme.localToWorld(p.clone()));
    this.kollar.sol.coz(solOmuz, donustur(this.solHedef));
    this.kollar.sag.coz(sagOmuz, donustur(this.sagHedef));
  }
}
