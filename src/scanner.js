/* scanner.js: ماسح الفواتير من عندنا. No AI model, no Claude, no server.
   1) ocr(): an OCR engine (Tesseract.js, loaded once from a CDN) reads the characters from the photo on the phone itself; the photo never leaves it.
   2) parse(): our own rules turn that text into merchant / date / time / items / VAT / total. Same output shape cleanReceipt() in app.js already expects.
   Honest limits: OCR misreads blurry or crumpled receipts, and Arabic digits/columns on thermal paper; the review sheet is there for that. */
(function (g) {
  'use strict';
  const BIDI = /[‎‏‪-‮⁦-⁩؜]/g;
  const toAscii = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, ',').replace(/٪/g, '%');
  /* fold Arabic spelling variants so one keyword matches all the ways a receipt prints it */
  const fold = s => String(s).toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const r2 = n => Math.round(n * 100) / 100;
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const has = (re, s) => re.test(s);

  /* keywords, written already folded (ة→ه ى→ي أإآ→ا) */
  const K = {
    taxNo: /((vat|tax|tin|cr)[\s.:#-]*(no|num|number|id|reg|registration)\b|(الرقم|رقم|تسجيل)[\sا-ي]{0,14}(الضريبي|ضريبي|الضريبه|الضريبيه)|(سجل|س\.ت)\s*(تجاري)?)/,
    meta: /(www\.|http|@|\btel\b|\bphone\b|جوال|هاتف|\bfax\b|فاكس|branch|فرع|cashier|كاشير|الكاشير|طاوله|\btable\b|invoice\s*(no|num|#)|receipt\s*(no|num|#)|رقم\s*(الفاتوره|الايصال|الطلب|المرجع|العمليه)|\border\s*(no|#)|\bref\b|\bpos\b|terminal|\bterm\b|\bid\b|\bseq\b)/,
    pay: /(مدفوع|المدفوع|paid|tender|\bcash\b|نقد|كاش|\bchange\b|الباقي|المتبقي|باقي|اعاده|مستلم|received|\bmada\b|(?<![\u0600-\u06FF])مدي(?![\u0600-\u06FF])|\bvisa\b|master|ماستر|بطاقه|\bcard\b|credit|ائتمان|ايتمان|apple\s*pay|stc\s*pay|\bstc\b|تحويل)/,
    total: /(اجمال|مجموع|total|المبلغ|\bamount\b|المطلوب|الصافي|\bnet\b|\bdue\b|الحساب)/,
    totalStrong: /(شامل|incl|inclusive|grand|amount\s*due|total\s*due|المطلوب|الصافي|\bnet\b|المستحق)/,
    sub: /(قبل|فرعي|\bsub|بدون|excl|before|خاضع|taxable|غير\s*شامل|الخاضعه)/,
    vat: /(ضريب|\bvat\b|\btax\b|القيمه المضافه|المضافه|value added)/,
    disc: /(خصم|discount|\bdisc\b|تخفيض|coupon|كوبون)/,
    receiptish: /(فاتور|invoice|\bvat\b|ضريب|receipt|ايصال|\btotal\b|اجمال|\bcash\b|نقد|\bmada\b|مدي|مجموع|\bsar\b|ريال)/,
    junkName: /(شكرا|thank|welcome|اهلا|زيارتكم|visit|سياسه|policy|استرجاع|return|exchange|استبدال|www|follow|تابعنا|survey|\bscan\b|امسح|\bqr\b|barcode|باركود|مبسطه|simplified|tax\s*invoice|فاتوره)/
  };
  const LETTERS = /[A-Za-z؀-ۿ]/g;
  const letters = s => (s.match(LETTERS) || []).length;

  /* ---------- text -> clean lines ---------- */
  function lines(text) {
    return toAscii(String(text || '').replace(BIDI, '')).split(/\r?\n/)
      .map(l => l.replace(/[|_~=¦•·]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(l => l && /[A-Za-z0-9؀-ۿ]/.test(l));
  }

  /* ---------- date and time ---------- */
  function findDate(txt, today) {
    const T = today || iso(new Date()), ty = +T.slice(0, 4);
    const pats = [
      [/(?<!\d)(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/, m => [+m[1], +m[2], +m[3]]],
      [/(?<!\d)(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?!\d)/, m => [+m[3], +m[2], +m[1]]],
      [/(?<![\d.])(\d{1,2})[-/](\d{1,2})[-/](\d{2})(?!\d)/, m => [2000 + +m[3], +m[2], +m[1]]]
    ];
    for (const [re, f] of pats) {
      const m = re.exec(txt); if (!m) continue; let [y, mo, d] = f(m);
      if (y >= 1380 && y <= 1500) return { hijri: true };
      if (mo > 12 && d <= 12) [mo, d] = [d, mo];
      if (y < 2020 || y > ty + 1 || mo < 1 || mo > 12 || d < 1 || d > 31) continue;
      let dt = new Date(y, mo - 1, d); if (dt.getMonth() !== mo - 1) continue;
      let s = iso(dt);
      if (s > T && d <= 12 && mo <= 12) { const sw = new Date(y, d - 1, mo); if (sw.getMonth() === d - 1 && iso(sw) <= T) s = iso(sw); }
      return { date: s, raw: m[0] };
    }
    return null;
  }
  function findTime(ls) {
    for (const l of ls) {
      const m = /(?<!\d)(\d{1,2}):(\d{2})(?::\d{2})?(?!\d)/.exec(l); if (!m) continue;
      let h = +m[1], mi = +m[2]; if (h > 23 || mi > 59) continue;
      const pm = /(?<![A-Za-z؀-ۿ])(pm|م)(?![A-Za-z؀-ۿ])/i.test(l), am = /(?<![A-Za-z؀-ۿ])(am|ص)(?![A-Za-z؀-ۿ])/i.test(l);
      if (pm && h < 12) h += 12; if (am && h === 12) h = 0;
      return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
    }
    return '';
  }

  /* ---------- money ---------- */
  const DATEISH = /(?<!\d)\d{4}[-/.]\d{1,2}[-/.]\d{1,2}(?!\d)|(?<!\d)\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}(?!\d)|(?<!\d)\d{1,2}:\d{2}(?::\d{2})?(?!\d)/g;
  const money = line => {
    const s = line.replace(DATEISH, ' ').replace(/\d+(?:[.,]\d+)?\s*%/g, ' ').replace(/(\d),(\d{3})(?=[.,]\d{2}(?!\d))/g, '$1$2');
    const out = []; const re = /(-?)(?<![\d])(\d{1,7})[.,](\d{2})(?!\d)(-?)/g; let m;
    while ((m = re.exec(s))) out.push({ v: (m[1] || m[4] ? -1 : 1) * parseFloat(m[2] + '.' + m[3]), s: m[0], i: m.index });
    return out;
  };
  const stripMoney = line => line.replace(/(\d),(\d{3})(?=[.,]\d{2}(?!\d))/g, '$1$2').replace(/(-?)(?<![\d])\d{1,7}[.,]\d{2}(?!\d)-?/g, ' ').replace(/\s+/g, ' ').trim();
  const cleanName = n => n.replace(/\s*[x×*]\s*\d{1,3}(?!\d)/gi, ' ').replace(/(?<![\w])\d{1,3}\s*[x×*](?![\w])/gi, ' ').replace(/^[\s.:,\-–—*#/\\()]+|[\s.:,\-–—*#/\\()]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);

  /* ---------- merchant ---------- */
  function findMerchant(ls, known) {
    const head = ls.slice(0, 8), cand = [];
    for (const l of head) {
      const f = fold(l);
      if (money(l).length || findDate(l) || /(?<!\d)\d{1,2}:\d{2}/.test(l)) continue;
      if (K.junkName.test(f) || K.taxNo.test(f) || K.meta.test(f) || K.vat.test(f) || K.receiptish.test(f)) continue;
      const nl = letters(l), core = l.replace(/\s/g, '').length;
      if (nl < 3 || nl / core < 0.6) continue;
      cand.push(l.replace(/^[^A-Za-z؀-ۿ]+|[^A-Za-z؀-ۿ0-9)]+$/g, '').trim());
    }
    let pick = cand[0] || '';
    if (known) { const k = cand.find(c => !known(c).unsure); if (k) pick = k; }
    return { name: pick.slice(0, 60), hint: cand.slice(0, 3).join(' ') };
  }

  function payment(ls) {
    for (const l of ls) {
      const f = fold(l);
      if (/apple\s*pay/.test(f)) return 'Apple Pay';
      if (/\bmada\b|(?<![\u0600-\u06FF])مدي(?![\u0600-\u06FF])/.test(f)) return 'مدى';
      if (/\bvisa\b|master|ماستر|بطاقه|\bcard\b|credit|ائتمان|ايتمان/.test(f)) return 'بطاقة';
      if (/\bcash\b|نقد|كاش/.test(f) && money(l).length) return 'نقد';
    }
    return null;
  }

  /* ---------- the whole parse ---------- */
  function parse(text, o) {
    o = o || {}; const notes = [], ls = lines(text), whole = ls.join('\n');
    if (whole.replace(/\s/g, '').length < 12) return { is_receipt: false, reason: 'ما انقرأ أي نص من الصورة' };
    const items = []; let total = null, vat = null, sub = null, tCand = [];
    for (const l of ls) {
      const f = fold(l), ms = money(l), noDigitsLeft = stripMoney(l);
      if (K.taxNo.test(f)) continue;
      const hasTot = K.total.test(f), hasVat = K.vat.test(f);
      if (K.meta.test(f) && !hasTot) continue;
      if (K.pay.test(f) && !(hasTot && K.totalStrong.test(f))) continue;
      if (hasVat && hasTot) {
        if (K.totalStrong.test(f)) { if (ms.length) tCand.push({ v: Math.max(...ms.map(m => m.v)), p: 3 }); continue; }
        if (K.sub.test(f)) { if (ms.length && sub == null) sub = ms[ms.length - 1].v; continue; }
        if (ms.length && vat == null) vat = Math.abs(ms[ms.length - 1].v); continue;
      }
      if (hasTot && K.sub.test(f)) { if (ms.length && sub == null) sub = Math.max(...ms.map(m => m.v)); continue; }
      if (hasTot) {
        const v = ms.length ? Math.max(...ms.map(m => m.v)) : (() => { const q = /(?<![\d.])(\d{1,6})(?![\d.])/.exec(l.replace(DATEISH, ' ')); return q ? +q[1] : null; })();
        if (v != null && v > 0) tCand.push({ v, p: K.totalStrong.test(f) ? 3 : 2 });
        continue;
      }
      if (hasVat) { if (ms.length && vat == null) vat = Math.abs(ms[ms.length - 1].v); continue; }
      if (!ms.length) continue;
      if (K.junkName.test(f)) continue;
      let qty = 1; const qm = /(?:^|\s)[x×*]\s*(\d{1,3})(?!\d|[.,]\d)/i.exec(l) || /(?<![\w])(\d{1,3})\s*[x×*](?:\s|$)/i.exec(l); if (qm) qty = +qm[1] || 1;
      const name = cleanName(noDigitsLeft), isDisc = K.disc.test(f);
      if (letters(name) < 2) continue;
      let p = ms.length === 1 ? ms[0].v : Math.max(...ms.map(m => m.v));
      if (isDisc) p = -Math.abs(p);
      items.push({ name, qty, total: p });
    }
    if (tCand.length) { const top = Math.max(...tCand.map(c => c.p)); total = Math.max(...tCand.filter(c => c.p === top).map(c => c.v)); }
    else if (items.length >= 2) {
      let pre = 0, hit = -1;
      for (let i = 0; i < items.length; i++) { const p = items[i].total; if (i > 0 && pre > 0 && letters(items[i].name) <= 4 && p >= pre - 0.01 && p <= pre * 1.2 + 0.01) { hit = i; break; } pre += p; }
      if (hit > 0) {
        total = items[hit].total; items.length = hit; notes.push('ما انقرأت كلمة «الإجمالي» بوضوح. أخذته من مجموع البنود، تأكد منه.');
      }
    }
    if (total != null && items.length > 1) { /* rows after the point where the items already add up to the total are echoes of it (subtotal/total/cash lines the OCR garbled) */
      let pre = 0; for (let i = 0; i < items.length - 1; i++) { pre = r2(pre + items[i].total); if (i >= 0 && pre > 0 && (Math.abs(pre - total) < 0.01 || (vat != null && Math.abs(pre + vat - total) < 0.01))) { items.length = i + 1; break; } }
    }
    const dm = findDate(whole, o.today), tm = findTime(ls), sum = r2(items.reduce((a, i) => a + i.total, 0));
    if (total == null) {
      if (items.length) {
        const other = [];
        for (const l of ls) { const f = fold(l); if (K.pay.test(f) || K.taxNo.test(f) || K.meta.test(f)) continue; money(l).forEach(m => other.push(m.v)); }
        const want = other.find(v => Math.abs(v - sum) < 0.01 || (vat != null && Math.abs(v - (sum + vat)) < 0.01));
        if (want != null) total = want;
      } else {
        const all = []; for (const l of ls) { const f = fold(l); if (K.pay.test(f) || K.taxNo.test(f) || K.meta.test(f)) continue; money(l).forEach(m => all.push(m.v)); }
        if (all.length) { total = Math.max(...all); notes.push('ما لقيت كلمة «الإجمالي». أخذت أكبر مبلغ في الفاتورة، تأكد منه.'); }
      }
    }
    if (vat == null && total != null) {
      const base = sub != null ? sub : sum;
      if (base > 0 && total > base) { const d = r2(total - base), r = d / base; if (r > 0.12 && r < 0.18) vat = d; }
    }
    const nm = findMerchant(ls, o.classify), receiptish = has(K.receiptish, fold(whole)), anyMoney = ls.some(l => money(l).length);
    if (!anyMoney || (total == null && items.length < 2 && !receiptish)) return { is_receipt: false, reason: 'ما لقيت فيها مبالغ أو كلمات فاتورة' };
    if (dm && dm.hijri) notes.push('التاريخ المطبوع هجري. اكتب التاريخ الميلادي.');
    if (o.conf != null && o.conf < 55) notes.push('وضوح الصورة ضعيف، فالأرقام ممكن تكون غلط. راجعها بعناية أو صوّرها من جديد.');
    let bucket = null, sub2 = null;
    if (typeof o.classify === 'function') {
      let c = o.classify(nm.hint || nm.name || '');
      if (c.unsure && items.length) { const c2 = o.classify(items.map(i => i.name).join(' ')); if (!c2.unsure) c = c2; }
      if (!c.unsure) { bucket = c.bucket; sub2 = c.sub; }
    }
    return { is_receipt: true, merchant: nm.name || null, date: dm && dm.date || null, time: tm || null, currency: 'SAR', total, vat, payment: payment(ls), items, bucket, sub: sub2, notes: notes.join(' ') || null };
  }

  /* ---------- the OCR side (browser only) ---------- */
  const ENGINE = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  const err = (code, message) => Object.assign(new Error(message || code), { code });
  let _load = null;
  function loadEngine() {
    if (g.Tesseract) return Promise.resolve(g.Tesseract);
    if (_load) return _load;
    return (_load = new Promise((ok, no) => {
      const s = document.createElement('script'); let done = false;
      const fail = () => { if (done) return; done = true; _load = null; s.remove(); no(err('engine_load')); };
      s.src = ENGINE; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = () => { if (done) return; done = true; g.Tesseract ? ok(g.Tesseract) : (_load = null, no(err('engine_load'))); };
      s.onerror = fail; setTimeout(fail, 45000); document.head.appendChild(s);
    }));
  }
  /* grayscale + stretch the contrast so faint thermal print stands out; small photos are enlarged (OCR likes ~25px letters) */
  async function enhance(blob) {
    try {
      const bmp = await createImageBitmap(blob); let w = bmp.width, h = bmp.height;
      const up = Math.max(w, h) < 1500 ? Math.min(2, 1800 / Math.max(w, h)) : 1; w = Math.round(w * up); h = Math.round(h * up);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(bmp, 0, 0, w, h); if (bmp.close) bmp.close();
      const im = x.getImageData(0, 0, w, h), d = im.data, hist = new Uint32Array(256);
      for (let i = 0; i < d.length; i += 4) { const v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0; d[i] = d[i + 1] = d[i + 2] = v; hist[v]++; }
      const n = w * h; let a = 0, lo = 0, hi = 255; for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= n * 0.01) { lo = v; break; } }
      a = 0; for (let v = 255; v >= 0; v--) { a += hist[v]; if (a >= n * 0.20) { hi = v; break; } }
      if (hi - lo < 40) { lo = 0; hi = 255; }
      const k = 255 / (hi - lo); for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(255, ((d[i] - lo) * k) | 0)); d[i] = d[i + 1] = d[i + 2] = v; }
      x.putImageData(im, 0, 0);
      return await new Promise(ok => c.toBlob(b => ok(b || blob), 'image/png'));
    } catch (e) { return blob; }
  }
  async function ocr(blobs, o) {
    o = o || {}; const say = o.onStatus || (() => {}), sig = o.signal;
    if (sig && sig.aborted) throw err('cancelled');
    say(g.Tesseract ? 'أجهّز القارئ…' : 'أحمّل قارئ النصوص (أول مرة بس، يحتاج إنترنت)…');
    const T = await loadEngine(); if (sig && sig.aborted) throw err('cancelled');
    let worker = null, stop = null;
    const gone = new Promise((_, no) => { if (sig) { stop = () => { try { worker && worker.terminate(); } catch (e) {} no(err('cancelled')); }; sig.addEventListener('abort', stop, { once: true }); } });
    const run = async () => {
      let prog = '';
      try { worker = await T.createWorker(['ara', 'eng'], 1, { logger: m => { if (!m) return; if (/loading|initializ/i.test(m.status || '')) say('أحمّل لغة القراءة (أول مرة بس)…'); else if (/recogniz/i.test(m.status || '') && typeof m.progress === 'number') { const p = Math.round(m.progress * 100) + '%'; if (p !== prog) { prog = p; say('أقرأ النص من الصورة… ' + p); } } } }); }
      catch (e) { throw err('engine_init', e && e.message); }
      try { await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }); } catch (e) { /* the defaults still read it */ }
      let txt = '', cs = [];
      for (let i = 0; i < blobs.length; i++) {
        if (blobs.length > 1) say(`أقرأ الصورة ${i + 1} من ${blobs.length}…`);
        const img = await enhance(blobs[i]);
        let r; try { r = await worker.recognize(img); } catch (e) { throw err('ocr_failed', e && e.message); }
        const d = r && r.data || {}; txt += (d.text || '') + '\n'; if (typeof d.confidence === 'number') cs.push(d.confidence);
      }
      return { text: txt, conf: cs.length ? cs.reduce((a, b) => a + b, 0) / cs.length : null };
    };
    try { return await Promise.race([run(), gone]); }
    finally { if (sig && stop) sig.removeEventListener('abort', stop); try { worker && await worker.terminate(); } catch (e) {} }
  }

  g.Scanner = { parse, ocr, loadEngine, _enhance: enhance, _lines: lines, _money: money, _findDate: findDate, _findTime: findTime, ENGINE };
})(typeof window !== 'undefined' ? window : globalThis);
