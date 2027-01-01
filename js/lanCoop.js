// Serverless 4-Digit Room Code LAN Co-op Manager (PeerJS WebRTC P2P — ZERO server to run!)
// Traffic runs directly Peer-to-Peer over your local Wi-Fi / LAN!

const ROOM_PREFIX = 'omachi3d-lan-room-';

const PEER_ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ]
};

function makePeerOptions() {
  return {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    key: 'peerjs',
    secure: true,
    debug: 0,
    config: PEER_ICE_CONFIG
  };
}

export class LanCoopManager {
  constructor(callbacks = {}) {
    // callbacks: { onStatusChange(status), onPeerState(data), onPeerShot(data), onPeerInteract(data), onLevelSync(levelNum), onEmote(text, sender) }
    this.callbacks = callbacks;
    this.peer = null;
    this.conn = null;
    this.bc = null; // Same-device BroadcastChannel option
    this.role = null; // 'host' | 'guest' | null
    this.roomCode = '';
    this.connected = false;
    this.localName = 'Player';
    this.peerName = 'Friend';
    this.pingMs = 0;
    this._pingTimer = null;
    this._lastSendTime = 0;
    this._lastWorldSendTime = 0;
  }

  getStatus() {
    return {
      connected: this.connected,
      role: this.role,
      roomCode: this.roomCode,
      localName: this.localName,
      peerName: this.peerName,
      pingMs: this.pingMs
    };
  }

  setLocalName(name) {
    const clean = String(name || '').trim().slice(0, 16);
    this.localName = clean || 'Player';
    if (this.connected) {
      this._send({ type: 'hello', name: this.localName });
    }
  }

  _emitStatus(msg = '') {
    this.callbacks.onStatusChange?.({ ...this.getStatus(), message: msg });
  }

  _attachConn(conn) {
    this.conn = conn;
    const handleOpen = () => {
      if (this.connected && this.conn === conn) return;
      this.connected = true;
      this._send({ type: 'hello', name: this.localName });
      this._startPing();
      this._emitStatus(`Connected to ${this.peerName} (Room ${this.roomCode})!`);
    };
    conn.on('open', handleOpen);
    if (conn.open) {
      handleOpen();
    }
    conn.on('data', (data) => {
      if (!this.connected) handleOpen();
      if (data && typeof data === 'object') {
        this._handleMessage(data);
      } else if (typeof data === 'string') {
        try { this._handleMessage(JSON.parse(data)); } catch {}
      }
    });
    conn.on('close', () => {
      if (this.conn !== conn) return;
      this.connected = false;
      this._stopPing();
      this._emitStatus('Friend disconnected.');
    });
    conn.on('error', (err) => {
      this._emitStatus('Connection error: ' + (err?.message || err?.type || 'network issue'));
    });
  }

