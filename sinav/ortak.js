/* Dijital DKAB – Çevrim İçi Sınav: ortak modül (bağlantı, deneme modu, soru ayrıştırma, yardımcılar) */
'use strict';
const SN = {};
SN.esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
SN.HARF = ['A', 'B', 'C', 'D', 'E'];
SN.SURUM = '4';
SN.KOK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'https://dijitaldkab.github.io/' : '../';
/* Sitedeki soru bankasından soruları getir → [{m,s,d}] */
SN.bankaGetir = async yol => {
  const r = await fetch(SN.KOK + yol + '/soru-bankasi.json'); if (!r.ok) throw new Error('Soru bankası yüklenemedi.');
  return (await r.json()).filter(q => q.question && Array.isArray(q.options) && q.options.length >= 2 && q.answer >= 0)
    .map(q => ({ m: q.question, s: q.options, d: q.answer, z: q.level || '', k: q.outcome || '' }));
};
SN.sure = sn => { sn = Math.max(0, Math.round(sn)); const d = Math.floor(sn / 60), s = sn % 60; return d + ':' + String(s).padStart(2, '0'); };

/* ---- Sunucu adresi: tam Apps Script adresi ya da kısaltması (dağıtım kimliği) ---- */
SN.kimlik = url => { const m = String(url || '').match(/\/macros\/s\/([A-Za-z0-9_-]+)\/exec/); return m ? m[1] : (/^[A-Za-z0-9_-]{20,}$/.test(url) ? url : ''); };
SN.adres = kimlik => kimlik === 'yerel' ? 'yerel' : 'https://script.google.com/macros/s/' + kimlik + '/exec';

/* ---- Çağrı: Apps Script'e düz metin POST (ön kontrol gerektirmez) ya da deneme modunda tarayıcı içi sunucu ---- */
SN.cagir = async (kimlik, islem, veri = {}) => {
  const govde = JSON.stringify(Object.assign({ islem }, veri));
  let j;
  if (kimlik === 'yerel') {
    SN.yerelHazirla();
    if (typeof doPost !== 'function') await new Promise((ok, red) => { const s = document.createElement('script'); s.src = 'sunucu.js?v=' + SN.SURUM; s.onload = ok; s.onerror = () => red(new Error('Deneme modu yüklenemedi.')); document.head.appendChild(s); });
    j = JSON.parse(doPost({ postData: { contents: govde } }).getContent());
  }
  else {
    const ogrenci = ['sinavAl','basla','gonder'].includes(islem);
    for (let i = 0; ; i++) {
      let r, metin;
      try {
        r = await fetch(SN.adres(kimlik), { method: 'POST', body: govde, redirect: 'follow' });
        metin = await r.text();
      } catch (e) { throw new Error('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.'); }
      try { j = JSON.parse(metin); }
      catch (e) {
        if (r.status === 429 || /Kilitleme zaman aşımı|Lock timeout|too many scripts running simultaneously/i.test(metin))
          j = { ok: false, yogun: true, hata: 'Sunucu meşgul. Lütfen tekrar deneyin.' };
        else throw new Error('Sunucudan geçerli yanıt alınamadı. Lütfen tekrar deneyin.');
      }
      // Sadece işlem başlamadan reddedilen istekleri farklı aralıklarla tekrarla.
      if (!ogrenci || !j.yogun || i >= 3) break;
      await new Promise(ok => setTimeout(ok, (1000 + Math.random() * 3000) * (i + 1)));
    }
  }
  if (!j.ok) throw new Error(j.hata || 'Bilinmeyen hata');
  return j;
};

/* ---- Deneme modu: sunucu.js bu tarayıcıda, localStorage üzerinde sahte E-Tablo ile çalışır ---- */
SN.yerelHazirla = () => {
  if (SN._yerel) return; SN._yerel = true;
  const DEPO = 'sn-yerel-db';
  const oku = () => { try { return JSON.parse(localStorage.getItem(DEPO)) || { sayfalar: {}, ozellik: {} }; } catch (e) { return { sayfalar: {}, ozellik: {} }; } };
  const yaz = db => localStorage.setItem(DEPO, JSON.stringify(db));
  const tarih = v => (v instanceof Date ? { __t: v.getTime() } : v);
  const geri = v => (v && typeof v === 'object' && '__t' in v ? new Date(v.__t) : v);
  const sayfaNesne = ad => ({
    appendRow(r) { const db = oku(); db.sayfalar[ad].push(r.map(tarih)); yaz(db); },
    setFrozenRows() {},
    getDataRange() { return { getValues: () => oku().sayfalar[ad].map(r => r.map(geri)) }; },
    getRange(sat, sut, ns = 1, nc = 1) {
      return {
        setValues(v) { const db = oku(); for (let i = 0; i < ns; i++) for (let j = 0; j < nc; j++) db.sayfalar[ad][sat - 1 + i][sut - 1 + j] = tarih(v[i][j]); yaz(db); },
        setValue(x) { const db = oku(); db.sayfalar[ad][sat - 1][sut - 1] = tarih(x); yaz(db); }
      };
    },
    deleteRow(sat) { const db = oku(); db.sayfalar[ad].splice(sat - 1, 1); yaz(db); }
  });
  window.SpreadsheetApp = { getActiveSpreadsheet: () => ({
    getSheetByName: ad => (oku().sayfalar[ad] ? sayfaNesne(ad) : null),
    insertSheet: ad => { const db = oku(); db.sayfalar[ad] = []; yaz(db); return sayfaNesne(ad); } }) };
  window.PropertiesService = { getScriptProperties: () => ({ getProperty: k => oku().ozellik[k] || null, setProperty: (k, v) => { const db = oku(); db.ozellik[k] = v; yaz(db); } }) };
  window.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) };
  window.Utilities = { getUuid: () => crypto.randomUUID() };
  window.ContentService = { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType() { return this; }, getContent: () => s }) };
};

