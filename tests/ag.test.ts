import { describe, expect, it } from 'vitest';
import { Lobi, odaKoduGecerliMi, odaKoduUret } from '../src/ag/lobi';
import { isimTemizle, telefonMesajiMi } from '../src/ag/mesajlar';
import { hareketiYumrugaCevir } from '../src/oyun/kontrol';

describe('lobi', () => {
  it('ilk iki telefon köşelere, üçüncüsü izleyiciye atanır', () => {
    const l = new Lobi();
    expect(l.katil('a', 'Ali', 'p2p', 0)?.kose).toBe(0);
    expect(l.katil('b', 'Can', 'mqtt', 0)?.kose).toBe(1);
    expect(l.katil('c', 'Efe', 'p2p', 0)?.kose).toBeNull();
  });

  it('oturum anahtarı kimlik taklidini engeller, doğru anahtarla yeniden bağlanmaya izin verir', () => {
    const l = new Lobi();
    expect(l.katil('a', 'Ali', 'p2p', 0, 'gizli-1')?.kose).toBe(0);
    expect(l.anahtarGecerliMi('a', 'gizli-1')).toBe(true);
    expect(l.anahtarGecerliMi('a', 'sahte')).toBe(false);
    expect(l.anahtarGecerliMi('a', '')).toBe(false);
    // Başka biri aynı cid ile ama yanlış anahtarla katılamaz
    expect(l.katil('a', 'Saldırgan', 'mqtt', 5, 'sahte')).toBeNull();
    expect(l.koseSahibi(0)?.ad).toBe('Ali');
    // Gerçek oyuncu doğru anahtarla yeniden bağlanır
    expect(l.katil('a', 'Ali', 'mqtt', 10, 'gizli-1')?.kose).toBe(0);
  });

  it('yeniden bağlanan telefon köşesini korur', () => {
    const l = new Lobi();
    l.katil('a', 'Ali', 'p2p', 0);
    l.katil('b', 'Can', 'p2p', 0);
    l.koptu('a');
    expect(l.koseSahibi(0)?.bagli).toBe(false);
    const u = l.katil('a', 'Ali', 'mqtt', 10)!;
    expect(u.kose).toBe(0);
    expect(u.bagli).toBe(true);
    expect(u.yol).toBe('mqtt');
  });

  it('kopanlar temizlenince köşe boşalır ve yeni gelene verilir', () => {
    const l = new Lobi();
    l.katil('a', 'Ali', 'p2p', 0);
    l.katil('b', 'Can', 'p2p', 0);
    l.koptu('a');
    l.koparilanlariTemizle();
    expect(l.katil('c', 'Efe', 'p2p', 0)?.kose).toBe(0);
  });

  it('izleyici, köşe boşalınca yeniden bağlandığında köşe alır', () => {
    const l = new Lobi();
    l.katil('a', 'Ali', 'p2p', 0);
    l.katil('b', 'Can', 'p2p', 0);
    l.katil('c', 'Efe', 'p2p', 0);
    l.cikar('a');
    expect(l.katil('c', 'Efe', 'p2p', 1)?.kose).toBe(0);
  });
});

describe('izleyici yerleştirme', () => {
  it('köşe boşalınca bağlı izleyici kendiliğinden köşeye geçer', () => {
    const l = new Lobi();
    l.katil('a', 'Ali', 'p2p', 0);
    l.katil('b', 'Can', 'p2p', 0);
    l.katil('c', 'Efe', 'p2p', 0);
    l.koptu('b');
    l.koparilanlariTemizle();
    const yerlesen = l.izleyicileriYerlestir();
    expect(yerlesen.map((u) => u.cid)).toEqual(['c']);
    expect(l.koseSahibi(1)?.cid).toBe('c');
  });

  it('bağlı olmayan izleyici yerleştirilmez', () => {
    const l = new Lobi();
    l.katil('a', 'Ali', 'p2p', 0);
    l.katil('b', 'Can', 'p2p', 0);
    l.katil('c', 'Efe', 'p2p', 0);
    l.koptu('c');
    l.cikar('b');
    expect(l.izleyicileriYerlestir()).toEqual([]);
    expect(l.koseSahibi(1)).toBeNull();
  });
});

