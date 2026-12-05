// Antrenman modu mantığı (saf, testlerle sınanır): görev listesi, sonuçların değerlendirilmesi ve ipuçları.
import type { Hareket } from '../oyun/kontrol';

/** Bir görevde istenen hareket. */
export type Gorev = Hareket | 'kacisSol' | 'kacisSag';
/** Telefonun algıladığı: bir yumruk türü, bir kaçış yönü, "anlaşılamadı" ya da hiçbir şey. */
export type Algilanan = Hareket | 'kacisSol' | 'kacisSag' | 'belirsiz' | 'yok';

export const GOREV_ADI: Record<Gorev, string> = {
  duz: 'DÜZ',
  krose: 'KROŞE',
  aparkat: 'APARKAT',
  kacisSol: '◀ SOLA KAÇ',
  kacisSag: 'SAĞA KAÇ ▶',
};

export const ALGILANAN_ADI: Record<Algilanan, string> = {
  ...GOREV_ADI,
  kacisSol: 'sola kaçış',
  kacisSag: 'sağa kaçış',
  belirsiz: 'anlaşılamadı',
  yok: 'algılanmadı',
};

export const GOREV_IPUCU: Record<Gorev, string> = {
  duz: 'Omuz hizasında dümdüz ileri vur, kolunu yana açma.',
  krose: 'Dirseğini kaldır, yumruğu yandan yay çizerek getir.',
  aparkat: 'Yumruğu belden başlat, aşağıdan yukarı kaldır.',
  kacisSol: 'Telefonu bileğinle birlikte sola yatır ve bir an tut.',
  kacisSag: 'Telefonu bileğinle birlikte sağa yatır ve bir an tut.',
};

/** Karışık sırada görev listesi. Aynı görev art arda en fazla iki kez gelir. */
export function programOlustur(
  adet: { duz: number; krose: number; aparkat: number; kacis: number } = { duz: 4, krose: 4, aparkat: 4, kacis: 4 },
  rastgele: () => number = Math.random,
): Gorev[] {
  const liste: Gorev[] = [];
  for (let i = 0; i < adet.duz; i++) liste.push('duz');
  for (let i = 0; i < adet.krose; i++) liste.push('krose');
  for (let i = 0; i < adet.aparkat; i++) liste.push('aparkat');
  for (let i = 0; i < adet.kacis; i++) liste.push(i % 2 === 0 ? 'kacisSol' : 'kacisSag');
  for (let deneme = 0; deneme < 50; deneme++) {
    for (let i = liste.length - 1; i > 0; i--) {
      const j = Math.floor(rastgele() * (i + 1));
      [liste[i], liste[j]] = [liste[j]!, liste[i]!];
    }
    if (!liste.some((g, i) => i >= 2 && g === liste[i - 1] && g === liste[i - 2])) break;
  }
  return liste;
}

export interface Deneme {
  gorev: Gorev;
  algilanan: Algilanan;
  /** Yumruksa güç (0–1). */
  guc?: number;
  /** Görev gösterildikten algılamaya kadar geçen süre (ms). */
  sure?: number;
}

export interface GorevSonucu {
  gorev: Gorev;
  dogru: number;
  toplam: number;
  /** Doğru olmayan denemelerde en sık algılanan. */
  enSikHata: Algilanan | null;
  ipucu: string | null;
}

export interface AntrenmanSonucu {
  basari: number;
  dogru: number;
  toplam: number;
  gorevler: GorevSonucu[];
  ortalamaGuc: number | null;
  /** Kısa genel değerlendirme. */
  yorum: string;
}

const anaGorev = (g: Gorev): Gorev | 'kacis' => (g === 'kacisSol' || g === 'kacisSag' ? 'kacis' : g);

