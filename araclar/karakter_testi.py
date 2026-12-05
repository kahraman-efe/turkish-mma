# Karakter seçimi: iki telefon farklı karakter seçer → ekranda görünür → maç o karakterlerle başlar.
# Ayrıca telefonsuz köşelerde ◀ ▶ ile 6 karakterin ekran görüntüleri alınır.
import sys, json
from playwright.sync_api import sync_playwright
taban = sys.argv[1].rstrip('/'); out = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'])
    hatalar = []
    # 1) Galeri: telefonsuz, ekrandan seçim
    g = b.new_page(viewport={'width': 1280, 'height': 720})
    g.on('pageerror', lambda e: hatalar.append(f'galeri: {e}'))
    g.goto(f'{taban}/ekran.html?yerel=1&oda=3131'); g.wait_for_timeout(1500)
    g.evaluate("document.querySelector('#lobi').classList.add('gizli')")
    for i in range(4):
        g.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))')
        g.wait_for_timeout(600)
        g.screenshot(path=f'{out}-galeri-{i + 1}.png')
        for k in ('0', '1'):
            for _ in range(2):
                g.evaluate(f"document.querySelector('.karakter-sec button[data-kose=\"{k}\"][data-yon=\"1\"]').click()")
        g.wait_for_timeout(300)
    g.close()
    # 2) İki telefon
    ctx = b.new_context()
    ekran = ctx.new_page(); ekran.set_viewport_size({'width': 1280, 'height': 720})
    ekran.on('pageerror', lambda e: hatalar.append(f'ekran: {e}'))
    ekran.goto(f'{taban}/ekran.html?yerel=1&oda=3232'); ekran.wait_for_timeout(1200)
    tel = []
    for isim, kar in (('Efe', 'dev'), ('Can', 'golge')):
        t = ctx.new_page(); t.set_viewport_size({'width': 390, 'height': 844})
        t.on('pageerror', lambda e: hatalar.append(f'tel: {e}'))
        t.goto(f'{taban}/kumanda.html?yerel=1&oda=3232')
        t.fill('#isimAlani', isim); t.click('button[type=submit]'); t.wait_for_timeout(900)
        t.click(f'.karakter-kart[data-id={kar}]'); t.wait_for_timeout(400)
        tel.append(t)
    tel[0].screenshot(path=f'{out}-tel-secim.png', full_page=True)
    ekran.wait_for_timeout(800)
    kartlar = [ekran.inner_text(f'#slot{k} .karakter-adi') for k in (0, 1)]
    print('lobi köşe kartları:', kartlar)
    ekran.screenshot(path=f'{out}-lobi.png')
    ekran.click('#macBaslat'); ekran.wait_for_timeout(800)
    d = json.loads(ekran.evaluate("JSON.stringify(window.__mma.dovus().dovusculer.map(d => ({ad: d.ad, k: d.karakter.id, can: d.can})))"))
    print('maç:', d)
    assert d[0]['k'] == 'dev' and d[1]['k'] == 'golge', d
    assert d[0]['can'] == 122 and d[1]['can'] == 88, d
    assert 'Deli Dumrul' in kartlar[0] and 'Gölge Gizem' in kartlar[1], kartlar
    print('DOĞRULAMA: telefonlardan seçilen karakterler lobide göründü ve maç onlarla başladı ✓')
    print('konsol:', hatalar or 'temiz')
    b.close()
