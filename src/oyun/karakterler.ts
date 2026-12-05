// Oynanabilir karakterler. Hepsi bu oyuna özgü kurgusal dövüşçülerdir; gerçek kişilere dayanmaz.
// Tipleri gerçek dövüş stillerinden esinlenir; her birinin kendine özel bir yeteneği vardır.

export type KarakterId = 'pehlivan' | 'kasirga' | 'solak' | 'muayThai' | 'sokak' | 'dev' | 'golge' | 'demirCene';

export type SacStili = 'kisa' | 'kel' | 'mohikan' | 'atkuyrugu' | 'kivircik' | 'uzun' | 'bandana';

/** Karaktere özel yetenekler (dovus.ts uygular). */
export type OzelYetenek =
  | 'demirGard' // gardda %10 hasar (normalde %20), tam blok penceresi 300 ms
  | 'kombocu' // kombo ek hasarı ×1.7
  | 'kontra' // rakip yumruk hazırlarken vurursa +%50 hasar
  | 'dirsek' // kroşeler +%25 hasar
  | 'ofke' // canı %30'un altındayken +%35 hasar
  | 'balyoz' // aparkatlar +%30 hasar
  | 'kacak' // kaçış beklemesi yok, kaçış yarı stamina
  | 'demirCene'; // aldığı sersemleme ×0.6

export interface Karakter {
  id: KarakterId | 'standart';
  ad: string;
  /** Kısa tip açıklaması (dövüş stili). */
  tip: string;
  aciklama: string;
  ozel: OzelYetenek | null;
  ozelAd: string;
  ozelAciklama: string;
  /** Verdiği hasar çarpanı. */
  guc: number;
  /** Yumruk hızı çarpanı (1.2 = %20 daha hızlı). */
  hiz: number;
  maksCan: number;
  maksStamina: number;
  /** Stamina yenilenme çarpanı. */
  staminaYenilenme: number;
  /** Kombo ek hasar çarpanı. */
  kombo: number;
  /** Aldığı sersemleme süresi çarpanı (küçük = daha çabuk toparlanır). */
  sersemlenme: number;
  gorunum: {
    ten: number;
    sac: number;
    sacStili: SacStili;
    sakal: boolean;
    biyik: boolean;
    /** Gövde genişliği çarpanı. */
    iri: number;
    sort: number;
    /** Bandana / toka rengi. */
    aksesuar?: number;
  };
}

