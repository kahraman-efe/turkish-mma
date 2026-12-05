# 8. aşama görsel kontrolü: raund açılış çekimi, ağır darbede yakın çekim + darbe halkası, cana göre yüz rengi, ses motoru.
import sys
from playwright.sync_api import sync_playwright
taban = sys.argv[1].rstrip('/'); out = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    hatalar = []
    pg.on('pageerror', lambda e: hatalar.append(str(e)))
    pg.on('console', lambda m: hatalar.append(m.text) if m.type == 'error' else None)
    pg.goto(f'{taban}/ekran.html?yerel=1&oda=8888'); pg.wait_for_timeout(1500)
    pg.click('#klavyeyleOyna')  # gerçek tıklama: ses başlar
    pg.wait_for_timeout(250)
    pg.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))')  # yeni kare çizilsin
    pg.screenshot(path=f'{out}-1-acilis.png')
    pg.evaluate('window.__mma.cpu(false)')
    pg.wait_for_timeout(2200)
    # Mavi'nin canı az: yüz kızarık olmalı; Kırmızı ağır aparkat atar → yakın çekim
    pg.evaluate("const d = window.__mma.dovus(); d.dovusculer[1].can = 25; window.__mma.duraklat(true); window.__mma.yumruk(0,'sagAparkat'); window.__mma.adim(215)")
    pg.wait_for_timeout(450); pg.screenshot(path=f'{out}-2-yakin-cekim.png')
    print('ses çalışıyor:', pg.evaluate("document.querySelector('#sesDugmesi').textContent"))
    pg.keyboard.press('v'); pg.wait_for_timeout(100)
    print('V sonrası:', pg.evaluate("document.querySelector('#sesDugmesi').textContent"))
    print('konsol:', hatalar or 'temiz')
    b.close()