describe('oda kodu', () => {
  it('her zaman 4 hanelidir', () => {
    expect(odaKoduUret(() => 0)).toBe('1000');
    expect(odaKoduUret(() => 0.99999)).toBe('9999');
    for (let i = 0; i < 200; i++) expect(odaKoduGecerliMi(odaKoduUret())).toBe(true);
    expect(odaKoduGecerliMi('12a4')).toBe(false);
    expect(odaKoduGecerliMi('123')).toBe(false);
  });
});

describe('mesajlar', () => {
  it('geçerli telefon mesajlarını kabul eder', () => {
    expect(telefonMesajiMi({ t: 'merhaba', cid: 'x1', ad: 'Ali' })).toBe(true);
    expect(telefonMesajiMi({ t: 'yumruk', hareket: 'krose', sol: true })).toBe(true);
    expect(telefonMesajiMi({ t: 'yumruk', hareket: 'duz', sol: false, guc: 0.7, guven: 0.8, yas: 185 })).toBe(true);
    expect(telefonMesajiMi({ t: 'gard', acik: false })).toBe(true);
    expect(telefonMesajiMi({ t: 'pong', z: 12.5 })).toBe(true);
    expect(telefonMesajiMi({ t: 'sensor', durum: 'hazir', hz: 60 })).toBe(true);
    expect(telefonMesajiMi({ t: 'kac', yon: 'sol' })).toBe(true);
    expect(telefonMesajiMi({ t: 'karakter', id: 'dev' })).toBe(true);
  });

  it('bozuk mesajları reddeder', () => {
    expect(telefonMesajiMi(null)).toBe(false);
    expect(telefonMesajiMi({ t: 'yumruk', hareket: 'tekme', sol: true })).toBe(false);
    expect(telefonMesajiMi({ t: 'yumruk', hareket: 'duz' })).toBe(false);
    expect(telefonMesajiMi({ t: 'merhaba', cid: '', ad: 'x' })).toBe(false);
    expect(telefonMesajiMi({ t: 'bilinmeyen' })).toBe(false);
    expect(telefonMesajiMi({ t: 'yumruk', hareket: 'duz', sol: false, guc: 3 })).toBe(false);
    expect(telefonMesajiMi({ t: 'yumruk', hareket: 'duz', sol: false, yas: -5 })).toBe(false);
    expect(telefonMesajiMi({ t: 'yumruk', hareket: 'duz', sol: false, yas: 5000 })).toBe(false);
    expect(telefonMesajiMi({ t: 'sensor', durum: 'harika', hz: 60 })).toBe(false);
    expect(telefonMesajiMi({ t: 'kac', yon: 'yukari' })).toBe(false);
    expect(telefonMesajiMi({ t: 'karakter', id: 'yok-boyle-biri' })).toBe(false);
  });

  it('isimleri temizler', () => {
    expect(isimTemizle('  Efe   K  ', 'Oyuncu')).toBe('Efe K');
    expect(isimTemizle('<script>', 'Oyuncu')).toBe('script');
    expect(isimTemizle('   ', 'Oyuncu')).toBe('Oyuncu');
    expect(isimTemizle('ÇokUzunBirİsimBuradaVar', 'x')).toHaveLength(14);
  });
});

describe('hareket → yumruk', () => {
  it('SOL butonu sol eli seçer', () => {
    expect(hareketiYumrugaCevir('duz', true)).toBe('jab');
    expect(hareketiYumrugaCevir('duz', false)).toBe('cross');
    expect(hareketiYumrugaCevir('krose', true)).toBe('solKrose');
    expect(hareketiYumrugaCevir('krose', false)).toBe('sagKrose');
    expect(hareketiYumrugaCevir('aparkat', true)).toBe('solAparkat');
    expect(hareketiYumrugaCevir('aparkat', false)).toBe('sagAparkat');
  });
});
