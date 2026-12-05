// Canlı sensör grafiği: son birkaç saniyenin doğrusal ivmesi (x, y, z) ve dönüş hızı.
import type { V3 } from './vektor';

interface Nokta {
  t: number;
  a: V3;
  d: number;
}

const RENKLER = ['#ff5a6e', '#4ade80', '#60a5fa'];

export class SensorGrafigi {
  private noktalar: Nokta[] = [];
  private readonly g: CanvasRenderingContext2D;

  constructor(
    private readonly tuval: HTMLCanvasElement,
    private readonly pencere = 3000,
    /** Dikey ölçek: ±bu kadar m/s². */
    private readonly ivmeOlcek = 30,
    /** Dönüş ölçeği: bu kadar °/s üst kenara denk gelir. */
    private readonly donusOlcek = 1200,
  ) {
    this.g = tuval.getContext('2d')!;
  }

  ekle(t: number, dogrusal: V3, donusBuyuklugu: number) {
    this.noktalar.push({ t, a: dogrusal, d: donusBuyuklugu });
    while (this.noktalar.length > 2 && t - this.noktalar[0]!.t > this.pencere) this.noktalar.shift();
  }

  ciz(isaretler: { t: number; renk: string }[] = []) {
    const oran = window.devicePixelRatio || 1;
    const w = this.tuval.clientWidth;
    const h = this.tuval.clientHeight;
    if (this.tuval.width !== Math.round(w * oran) || this.tuval.height !== Math.round(h * oran)) {
      this.tuval.width = Math.round(w * oran);
      this.tuval.height = Math.round(h * oran);
    }
    const g = this.g;
    g.setTransform(oran, 0, 0, oran, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.04)';
    g.fillRect(0, 0, w, h);
    const son = this.noktalar.length ? this.noktalar[this.noktalar.length - 1]!.t : 0;
    const x = (t: number) => w - ((son - t) / this.pencere) * w;
    const yA = (v: number) => h / 2 - (v / this.ivmeOlcek) * (h / 2 - 4);
    const yD = (v: number) => h - 2 - (Math.min(v, this.donusOlcek) / this.donusOlcek) * (h - 4);

    // ızgara
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    for (const v of [-20, -10, 10, 20]) {
      g.moveTo(0, yA(v));
      g.lineTo(w, yA(v));
    }
    g.stroke();

    for (const i of isaretler) {
      g.fillStyle = i.renk;
      g.fillRect(x(i.t), 0, 2, h);
    }

    // dönüş hızı (gri alan)
    g.fillStyle = 'rgba(200,200,200,0.18)';
    g.beginPath();
    g.moveTo(x(this.noktalar[0]?.t ?? son), h);
    for (const n of this.noktalar) g.lineTo(x(n.t), yD(n.d));
    g.lineTo(w, h);
    g.closePath();
    g.fill();

    // ivme eksenleri
    for (let e = 0; e < 3; e++) {
      g.strokeStyle = RENKLER[e]!;
      g.lineWidth = 1.6;
      g.beginPath();
      this.noktalar.forEach((n, i) => {
        const px = x(n.t);
        const py = yA(n.a[e]!);
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      });
      g.stroke();
    }
  }
}