/* ---- Karıştırma (tohumlu, öğrenci yenilese de aynı sıra) ---- */
SN.tohumlu = tohum => { let h = 2166136261; for (const c of String(tohum)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e9) / 1e9; }; };
SN.karistir = (dizi, rnd) => { const a = dizi.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---- Toplu soru ayrıştırma ----
   1) Blok biçimi:  “1. Soru metni / A) … / B) … / C) … / D) … / Cevap: B”
   2) Satır biçimi (Excel'den yapıştırma ya da CSV): Soru ; A ; B ; C ; D ; Doğru(A–E veya 1–5)  (ayraç: sekme, ; veya |)
   3) JSON: sitedeki soru-bankasi.json biçimi ya da [{m,s,d}] */
SN.ayristir = metin => {
  metin = String(metin || '').replace(/\r/g, '').trim(); if (!metin) return { sorular: [], hatalar: [] };
  const hatalar = [], sorular = [];
  const harfIndeks = h => { h = String(h).trim().toUpperCase().replace(/[).:\s]/g, ''); if (/^[A-E]$/.test(h)) return 'ABCDE'.indexOf(h); if (/^[1-5]$/.test(h)) return +h - 1; return -1; };
  if (/^[\[{]/.test(metin)) {
    try { let j = JSON.parse(metin); if (!Array.isArray(j)) j = j.sorular || [];
      j.forEach((q, i) => { const m = q.m || q.question || q.soru, s = q.s || q.options || q.siklar, d = q.d ?? q.answer ?? q.dogru;
        if (m && Array.isArray(s) && s.length >= 2 && d >= 0 && d < s.length) sorular.push({ m: String(m), s: s.map(String), d: +d }); else hatalar.push((i + 1) + '. kayıt eksik'); });
      return { sorular, hatalar };
    } catch (e) { hatalar.push('JSON okunamadı: ' + e.message); return { sorular, hatalar }; }
  }
  const satirlar = metin.split('\n');
  const ayracli = satirlar.filter(s => s.trim()).every(s => (s.split(/\t|;|\|/).length >= 4));
  if (ayracli) {
    satirlar.filter(s => s.trim()).forEach((s, i) => {
      const p = s.split(/\t|;|\|/).map(x => x.trim()); const d = harfIndeks(p[p.length - 1]);
      if (i === 0 && d < 0 && /soru/i.test(p[0])) return;   // başlık satırı
      const siklar = p.slice(1, -1).filter(Boolean);
      if (!p[0] || siklar.length < 2 || d < 0 || d >= siklar.length) { hatalar.push((i + 1) + '. satır: soru, en az 2 şık ve doğru cevap (A–E) gerekli'); return; }
      sorular.push({ m: p[0], s: siklar, d });
    });
    return { sorular, hatalar };
  }
  // blok biçimi
  const bloklar = metin.split(/\n\s*\n|(?=\n\s*\d+\s*[.)-]\s)/).map(b => b.trim()).filter(Boolean);
  bloklar.forEach((b, bi) => {
    const sat = b.split('\n').map(x => x.trim()).filter(Boolean); let m = [], s = [], d = -1;
    sat.forEach(x => {
      const sk = x.match(/^([A-Ea-e])\s*[).:-]\s*(.*)$/), cv = x.match(/^(cevap|doğru cevap|doğru|dogru|yanıt|cvp)\s*[:=]\s*(.+)$/i);
      if (cv) d = harfIndeks(cv[2]);
      else if (sk && (s.length || m.length)) { let t = sk[2]; if (/\*\s*$/.test(t) || /^\*/.test(t)) { d = s.length; t = t.replace(/^\*|\*\s*$/g, '').trim(); } s.push(t); }
      else if (!s.length) m.push(x.replace(/^\d+\s*[.)-]\s*/, ''));
    });
    if (!m.length || s.length < 2 || d < 0 || d >= s.length) { hatalar.push((bi + 1) + '. soru: ' + (m.join(' ').slice(0, 40) || '(boş)') + ' – şıklar veya “Cevap: X” satırı eksik'); return; }
    sorular.push({ m: m.join(' '), s, d });
  });
  return { sorular, hatalar };
};