/** Yanlış algılamaya göre daha özel ipucu. */
function ozelIpucu(gorev: Gorev, hata: Algilanan): string {
  if (hata === 'yok') {
    return gorev === 'kacisSol' || gorev === 'kacisSag'
      ? 'Kaçış algılanmadı: telefonu en az 30° yatır ve yarım saniye tut, sonra gard pozisyonuna dön.'
      : 'Yumruk algılanmadı: daha hızlı ve sert vur; vurmadan önce gard pozisyonunda bir an dur.';
  }
  if (hata === 'belirsiz') return `Hareket anlaşılamadı. ${GOREV_IPUCU[gorev]}`;
  const anahtar = `${gorev}>${hata}`;
  const ozel: Record<string, string> = {
    'duz>krose': 'Düz yumruğun kroşe sanıldı: kolunu yana açma, dümdüz ileri it.',
    'duz>aparkat': 'Düz yumruğun aparkat sanıldı: aşağıdan kaldırma, omuz hizasında ileri vur.',
    'krose>duz': 'Kroşen düz sanıldı: dirseğini kaldır, yumruğu yandan daha geniş bir yayla getir.',
    'krose>aparkat': 'Kroşen aparkat sanıldı: yumruğu aşağıdan değil, omuz hizasında yandan getir.',
    'aparkat>duz': 'Aparkatın düz sanıldı: yumruğu daha aşağıdan, belden yukarı doğru kaldır.',
    'aparkat>krose': 'Aparkatın kroşe sanıldı: kolu yana açma, dikey bir çizgide yukarı kaldır.',
  };
  if (ozel[anahtar]) return ozel[anahtar]!;
  if (anaGorev(gorev) !== 'kacis' && (hata === 'kacisSol' || hata === 'kacisSag'))
    return 'Yumruk yerine kaçış algılandı: yumruktan sonra bileğini fazla döndürme.';
  return GOREV_IPUCU[gorev];
}

export function degerlendir(denemeler: Deneme[]): AntrenmanSonucu {
  const gruplar = new Map<Gorev, Deneme[]>();
  for (const d of denemeler) {
    const l = gruplar.get(d.gorev) ?? [];
    l.push(d);
    gruplar.set(d.gorev, l);
  }
  const sira: Gorev[] = ['duz', 'krose', 'aparkat', 'kacisSol', 'kacisSag'];
  const gorevler: GorevSonucu[] = [];
  for (const g of sira) {
    const l = gruplar.get(g);
    if (!l) continue;
    const dogru = l.filter((d) => d.algilanan === g).length;
    const hatalar = new Map<Algilanan, number>();
    for (const d of l) if (d.algilanan !== g) hatalar.set(d.algilanan, (hatalar.get(d.algilanan) ?? 0) + 1);
    let enSikHata: Algilanan | null = null;
    for (const [a, n] of hatalar) if (!enSikHata || n > (hatalar.get(enSikHata) ?? 0)) enSikHata = a;
    gorevler.push({
      gorev: g,
      dogru,
      toplam: l.length,
      enSikHata,
      ipucu: enSikHata && dogru < l.length ? ozelIpucu(g, enSikHata) : null,
    });
  }
  const dogru = denemeler.filter((d) => d.algilanan === d.gorev).length;
  const toplam = denemeler.length;
  const basari = toplam ? dogru / toplam : 0;
  const guclar = denemeler.filter((d) => d.algilanan === d.gorev && d.guc !== undefined).map((d) => d.guc!);
  const ortalamaGuc = guclar.length ? guclar.reduce((a, b) => a + b, 0) / guclar.length : null;
  const yorum =
    basari >= 0.9
      ? 'Harika! Hareketlerin çok net, ringe hazırsın.'
      : basari >= 0.7
        ? 'İyi gidiyor. Aşağıdaki ipuçlarıyla birkaç tur daha dene.'
        : basari >= 0.4
          ? 'Fena değil ama telefon bazı hareketlerini karıştırıyor. İpuçlarına bak ve tekrar dene.'
          : 'Telefon hareketlerini pek anlayamadı. Kalibrasyonu tekrarla ve hareketleri daha belirgin yap.';
  return { basari, dogru, toplam, gorevler, ortalamaGuc, yorum };
}