  // === HOST: Generates a short 4-digit Room Code (e.g. "4829")! ===
  hostRoom(playerName = 'Host', customCode = '') {
    return new Promise((resolve, reject) => {
      const PeerCtor = typeof window !== 'undefined' ? (window.Peer || window.peerjs?.Peer) : null;
      if (!PeerCtor) {
        reject(new Error('PeerJS library not loaded. Make sure lib/peerjs.min.js is present!'));
        return;
      }
      this.disconnect(false);
      this.setLocalName(playerName);
      this.role = 'host';

      const cleanCustom = String(customCode || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
      const code = cleanCustom.length >= 2 ? cleanCustom : String(1000 + Math.floor(Math.random() * 9000));
      this.roomCode = code;
      this._emitStatus(`Opening Room ${code}...`);

      let settled = false;
      // Explicit secure: true + Google/Cloudflare STUN servers so WebRTC connects cleanly on Wi-Fi, LAN, file:// AND GitHub Pages!
      const peer = new PeerCtor(ROOM_PREFIX + code.toLowerCase(), makePeerOptions());
      this.peer = peer;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Timed out creating room. Check your internet/Wi-Fi connection.'));
        }
      }, 15000);

      peer.on('open', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          this._emitStatus(`Hosting Room ${code} — waiting for friend...`);
          resolve(code);
        }
      });

      peer.on('connection', (incomingConn) => {
        if (this.conn && this.conn.open) {
          try { this.conn.close(); } catch {}
        }
        this._attachConn(incomingConn);
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          if (err && err.type === 'unavailable-id' && !cleanCustom) {
            // Retry with a fresh 4-digit code automatically!
            this.hostRoom(playerName).then(resolve, reject);
            return;
          }
          reject(err || new Error('Could not host room.'));
        } else {
          this._emitStatus('Room connection error.');
        }
      });
    });
  }

  // === JOIN: Type your friend's 4-digit Room Code (e.g. "4829") to connect instantly! ===
  joinRoom(codeInput, playerName = 'Friend') {
    return new Promise((resolve, reject) => {
      const PeerCtor = typeof window !== 'undefined' ? (window.Peer || window.peerjs?.Peer) : null;
      if (!PeerCtor) {
        reject(new Error('PeerJS library not loaded. Make sure lib/peerjs.min.js is present!'));
        return;
      }
      const code = String(codeInput || '').replace(/[^a-zA-Z0-9]/g, '').trim();
      if (code.length < 2) {
        reject(new Error('Enter the 4-digit Room Code from your friend!'));
        return;
      }

      this.disconnect(false);
      this.setLocalName(playerName);
      this.role = 'guest';
      this.roomCode = code;
      this._emitStatus(`Joining Room ${code}...`);

      let settled = false;
      const peer = new PeerCtor(makePeerOptions());
      this.peer = peer;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error(`Could not find Room ${code}. Make sure your friend clicked Host first!`));
        }
      }, 15000);

      peer.on('open', () => {
        const conn = peer.connect(ROOM_PREFIX + code.toLowerCase(), {
          reliable: true,
          serialization: 'json'
        });
        this._attachConn(conn);
        const onConnected = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(code);
          }
        };
        conn.on('open', onConnected);
        if (conn.open) onConnected();
        conn.on('error', (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(err || new Error(`Could not join Room ${code}.`));
          }
        });
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err || new Error(`Could not join Room ${code}.`));
        }
      });
    });
  }

  // === BONUS: 1-Click Same-PC 2-Tab Instant Co-op Pairing ===
  connectSameDevice(role = 'host', playerName = 'Player') {
    if (typeof BroadcastChannel === 'undefined') {
      throw new Error('BroadcastChannel not supported in this browser.');
    }
    this.disconnect(false);
    this.setLocalName(playerName);
    this.role = role;
    this.roomCode = 'TAB';
    const bc = new BroadcastChannel('oma_chi_shooter_lan_tab_v1');
    this.bc = bc;
    bc.onmessage = (ev) => {
      if (ev.data && typeof ev.data === 'object') {
        if (!this.connected) {
          this.connected = true;
          this._startPing();
        }
        this._handleMessage(ev.data);
      }
    };
    this.connected = true;
    this._send({ type: 'hello', name: this.localName });
    this._startPing();
    this._emitStatus('Connected (Same-PC Co-op Tab)!');
  }

  disconnect(notify = true) {
    this._stopPing();
    try { if (this.conn) this.conn.close(); } catch {}
    try { if (this.peer) this.peer.destroy(); } catch {}
    try { if (this.bc) this.bc.close(); } catch {}
    this.conn = null;
    this.peer = null;
    this.bc = null;
    this.connected = false;
    this.role = null;
    this.roomCode = '';
    this.pingMs = 0;
    if (notify) this._emitStatus('Disconnected from Co-op.');
  }

  _send(obj) {
    if (!this.connected) return;
    if (this.conn && this.conn.open) {
      try { this.conn.send(obj); } catch {}
    } else if (this.bc) {
      try { this.bc.postMessage(obj); } catch {}
    }
  }

  sendPlayerState(state) {
    if (!this.connected) return;
    const now = performance.now();
    if (now - this._lastSendTime < 50) return;
    this._lastSendTime = now;
    this._send({
      type: 'state',
      x: Number(state.x.toFixed(2)),
      y: Number(state.y.toFixed(2)),
      z: Number(state.z.toFixed(2)),
      yaw: Number(state.yaw.toFixed(3)),
      gun: state.gun || 'shotgun',
      moving: Boolean(state.moving),
      crouch: Boolean(state.crouch),
      driving: Boolean(state.driving),
      dead: Boolean(state.dead),
      downed: Boolean(state.downed),
      downedSec: Number((state.downedSec || 0).toFixed(1)),
      charId: state.charId || 'default'
    });
  }

  sendReviveProgress(pct) {
    this._send({ type: 'revive_prog', pct: Math.round(pct) });
  }

  sendReviveComplete() {
    this._send({ type: 'revive_done' });
  }

  sendBarberAction(action) {
    this._send({ type: 'barber', action });
  }

  // Host-authoritative 15Hz world sync (Oma chi, Opa Ruud, Mini Spiders, Car, Timer)
  sendWorldState(snapshot) {
    if (!this.connected || this.role !== 'host') return;
    const now = performance.now();
    if (now - this._lastWorldSendTime < 65) return;
    this._lastWorldSendTime = now;
    this._send({ type: 'world', snap: snapshot });
  }

  sendPlayerDead(dead, reason = '') {
    this._send({ type: 'dead', dead: Boolean(dead), reason });
  }

  sendMatchResult(kind, payload) {
    this._send({ type: 'result', kind, payload });
  }

  sendShot(gunId, origin, dir) {
    this._send({
      type: 'shot',
      gunId,
      ox: Number(origin.x.toFixed(2)),
      oy: Number(origin.y.toFixed(2)),
      oz: Number(origin.z.toFixed(2)),
      dx: Number(dir.x.toFixed(4)),
      dy: Number(dir.y.toFixed(4)),
      dz: Number(dir.z.toFixed(4))
    });
  }

  sendInteract(x, y, z) {
    this._send({
      type: 'interact',
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      z: Number(z.toFixed(2))
    });
  }

  sendLevelSync(levelNum) {
    this._send({ type: 'level', levelNum });
  }

  sendEmote(text) {
    this._send({ type: 'emote', text, sender: this.localName });
  }

  _startPing() {
    this._stopPing();
    this._pingTimer = setInterval(() => {
      if (this.connected) this._send({ type: 'ping', t: performance.now() });
    }, 2500);
  }

  _stopPing() {
    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = null;
    }
  }

  _handleMessage(msg) {
    switch (msg.type) {
      case 'hello':
        this.peerName = msg.name || 'Friend';
        this._emitStatus(`Connected to ${this.peerName}!`);
        if (this.role === 'host') {
          this._send({ type: 'hello_ack', name: this.localName });
        }
        break;
      case 'hello_ack':
        this.peerName = msg.name || 'Host';
        this._emitStatus(`Connected to ${this.peerName}!`);
        break;
      case 'ping':
        this._send({ type: 'pong', t: msg.t });
        break;
      case 'pong':
        this.pingMs = Math.max(1, Math.round(performance.now() - msg.t));
        break;
      case 'state':
        this.callbacks.onPeerState?.(msg);
        break;
      case 'shot':
        this.callbacks.onPeerShot?.(msg);
        break;
      case 'interact':
        this.callbacks.onPeerInteract?.(msg);
        break;
      case 'level':
        this.callbacks.onLevelSync?.(msg.levelNum);
        break;
      case 'emote':
        this.callbacks.onEmote?.(msg.text, msg.sender || this.peerName);
        break;
      case 'world':
        this.callbacks.onWorldState?.(msg.snap);
        break;
      case 'dead':
        this.callbacks.onPeerDead?.(Boolean(msg.dead), msg.reason || '');
        break;
      case 'result':
        this.callbacks.onMatchResult?.(msg.kind, msg.payload);
        break;
      case 'revive_prog':
        this.callbacks.onReviveProgress?.(msg.pct);
        break;
      case 'revive_done':
        this.callbacks.onReviveComplete?.();
        break;
      case 'barber':
        this.callbacks.onBarberAction?.(msg.action);
        break;
      default:
        break;
    }
  }
}
