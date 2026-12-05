// Darbe efektleri: ışık patlaması (sprite), ter damlacıkları, kamera sarsıntısı.
import * as THREE from 'three';

function yildizDokusu(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,240,180,0.9)');
  grad.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = grad;
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 64 : 22;
    const a = (i / 16) * Math.PI * 2;
    const x = 64 + Math.cos(a) * r;
    const y = 64 + Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Patlama {
  sprite: THREE.Sprite;
  yas: number;
  omur: number;
  boyut: number;
  /** Halka: küçükten büyüğe hızla açılır. */
  halka?: boolean;
}

function halkaDokusu(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(255,255,255,1)';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(64, 64, 52, 0, Math.PI * 2);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Damla {
  mesh: THREE.Mesh;
  hiz: THREE.Vector3;
  yas: number;
}

export class Efektler {
  private patlamalar: Patlama[] = [];
  private damlalar: Damla[] = [];
  private doku = yildizDokusu();
  private halka = halkaDokusu();
  private damlaGeo = new THREE.SphereGeometry(0.012, 6, 4);
  private damlaMalzeme = new THREE.MeshBasicMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.85 });
  sarsinti = 0;

  constructor(private readonly sahne: THREE.Scene) {}

  darbe(konum: THREE.Vector3, guc: number, bloklandi: boolean) {
    const malzeme = new THREE.SpriteMaterial({
      map: this.doku,
      color: bloklandi ? 0x9cc8ff : 0xffffff,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(malzeme);
    sprite.position.copy(konum);
    this.sahne.add(sprite);
    const boyut = bloklandi ? 0.3 : 0.35 + guc * 0.04;
    this.patlamalar.push({ sprite, yas: 0, omur: bloklandi ? 0.15 : 0.22, boyut });
    if (!bloklandi && guc >= 8) {
      const h = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.halka, color: 0xffe9b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      h.position.copy(konum);
      this.sahne.add(h);
      this.patlamalar.push({ sprite: h, yas: 0, omur: 0.2, boyut: 0.5 + guc * 0.04, halka: true });
    }
    if (!bloklandi) {
      const adet = 6 + Math.round(guc);
      for (let i = 0; i < adet; i++) {
        const mesh = new THREE.Mesh(this.damlaGeo, this.damlaMalzeme);
        mesh.position.copy(konum);
        const hiz = new THREE.Vector3((Math.random() - 0.5) * 1.6, Math.random() * 1.4 + 0.3, (Math.random() - 0.5) * 1.6);
        this.sahne.add(mesh);
        this.damlalar.push({ mesh, hiz, yas: 0 });
      }
      this.sarsinti = Math.min(1, this.sarsinti + 0.25 + guc * 0.04);
    } else {
      this.sarsinti = Math.min(1, this.sarsinti + 0.08);
    }
  }

  guncelle(dt: number) {
    this.patlamalar = this.patlamalar.filter((p) => {
      p.yas += dt;
      const u = p.yas / p.omur;
      if (u >= 1) {
        this.sahne.remove(p.sprite);
        p.sprite.material.dispose();
        return false;
      }
      const s = p.halka ? p.boyut * (0.15 + u * 1.6) : p.boyut * (0.5 + u * 1.2);
      p.sprite.scale.set(s, s, s);
      p.sprite.material.opacity = p.halka ? (1 - u) * 0.8 : 1 - u;
      if (!p.halka) p.sprite.material.rotation = u * 0.6;
      return true;
    });
    this.damlalar = this.damlalar.filter((d) => {
      d.yas += dt;
      if (d.yas > 0.6 || d.mesh.position.y < 0) {
        this.sahne.remove(d.mesh);
        return false;
      }
      d.hiz.y -= 9.8 * dt;
      d.mesh.position.addScaledVector(d.hiz, dt);
      return true;
    });
    this.sarsinti = Math.max(0, this.sarsinti - dt * 3.5);
  }
}
