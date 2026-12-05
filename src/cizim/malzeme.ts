// Çizgi film (toon) görünümü için ortak malzemeler.
import * as THREE from 'three';

let gradyan: THREE.DataTexture | null = null;

/** 3 basamaklı ışık geçişi: çizgi film gölgelendirmesi. */
function toonGradyan(): THREE.DataTexture {
  if (gradyan) return gradyan;
  const veri = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  gradyan = new THREE.DataTexture(veri, 3, 1, THREE.RGBAFormat);
  gradyan.minFilter = THREE.NearestFilter;
  gradyan.magFilter = THREE.NearestFilter;
  gradyan.generateMipmaps = false;
  gradyan.needsUpdate = true;
  return gradyan;
}

const onbellek = new Map<number, THREE.MeshToonMaterial>();

export function toonMalzeme(renk: number): THREE.MeshToonMaterial {
  let m = onbellek.get(renk);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: renk, gradientMap: toonGradyan() });
    onbellek.set(renk, m);
  }
  return m;
}
