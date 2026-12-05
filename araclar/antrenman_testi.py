# Antrenman modu uçtan uca (yapay sensörle): kalibrasyon → 3 düz ısınma → görevler (biri bilerek yanlış) → sonuç.
import sys, json, re
from playwright.sync_api import sync_playwright
taban = sys.argv[1].rstrip('/'); out = sys.argv[2]
SAHTE = re.search(r'SAHTE = r"""(.*?)"""', open(__file__.replace('antrenman_testi', 'sensorle_yumruk')).read(), re.S).group(1)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    hatalar = []
    pg.on('pageerror', lambda e: hatalar.append(str(e)))
    pg.on('console', lambda m: hatalar.append(m.text) if m.type == 'error' else None)
    pg.add_init_script(SAHTE)
    pg.goto(f'{taban}/antrenman.html?kisa=1')
    pg.screenshot(path=f'{out}-1-giris.png')
    pg.click('#baslaDugmesi'); pg.wait_for_timeout(5200)
    print('hazırlık:', pg.inner_text('#hazirlikBaslik'))
    for _ in range(3):
        pg.evaluate("window.__sahte.vurus('duz')"); pg.wait_for_timeout(700)
    pg.wait_for_timeout(2200)
    print('faz:', pg.evaluate('window.__antrenman.faz()'))
    assert pg.evaluate('window.__antrenman.faz()') == 'gorev'
    yanlis_yapildi = False
    yapilan = []
    for i in range(8):
        pg.wait_for_function('window.__antrenman.gorev() !== null', timeout=5000)
        g = pg.evaluate('window.__antrenman.gorev()')
        pg.wait_for_timeout(400)
        if g == 'krose' and not yanlis_yapildi:
            pg.evaluate("window.__sahte.vurus('duz')"); yanlis_yapildi = True; yapilan.append(f'{g}→duz (bilerek)')
        elif g in ('kacisSol', 'kacisSag'):
            pg.evaluate(f"window.__sahte.egim = {40 if g == 'kacisSol' else -40}"); pg.wait_for_timeout(350)
            pg.evaluate('window.__sahte.egim = 0'); yapilan.append(g)
        else:
            pg.evaluate(f"window.__sahte.vurus('{g}')"); yapilan.append(g)
        if i == 1:
            pg.wait_for_timeout(500); pg.screenshot(path=f'{out}-2-gorev.png')
        pg.wait_for_function('window.__antrenman.gorev() === null', timeout=6000)
        pg.wait_for_timeout(200)
    print('yapılan:', yapilan)
    pg.wait_for_function("window.__antrenman.faz() === 'sonuc'", timeout=5000)
    pg.wait_for_timeout(500)
    s = pg.evaluate('window.__antrenman.sonuc()')
    denemeler = pg.evaluate('window.__antrenman.denemeler()')
    print('denemeler:', [(d['gorev'], d['algilanan']) for d in denemeler])
    print(f"sonuç: %{round(s['basari'] * 100)} ({s['dogru']}/{s['toplam']}), kayıt sayısı: {pg.evaluate('window.__antrenman.kayitSayisi()')}")
    pg.screenshot(path=f'{out}-3-sonuc.png', full_page=True)
    krose = next(g for g in s['gorevler'] if g['gorev'] == 'krose')
    assert s['toplam'] == 8 and s['dogru'] == 7, s
    assert krose['enSikHata'] == 'duz' and 'dirseğini' in krose['ipucu'], krose
    assert pg.evaluate('window.__antrenman.kayitSayisi()') == 6
    print('DOĞRULAMA: 8 görev, 7 doğru, bilerek yanlış atılan kroşe için doğru ipucu, 6 etiketli kayıt ✓')
    print('konsol:', hatalar or 'temiz')
    b.close()
