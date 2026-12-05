// Kayıt dosyasını telefonda paylaşma menüsüyle (Dosyalar'a kaydet, WhatsApp, e-posta…) ya da indirerek verir.
import type { KayitDosyasi } from './kayit';

export async function kayitDosyasiVer(veri: KayitDosyasi, onEk = 'hareket-kayitlari'): Promise<void> {
  const metin = JSON.stringify(veri);
  const ad = `${onEk}-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.json`;
  const dosya = new File([metin], ad, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [dosya] })) {
    try {
      await navigator.share({ files: [dosya], title: 'Hareket kayıtları' });
      return;
    } catch {
      /* iptal edildi ya da olmadı: indirmeye geç */
    }
  }
  const url = URL.createObjectURL(dosya);
  const a = document.createElement('a');
  a.href = url;
  a.download = ad;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