export const KARAKTERLER: Record<KarakterId, Karakter> = {
  pehlivan: {
    id: 'pehlivan',
    ad: 'Pehlivan Polat',
    tip: 'Güreşçi',
    aciklama: 'Gardını delmek neredeyse imkânsız.',
    ozel: 'demirGard',
    ozelAd: 'Demir gard',
    ozelAciklama: 'Gardda yarı hasar alır, tam blok penceresi daha geniş.',
    guc: 1.05,
    hiz: 0.92,
    maksCan: 112,
    maksStamina: 100,
    staminaYenilenme: 1,
    kombo: 1,
    sersemlenme: 1,
    gorunum: { ten: 0xcf9466, sac: 0x1b120c, sacStili: 'kel', sakal: false, biyik: true, iri: 1.14, sort: 0x7a3e12 },
  },
  kasirga: {
    id: 'kasirga',
    ad: 'Kasırga Kaya',
    tip: 'Kick boksçu',
    aciklama: 'Yumruk yağmuruyla boğar.',
    ozel: 'kombocu',
    ozelAd: 'Seri katil',
    ozelAciklama: 'Kombolar çok daha fazla ek hasar verir.',
    guc: 0.92,
    hiz: 1.12,
    maksCan: 95,
    maksStamina: 112,
    staminaYenilenme: 1.12,
    kombo: 1.7,
    sersemlenme: 1,
    gorunum: { ten: 0xe7b088, sac: 0x0f0f0f, sacStili: 'bandana', sakal: false, biyik: false, iri: 1, sort: 0xe0a100, aksesuar: 0xe0a100 },
  },
  solak: {
    id: 'solak',
    ad: 'Sessiz Sinan',
    tip: 'Kontracı solak',
    aciklama: 'Bekler, sen saldırınca cezalandırır.',
    ozel: 'kontra',
    ozelAd: 'Kontra',
    ozelAciklama: 'Rakip yumruk hazırlarken vurursa +%50 hasar.',
    guc: 1.05,
    hiz: 1.05,
    maksCan: 96,
    maksStamina: 96,
    staminaYenilenme: 1,
    kombo: 1,
    sersemlenme: 1,
    gorunum: { ten: 0xf2c9a0, sac: 0xa0522d, sacStili: 'kisa', sakal: true, biyik: false, iri: 1, sort: 0x1e7a46 },
  },
  muayThai: {
    id: 'muayThai',
    ad: 'Fırtına Figen',
    tip: 'Muay Thai',
    aciklama: 'Kroşeleri dirsek gibi keser.',
    ozel: 'dirsek',
    ozelAd: 'Dirsek kroşe',
    ozelAciklama: 'Kroşeler +%25 hasar verir.',
    guc: 0.95,
    hiz: 1.12,
    maksCan: 92,
    maksStamina: 105,
    staminaYenilenme: 1.05,
    kombo: 1.15,
    sersemlenme: 1,
    gorunum: { ten: 0xf5d2b3, sac: 0x3b2314, sacStili: 'atkuyrugu', sakal: false, biyik: false, iri: 0.95, sort: 0x1d3f8f, aksesuar: 0xe0a100 },
  },
  sokak: {
    id: 'sokak',
    ad: 'Sokak Kurdu Sarp',
    tip: 'Sokak kavgacısı',
    aciklama: 'Köşeye sıkıştıkça daha tehlikeli.',
    ozel: 'ofke',
    ozelAd: 'Öfke',
    ozelAciklama: 'Canı %30\'un altına inince +%35 hasar.',
    guc: 1.05,
    hiz: 1,
    maksCan: 100,
    maksStamina: 95,
    staminaYenilenme: 0.95,
    kombo: 1,
    sersemlenme: 1,
    gorunum: { ten: 0xdba27a, sac: 0x161616, sacStili: 'uzun', sakal: true, biyik: false, iri: 1.02, sort: 0x111111 },
  },
  dev: {
    id: 'dev',
    ad: 'Deli Dumrul',
    tip: 'Ağır siklet',
    aciklama: 'Yavaş ama bir aparkat yeter.',
    ozel: 'balyoz',
    ozelAd: 'Balyoz',
    ozelAciklama: 'Aparkatlar +%30 hasar verir.',
    guc: 1.25,
    hiz: 0.83,
    maksCan: 122,
    maksStamina: 90,
    staminaYenilenme: 0.85,
    kombo: 1,
    sersemlenme: 0.9,
    gorunum: { ten: 0xb97e55, sac: 0x2a1a10, sacStili: 'mohikan', sakal: true, biyik: false, iri: 1.2, sort: 0x5a2d82 },
  },
  golge: {
    id: 'golge',
    ad: 'Gölge Gizem',
    tip: 'Kaçak',
    aciklama: 'Vurmak için önce yakalaman lazım.',
    ozel: 'kacak',
    ozelAd: 'Hayalet',
    ozelAciklama: 'Kaçtıktan sonra beklemeden yeniden kaçar, kaçış yarı stamina.',
    guc: 0.85,
    hiz: 1.2,
    maksCan: 88,
    maksStamina: 108,
    staminaYenilenme: 1.1,
    kombo: 1.1,
    sersemlenme: 1,
    gorunum: { ten: 0x8d5a3b, sac: 0x0d0d0d, sacStili: 'kivircik', sakal: false, biyik: false, iri: 0.93, sort: 0x3a3a3a },
  },
  demirCene: {
    id: 'demirCene',
    ad: 'Demir Çene Deniz',
    tip: 'Dayanıklı kavgacı',
    aciklama: 'Ne kadar dayak yese de devrilmez.',
    ozel: 'demirCene',
    ozelAd: 'Demir çene',
    ozelAciklama: 'Darbe yiyince çok daha çabuk toparlanır.',
    guc: 1,
    hiz: 0.93,
    maksCan: 128,
    maksStamina: 95,
    staminaYenilenme: 1,
    kombo: 1,
    sersemlenme: 0.6,
    gorunum: { ten: 0xe8b48a, sac: 0x1d140e, sacStili: 'kisa', sakal: false, biyik: false, iri: 1.08, sort: 0x8b1e1e },
  },
};

/** Seçilemeyen nötr karakter: tüm çarpanlar 1, özel yetenek yok (testler ve varsayılan). */
export const STANDART: Karakter = {
  id: 'standart',
  ad: 'Standart',
  tip: 'Nötr',
  aciklama: '',
  ozel: null,
  ozelAd: '',
  ozelAciklama: '',
  guc: 1,
  hiz: 1,
  maksCan: 100,
  maksStamina: 100,
  staminaYenilenme: 1,
  kombo: 1,
  sersemlenme: 1,
  gorunum: { ten: 0xe8b48a, sac: 0x1d140e, sacStili: 'kisa', sakal: false, biyik: false, iri: 1, sort: 0x222831 },
};

export const KARAKTER_SIRASI: KarakterId[] = ['pehlivan', 'kasirga', 'solak', 'muayThai', 'sokak', 'dev', 'golge', 'demirCene'];

export function karakterMi(x: unknown): x is KarakterId {
  return typeof x === 'string' && x in KARAKTERLER;
}

/** Rastgele karakter (bilgisayar rakibi için). */
export function rastgeleKarakter(rastgele: () => number = Math.random): KarakterId {
  return KARAKTER_SIRASI[Math.floor(rastgele() * KARAKTER_SIRASI.length)] ?? 'pehlivan';
}

/** Arayüz için 1–5 arası puanlar. */
export function puanlar(k: Karakter): { guc: number; hiz: number; dayaniklilik: number; nefes: number } {
  const olcek = (deger: number, en: number, ust: number) => Math.max(1, Math.min(5, Math.round(1 + ((deger - en) / (ust - en)) * 4)));
  return {
    guc: olcek(k.guc, 0.85, 1.25),
    hiz: olcek(k.hiz, 0.83, 1.2),
    dayaniklilik: olcek(k.maksCan / k.sersemlenme, 88, 213),
    nefes: olcek(k.maksStamina * k.staminaYenilenme, 76, 126),
  };
}
