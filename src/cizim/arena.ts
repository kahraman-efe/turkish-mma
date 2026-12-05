// Oktagon arena: zemin, kafes, direkler, ışıklar, seyirci.
// Seyirci tek bir "instanced" mesh ile çizilir; yüzlerce figür tek çizim çağrısında.

import * as THREE from 'three';

export const OKTAGON_YARICAP = 4.2;
const KAFES_YUKSEKLIK = 1.75;

export interface Arena {
  grup: THREE.Group;
  guncelle(zamanSn: number, heyecan: number): void;
  /** Seyirci fotoğraf flaşları (düşük kalitede kapatılır). */
  flaslar: THREE.Points;
}

function zeminDokusu(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e9e6df';
  g.fillRect(0, 0, 1024, 1024);
  // Hafif kumaş dokusu
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.025})`;
    g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }
  // Orta logo
  g.save();
  g.translate(512, 512);
  g.beginPath();
  g.arc(0, 0, 170, 0, Math.PI * 2);
  g.fillStyle = '#c8102e';
  g.fill();
  g.lineWidth = 10;
  g.strokeStyle = '#ffffff';
  g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(-28, 0, 72, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#c8102e';
  g.beginPath();
  g.arc(-8, 0, 58, 0, Math.PI * 2);
  g.fill();
  // yıldız
  g.fillStyle = '#ffffff';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 34 : 14;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = 78 + Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  g.restore();
  g.fillStyle = 'rgba(30,30,30,0.85)';
  g.font = 'bold 64px "Arial Black", Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText('TÜRKİYE MMA', 512, 790);
  g.save();
  g.translate(512, 512);
  g.rotate(Math.PI);
  g.fillText('TÜRKİYE MMA', 0, 278);
  g.restore();
  // Kenar çizgisi
  g.strokeStyle = 'rgba(200,16,46,0.8)';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(512, 512, 430, 0, Math.PI * 2);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function telDokusu(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 64, 64);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 32);
  g.lineTo(32, 0);
  g.lineTo(64, 32);
  g.lineTo(32, 64);
  g.closePath();
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function arenaOlustur(sahne: THREE.Scene): Arena {
  const grup = new THREE.Group();
  sahne.add(grup);

  // Salon zemini
  const salon = new THREE.Mesh(
    new THREE.CircleGeometry(40, 48),
    new THREE.MeshStandardMaterial({ color: 0x0c0e14, roughness: 0.95 }),
  );
  salon.rotation.x = -Math.PI / 2;
  salon.position.y = -0.62;
  salon.receiveShadow = true;
  grup.add(salon);

  // Oktagon platformu: üst yüz dövüş zemini (y = 0)
  const zeminMalzeme = new THREE.MeshStandardMaterial({ map: zeminDokusu(), roughness: 0.85 });
  const yanMalzeme = new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.6 });
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(OKTAGON_YARICAP + 0.35, OKTAGON_YARICAP + 0.45, 0.62, 8), [
    yanMalzeme,
    zeminMalzeme,
    yanMalzeme,
  ]);
  platform.position.y = -0.31;
  platform.receiveShadow = true;
  grup.add(platform);

  // Kafes: 8 direk, tel paneller, üst minder
  const tel = telDokusu();
  const direkMalzeme = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.2 });
  const minderMalzeme = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.7 });
  const seritMalzeme = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.6 });
  const kenar = 2 * OKTAGON_YARICAP * Math.sin(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.sin(a) * OKTAGON_YARICAP;
    const z = Math.cos(a) * OKTAGON_YARICAP;
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, KAFES_YUKSEKLIK + 0.1, 12), direkMalzeme);
    direk.position.set(x, (KAFES_YUKSEKLIK + 0.1) / 2, z);
    direk.castShadow = true;
    grup.add(direk);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 12), i % 2 === 0 ? seritMalzeme : minderMalzeme);
    ped.position.set(x, 0.75, z);
    grup.add(ped);

    const b = ((i + 0.5) / 8) * Math.PI * 2;
    const ap = OKTAGON_YARICAP * Math.cos(Math.PI / 8);
    const mx = Math.sin(b) * ap;
    const mz = Math.cos(b) * ap;
    const panelDoku = tel.clone();
    panelDoku.repeat.set(kenar / 0.09, KAFES_YUKSEKLIK / 0.09);
    panelDoku.needsUpdate = true;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(kenar, KAFES_YUKSEKLIK - 0.25),
      new THREE.MeshStandardMaterial({
        color: 0x2a2d33,
        alphaMap: panelDoku,
        transparent: true,
        alphaTest: 0.3,
        side: THREE.DoubleSide,
        metalness: 0.5,
        roughness: 0.5,
      }),
    );
    panel.position.set(mx, 0.25 + (KAFES_YUKSEKLIK - 0.25) / 2, mz);
    panel.rotation.y = b;
    grup.add(panel);
    const ustMinder = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, kenar, 10), minderMalzeme);
    ustMinder.position.set(mx, KAFES_YUKSEKLIK, mz);
    ustMinder.rotation.set(0, b, Math.PI / 2);
    grup.add(ustMinder);
    const altBant = new THREE.Mesh(new THREE.BoxGeometry(kenar, 0.25, 0.06), i % 2 === 0 ? seritMalzeme : minderMalzeme);
    altBant.position.set(mx, 0.125, mz);
    altBant.rotation.y = b;
    grup.add(altBant);
  }

  // Tavan ışık halkası (görsel)
  const isikMalzeme = new THREE.MeshBasicMaterial({ color: 0xfff4dc });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const kutu = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), isikMalzeme);
    kutu.position.set(Math.sin(a) * 3.2, 7.5, Math.cos(a) * 3.2);
    grup.add(kutu);
  }

  // Işıklar
  sahne.add(new THREE.HemisphereLight(0x8090b0, 0x101015, 0.6));
  const anaIsik = new THREE.DirectionalLight(0xfff3e0, 2.2);
  anaIsik.position.set(1.5, 9, 3.5);
  anaIsik.castShadow = true;
  anaIsik.shadow.mapSize.set(2048, 2048);
  anaIsik.shadow.camera.left = -3;
  anaIsik.shadow.camera.right = 3;
  anaIsik.shadow.camera.top = 3;
  anaIsik.shadow.camera.bottom = -3;
  anaIsik.shadow.camera.near = 2;
  anaIsik.shadow.camera.far = 20;
  anaIsik.shadow.bias = -0.0005;
  sahne.add(anaIsik);
  const kirmiziArka = new THREE.SpotLight(0xff3b4e, 18, 14, 0.5, 0.6);
  kirmiziArka.position.set(-5, 4.5, -3);
  kirmiziArka.target.position.set(-0.5, 1.3, 0);
  const maviArka = new THREE.SpotLight(0x3b82ff, 18, 14, 0.5, 0.6);
  maviArka.position.set(5, 4.5, -3);
  maviArka.target.position.set(0.5, 1.3, 0);
  sahne.add(kirmiziArka, kirmiziArka.target, maviArka, maviArka.target);

  // Seyirci: tribünlerde halkalar halinde
  const kisiSayisi = 900;
  const govdeGeo = new THREE.CapsuleGeometry(0.2, 0.45, 3, 8);
  govdeGeo.translate(0, 0.42, 0);
  const kafaGeo = new THREE.SphereGeometry(0.15, 8, 6);
  kafaGeo.translate(0, 0.98, 0);
  const govdeler = new THREE.InstancedMesh(govdeGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), kisiSayisi);
  const kafalar = new THREE.InstancedMesh(kafaGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), kisiSayisi);
  const konumlar: { x: number; y: number; z: number; ry: number; faz: number; hiz: number }[] = [];
  const renkler = [0x2b2f3a, 0x3a2b2b, 0x1f2a3a, 0x3b3b3b, 0x4a1c22, 0x1c2c4a, 0x5a5a5a, 0x222222, 0x6b2a2a];
  const tenler = [0xf0c29a, 0xc98d62, 0xe0b08a, 0x8d5a3b, 0xf2d0b0];
  const renk = new THREE.Color();
  let n = 0;
  for (let sira = 0; sira < 8 && n < kisiSayisi; sira++) {
    const r = 7 + sira * 1.1;
    const y = -0.6 + sira * 0.55;
    const adet = Math.floor((2 * Math.PI * r) / 0.62);
    for (let i = 0; i < adet && n < kisiSayisi; i++, n++) {
      const a = (i / adet) * Math.PI * 2 + sira * 0.13;
      konumlar.push({ x: Math.sin(a) * r, y, z: Math.cos(a) * r, ry: a + Math.PI, faz: Math.random() * 10, hiz: 4 + Math.random() * 4 });
      govdeler.setColorAt(n, renk.setHex(renkler[(Math.random() * renkler.length) | 0]!));
      kafalar.setColorAt(n, renk.setHex(tenler[(Math.random() * tenler.length) | 0]!));
    }
  }
  govdeler.count = kafalar.count = n;
  grup.add(govdeler, kafalar);
  // Tribün basamakları
  for (let sira = 0; sira < 8; sira++) {
    const r = 7 + sira * 1.1;
    const basamak = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.55, r + 0.55, 0.55, 48, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 1, side: THREE.BackSide }),
    );
    basamak.position.y = -0.6 + sira * 0.55 - 0.27;
    grup.add(basamak);
    const ust = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.55, r + 0.55, 48),
      new THREE.MeshStandardMaterial({ color: 0x191b22, roughness: 1 }),
    );
    ust.rotation.x = -Math.PI / 2;
    ust.position.y = -0.6 + sira * 0.55;
    grup.add(ust);
  }

  // Seyirciden fotoğraf flaşları: rastgele noktalar kısa süre parlar.
  const flasSayisi = 70;
  const flasKonum = new Float32Array(flasSayisi * 3);
  const flasRenk = new Float32Array(flasSayisi * 3);
  const flasOmur = new Float32Array(flasSayisi);
  for (let i = 0; i < flasSayisi; i++) {
    const k = konumlar[Math.floor(Math.random() * konumlar.length)]!;
    flasKonum.set([k.x * 0.98, k.y + 1.0, k.z * 0.98], i * 3);
  }
  const flasGeo = new THREE.BufferGeometry();
  flasGeo.setAttribute('position', new THREE.BufferAttribute(flasKonum, 3));
  flasGeo.setAttribute('color', new THREE.BufferAttribute(flasRenk, 3));
  const flaslar = new THREE.Points(
    flasGeo,
    new THREE.PointsMaterial({ size: 0.55, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  grup.add(flaslar);
  let sonFlasZamani = 0;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3(1, 1, 1);
  const eksen = new THREE.Vector3(0, 1, 0);

  function guncelle(zamanSn: number, heyecan: number) {
    for (let i = 0; i < konumlar.length; i++) {
      const k = konumlar[i]!;
      const zipla = Math.max(0, Math.sin(zamanSn * k.hiz + k.faz)) * (0.03 + heyecan * 0.22);
      p.set(k.x, k.y + zipla, k.z);
      q.setFromAxisAngle(eksen, k.ry);
      m.compose(p, q, s);
      govdeler.setMatrixAt(i, m);
      kafalar.setMatrixAt(i, m);
    }
    govdeler.instanceMatrix.needsUpdate = true;
    kafalar.instanceMatrix.needsUpdate = true;

    // Flaşlar: heyecan arttıkça sıklaşır
    const dt = Math.min(0.1, Math.max(0, zamanSn - sonFlasZamani));
    sonFlasZamani = zamanSn;
    const olasilik = dt * (0.3 + heyecan * 6);
    for (let i = 0; i < flasSayisi; i++) {
      flasOmur[i] = Math.max(0, flasOmur[i]! - dt);
      if (flasOmur[i] === 0 && Math.random() < olasilik / flasSayisi * 6) flasOmur[i] = 0.07;
      const p = flasOmur[i]! > 0 ? 1 : 0;
      flasRenk[i * 3] = p;
      flasRenk[i * 3 + 1] = p;
      flasRenk[i * 3 + 2] = p * 0.95;
    }
    flasGeo.attributes.color!.needsUpdate = true;
  }
  guncelle(0, 0);

  return { grup, guncelle, flaslar };
}
