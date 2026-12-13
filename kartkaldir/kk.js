/* Kart Kaldır – ortak modül: kart kodları, kart okuyucu, eşleştirme bağlantısı.
   Dijital Din Öğretimi Atölyesi – Tevfik Cengiz. Harici kütüphane kullanmaz. */
'use strict';
const KK_KOD = [[1,1,1,0,0,1,1,1,0,0,0,0,0,1,0,0],[1,1,0,1,0,1,0,1,1,0,0,0,1,1,0,1],[0,1,1,1,1,0,0,1,0,0,0,0,1,1,1,1],[0,0,1,1,1,1,0,0,1,1,0,0,0,0,1,1],[1,1,0,1,1,0,0,0,1,1,1,1,0,0,1,0],[0,0,0,1,0,1,1,1,1,1,0,1,1,1,1,0],[1,0,0,1,1,0,0,0,1,0,1,1,1,0,0,0],[1,1,0,1,0,1,1,1,0,0,1,0,1,1,1,0],[1,0,0,1,0,0,1,0,0,1,1,1,0,1,0,0],[1,0,1,1,1,0,1,1,1,0,0,0,1,1,0,1],[1,0,0,0,1,0,1,0,0,0,1,0,1,0,0,1],[1,1,0,0,0,0,0,0,0,1,1,0,1,0,0,1],[0,0,1,1,0,1,0,1,0,1,1,0,1,1,1,1],[0,0,0,1,1,0,1,1,1,0,1,0,1,1,0,0],[0,1,1,1,0,1,1,0,0,1,0,0,1,0,0,0],[0,0,1,1,0,0,1,1,1,1,1,0,0,0,1,0],[0,0,1,0,0,1,1,1,1,0,0,0,0,1,1,0],[1,1,0,0,1,0,0,0,1,0,0,0,1,1,0,0],[0,0,1,0,1,1,0,0,0,1,1,1,0,1,1,1],[1,0,1,0,1,0,0,0,1,0,1,1,0,1,1,1],[0,1,0,0,1,0,0,1,0,1,0,0,1,1,1,0],[0,1,0,1,0,0,1,1,1,1,1,0,1,1,0,1],[1,0,0,1,1,1,0,1,0,1,1,1,1,0,1,0],[1,1,0,0,0,0,0,1,0,0,0,0,0,1,1,0],[1,1,1,0,0,0,1,1,0,1,0,1,1,1,1,0],[1,0,1,0,0,0,0,0,1,1,0,0,0,0,1,0],[1,1,1,1,0,1,0,1,0,1,0,0,0,0,1,0],[1,1,0,0,0,1,0,0,1,0,1,1,0,1,0,0],[1,0,0,0,0,1,1,1,0,1,1,1,1,1,1,1],[0,0,1,1,0,0,1,0,0,0,0,1,1,0,0,0],[0,1,0,1,1,1,0,0,1,1,0,1,0,1,0,1],[1,0,1,0,0,0,1,1,0,0,0,0,1,0,0,0],[1,0,1,0,0,1,0,1,0,0,1,0,0,0,0,0],[1,1,1,0,1,1,0,0,1,1,1,0,1,1,0,1],[1,0,1,0,1,1,1,0,0,1,0,0,0,1,1,0],[1,1,0,1,1,0,0,0,0,0,1,0,0,1,0,0],[0,0,1,0,0,1,1,0,1,1,1,1,1,1,1,1],[0,0,1,0,1,0,1,1,0,1,0,1,1,0,0,0],[1,0,0,0,1,1,0,0,1,0,1,0,1,0,1,0],[1,0,1,1,1,1,1,0,0,0,1,0,0,1,0,1]];
const KK_HARF = ['A', 'D', 'C', 'B'];   // görüntüdeki desen k kez saat yönünde dönmüşse üstteki kenar
function kkRot(b) { const o = new Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = b[(3 - c) * 4 + r]; return o; }
const KK_TABLO = [];
KK_KOD.forEach((b, i) => { let x = b; for (let k = 0; k < 4; k++) { KK_TABLO.push({ no: i + 1, k, bits: x }); x = kkRot(x); } });

