import sys
from playwright.sync_api import sync_playwright
url = sys.argv[1]; out = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width':1280,'height':720})
    hatalar=[]
    pg.on('console', lambda m: hatalar.append(f'{m.type}: {m.text}') if m.type=='error' else None)
    pg.on('pageerror', lambda e: hatalar.append(f'pageerror: {e}'))
    pg.goto(url)
    pg.wait_for_timeout(2000)
    pg.evaluate("window.__mma.cpu(false); window.__mma.duraklat(true)")
    pg.wait_for_timeout(300)
    pg.screenshot(path=f'{out}-0-bekleme.png')
    def an(kose, tur, ms, ad, gard=None):
        if gard is not None: pg.evaluate(f"window.__mma.gard({gard}, true)")
        pg.evaluate(f"window.__mma.yumruk({kose},'{tur}')")
        pg.evaluate(f"window.__mma.adim({ms})")
        pg.wait_for_timeout(400)
        pg.screenshot(path=f'{out}-{ad}.png')
        pg.evaluate("window.__mma.adim(1500)")
        if gard is not None: pg.evaluate(f"window.__mma.gard({gard}, false)")
    an(0,'jab',110,'1-jab')
    an(0,'cross',170,'2-cross')
    an(1,'solKrose',200,'3-solkrose')
    an(0,'sagKrose',210,'4-sagkrose')
    an(1,'sagAparkat',230,'5-aparkat')
    an(0,'cross',240,'6-darbe-tepkisi')
    an(1,'jab',110,'7-gard', gard=0)
    pg.evaluate("window.__mma.duraklat(false)")
    for i in range(14):
        pg.evaluate("window.__mma.yumruk(0,'sagAparkat'); window.__mma.adim(700)")
    pg.wait_for_timeout(4500)
    pg.screenshot(path=f'{out}-8-nakavt.png')
    pg.wait_for_timeout(2500)
    pg.screenshot(path=f'{out}-9-sonuc.png')
    print('durum:', pg.evaluate("JSON.stringify({kazanan: window.__mma.dovus().kazanan, can: window.__mma.dovus().dovusculer.map(d=>d.can)})"))
    print('\n'.join(hatalar) or 'konsol temiz')
    b.close()
