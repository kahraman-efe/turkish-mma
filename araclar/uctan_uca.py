# Yerel test modu (?yerel=1): ekran + iki telefon kumandası aynı tarayıcıda, BroadcastChannel üzerinden.
import sys, json
from playwright.sync_api import sync_playwright
taban = sys.argv[1].rstrip('/'); out = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx = b.new_context()
    hatalar = []
    def izle(pg, ad):
        pg.on('console', lambda m: hatalar.append(f'{ad} {m.type}: {m.text}') if m.type == 'error' else None)
        pg.on('pageerror', lambda e: hatalar.append(f'{ad} pageerror: {e}'))
    ekran = ctx.new_page(); ekran.set_viewport_size({'width':1280,'height':720}); izle(ekran,'ekran')
    ekran.goto(f'{taban}/ekran.html?yerel=1&oda=4321')
    ekran.wait_for_timeout(1500)
    ekran.screenshot(path=f'{out}-1-lobi-bos.png')
    tel = []
    for i, isim in enumerate(['Efe', 'Can']):
        t = ctx.new_page(); t.set_viewport_size({'width':390,'height':780}); izle(t, f'tel{i}')
        t.goto(f'{taban}/kumanda.html?yerel=1&oda=4321')
        t.fill('#isimAlani', isim)
        t.click('button[type=submit]')
        tel.append(t)
    ekran.wait_for_timeout(2500)
    ekran.screenshot(path=f'{out}-2-lobi-dolu.png')
    tel[0].screenshot(path=f'{out}-3-tel-bekle.png')
    print('köşeler:', [t.evaluate('window.__kumanda.kose()') for t in tel])
    print('lobi:', ekran.evaluate("JSON.stringify([...window.__mma.ag.lobi.uyeler.values()].map(u=>[u.ad,u.kose,u.bagli,u.yol,u.rtt&&Math.round(u.rtt)]))"))
    ekran.click('#macBaslat')
    ekran.wait_for_timeout(1500)
    print('faz:', ekran.evaluate('window.__mma.faz()'), [t.evaluate('window.__kumanda.faz()') for t in tel])
    # Efe: SOL basılı + DÜZ = jab; sonra DÜZ = cross; Can gard alıp kroşe atar
    t0 = tel[0]
    # Not: arka plandaki sekmede tarayıcı animasyonu yavaşlatır; ekran her basıştan sonra öne alınır.
    def ekrani_one_al(ms):
        ekran.bring_to_front(); ekran.wait_for_timeout(ms)
    t0.locator('[data-hareket=duz]').dispatch_event('pointerdown')
    t0.locator('[data-hareket=duz]').dispatch_event('pointerup')
    ekrani_one_al(2000)
    t0.locator('#solDugmesi').dispatch_event('pointerdown')
    t0.locator('[data-hareket=duz]').dispatch_event('pointerdown')
    t0.locator('[data-hareket=duz]').dispatch_event('pointerup')
    t0.locator('#solDugmesi').dispatch_event('pointerup')
    ekrani_one_al(2000)
    tel[1].locator('#gardDugmesi').dispatch_event('pointerdown')
    ekrani_one_al(300)
    print('Can gard:', ekran.evaluate('window.__mma.dovus().dovusculer[1].gard'))
    t0.locator('[data-hareket=krose]').dispatch_event('pointerdown')
    t0.locator('[data-hareket=krose]').dispatch_event('pointerup')
    ekrani_one_al(2000)
    tel[1].locator('#gardDugmesi').dispatch_event('pointerup')
    ekrani_one_al(800)
    d = ekran.evaluate("JSON.stringify(window.__mma.dovus().dovusculer.map(d=>({ad:d.ad, can:d.can, ist:d.istatistik, gard:d.gard})))")
    print('dövüş:', d)
    ekran.screenshot(path=f'{out}-4-mac.png')
    tel[1].bring_to_front(); tel[1].wait_for_timeout(500)
    tel[1].screenshot(path=f'{out}-5-tel-mac.png')
    # Hasar karaktere göre değişir; burada sayıları doğrularız (hasar formülü birim testlerinde).
    can = json.loads(d)
    ist = can[0]['ist']
    assert ist['atilan'] == 3, 'üç yumruk atılmalıydı'
    assert ist['isabet'] == 2 and ist['bloklanan'] == 1, ist
    assert can[1]['can'] < 120 and ist['hasar'] > 0, can
    print('DOĞRULAMA: 3 yumruk, 2 isabet + 1 gardda blok ✓')
    print('\n'.join(hatalar) or 'konsol temiz')
    b.close()