/* ---------- Kart okuyucu ----------
   gri: Uint8Array (w*h). Dönüş: [{no, harf, koseler:[[x,y]...4], alan}] */
const KK_IS = { lab: null, stk: null, ii: null, rmin: null, rmax: null, damga: null, w: 0, h: 0 };
function kkHazirla(w, h) {
  if (KK_IS.w === w && KK_IS.h === h) return;
  KK_IS.w = w; KK_IS.h = h;
  KK_IS.lab = new Uint8Array(w * h); KK_IS.stk = new Int32Array(w * h);
  KK_IS.ii = new Uint32Array((w + 1) * (h + 1));
  KK_IS.rmin = new Int32Array(h); KK_IS.rmax = new Int32Array(h); KK_IS.damga = new Int32Array(h);
}
function kkOku(gri, w, h) {
  kkHazirla(w, h);
  const { lab, stk, ii, rmin, rmax, damga } = KK_IS, W1 = w + 1;
  // integral görüntü
  for (let y = 0; y < h; y++) {
    let s = 0; const o = y * w, io = (y + 1) * W1, iu = y * W1;
    for (let x = 0; x < w; x++) { s += gri[o + x]; ii[io + x + 1] = ii[iu + x + 1] + s; }
  }
  // uyarlamalı eşik: koyu = 1
  const R = Math.max(6, Math.round(Math.min(w, h) / 45)), C = 7;
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), n = (x1 - x0) * (y1 - y0);
      const t = ii[y1 * W1 + x1] - ii[y0 * W1 + x1] - ii[y1 * W1 + x0] + ii[y0 * W1 + x0];
      lab[y * w + x] = gri[y * w + x] * n < t - C * n ? 1 : 0;
    }
  }
  const sonuc = []; let tur = 0;
  for (let bas = 0; bas < w * h; bas++) {
    if (lab[bas] !== 1) continue;
    // taşkın doldurma (4-komşu), satır uçlarını topla
    tur++; let sp = 0, adet = 0, bx0 = w, bx1 = 0, by0 = h, by1 = 0; const satir = [];
    stk[sp++] = bas; lab[bas] = 2;
    while (sp) {
      const p = stk[--sp], y = (p / w) | 0, x = p - y * w; adet++;
      if (damga[y] !== tur) { damga[y] = tur; rmin[y] = x; rmax[y] = x; satir.push(y); }
      else { if (x < rmin[y]) rmin[y] = x; if (x > rmax[y]) rmax[y] = x; }
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
      if (x > 0 && lab[p - 1] === 1) { lab[p - 1] = 2; stk[sp++] = p - 1; }
      if (x < w - 1 && lab[p + 1] === 1) { lab[p + 1] = 2; stk[sp++] = p + 1; }
      if (y > 0 && lab[p - w] === 1) { lab[p - w] = 2; stk[sp++] = p - w; }
      if (y < h - 1 && lab[p + w] === 1) { lab[p + w] = 2; stk[sp++] = p + w; }
    }
    const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
    if (bw < 14 || bh < 14 || adet < 90 || bw > w * 0.95 || bh > h * 0.95 || bw > 3 * bh || bh > 3 * bw) continue;
    const pts = [];
    for (const y of satir) { pts.push([rmin[y], y], [rmax[y] + 1, y], [rmin[y], y + 1], [rmax[y] + 1, y + 1]); }
    const q = kkDortgen(pts); if (!q) continue;
    const r = kkCoz(gri, w, h, q); if (r) sonuc.push(r);
  }
  // aynı kart birden çok kez bulunduysa en büyüğü kalsın
  const en = new Map();
  for (const r of sonuc) { const e = en.get(r.no); if (!e || r.alan > e.alan) en.set(r.no, r); }
  return [...en.values()];
}
function kkHull(p) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop(); return lo.concat(up);
}
function kkAlan(p) { let a = 0; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; a += p[i][0] * p[j][1] - p[j][0] * p[i][1]; } return Math.abs(a) / 2; }
function kkDortgen(pts) {
  const hl = kkHull(pts); if (hl.length < 4) return null;
  let bi = 0, bj = 0, bd = -1;
  for (let i = 0; i < hl.length; i++) for (let j = i + 1; j < hl.length; j++) {
    const d = (hl[i][0] - hl[j][0]) ** 2 + (hl[i][1] - hl[j][1]) ** 2; if (d > bd) { bd = d; bi = i; bj = j; }
  }
  const P = hl[bi], Q = hl[bj], dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.sqrt(bd);
  let r = null, s = null, rd = 0, sd = 0;
  for (const t of hl) { const c = (dx * (t[1] - P[1]) - dy * (t[0] - P[0])) / L; if (c > rd) { rd = c; r = t; } if (-c > sd) { sd = -c; s = t; } }
  if (!r || !s || rd < 0.25 * L || sd < 0.25 * L) return null;
  let q = [P, r, Q, s];
  const ha = kkAlan(hl), qa = kkAlan(q); if (qa < 0.88 * ha) return null;
  for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 12) return null; }
  // sırala: sol-üst, sağ-üst, sağ-alt, sol-alt (görüntüde saat yönü)
  const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
  q.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  let k = 0, m = Infinity; q.forEach((t, i) => { const v = t[0] + t[1]; if (v < m) { m = v; k = i; } });
  q = q.slice(k).concat(q.slice(0, k));
  return { q, alan: qa };
}
function kkKareDortgen(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let a, b, c, d, e, f, g, h;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) { a = x1 - x0; b = x3 - x0; c = x0; d = y1 - y0; e = y3 - y0; f = y0; g = 0; h = 0; }
  else {
    const den = dx1 * dy2 - dx2 * dy1; g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den;
    a = x1 - x0 + g * x1; b = x3 - x0 + h * x3; c = x0; d = y1 - y0 + g * y1; e = y3 - y0 + h * y3; f = y0;
  }
  return (u, v) => { const z = g * u + h * v + 1; return [(a * u + b * v + c) / z, (d * u + e * v + f) / z]; };
}
function kkCoz(gri, w, h, { q, alan }) {
  const M = kkKareDortgen(q), deg = new Array(36);
  const ofs = [[0, 0], [-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    let s = 0;
    for (const [ou, ov] of ofs) {
      const [x, y] = M((c + .5 + ou) / 6, (r + .5 + ov) / 6);
      const xi = Math.min(w - 1, Math.max(0, Math.round(x))), yi = Math.min(h - 1, Math.max(0, Math.round(y)));
      s += gri[yi * w + xi];
    }
    deg[r * 6 + c] = s / ofs.length;
  }
  const kenar = [], ic = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) (r === 0 || r === 5 || c === 0 || c === 5 ? kenar : ic).push(deg[r * 6 + c]);
  const koyu = kenar.reduce((a, b) => a + b, 0) / kenar.length;
  const acik = [...ic].sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0) / 5;
  if (acik - koyu < 25) return null;
  const esik = (koyu + acik) / 2;
  if (kenar.filter(v => v > esik).length > 2) return null;
  const bits = ic.map(v => v < esik ? 1 : 0);
  let en = null, ed = 99, ikinci = 99;
  for (const t of KK_TABLO) {
    let d = 0; for (let i = 0; i < 16; i++) if (t.bits[i] !== bits[i]) d++;
    if (d < ed) { ikinci = ed; ed = d; en = t; } else if (d < ikinci) ikinci = d;
  }
  if (ed > 1 || ikinci <= ed) return null;
  return { no: en.no, harf: KK_HARF[en.k], koseler: q, alan };
}

