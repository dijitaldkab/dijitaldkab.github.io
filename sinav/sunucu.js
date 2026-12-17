/* Dijital DKAB – Çevrim İçi Sınav sunucusu (Google Apps Script)
   Dijital Din Öğretimi Atölyesi – Tevfik Cengiz · https://dijitaldkab.github.io/sinav/
   KURULUM: script.google.com > Yeni proje > bu kodun tamamını yapıştırın > Kaydet >
   Dağıt > Yeni dağıtım > Tür: Web uygulaması > Yürüten: Ben > Erişim: Herkes > Dağıt > çıkan adresi
   öğretmen sayfasındaki “Kurulum” bölümüne yapıştırın. (Bir E-Tablo içinden Uzantılar > Apps Script ile de kurulabilir.)
   Sonuçlar Google Drive'ınızda kendiliğinden oluşan “DKAB Sınav Sonuçları” E-Tablosu'nun “Sinavlar”, “Oturumlar”,
   “Sonuclar” sayfalarında durur; veriler yalnız sizin Google hesabınızdadır. Cevap anahtarı öğrenciye gönderilmez,
   puanlama burada yapılır. */
const SURUM = '1.3';

/* E-Tablo: betik bir E-Tablo'ya bağlıysa o, değilse ilk kullanımda oluşturulan “DKAB Sınav Sonuçları” */
let _tablo = null;
function tablo() {
  if (_tablo) return _tablo;
  const aktif = SpreadsheetApp.getActiveSpreadsheet && SpreadsheetApp.getActiveSpreadsheet();
  if (aktif) return (_tablo = aktif);
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('TABLO');
  if (id) return (_tablo = SpreadsheetApp.openById(id));
  _tablo = SpreadsheetApp.create('DKAB Sınav Sonuçları'); p.setProperty('TABLO', _tablo.getId());
  return _tablo;
}

function doGet() { return cikti({ ok: true, surum: SURUM, mesaj: 'Dijital DKAB sınav sunucusu çalışıyor.' }); }
function doPost(e) {
  try {
    const g = JSON.parse(e.postData.contents), f = ISLEM[g.islem];
    if (!Object.prototype.hasOwnProperty.call(ISLEM, g.islem)) throw new Error('Bilinmeyen işlem.');
    const yanit = () => cikti(Object.assign({ ok: true }, f(g)));
    // Dosyayı açarken diğer öğrencileri bekletme. Satırları ancak kilitten sonra oku.
    if (['sinavAl', 'basla', 'gonder'].includes(g.islem)) {
      if (!PropertiesService.getScriptProperties().getProperty('ANAHTAR')) throw new Error('Kurulum tamamlanmamış.');
      tablo();
      if (g.islem === 'sinavAl' && _tablo.getSheetByName('Sinavlar')) return yanit();
    }
    const kilit = LockService.getScriptLock();
    if (!kilit.tryLock(20000)) return cikti({ ok: false, yogun: true, hata: 'Sunucu meşgul. Lütfen tekrar deneyin.' });
    try { return yanit(); }
    finally {
      try { if (SpreadsheetApp.flush) SpreadsheetApp.flush(); }
      finally { kilit.releaseLock(); }
    }
  } catch (err) { return cikti({ ok: false, hata: String(err && err.message || err) }); }
}
function cikti(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

const BASLIK = {
  Sinavlar: ['id', 'baslik', 'olusturma', 'acik', 'json'],
  Oturumlar: ['oturum', 'sinavId', 'ad', 'sinif', 'no', 'baslama'],
  Sonuclar: ['sinavId', 'oturum', 'ad', 'sinif', 'no', 'baslama', 'bitis', 'sureSn', 'dogru', 'yanlis', 'bos', 'net', 'not', 'puan', 'sekme', 'gec', 'ogrNot', 'cevaplar', 'sureler']
};
function sayfa(ad) {
  const ss = tablo(); let s = ss.getSheetByName(ad);
  if (!s) {
    const ilk = ss.getSheets ? ss.getSheets() : [], bos = ilk.length === 1 && ilk[0].getLastRow() === 0 && !BASLIK[ilk[0].getName()] ? ilk[0] : null;
    if (bos) { s = bos; s.setName(ad); } else s = ss.insertSheet(ad);
    s.appendRow(BASLIK[ad]); s.setFrozenRows(1);
  }
  return s;
}
function satirlar(ad) { const v = sayfa(ad).getDataRange().getValues(); return v.slice(1); }
function ogretmen(g) {
  const a = PropertiesService.getScriptProperties().getProperty('ANAHTAR');
  if (!a) throw new Error('Kurulum tamamlanmamış.');
  if (!g.anahtar || String(g.anahtar) !== a) throw new Error('Öğretmen şifresi hatalı.');
}
function sinavBul(id) {
  const v = satirlar('Sinavlar');
  for (let i = 0; i < v.length; i++) if (String(v[i][0]) === String(id)) return { satir: i + 2, acik: v[i][3] === true || v[i][3] === 'TRUE', sinav: JSON.parse(v[i][4]) };
  return null;
}
function temiz(t, n) { return String(t == null ? '' : t).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n); }
function anahtarAd(ad, sinif) { return (temiz(ad, 80) + '|' + temiz(sinif, 20)).toLocaleLowerCase('tr').replace(/\s+/g, ' '); }

