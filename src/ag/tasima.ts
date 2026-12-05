// Ekran ile telefonlar arasındaki bağlantı.
// İki yol aynı anda denenir:
//   - p2p:  PeerJS (WebRTC) ile doğrudan bağlantı. Aynı Wi-Fi'da en düşük gecikme.
//   - mqtt: Halka açık MQTT sunucuları üzerinden aktarma. P2P'yi engelleyen ağlarda yedek.
// Test için ?yerel=1: aynı tarayıcıdaki sekmeler arasında BroadcastChannel (internet gerekmez).
// Her mesaj { c: telefonKimligi, m: mesaj } zarfıyla taşınır.

import Peer, { type DataConnection } from 'peerjs';
import mqtt, { type MqttClient } from 'mqtt';

export type Yol = 'p2p' | 'mqtt' | 'yerel';

const PEER_ONEK = 'turkishmma-v1-';
const KONU_ONEK = 'turkishmma/v1/';

export const MQTT_SUNUCULARI = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];

interface Zarf {
  c: string;
  m: unknown;
}

function zarfMi(x: unknown): x is Zarf {
  return !!x && typeof x === 'object' && typeof (x as Zarf).c === 'string' && 'm' in (x as Zarf);
}

function rastgeleKimlik(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

// ---------------------------------------------------------------- Ekran tarafı

export interface EkranOlaylari {
  /** Bir telefondan mesaj geldi. */
  mesaj(cid: string, m: unknown, yol: Yol): void;
  /** Bağlantı yollarının durumu değişti (lobide gösterilir). */
  durum?(yollar: Partial<Record<Yol, 'bekliyor' | 'hazir' | 'hata'>>): void;
  /** Oda kodu başka bir ekran tarafından kullanılıyor. */
  kodAlinmis?(): void;
}

export interface EkranBaglantisi {
  gonder(cid: string, m: object): void;
  kapat(): void;
}

export function ekranBaslat(kod: string, olaylar: EkranOlaylari, secenek: { yerel?: boolean } = {}): EkranBaglantisi {
  const yollar: Partial<Record<Yol, 'bekliyor' | 'hazir' | 'hata'>> = {};
  const durumBildir = () => olaylar.durum?.({ ...yollar });
  const p2pBaglantilari = new Map<string, DataConnection>();
  const mqttYolu = new Map<string, MqttClient>();
  const kapaticilar: (() => void)[] = [];

  const al = (veri: unknown, yol: Yol, kaynak?: DataConnection | MqttClient) => {
    if (!zarfMi(veri)) return;
    if (yol === 'p2p' && kaynak) p2pBaglantilari.set(veri.c, kaynak as DataConnection);
    if (yol === 'mqtt' && kaynak) mqttYolu.set(veri.c, kaynak as MqttClient);
    olaylar.mesaj(veri.c, veri.m, yol);
  };

  if (secenek.yerel) {
    const kanal = new BroadcastChannel('turkishmma-' + kod);
    kanal.onmessage = (e) => {
      const d = e.data as { yon?: string };
      if (d && d.yon === 'e') al(d, 'yerel');
    };
    yollar.yerel = 'hazir';
    durumBildir();
    return {
      gonder: (c, m) => kanal.postMessage({ yon: 't', c, m }),
      kapat: () => kanal.close(),
    };
  }

  // P2P (PeerJS)
  yollar.p2p = 'bekliyor';
  let peer: Peer | null = null;
  const peerAc = () => {
    peer = new Peer(PEER_ONEK + kod, { debug: 0 });
    peer.on('open', () => {
      yollar.p2p = 'hazir';
      durumBildir();
    });
    peer.on('connection', (conn) => {
      conn.on('data', (d) => al(d, 'p2p', conn));
      conn.on('close', () => {
        for (const [cid, c] of p2pBaglantilari) if (c === conn) p2pBaglantilari.delete(cid);
      });
    });
    peer.on('disconnected', () => {
      if (peer && !peer.destroyed) peer.reconnect();
    });
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        olaylar.kodAlinmis?.();
        return;
      }
      if (err.type === 'peer-unavailable') return; // bir telefon gitti, önemsiz
      yollar.p2p = 'hata';
      durumBildir();
    });
  };
  peerAc();
  kapaticilar.push(() => peer?.destroy());

  // MQTT: tüm sunuculara bağlanılır, telefon hangisini bulursa onu kullanır.
  yollar.mqtt = 'bekliyor';
  let hazirSayisi = 0;
  for (const url of MQTT_SUNUCULARI) {
    const istemci = mqtt.connect(url, {
      clientId: 'tmma-e-' + rastgeleKimlik(),
      keepalive: 30,
      reconnectPeriod: 4000,
      connectTimeout: 8000,
      clean: true,
    });
    istemci.on('connect', () => {
      istemci.subscribe(KONU_ONEK + kod + '/e', { qos: 0 });
      hazirSayisi++;
      yollar.mqtt = 'hazir';
      durumBildir();
    });
    istemci.on('message', (_konu, yuk) => {
      try {
        al(JSON.parse(yuk.toString()), 'mqtt', istemci);
      } catch {
        /* bozuk mesaj */
      }
    });
    istemci.on('error', () => {
      if (hazirSayisi === 0) {
        yollar.mqtt = 'hata';
        durumBildir();
      }
    });
    kapaticilar.push(() => istemci.end(true));
  }
  durumBildir();

  return {
    gonder(cid, m) {
      const zarf: Zarf = { c: cid, m };
      const conn = p2pBaglantilari.get(cid);
      if (conn && conn.open) {
        conn.send(zarf);
        return;
      }
      const ist = mqttYolu.get(cid);
      if (ist && ist.connected) ist.publish(KONU_ONEK + kod + '/t/' + cid, JSON.stringify(zarf), { qos: 0 });
    },
    kapat() {
      for (const k of kapaticilar) k();
    },
  };
}