/* ---------- Eşleştirme ----------
   Cihazlar doğrudan (WebRTC) haberleşir. Bağlantı kurulurken yalnız iki tanıtım mesajı (teklif/yanıt)
   ücretsiz ntfy.sh bildirim hizmeti üzerinden geçer. Yalnız kart numarası, harf ve soru sırası iletilir;
   isim veya kişisel bilgi gönderilmez. */
const KK_ICE = { iceServers: [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };
const KK_SINYAL = 'https://ntfy.sh/';
class KKBag {
  constructor(kod, rol) { this.konu = 'dkab-kartkaldir-' + kod; this.rol = rol; this.ben = kkKod(10); this.es = null; this.pc = null; this.dc = null;
    this.karsi = null; this.onMesaj = () => {}; this.onDurum = () => {}; this.kuyruk = []; }
  sinyal() {
    return new Promise((ok, hata) => {
      if (this.es) this.es.close();
      const es = this.es = new EventSource(KK_SINYAL + this.konu + '/sse');
      const zam = setTimeout(() => hata(new Error('sinyal hizmetine ulaşılamadı')), 12000);
      es.onopen = () => { clearTimeout(zam); ok(); };
      es.onerror = () => this.onDurum('sinyal-hata');
      es.onmessage = ev => { let m; try { m = JSON.parse(JSON.parse(ev.data).message); } catch (e) { return; }
        if (!m || m.k === this.ben) return;
        this.zincir = (this.zincir || Promise.resolve()).then(() => this.sinyalAl(m)).catch(e => this.onDurum('hata:' + e.message)); };
    });
  }
  yaz(obj) { return fetch(KK_SINYAL + this.konu, { method: 'POST', body: JSON.stringify({ ...obj, k: this.ben }) }); }
  yeniPC() {
    if (this.pc) try { this.pc.close(); } catch (e) {}
    const pc = this.pc = new RTCPeerConnection(KK_ICE);
    pc.onconnectionstatechange = () => this.onDurum(pc.connectionState);
    pc.ondatachannel = e => this.kanal(e.channel);
    return pc;
  }
  toplama(pc) {   // aday toplamanın bitmesini (en çok 3 sn) bekle: tek mesajla tam SDP gönderilir
    return new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok();
      const t = setTimeout(ok, 3000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  }
  kanal(dc) {
    this.dc = dc;
    dc.onopen = () => { this.onDurum('bagli'); while (this.kuyruk.length) dc.send(this.kuyruk.shift()); };
    dc.onclose = () => this.onDurum('koptu');
    dc.onmessage = e => { try { this.onMesaj(JSON.parse(e.data)); } catch (x) {} };
  }
  async sinyalAl(m) {
    if (m.t === 'teklif' && this.rol === 'tahta') {
      this.karsi = m.k; const pc = this.yeniPC();
      await pc.setRemoteDescription(m.sdp); await pc.setLocalDescription(await pc.createAnswer()); await this.toplama(pc);
      await this.yaz({ t: 'yanit', h: m.k, sdp: pc.localDescription });
    } else if (m.t === 'yanit' && m.h === this.ben && this.pc && this.pc.signalingState === 'have-local-offer') {
      await this.pc.setRemoteDescription(m.sdp);
    }
  }
  async baglan() {   // telefon tarafı
    const pc = this.yeniPC(); this.kanal(pc.createDataChannel('kk'));
    await pc.setLocalDescription(await pc.createOffer()); await this.toplama(pc);
    await this.yaz({ t: 'teklif', sdp: pc.localDescription });
  }
  acikMi() { return !!(this.dc && this.dc.readyState === 'open'); }
  gonder(obj) { const s = JSON.stringify(obj); if (this.acikMi()) this.dc.send(s); else { this.kuyruk.push(s); if (this.kuyruk.length > 50) this.kuyruk.shift(); } }
}
function kkKod(n) { const h = 'ABCDEFGHJKLMNPRSTUVYZ23456789'; let s = ''; const a = crypto.getRandomValues(new Uint8Array(n)); for (const x of a) s += h[x % h.length]; return s; }

/* ---------- Kamera taraması ----------
   video: <video>, cizim: üstteki <canvas> (isteğe bağlı), cb(okumalar) her karede çağrılır. Dönüş: durdur() */
async function kkKameraBaslat(video, cizim, cb, enGenis = 1600) {
  const akis = await navigator.mediaDevices.getUserMedia({ audio: false,
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  video.srcObject = akis; video.setAttribute('playsinline', ''); video.muted = true; await video.play();
  const tuval = document.createElement('canvas'), ctx = tuval.getContext('2d', { willReadFrequently: true });
  let calis = true, gri = null;
  const dongu = () => {
    if (!calis) return;
    const vw = video.videoWidth, vh = video.videoHeight;
    if (vw && vh) {
      const o = Math.min(1, enGenis / vw), w = Math.round(vw * o), h = Math.round(vh * o);
      if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; gri = new Uint8Array(w * h); }
      ctx.drawImage(video, 0, 0, w, h);
      const d = ctx.getImageData(0, 0, w, h).data;
      for (let i = 0, j = 0; j < w * h; i += 4, j++) gri[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      const r = kkOku(gri, w, h);
      if (cizim) kkCiz(cizim, video, r, w, h);
      cb(r);
    }
    setTimeout(dongu, 60);
  };
  dongu();
  return () => { calis = false; akis.getTracks().forEach(t => t.stop()); };
}
function kkCiz(cv, video, r, w, h) {
  const b = video.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = b.width * dpr; cv.height = b.height * dpr;
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
  // object-fit: cover dönüşümü
  const s = Math.max(cv.width / w, cv.height / h), ox = (cv.width - w * s) / 2, oy = (cv.height - h * s) / 2;
  c.lineWidth = 4 * dpr; c.font = `700 ${22 * dpr}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const k of r) {
    const p = k.koseler.map(([x, y]) => [x * s + ox, y * s + oy]);
    c.strokeStyle = '#D5B77A'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.stroke();
    const mx = p.reduce((a, q) => a + q[0], 0) / 4, my = p.reduce((a, q) => a + q[1], 0) / 4;
    c.fillStyle = 'rgba(23,63,53,.88)'; c.fillRect(mx - 34 * dpr, my - 17 * dpr, 68 * dpr, 34 * dpr);
    c.fillStyle = '#fff'; c.fillText(k.no + ' ' + k.harf, mx, my);
  }
}

/* ---------- QR kod (bayt kipi, M düzeyi, sürüm 1–10) ---------- */
function kkQR(metin) {
  const ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLK = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const ham = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const veriKS = v => Math.floor(ham(v) / 8) - ECC[v] * BLK[v];
  const veri = [...new TextEncoder().encode(metin)];
  let v = 1; while (v <= 10 && 4 + (v < 10 ? 8 : 16) + veri.length * 8 > veriKS(v) * 8) v++;
  if (v > 10) throw new Error('QR için metin uzun');
  const bit = []; const ekle = (x, n) => { for (let i = n - 1; i >= 0; i--) bit.push((x >>> i) & 1); };
  ekle(4, 4); ekle(veri.length, v < 10 ? 8 : 16); veri.forEach(b => ekle(b, 8));
  const kap = veriKS(v) * 8; ekle(0, Math.min(4, kap - bit.length)); ekle(0, (8 - bit.length % 8) % 8);
  for (let p = 0xEC; bit.length < kap; p ^= 0xEC ^ 0x11) ekle(p, 8);
  const kw = []; for (let i = 0; i < bit.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bit[i + j]; kw.push(b); }
  const carp = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  const bolen = d => { const r = new Array(d).fill(0); r[d - 1] = 1; let k = 1; for (let i = 0; i < d; i++) { for (let j = 0; j < d; j++) { r[j] = carp(r[j], k); if (j + 1 < d) r[j] ^= r[j + 1]; } k = carp(k, 2); } return r; };
  const kalan = (dt, dv) => { const r = new Array(dv.length).fill(0); for (const b of dt) { const f = b ^ r.shift(); r.push(0); dv.forEach((c, i) => r[i] ^= carp(c, f)); } return r; };
  const nb = BLK[v], el = ECC[v], hk = Math.floor(ham(v) / 8), nk = nb - hk % nb, kl = Math.floor(hk / nb), dv = bolen(el), bloklar = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = kw.slice(k, k + kl - el + (i < nk ? 0 : 1)); k += d.length; const e = kalan(d, dv); if (i < nk) d.push(0); bloklar.push(d.concat(e)); }
  const son = []; for (let i = 0; i < bloklar[0].length; i++) bloklar.forEach((b, j) => { if (i !== kl - el || j >= nk) son.push(b[i]); });
  const n = v * 4 + 17, M = [...Array(n)].map(() => new Array(n).fill(false)), F = [...Array(n)].map(() => new Array(n).fill(false));
  const kur = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
  for (let i = 0; i < n; i++) { kur(6, i, i % 2 === 0); kur(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) kur(x, y, d !== 2 && d !== 4); }
  if (v > 1) {
    const na = Math.floor(v / 7) + 2, adim = Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2, pos = [6];
    for (let p = n - 7; pos.length < na; p -= adim) pos.splice(1, 0, p);
    for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) kur(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  const bicim = m => {
    const d = (0 << 3) | m; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, g = i => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) kur(8, i, g(i)); kur(8, 7, g(6)); kur(8, 8, g(7)); kur(7, 8, g(8));
    for (let i = 9; i < 15; i++) kur(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) kur(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) kur(8, n - 15 + i, g(i));
    kur(8, n - 8, true);
  };
  bicim(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const d = ((b >>> i) & 1) === 1, a = n - 11 + i % 3, c = Math.floor(i / 3); kur(a, c, d); kur(c, a, d); } }
  let i = 0;
  for (let sag = n - 1; sag >= 1; sag -= 2) { if (sag === 6) sag = 5;
    for (let dk = 0; dk < n; dk++) for (let j = 0; j < 2; j++) { const x = sag - j, yukari = ((sag + 1) & 2) === 0, y = yukari ? n - 1 - dk : dk;
      if (!F[y][x] && i < son.length * 8) { M[y][x] = ((son[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
  const maske = (m, x, y) => [(x + y) % 2, y % 2, x % 3, (x + y) % 3, (Math.floor(x / 3) + Math.floor(y / 2)) % 2, x * y % 2 + x * y % 3, (x * y % 2 + x * y % 3) % 2, ((x + y) % 2 + x * y % 3) % 2][m] === 0;
  const uygula = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && maske(m, x, y)) M[y][x] = !M[y][x]; };
  const ceza = () => { let p = 0, koyu = 0;
    for (let a = 0; a < n; a++) { let rx = 1, ry = 1;
      for (let b = 1; b < n; b++) {
        if (M[a][b] === M[a][b - 1]) { rx++; if (rx === 5) p += 3; else if (rx > 5) p++; } else rx = 1;
        if (M[b][a] === M[b - 1][a]) { ry++; if (ry === 5) p += 3; else if (ry > 5) p++; } else ry = 1; } }
    for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
    M.forEach(r => r.forEach(c => { if (c) koyu++; })); p += Math.floor(Math.abs(koyu * 20 - n * n * 10) / (n * n)) * 10; return p; };
  let en = 0, ec = Infinity;
  for (let m = 0; m < 8; m++) { uygula(m); bicim(m); const c = ceza(); if (c < ec) { ec = c; en = m; } uygula(m); }
  uygula(en); bicim(en);
  return M;
}
function kkQRCiz(cv, metin, boy = 260) {
  const M = kkQR(metin), n = M.length, k = Math.floor(boy / (n + 8)), s = k * (n + 8);
  cv.width = s; cv.height = s; const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, s, s); c.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (M[y][x]) c.fillRect((x + 4) * k, (y + 4) * k, k, k);
}

/* ---------- Üniteler ---------- */
const KK_DERS = { dkab: 'Din Kültürü ve Ahlak Bilgisi', ph: 'Peygamberimizin Hayatı', kk: 'Kur’an-ı Kerim', tdb: 'Temel Dinî Bilgiler' };
const KK_UNITE = [["dkab/4/1","Günlük Hayattaki Dinî İfadeler"],["dkab/4/2","İslam’ı Tanıyalım"],["dkab/4/3","Güzel Ahlak"],["dkab/4/4","Hz. Muhammed’i Tanıyalım"],["dkab/4/5","Din ve Temizlik"],["dkab/5/1","Allah İnancı"],["dkab/5/2","Namaz"],["dkab/5/3","Kur’an-ı Kerim"],["dkab/5/4","Peygamber Kıssaları"],["dkab/5/5","Mimarimizde Dinî Motifler"],["dkab/6/1","Peygamber ve İlahi Kitap İnancı"],["dkab/6/2","Ramazan ve Oruç"],["dkab/6/3","Ahlaki Davranışlar"],["dkab/6/4","Peygamberliğinden Önce Hz. Muhammed"],["dkab/6/5","Kültürümüzdeki Dinî Motifler"],["dkab/7/1","Melek ve Ahiret İnancı"],["dkab/7/2","Hac, Umre ve Kurban"],["dkab/7/3","İslam Düşüncesinde Yorumlar"],["dkab/7/4","Peygamber Olarak Hz. Muhammed"],["dkab/7/5","Yaşayan Dünya Dinleri"],["dkab/8/1","Kader İnancı"],["dkab/8/2","Zekât ve Sadaka"],["dkab/8/3","Din ve Hayat"],["dkab/8/4","Hz. Muhammed’in Örnekliği"],["dkab/8/5","Kur’an-ı Kerim ve Özellikleri"],["kk/5/1","Kur’an-ı Kerim’i Tanıyorum"],["kk/5/2","Kur’an-ı Kerim’i Okumaya Giriş"],["kk/5/3","Kur’an-ı Kerim’i Öğreniyorum"],["kk/5/4","Kur’an-ı Kerim’i Okuyorum"],["kk/6/1","Kur’an-ı Kerim’i Tanıyorum"],["kk/6/2","Kur’an-ı Kerim’i Okumaya Giriş"],["kk/6/3","Kur’an-ı Kerim’i Öğreniyorum"],["kk/6/4","Kur’an-ı Kerim’i Okuyorum"],["kk/7/1","Kur’an-ı Kerim’i Tanıyorum"],["kk/7/2","Kur’an-ı Kerim’i Okumaya Giriş"],["kk/7/3","Kur’an-ı Kerim’i Öğreniyorum"],["kk/7/4","Kur’an-ı Kerim’i Okuyorum"],["kk/8/1","Kur’an-ı Kerim’i Tanıyalım"],["kk/8/2","Kur’an-ı Kerim’i Güzel Okuma"],["ph/5/1","Çocukluk Yıllarında Peygamberimiz"],["ph/5/2","Peygamberimizin Çevresindeki Çocuklar"],["ph/5/3","Rehberim Peygamberim"],["ph/5/4","Aile Hayatında Peygamberimiz"],["ph/6/1","Gençlik Yıllarında Peygamberimiz"],["ph/6/2","Peygamberimizin Çevresindeki Gençler"],["ph/6/3","Rehberim Peygamberim"],["ph/6/4","Toplumsal Hayatta Peygamberimiz"],["ph/7/1","Hicret’ten Önce Peygamberimiz"],["ph/7/2","Peygamberimizin Mekkeli Arkadaşları"],["ph/7/3","Rehberim Peygamberim"],["ph/7/4","İlim Hayatında Peygamberimiz"],["ph/8/1","Peygamberimizin Medine Yılları"],["ph/8/2","Peygamberimizin Dindeki Konumu"],["ph/8/3","Peygamberimiz ve Sosyal Hayat"],["ph/8/4","En Güzel Örnek Peygamberimiz"],["ph/8/5","İslam Daveti ve Sahabe"],["tdb/1/1","Dinimiz İslam"],["tdb/1/2","Hayatımız İbadet"],["tdb/1/3","İslam Ölçülü Olmamızı İster"],["tdb/1/4","İslam’la Değerlenen Hayatımız"],["tdb/2/1","İslam ve Ahlak"],["tdb/2/2","İslam ve Temizlik"],["tdb/2/3","İslam’ın Direği Namaz"],["tdb/2/4","İslam ve Günlük Hayat"]];
