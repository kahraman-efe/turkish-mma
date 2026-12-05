// Oynanabilir karakterler. Hepsi bu oyuna özgü kurgusal dövüşçülerdir; gerçek kişilere dayanmaz.
// Tipleri gerçek dövüş stillerinden esinlenir (solak vurucu, baskıcı boksör, ağır siklet…).

export type KarakterId = 'dengeli' | 'solak' | 'baskici' | 'agir' | 'cevik' | 'demirCene';

export type SacStili = 'kisa' | 'kel' | 'mohikan' | 'atkuyrugu' | 'kivircik';

export interface Karakter {
  id: KarakterId;
  ad: string;
  /** Kısa tip açıklaması (dövüş stili). */
  tip: string;
  aciklama: string;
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
    /** Gövde genişliği çarpanı. */
    iri: number;
    sort: number;
  };
}

export const KARAKTERLER: Record<KarakterId, Karakter> = {
  dengeli: {
    id: 'dengeli',
    ad: 'Kara Murat',
    tip: 'Dengeli',
    aciklama: 'Her işi iyi yapar, zayıf yanı yok.',
    guc: 1,
    hiz: 1,
    maksCan: 100,
    maksStamina: 100,
    staminaYenilenme: 1,
    kombo: 1,
    sersemlenme: 1,
    gorunum: { ten: 0xe8b48a, sac: 0x1d140e, sacStili: 'kisa', sakal: false, iri: 1, sort: 0x222831 },
  },
  solak: {
    id: 'solak',
    ad: 'Sol El Selim',
    tip: 'Solak vurucu',
    aciklama: 'Tek yumrukla bitirir ama çabuk yorulur.',
    guc: 1.2,
    hiz: 1.05,
    maksCan: 92,
    maksStamina: 88,
    staminaYenilenme: 0.9,
    kombo: 1,
    sersemlenme: 1,
    gorunum: { ten: 0xf2c9a0, sac: 0xa0522d, sacStili: 'kisa', sakal: true, iri: 1, sort: 0x1e7a46 },
  },
  baskici: {
    id: 'baskici',
    ad: 'Baskıcı Baran',
    tip: 'Baskıcı boksör',
    aciklama: 'Durmadan kombo atar, nefesi hiç bitmez.',
    guc: 0.92,
    hiz: 1.12,
    maksCan: 95,
    maksStamina: 115,
    staminaYenilenme: 1.15,
    kombo: 1.6,
    sersemlenme: 1,
    gorunum: { ten: 0xd29a6c, sac: 0x0f0f0f, sacStili: 'kel', sakal: true, iri: 1.04, sort: 0xe0a100 },
  },
  agir: {
    id: 'agir',
    ad: 'Ağır Atlas',
    tip: 'Ağır siklet',
    aciklama: 'Yumrukları balyoz gibi, ama yavaş.',
    guc: 1.3,
    hiz: 0.85,
    maksCan: 120,
    maksStamina: 90,
    staminaYenilenme: 0.85,
    kombo: 1,
    sersemlenme: 0.9,
    gorunum: { ten: 0xb97e55, sac: 0x2a1a10, sacStili: 'mohikan', sakal: true, iri: 1.18, sort: 0x5a2d82 },
  },
  cevik: {
    id: 'cevik',
    ad: 'Çevik Ece',
    tip: 'Hızlı karateci',
    aciklama: 'Şimşek gibi hızlı, darbelere biraz dayanıksız.',
    guc: 0.82,
    hiz: 1.22,
    maksCan: 88,
    maksStamina: 105,
    staminaYenilenme: 1.1,
    kombo: 1.2,
    sersemlenme: 1,
    gorunum: { ten: 0xf5d2b3, sac: 0x3b2314, sacStili: 'atkuyrugu', sakal: false, iri: 0.94, sort: 0xffffff },
  },
  demirCene: {
    id: 'demirCene',
    ad: 'Demir Çene Deniz',
    tip: 'Dayanıklı kavgacı',
    aciklama: 'Ne kadar dayak yese de devrilmez.',
    guc: 1,
    hiz: 0.93,
    maksCan: 128,
    maksStamina: 95,
    staminaYenilenme: 1,
    kombo: 1,
    sersemlenme: 0.65,
    gorunum: { ten: 0x8d5a3b, sac: 0x111111, sacStili: 'kivircik', sakal: false, iri: 1.08, sort: 0x8b1e1e },
  },
};

export const KARAKTER_SIRASI: KarakterId[] = ['dengeli', 'solak', 'baskici', 'agir', 'cevik', 'demirCene'];

export function karakterMi(x: unknown): x is KarakterId {
  return typeof x === 'string' && x in KARAKTERLER;
}

/** Arayüz için 1–5 arası puanlar. */
export function puanlar(k: Karakter): { guc: number; hiz: number; dayaniklilik: number; nefes: number } {
  const olcek = (deger: number, en: number, ust: number) => Math.max(1, Math.min(5, Math.round(1 + ((deger - en) / (ust - en)) * 4)));
  return {
    guc: olcek(k.guc, 0.8, 1.3),
    hiz: olcek(k.hiz, 0.85, 1.22),
    dayaniklilik: olcek(k.maksCan / k.sersemlenme, 88, 197),
    nefes: olcek(k.maksStamina * k.staminaYenilenme, 76, 132),
  };
}
