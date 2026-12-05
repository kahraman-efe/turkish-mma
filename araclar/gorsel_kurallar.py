# 7. aşama görsel kontrolü: kaçış eğilmesi, kombo ve tam blok bildirimi, dinlenme ekranı, karar sonucu.
import sys
from playwright.sync_api import sync_playwright
taban = sys.argv[1].rstrip('/'); out = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    hatalar = []
    pg.on('pageerror', lambda e: hatalar.append(str(e)))
    pg.on('console', lambda m: hatalar.append(m.text) if m.type == 'error' else None)
    pg.goto(f'{taban}/ekran.html?yerel=1&oda=7777'); pg.wait_for_timeout(1500)
    pg.evaluate('window.__mma.basla(); window.__mma.cpu(false); window.__mma.duraklat(true)'); pg.wait_for_timeout(1200)
    # Mavi sola kaçar, Kırmızı cross atar → KAÇTI
    pg.evaluate("window.__mma.yumruk(0,'cross'); window.__mma.adim(60); window.__mma.dovus().kac(1,'sol'); window.__mma.adim(150)")
    pg.wait_for_timeout(500); pg.screenshot(path=f'{out}-1-kacis.png')
    pg.evaluate('window.__mma.adim(1500)')
    # 1-2 kombo
    pg.evaluate("window.__mma.yumruk(0,'jab'); window.__mma.adim(330); window.__mma.yumruk(0,'cross'); window.__mma.adim(200)")
    pg.wait_for_timeout(400); pg.screenshot(path=f'{out}-2-kombo.png')
    pg.evaluate('window.__mma.adim(1500)')
    # Dinlenme: raundu bitir
    pg.evaluate('window.__mma.dovus().kalan = 30; window.__mma.adim(2000)')
    pg.wait_for_timeout(1700); pg.screenshot(path=f'{out}-3-dinlenme.png')
    # Karar: 3. raundun sonuna git
    pg.evaluate("const d = window.__mma.dovus(); d.kalan = 10; window.__mma.adim(50); d.kalan = 10; window.__mma.adim(50);")
    pg.evaluate("const d = window.__mma.dovus(); d.raund = 3; d.raundFazi = 'raund'; d.kalan = 20; window.__mma.adim(50); window.__mma.duraklat(false)")
    pg.wait_for_timeout(4000); pg.screenshot(path=f'{out}-4-karar.png')
    print('sonuç:', pg.evaluate('JSON.stringify(window.__mma.dovus().sonuc)'))
    print('konsol:', hatalar or 'temiz')
    b.close()
