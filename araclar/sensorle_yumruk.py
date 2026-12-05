# Uçtan uca: telefonda (yapay sensörle) kalibrasyon → 3 düz yumrukla ileri öğrenme → maçta sensörle yumruk.
# Telefon dik tutuluyor (yerçekimi +y), ileri = telefonun arka yüzü (-z). Yumruk profilleri tests/yardimci/yapayHareket.ts ile aynı.
import sys, json
from playwright.sync_api import sync_playwright
taban = sys.argv[1].rstrip('/'); out = sys.argv[2]
SAHTE = r"""
window.__sahte = { aktif: null, egim: 0, vurus(tur) { this.aktif = { tur, t0: performance.now(), T: 260 }; } };
setInterval(() => {
  let lin = [0, 0, 0], rot = [0, 0, 0];
  const a = window.__sahte.aktif, n = () => (Math.random() - 0.5) * 0.1;
  if (a) {
    const tau = (performance.now() - a.t0) / a.T;
    if (tau >= 1) window.__sahte.aktif = null;
    else {
      const s = tau < 0.55 ? Math.sin(Math.PI * tau / 0.55) : -0.7 * Math.sin(Math.PI * (tau - 0.55) / 0.45);
      const e = Math.sin(Math.PI * tau);
      let d, r;
      if (a.tur === 'duz') { d = [1, 0, 0.05]; r = [180 * e, 0, 15 * e]; }
      else if (a.tur === 'krose') { const ac = (20 + 65 * tau) * Math.PI / 180; d = [Math.sin(ac), Math.cos(ac), 0.08]; r = [60 * e, 40 * e, -650 * e]; }
      else { d = [0.45, 0.05, 0.9]; r = [40 * e, 380 * e, 20 * e]; }
      const k = Math.hypot(...d);
      lin = d.map((x) => (x / k) * 26 * s); rot = r;
    }
  }
  const dev = (v) => [-v[1], v[2], -v[0]]; // (ileri, yan, yukarı) → telefon: ileri=-z, yan=-x, yukarı=+y
  const L = dev(lin), R = dev(rot);
  // egim (derece, + = sola yatır): yerçekimi telefonun sol (-x) eksenine göre eksiye, yani +x'e kayar
  const e = window.__sahte.egim * Math.PI / 180, G = [9.81 * Math.sin(e), 9.81 * Math.cos(e), 0];
  window.dispatchEvent(new DeviceMotionEvent('devicemotion', {
    acceleration: { x: L[0] + n(), y: L[1] + n(), z: L[2] + n() },
    accelerationIncludingGravity: { x: L[0] + G[0] + n(), y: L[1] + G[1] + n(), z: L[2] + G[2] + n() },
    rotationRate: { alpha: R[2], beta: R[0], gamma: R[1] }, interval: 16 }));
  window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 90, gamma: 0 }));
}, 1000 / 60);
"""
with sync_playwright() as p:
    # Arka plan sekmelerinin yavaşlatılmasını kapat: ekran ve telefon sekmesi aynı anda çalışabilsin.
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'])
    ctx = b.new_context()
    hatalar = []
    ekran = ctx.new_page(); ekran.set_viewport_size({'width': 1280, 'height': 720})
    ekran.on('pageerror', lambda e: hatalar.append(f'ekran: {e}'))
    ekran.goto(f'{taban}/ekran.html?yerel=1&oda=6161')
    tel = ctx.new_page(); tel.set_viewport_size({'width': 390, 'height': 844})
    tel.on('pageerror', lambda e: hatalar.append(f'tel: {e}'))
    tel.add_init_script(SAHTE)
    tel.goto(f'{taban}/kumanda.html?yerel=1&oda=6161')
    tel.fill('#isimAlani', 'Efe'); tel.click('button[type=submit]'); tel.wait_for_timeout(1000)
    tel.click('#sensorDugmesi'); tel.wait_for_timeout(800)
    tel.click('#kalibreDugmesi'); tel.wait_for_timeout(4800)
    print('kalibrasyon:', tel.inner_text('#sensorDurumu'))
    for i in range(3):
        tel.evaluate("window.__sahte.vurus('duz')"); tel.wait_for_timeout(700)
    s = tel.evaluate('window.__kumanda.sensor()')
    print('öğrenme bitti:', not s['ogreniyor'], '| durum:', s['durum'], '|', tel.inner_text('#sensorDurumu'))
    assert s['durum'] == 'hazir' and s['ogreniyor'] is False, s
    tel.evaluate("window.__sahte.vurus('aparkat')"); tel.wait_for_timeout(700)
    print('lobide deneme:', tel.inner_text('#denemeAlgilanan'))
    tel.screenshot(path=f'{out}-tel-hazir.png')
    ekran.bring_to_front(); ekran.wait_for_timeout(1200)
    print('ekran köşe kartı:', ekran.inner_text('#slot0 .bilgi'))
    ekran.click('#macBaslat'); ekran.wait_for_timeout(800)
    ekran.evaluate('window.__mma.cpu(false)')
    tel.bring_to_front(); tel.wait_for_timeout(300)
    print('tel faz:', tel.evaluate('window.__kumanda.faz()'), '| sensör:', json.dumps(tel.evaluate('({d: window.__kumanda.sensor().durum, o: window.__kumanda.sensor().ogreniyor})')))
    tel.evaluate("window.__sahte.vurus('krose')"); tel.wait_for_timeout(250)
    print('tel algılanan:', tel.inner_text('#algilananMac'))
    tel.screenshot(path=f'{out}-tel-mac.png')
    tel.wait_for_timeout(500)
    a1 = ekran.evaluate("JSON.stringify(window.__mma.dovus().dovusculer[0].aksiyon)")
    ekran.evaluate('window.__mma.adim(1000)')  # yazılımsal grafikte ekran yavaş: ilk yumruğu bitir
    tel.wait_for_timeout(500)
    tel.locator('#solDugmesi').dispatch_event('pointerdown')
    tel.evaluate("window.__sahte.vurus('aparkat')"); tel.wait_for_timeout(700)
    tel.locator('#solDugmesi').dispatch_event('pointerup')
    a2 = ekran.evaluate("JSON.stringify(window.__mma.dovus().dovusculer[0].aksiyon)")
    ist = ekran.evaluate("JSON.stringify(window.__mma.dovus().dovusculer[0].istatistik)")
    print('ekranda 1. yumruk:', a1); print('ekranda 2. yumruk:', a2); print('istatistik:', ist)
    assert json.loads(a1)['tur'] == 'sagKrose', a1
    assert json.loads(a2)['tur'] == 'solAparkat', a2
    assert json.loads(ist)['atilan'] == 2
    print('DOĞRULAMA: sensörle sağ kroşe ve SOL + aparkat = sol aparkat ekrana ulaştı ✓')
    # Kaçış: telefonu sola yatır
    ekran.evaluate('window.__mma.adim(1500)')
    tel.wait_for_timeout(700)
    tel.evaluate('window.__sahte.egim = 40'); tel.wait_for_timeout(350)
    kacis = ekran.evaluate('JSON.stringify(window.__mma.dovus().dovusculer[0].kacis)')
    tel.evaluate('window.__sahte.egim = 0'); tel.wait_for_timeout(400)
    print('telefon sola yatırıldı → ekranda kaçış:', kacis, '| telefonda:', tel.inner_text('#algilananMac'))
    assert kacis != 'null' and json.loads(kacis)['yon'] == 'sol', kacis
    tel.wait_for_timeout(300)
    tel.screenshot(path=f'{out}-tel-mac2.png')
    print('DOĞRULAMA: telefonu sola yatırınca dövüşçü sola kaçtı ✓')
    print('konsol:', hatalar or 'temiz')
    b.close()