// ---------------------------------------------------------------- Telefon tarafı

export interface KumandaOlaylari {
  /** Yeni bir yol açıldı ya da aktif yol değişti; uygulama 'merhaba' göndermeli. */
  yolAcildi(yol: Yol): void;
  mesaj(m: unknown): void;
  /** Hiçbir yol açık değil. */
  koptu?(): void;
}

export interface KumandaBaglantisi {
  gonder(m: object): void;
  yol(): Yol | null;
  /** Aktarma yolundaysa kullanılan MQTT sunucusu (test ve hata ayıklama için). */
  sunucu(): string;
  kapat(): void;
}

export function kumandaBaglan(
  kod: string,
  cid: string,
  olaylar: KumandaOlaylari,
  secenek: { yerel?: boolean; sadece?: 'p2p' | 'mqtt' } = {},
): KumandaBaglantisi {
  let aktif: Yol | null = null;
  let kapandi = false;
  const kapaticilar: (() => void)[] = [];

  if (secenek.yerel) {
    const kanal = new BroadcastChannel('turkishmma-' + kod);
    kanal.onmessage = (e) => {
      const d = e.data as { yon?: string; c?: string; m?: unknown };
      if (d && d.yon === 't' && d.c === cid) olaylar.mesaj(d.m);
    };
    aktif = 'yerel';
    queueMicrotask(() => olaylar.yolAcildi('yerel'));
    return {
      gonder: (m) => kanal.postMessage({ yon: 'e', c: cid, m }),
      yol: () => aktif,
      sunucu: () => '',
      kapat: () => kanal.close(),
    };
  }

  let conn: DataConnection | null = null;
  let mqttIstemci: MqttClient | null = null;

  const yolGuncelle = () => {
    const onceki = aktif;
    if (conn && conn.open) aktif = 'p2p';
    else if (mqttIstemci && mqttIstemci.connected) aktif = 'mqtt';
    else aktif = null;
    if (aktif && aktif !== onceki) olaylar.yolAcildi(aktif);
    if (!aktif && onceki) olaylar.koptu?.();
  };

  const al = (veri: unknown) => {
    if (zarfMi(veri) && veri.c === cid) olaylar.mesaj(veri.m);
  };

  // P2P: bağlanamazsa birkaç saniyede bir yeniden dener.
  let peer: Peer | null = null;
  let p2pZamanlayici = 0;
  const p2pDene = () => {
    if (kapandi) return;
    window.clearTimeout(p2pZamanlayici);
    if (!peer || peer.destroyed) {
      peer = new Peer({ debug: 0 });
      peer.on('open', () => p2pBaglan());
      peer.on('error', (err) => {
        if (err.type === 'peer-unavailable' || err.type === 'network' || err.type === 'server-error') {
          p2pZamanlayici = window.setTimeout(p2pDene, 4000);
        }
      });
      peer.on('disconnected', () => {
        if (peer && !peer.destroyed) peer.reconnect();
      });
    } else if (peer.open) {
      p2pBaglan();
    }
  };
  const p2pBaglan = () => {
    if (!peer || kapandi) return;
    const c = peer.connect(PEER_ONEK + kod, { reliable: true, serialization: 'json' });
    conn = c;
    const zamanAsimi = window.setTimeout(() => {
      if (!c.open) c.close(); // close olayı yeniden denemeyi başlatır
    }, 9000);
    c.on('open', () => {
      window.clearTimeout(zamanAsimi);
      yolGuncelle();
    });
    c.on('data', al);
    c.on('close', () => {
      if (conn === c) conn = null;
      yolGuncelle();
      if (!kapandi) p2pZamanlayici = window.setTimeout(p2pDene, 3000);
    });
    c.on('error', () => {
      /* close ile ele alınır */
    });
  };
  if (secenek.sadece !== 'mqtt') p2pDene();
  kapaticilar.push(() => {
    window.clearTimeout(p2pZamanlayici);
    peer?.destroy();
  });

  // MQTT: tüm sunuculara aynı anda bağlanmayı dener, ilk bağlanan (genelde en yakın olan) kazanır,
  // diğerleri kapatılır. Kazanan koparsa yarış yeniden başlar.
  let mqttSunucu = '';
  const mqttDene = () => {
    if (kapandi) return;
    let kazanildi = false;
    const adaylar: MqttClient[] = [];
    for (const url of MQTT_SUNUCULARI) {
      const ist = mqtt.connect(url, {
        clientId: 'tmma-t-' + rastgeleKimlik(),
        keepalive: 30,
        reconnectPeriod: 0,
        connectTimeout: 8000,
        clean: true,
      });
      adaylar.push(ist);
      kapaticilar.push(() => ist.end(true));
      ist.on('connect', () => {
        if (kazanildi || kapandi) {
          ist.end(true);
          return;
        }
        kazanildi = true;
        mqttIstemci = ist;
        mqttSunucu = url;
        for (const diger of adaylar) if (diger !== ist) diger.end(true);
        ist.subscribe(KONU_ONEK + kod + '/t/' + cid, { qos: 0 });
        yolGuncelle();
      });
      ist.on('message', (_k, yuk) => {
        try {
          al(JSON.parse(yuk.toString()));
        } catch {
          /* bozuk mesaj */
        }
      });
      const bitti = () => {
        if (mqttIstemci === ist) {
          mqttIstemci = null;
          yolGuncelle();
          window.setTimeout(mqttDene, 1500);
        }
      };
      ist.on('close', bitti);
      ist.on('error', () => ist.end(true));
    }
    // Hiçbiri bağlanamazsa bir süre sonra yeniden dene.
    window.setTimeout(() => {
      if (!kazanildi && !kapandi) {
        for (const a of adaylar) a.end(true);
        mqttDene();
      }
    }, 10000);
  };
  if (secenek.sadece !== 'p2p') mqttDene();

  return {
    gonder(m) {
      const zarf: Zarf = { c: cid, m };
      if (conn && conn.open) conn.send(zarf);
      else if (mqttIstemci && mqttIstemci.connected)
        mqttIstemci.publish(KONU_ONEK + kod + '/e', JSON.stringify(zarf), { qos: 0 });
    },
    yol: () => aktif,
    sunucu: () => (aktif === 'mqtt' ? mqttSunucu : ''),
    kapat() {
      kapandi = true;
      for (const k of kapaticilar) k();
    },
  };
}
