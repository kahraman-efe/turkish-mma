// Ses motoru: tüm sesler WebAudio ile kodla üretilir (ses dosyası yok, lisans derdi yok).
// Tarayıcılar sesi ancak bir tıklamadan sonra başlatır; baslat() bir tıklama/tuş olayının içinden çağrılmalı.

type Ctx = AudioContext;

export class SesMotoru {
  private ctx: Ctx | null = null;
  private ana: GainNode | null = null;
  private gurultu: AudioBuffer | null = null;
  private kalabalikKazanc: GainNode | null = null;
  private kalabalikFiltre: BiquadFilterNode | null = null;
  acik = true;

  /** Kullanıcı etkileşiminin içinden çağrılmalı. Tekrar çağrılması zararsız. */
  baslat(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.ana = ctx.createGain();
    this.ana.gain.value = this.acik ? 0.8 : 0;
    const sikistirici = ctx.createDynamicsCompressor();
    sikistirici.threshold.value = -14;
    sikistirici.ratio.value = 4;
    this.ana.connect(sikistirici).connect(ctx.destination);

    // 2 sn beyaz gürültü (darbe, savurma ve seyirci için ortak)
    const n = ctx.sampleRate * 2;
    this.gurultu = ctx.createBuffer(1, n, ctx.sampleRate);
    const veri = this.gurultu.getChannelData(0);
    for (let i = 0; i < n; i++) veri[i] = Math.random() * 2 - 1;

    this.kalabalikBaslat();
  }

  get calisiyor(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  sesAyarla(acik: boolean) {
    this.acik = acik;
    if (this.ana && this.ctx) this.ana.gain.setTargetAtTime(acik ? 0.8 : 0, this.ctx.currentTime, 0.05);
  }

  private gurultuKaynagi(): AudioBufferSourceNode | null {
    if (!this.ctx || !this.gurultu) return null;
    const k = this.ctx.createBufferSource();
    k.buffer = this.gurultu;
    k.loop = true;
    k.loopStart = Math.random();
    return k;
  }

  /** Seyirci uğultusu: sürekli, süzülmüş gürültü. Seviyesi heyecana göre değişir. */
  private kalabalikBaslat() {
    const ctx = this.ctx!;
    const k = this.gurultuKaynagi()!;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 0.6;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    k.connect(bp).connect(lp).connect(g).connect(this.ana!);
    k.start();
    this.kalabalikKazanc = g;
    this.kalabalikFiltre = bp;
  }

  /** heyecan 0–1: seyirci sesi yükselir ve parlaklaşır. Her karede çağrılabilir. */
  kalabalik(heyecan: number) {
    if (!this.ctx || !this.kalabalikKazanc || !this.kalabalikFiltre) return;
    const t = this.ctx.currentTime;
    this.kalabalikKazanc.gain.setTargetAtTime(0.04 + heyecan * 0.16, t, 0.3);
    this.kalabalikFiltre.frequency.setTargetAtTime(600 + heyecan * 900, t, 0.3);
  }

  /** Eldiven darbesi: kısa gürültü patlaması + alçak "güm". guc ≈ hasar (4–16). */
  darbe(guc: number, bloklandi: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.ana) return;
    const t = ctx.currentTime;
    const siddet = Math.min(1, guc / 14);
    // Şaplak (gürültü)
    const k = this.gurultuKaynagi()!;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = bloklandi ? 900 : 1500 + siddet * 900;
    f.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime((bloklandi ? 0.35 : 0.6) + siddet * 0.35, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + (bloklandi ? 0.09 : 0.14));
    k.connect(f).connect(g).connect(this.ana);
    k.start(t);
    k.stop(t + 0.2);
    // Güm (alçak frekans)
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(bloklandi ? 140 : 110 + siddet * 30, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(bloklandi ? 0.35 : 0.5 + siddet * 0.5, t + 0.005);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(og).connect(this.ana);
    o.start(t);
    o.stop(t + 0.25);
  }

  /** Boşa giden yumruk ya da kaçış: hava yarma sesi. */
  savurma() {
    const ctx = this.ctx;
    if (!ctx || !this.ana) return;
    const t = ctx.currentTime;
    const k = this.gurultuKaynagi()!;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(500, t);
    f.frequency.exponentialRampToValueAtTime(2500, t + 0.12);
    f.frequency.exponentialRampToValueAtTime(800, t + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.25, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    k.connect(f).connect(g).connect(this.ana);
    k.start(t);
    k.stop(t + 0.26);
  }

  /** Raund zili: metalik, uyumsuz kısmi tonlar. */
  zil(adet = 1) {
    const ctx = this.ctx;
    if (!ctx || !this.ana) return;
    for (let i = 0; i < adet; i++) {
      const t = ctx.currentTime + i * 0.35;
      for (const [fr, ses] of [
        [880, 0.22],
        [1320, 0.12],
        [2350, 0.08],
        [3150, 0.05],
      ] as const) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = fr;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(ses, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 1.4);
        o.connect(g).connect(this.ana);
        o.start(t);
        o.stop(t + 1.5);
      }
    }
  }

  /** Seyirci coşkusu (kombo, tam blok, nakavt). */
  tezahurat(uzunluk = 1.2, siddet = 0.5) {
    const ctx = this.ctx;
    if (!ctx || !this.ana) return;
    const t = ctx.currentTime;
    const k = this.gurultuKaynagi()!;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1100;
    f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.25 * siddet + 0.1, t + 0.25);
    g.gain.setTargetAtTime(0, t + uzunluk * 0.6, uzunluk * 0.3);
    k.connect(f).connect(g).connect(this.ana);
    k.start(t);
    k.stop(t + uzunluk * 2);
  }

  /** Nakavt: ağır güm + uzun tezahürat. */
  nakavt() {
    this.darbe(18, false);
    this.tezahurat(3, 1);
    window.setTimeout(() => this.zil(3), 900);
  }
}