/* Puanlama – öğretmen sayfasındaki deneme moduyla aynı kural.
   Not: doğru/soru × 100 (yanlış götürme açıksa net/soru × 100). Puan: her doğru 100 + hız bonusu (0–50). */
function puanla(sinav, cevaplar, sureler) {
  const n = sinav.sorular.length, hedef = Math.max(5000, sinav.sure * 60000 / n);
  let dogru = 0, yanlis = 0, bos = 0, puan = 0;
  for (let i = 0; i < n; i++) {
    const c = cevaplar[i];
    if (c === null || c === undefined || c === '') bos++;
    else if (Number(c) === sinav.sorular[i].d) { dogru++; const t = Math.max(0, Number(sureler[i]) || hedef); puan += 100 + Math.round(50 * Math.max(0, 1 - t / hedef)); }
    else yanlis++;
  }
  const net = sinav.yanlisGoturur ? Math.max(0, dogru - yanlis / 4) : dogru;
  return { dogru, yanlis, bos, net: Math.round(net * 100) / 100, not: Math.round(net / n * 100), puan };
}

const ISLEM = {
  kurulum(g) {
    const p = PropertiesService.getScriptProperties(), a = p.getProperty('ANAHTAR');
    if (!a) { if (!g.anahtar || String(g.anahtar).length < 6) throw new Error('Şifre en az 6 karakter olmalı.'); p.setProperty('ANAHTAR', String(g.anahtar)); ['Sinavlar', 'Oturumlar', 'Sonuclar'].forEach(sayfa); return { surum: SURUM, yeni: true, tablo: tablo().getUrl ? tablo().getUrl() : '' }; }
    ogretmen(g); return { surum: SURUM, yeni: false, tablo: tablo().getUrl ? tablo().getUrl() : '' };
  },
  sinavKaydet(g) {
    ogretmen(g); const s = g.sinav || {};
    if (!s.sorular || !s.sorular.length) throw new Error('Sınavda soru yok.');
    s.sorular = s.sorular.slice(0, 200).map(q => ({ m: temiz(q.m, 2000), s: (q.s || []).slice(0, 5).map(x => temiz(x, 500)), d: Number(q.d) }));
    s.sorular.forEach((q, i) => { if (q.s.length < 2 || !(q.d >= 0 && q.d < q.s.length)) throw new Error((i + 1) + '. sorunun şıkları veya doğru cevabı eksik.'); });
    s.baslik = temiz(s.baslik, 120) || 'Sınav'; s.aciklama = temiz(s.aciklama, 1000);
    ['baslangic', 'bitis'].forEach(k => { s[k] = s[k] && !isNaN(Date.parse(s[k])) ? new Date(s[k]).toISOString() : ''; });
    s.sonucGoster = ['yok', 'puan', 'detay'].indexOf(s.sonucGoster) >= 0 ? s.sonucGoster : 'puan'; s.sure = Math.min(300, Math.max(1, Number(s.sure) || 20));
    const json = JSON.stringify(s); if (json.length > 49000) throw new Error('Sınav çok uzun; soru sayısını azaltın.');
    const sh = sayfa('Sinavlar'), var_ = s.id ? sinavBul(s.id) : null;
    if (var_) { s.id = String(s.id); sh.getRange(var_.satir, 1, 1, 5).setValues([[s.id, s.baslik, new Date(), var_.acik, JSON.stringify(s)]]); }
    else { s.id = Utilities.getUuid().replace(/-/g, '').slice(0, 10); sh.appendRow([s.id, s.baslik, new Date(), true, JSON.stringify(s)]); }
    return { id: s.id };
  },
  sinavlar(g) {
    ogretmen(g); const say = {};
    satirlar('Sonuclar').forEach(r => { say[r[0]] = (say[r[0]] || 0) + 1; });
    return { liste: satirlar('Sinavlar').map(r => { const s = JSON.parse(r[4]);
      return { id: String(r[0]), baslik: r[1], olusturma: r[2], acik: r[3] === true || r[3] === 'TRUE', soru: s.sorular.length, sure: s.sure, baslangic: s.baslangic || '', bitis: s.bitis || '', katilim: say[r[0]] || 0 }; }).reverse() };
  },
  sinavGetirTam(g) { ogretmen(g); const b = sinavBul(g.id); if (!b) throw new Error('Sınav bulunamadı.'); return { sinav: b.sinav, acik: b.acik }; },
  sinavDurum(g) { ogretmen(g); const b = sinavBul(g.id); if (!b) throw new Error('Sınav bulunamadı.'); sayfa('Sinavlar').getRange(b.satir, 4).setValue(!!g.acik); return {}; },
  sinavSil(g) { ogretmen(g); const b = sinavBul(g.id); if (!b) throw new Error('Sınav bulunamadı.'); sayfa('Sinavlar').deleteRow(b.satir); return {}; },
  sinavAl(g) {
    const b = sinavBul(g.id); if (!b) throw new Error('Sınav bulunamadı. Bağlantıyı kontrol edin.');
    const s = b.sinav, simdi = Date.now();
    if (!b.acik) throw new Error('Bu sınav şu an kapalı. Öğretmeniniz sınavı açtığında tekrar deneyin.');
    if (s.bitis && simdi > Date.parse(s.bitis)) throw new Error('Bu sınavın bitiş zamanı geçti.');
    if (s.baslangic && simdi < Date.parse(s.baslangic)) return { bekle: true, baslik: s.baslik, baslangic: s.baslangic, simdi };
    return { sinav: { id: s.id, baslik: s.baslik, aciklama: s.aciklama || '', sure: s.sure, karistirSoru: !!s.karistirSoru, karistirSik: !!s.karistirSik,
      sonucGoster: s.sonucGoster || 'puan', yanlisGoturur: !!s.yanlisGoturur, bitis: s.bitis || '', sorular: s.sorular.map(q => ({ m: q.m, s: q.s })) }, simdi };
  },
  basla(g) {
    const b = sinavBul(g.id); if (!b || !b.acik) throw new Error('Sınav açık değil.');
    const zs = Date.now(); if (b.sinav.baslangic && zs < Date.parse(b.sinav.baslangic)) throw new Error('Sınav henüz başlamadı.');
    if (b.sinav.bitis && zs > Date.parse(b.sinav.bitis)) throw new Error('Bu sınavın bitiş zamanı geçti.');
    const ad = temiz(g.ad, 80), sinif = temiz(g.sinif, 20); if (ad.length < 3) throw new Error('Adınızı ve soyadınızı yazın.'); if (!sinif) throw new Error('Sınıfınızı yazın.');
    if (b.sinav.tekHak !== false) { const k = anahtarAd(ad, sinif);
      if (satirlar('Sonuclar').some(r => String(r[0]) === String(g.id) && anahtarAd(r[2], r[3]) === k)) throw new Error('Bu ad ve sınıfla sınav zaten gönderilmiş. Sorun varsa öğretmeninize başvurun.'); }
    const oturum = Utilities.getUuid(), baslama = new Date();
    sayfa('Oturumlar').appendRow([oturum, String(g.id), ad, sinif, temiz(g.no, 10), baslama]);
    return { oturum, baslama: baslama.getTime() };
  },
  gonder(g) {
    const b = sinavBul(g.id); if (!b) throw new Error('Sınav bulunamadı.');
    const sonuclar = satirlar('Sonuclar').filter(r => String(r[0]) === String(g.id));
    const once = sonuclar.find(r => String(r[1]) === String(g.oturum));
    const ot = satirlar('Oturumlar').find(r => String(r[0]) === String(g.oturum) && String(r[1]) === String(g.id));
    if (!ot) throw new Error('Oturum bulunamadı; sınava yeniden giriş yapın.');
    const s = b.sinav, n = s.sorular.length;
    const gos = s.sonucGoster || 'puan', r = { gonderildi: true, goster: gos };
    // Yanıt kaybolduğunda ilk kaydın puanını ve cevaplarını döndür.
    if (once) {
      if (gos !== 'yok') Object.assign(r, {
        dogru: once[8], yanlis: once[9], bos: once[10], net: once[11],
        not: once[12], puan: once[13], sureSn: once[7], soru: once[8] + once[9] + once[10]
      });
      if (gos === 'detay') {
        r.dogrular = s.sorular.map(q => q.d);
        r.cevaplar = JSON.parse(once[17]);
      }
      return r;
    }
    // İkinci sekme de sınava başladıysa tek hak kuralını kayıt öncesinde tekrar denetle.
    if (s.tekHak !== false && sonuclar.some(k => anahtarAd(k[2], k[3]) === anahtarAd(ot[2], ot[3]))) {
      throw new Error('Bu ad ve sınıfla sınav zaten gönderilmiş. Sorun varsa öğretmeninize başvurun.');
    }
    const cev = Array.from({ length: n }, (_, i) => { const c = (g.cevaplar || [])[i]; return c === null || c === undefined ? null : Number(c); });
    const sur = Array.from({ length: n }, (_, i) => Math.max(0, Math.round(Number((g.sureler || [])[i]) || 0)));
    const p = puanla(s, cev, sur), bitis = new Date(), basl = new Date(ot[5]), sureSn = Math.round((bitis - basl) / 1000);
    const gec = bitis.getTime() > sonZaman(s, basl.getTime()) + 90000;
    sayfa('Sonuclar').appendRow([String(g.id), String(g.oturum), ot[2], ot[3], ot[4], basl, bitis, sureSn, p.dogru, p.yanlis, p.bos, p.net, p.not, p.puan,
      Math.max(0, Number(g.sekme) || 0), gec, temiz(g.ogrNot, 500), JSON.stringify(cev), JSON.stringify(sur)]);
    if (gos !== 'yok') Object.assign(r, p, { soru: n, sureSn });
    if (gos === 'detay') { r.dogrular = s.sorular.map(q => q.d); r.cevaplar = cev; }
    return r;
  },
  sonuclar(g) {
    ogretmen(g); const b = sinavBul(g.id); if (!b) throw new Error('Sınav bulunamadı.');
    const H = BASLIK.Sonuclar;
    const liste = satirlar('Sonuclar').filter(r => String(r[0]) === String(g.id)).map(r => { const o = {}; H.forEach((h, i) => o[h] = r[i]);
      o.cevaplar = JSON.parse(o.cevaplar || '[]'); o.sureler = JSON.parse(o.sureler || '[]');
      o.baslama = new Date(o.baslama).getTime(); o.bitis = new Date(o.bitis).getTime(); o.gec = o.gec === true || o.gec === 'TRUE'; return o; });
    const bitenler = new Set(liste.map(o => o.oturum));
    const tamamlayanlar = new Set(liste.map(o => anahtarAd(o.ad, o.sinif)));
    const simdi = Date.now();
    const devam = satirlar('Oturumlar').filter(r => {
      if (String(r[1]) !== String(g.id) || bitenler.has(String(r[0]))) return false;
      if (b.sinav.tekHak !== false && tamamlayanlar.has(anahtarAd(r[2], r[3]))) return false;
      return simdi < sonZaman(b.sinav, new Date(r[5]).getTime());
    }).map(r => ({ ad: r[2], sinif: r[3], no: r[4], baslama: new Date(r[5]).getTime() }));
    return { sinav: b.sinav, acik: b.acik, sonuclar: liste, devam };
  }
};

function sonZaman(sinav, baslama) {
  const sureSonu = baslama + sinav.sure * 60000;
  return sinav.bitis ? Math.min(sureSonu, Date.parse(sinav.bitis)) : sureSonu;
}
