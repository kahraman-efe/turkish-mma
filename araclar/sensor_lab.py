# Sensör lab sayfasını yapay DeviceMotion/DeviceOrientation olaylarıyla dener.
# Telefon dik tutuluyor (yerçekimi +y), 60 Hz. Kalibrasyon yapılır, sonra bir "düz yumruk" kaydedilir.
import sys, json
from playwright.sync_api import sync_playwright
taban = sys.argv[1].rstrip('/'); out = sys.argv[2]
SAHTE = r"""
window.__sahte = { ileri: 0, isaret: %ISARET% };
setInterval(() => {
  const g = 9.81 * window.__sahte.isaret, n = () => (Math.random() - 0.5) * 0.08;
  const f = window.__sahte.ileri;
  window.dispatchEvent(new DeviceMotionEvent('devicemotion', {
    acceleration: { x: n(), y: n(), z: f + n() },
    accelerationIncludingGravity: { x: n(), y: g + n(), z: window.__sahte.isaret * f + n() },
    rotationRate: { alpha: n(), beta: n(), gamma: f * 8 + n() },
    interval: 16,
  }));
  window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 90, gamma: 0 }));
}, 1000 / 60);
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for isaret in (1, -1):
        pg = b.new_page(viewport={'width': 390, 'height': 844})
        hatalar = []
        pg.on('console', lambda m: hatalar.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: hatalar.append(str(e)))
        pg.add_init_script(SAHTE.replace('%ISARET%', str(isaret)))
        pg.goto(f'{taban}/sensor.html')
        pg.click('#izinDugmesi')
        pg.wait_for_timeout(800)
        print(f'[işaret {isaret}] izin:', pg.inner_text('#izinDurumu'))
        pg.click('#kalibreDugmesi')
        pg.wait_for_timeout(4800)
        print(f'[işaret {isaret}] kalibrasyon:', pg.inner_text('#kalibreDurumu'))
        kal = pg.evaluate('window.__lab.kalibrasyon()')
        assert kal and kal['hz'] in range(50, 70), kal
        assert kal['isaret'] == isaret, f"işaret {kal['isaret']} != {isaret}"
        assert kal['yukari'][1] > 0.99, kal
        # Düz yumruk: 150 ms ileri itme, 150 ms fren
        pg.locator('#kaydetDugmesi').dispatch_event('pointerdown')
        pg.wait_for_timeout(200)
        pg.evaluate('window.__sahte.ileri = 25'); pg.wait_for_timeout(150)
        pg.evaluate('window.__sahte.ileri = -15'); pg.wait_for_timeout(150)
        pg.evaluate('window.__sahte.ileri = 0'); pg.wait_for_timeout(300)
        pg.locator('#kaydetDugmesi').dispatch_event('pointerup')
        pg.wait_for_timeout(300)
        print(f'[işaret {isaret}] kayıt:', pg.inner_text('#kayitDurumu'))
        dosya = json.loads(pg.evaluate('window.__lab.dosya()'))
        k = dosya['kayitlar'][0]
        tepe = max(abs(s[3]) for s in k['ornekler'] if s[3] is not None)
        assert len(dosya['kayitlar']) == 1 and k['etiket'] == 'duz' and k['el'] == 'sag'
        assert tepe > 20, tepe
        assert k['ornekler'][0][0] == 0 and len(k['ornekler'][0]) == 10
        print(f'[işaret {isaret}] DOĞRULAMA: {len(k["ornekler"])} örnek, ileri tepe {tepe:.1f} m/s² ✓')
        if isaret == 1:
            pg.screenshot(path=f'{out}-lab.png', full_page=True)
        print('konsol:', hatalar or 'temiz')
        pg.close()
    b.close()
