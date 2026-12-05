# Kumandada sensör akışı (yerel mod): katıl → sensörleri aç → kalibre et → ekranın köşe kartında "sensör hazır" görünmeli.
import sys
from playwright.sync_api import sync_playwright
taban = sys.argv[1].rstrip('/'); out = sys.argv[2]
SAHTE = r"""
window.__sahte = { ileri: 0 };
setInterval(() => {
  const n = () => (Math.random() - 0.5) * 0.08, f = window.__sahte.ileri;
  window.dispatchEvent(new DeviceMotionEvent('devicemotion', {
    acceleration: null,
    accelerationIncludingGravity: { x: n(), y: 9.81 + n(), z: f + n() },
    rotationRate: { alpha: n(), beta: n(), gamma: n() }, interval: 16 }));
  window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 90, gamma: 0 }));
}, 1000 / 60);
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context()
    hatalar = []
    ekran = ctx.new_page(); ekran.set_viewport_size({'width': 1280, 'height': 720})
    ekran.on('pageerror', lambda e: hatalar.append(f'ekran: {e}'))
    ekran.goto(f'{taban}/ekran.html?yerel=1&oda=5555')
    tel = ctx.new_page(); tel.set_viewport_size({'width': 390, 'height': 844})
    tel.on('pageerror', lambda e: hatalar.append(f'tel: {e}'))
    tel.add_init_script(SAHTE)
    tel.goto(f'{taban}/kumanda.html?yerel=1&oda=5555')
    tel.fill('#isimAlani', 'Efe'); tel.click('button[type=submit]')
    tel.wait_for_timeout(1000)
    tel.click('#sensorDugmesi'); tel.wait_for_timeout(800)
    print('sensör:', tel.inner_text('#sensorDurumu'))
    tel.click('#kalibreDugmesi'); tel.wait_for_timeout(4800)
    print('kalibrasyon:', tel.inner_text('#sensorDurumu'))
    s = tel.evaluate('window.__kumanda.sensor()')
    assert s['durum'] == 'acik' and s['ogreniyor'] is True and s['kalibrasyon']['hz'] > 50, s  # kalibre edildi, ileri öğreniliyor
    tel.screenshot(path=f'{out}-tel-sensor.png')
    ekran.bring_to_front(); ekran.wait_for_timeout(1500)
    kart = ekran.inner_text('#slot0 .bilgi')
    print('ekran köşe kartı:', kart)
    assert 'sensör açık' in kart, kart
    ekran.click('#macBaslat'); ekran.wait_for_timeout(800)
    tel.bring_to_front()
    tel.evaluate('window.__sahte.ileri = 22'); tel.wait_for_timeout(120)
    h = tel.evaluate('window.__kumanda.sensor().hareket')
    tel.wait_for_timeout(150)
    tel.screenshot(path=f'{out}-tel-mac.png')
    tel.evaluate('window.__sahte.ileri = 0')
    print(f'hareket göstergesi (itme sırasında): {h:.1f} m/s²')
    assert h > 10, h
    print('DOĞRULAMA: kalibrasyon, ekrana sensör durumu, hareket göstergesi ✓ (ileri öğrenme: araclar/sensorle_yumruk.py)')
    print('konsol:', hatalar or 'temiz')
    b.close()
