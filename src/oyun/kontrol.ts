// Telefondan gelen hareketi dövüşteki yumruk türüne çevirir.
// İlk sürüm kararı: telefon sağ elde (ortodoks duruş, arka el). SOL butonu basılıyken atılan yumruk sol elindir.

import type { YumrukTuru } from './yumruklar';

export type Hareket = 'duz' | 'krose' | 'aparkat';

export function hareketiYumrugaCevir(hareket: Hareket, sol: boolean): YumrukTuru {
  switch (hareket) {
    case 'duz':
      return sol ? 'jab' : 'cross';
    case 'krose':
      return sol ? 'solKrose' : 'sagKrose';
    case 'aparkat':
      return sol ? 'solAparkat' : 'sagAparkat';
  }
}
