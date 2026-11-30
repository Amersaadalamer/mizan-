/* engine.js: dates, classification, statement parsing, analysis, simulation, demo data */
(function (g) {
'use strict';
const DAY = 864e5;
const BUCKETS = { need: 'احتياجات أساسية', fun: 'ترفيه ورفاهية', commit: 'التزامات' };
const SUBS = {
  need: ['بقالة', 'مواصلات ووقود', 'فواتير واتصالات', 'صحة', 'تعليم', 'أخرى'],
  fun: ['مطاعم ومقاهي', 'توصيل طعام', 'تسوق', 'اشتراكات وترفيه', 'سفر', 'أخرى'],
  commit: ['سكن وإيجار', 'أقساط وقروض', 'تقسيط', 'تأمين', 'أخرى']
};
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/* ---------- dates ---------- */
const d0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parseISO = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
const payOn = (y, m, pd) => new Date(y, m, Math.min(pd, dim(y, m)));
function cycleOf(today, pd) {
  let s = payOn(today.getFullYear(), today.getMonth(), pd);
  if (s > today) s = payOn(today.getFullYear(), today.getMonth() - 1, pd);
  const e = payOn(s.getFullYear(), s.getMonth() + 1, pd);
  return { start: s, end: e, len: Math.round((e - s) / DAY) };
}
const sum = a => a.reduce((x, y) => x + y, 0);

/* ---------- classification ---------- */
const NORM = s => String(s).toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^a-z0-9&ء-ي ]+/g, ' ').replace(/\s+/g, ' ').trim();
const RULES = [
  ['fun', 'توصيل طعام', ['uber eats', 'ubereats', 'careem food', 'كريم فود', 'اوبر ايتس']],
  ['commit', 'سكن وإيجار', ['ايجار', 'rent', 'ejar']],
  ['commit', 'تقسيط', ['تمارا', 'tamara', 'تابي', 'tabby', 'تقسيط', 'spotii']],
  ['commit', 'أقساط وقروض', ['قسط', 'قرض', 'تمويل', 'loan', 'installment']],
  ['commit', 'تأمين', ['تامين', 'insurance', 'بوبا', 'bupa', 'التعاونيه', 'tawuniya']],
  ['need', 'بقالة', ['بنده', 'panda', 'التميمي', 'tamimi', 'الدانوب', 'danube', 'كارفور', 'carrefour', 'لولو', 'lulu', 'نستو', 'nesto', 'بقاله', 'سوبرماركت', 'supermarket', 'هايبر', 'اسواق', 'خضار', 'العثيم', 'othaim']],
  ['need', 'مواصلات ووقود', ['اوبر', 'uber', 'كريم', 'careem', 'بنزين', 'وقود', 'الدريس', 'aldrees', 'ساسكو', 'sasco', 'محطه', 'petrol', 'fuel', 'bolt', 'جاهز تاكسي']],
  ['need', 'فواتير واتصالات', ['stc', 'زين', 'zain', 'موبايلي', 'mobily', 'الكهرباء', 'electricity', 'المياه', 'nwc', 'فاتوره', 'سداد', 'انترنت', 'اتصالات', 'فايبر']],
  ['need', 'صحة', ['صيدليه', 'nahdi', 'النهدي', 'الدواء', 'دواء', 'مستشفي', 'عياده', 'مركز طبي', 'pharmacy', 'clinic', 'hospital']],
  ['need', 'تعليم', ['مدرسه', 'جامعه', 'school', 'university', 'academy']],
  ['fun', 'توصيل طعام', ['هنقرستيشن', 'hungerstation', 'جاهز', 'jahez', 'مرسول', 'mrsool', 'تويو', 'toyou', 'كيتا', 'keeta', 'نينجا', 'ninja', 'طلبات', 'talabat']],
  ['fun', 'مطاعم ومقاهي', ['ستاربكس', 'starbucks', 'دانكن', 'dunkin', 'هرفي', 'herfy', 'البيك', 'albaik', 'ماكدونالدز', 'mcdonald', 'kfc', 'كودو', 'kudu', 'مطعم', 'restaurant', 'كافيه', 'cafe', 'coffee', 'قهوه', 'برجر', 'burger', 'بيتزا', 'pizza', 'شاورما', 'مخبز', 'bakery', 'دومينوز', 'dominos', 'كوفي', 'دوز', 'dose', 'بارنز', 'barns']],
  ['fun', 'اشتراكات وترفيه', ['نتفلكس', 'netflix', 'شاهد', 'shahid', 'spotify', 'سبوتيفاي', 'playstation', 'steam', 'سينما', 'vox', 'موفي', 'muvi', 'youtube', 'يوتيوب', 'apple', 'ابل', 'google play', 'انغامي', 'العاب', 'gaming', 'جيم', 'gym', 'نادي', 'بوليفارد']],
  ['fun', 'سفر', ['طيران', 'flynas', 'الخطوط', 'saudia', 'booking', 'فندق', 'hotel', 'airline', 'airbnb', 'سفر']],
  ['fun', 'تسوق', ['امازون', 'amazon', 'نون', 'noon', 'شي ان', 'shein', 'زارا', 'zara', 'h&m', 'ايكيا', 'ikea', 'ساكو', 'sacoo', 'اكسترا', 'extra', 'جرير', 'jarir', 'سنتر بوينت', 'namshi', 'نمشي', 'تسوق', 'مول', 'متجر', 'store', 'shop']]
];
const RN = RULES.map(r => [r[0], r[1], r[2].map(NORM)]);
function classify(desc) {
  const t = ' ' + NORM(desc) + ' ';
  for (const [b, s, kws] of RN) for (const k of kws) {
    if (k.length <= 4 ? t.includes(' ' + k + ' ') : t.includes(k)) return { bucket: b, sub: s, unsure: false };
  }
  return { bucket: 'fun', sub: 'أخرى', unsure: true };
}

/* ---------- statement parsing ---------- */
const toAscii = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, ',');
function parseDate(s) {
  s = toAscii(s).trim(); let m;
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) return new Date(+m[1], m[2] - 1, +m[3]);
  if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/))) { let y = +m[3]; if (y < 100) y += 2000; return new Date(y, m[2] - 1, +m[1]); }
  return null;
}
function parseAmt(s) {
  s = toAscii(s).trim(); if (!s) return null;
  const neg = /^\(.*\)$/.test(s) || /^-|-$/.test(s) || /\bdr\b/i.test(s);
  const c = s.replace(/sar|sr|ر\.?س|ريال|dr|cr|[()\s-]/gi, '').replace(/,/g, '');
  if (!/^\d+(\.\d+)?$/.test(c)) return null;
  return neg ? -parseFloat(c) : parseFloat(c);
}
function splitLine(line, delim) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (c === delim && !q) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out.map(x => x.trim());
}
function parseStatement(text, opts) {
  opts = opts || {};
  const lines = String(text).split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return { rows: [], credits: 0, bad: 0, positiveIsSpend: true };
  const cnt = ch => (lines[0].match(new RegExp(ch === '\t' ? '\t' : '\\' + ch, 'g')) || []).length;
  const delim = [',', ';', '\t'].sort((a, b) => cnt(b) - cnt(a))[0];
  let rows = lines.map(l => splitLine(l, delim));
  const hasDate = r => r.some(c => parseDate(c));
  let head = null; if (!hasDate(rows[0])) head = rows.shift();
  const width = Math.max.apply(null, rows.map(r => r.length).concat([0]));
  let iDate = -1, iDesc = -1, iAmt = -1, iDeb = -1, iCre = -1;
  if (head) head.forEach((h, i) => {
    if (/تاريخ|date/i.test(h) && iDate < 0) iDate = i;
    else if (/وصف|بيان|تفاصيل|description|details|narration|merchant|المتجر/i.test(h) && iDesc < 0) iDesc = i;
    else if (/مدين|سحب|debit|withdraw/i.test(h)) iDeb = i;
    else if (/دائن|ايداع|إيداع|credit|deposit/i.test(h)) iCre = i;
    else if (/مبلغ|amount/i.test(h) && iAmt < 0) iAmt = i;
  });
  const sample = rows.slice(0, 8);
  if (iDate < 0) { let best = 0; for (let i = 0; i < width; i++) { const n = sample.filter(r => r[i] && parseDate(r[i])).length; if (n > best) { best = n; iDate = i; } } }
  if (iAmt < 0 && iDeb < 0) { for (let i = 0; i < width; i++) { if (i === iDate || i === iDesc) continue; if (sample.filter(r => r[i] && parseAmt(r[i]) != null && !parseDate(r[i])).length >= Math.max(1, sample.length - 1)) { iAmt = i; break; } } }
  if (iDesc < 0) { let best = -1; for (let i = 0; i < width; i++) { if (i === iDate || i === iAmt || i === iDeb || i === iCre) continue; const n = sample.reduce((a, r) => a + ((r[i] || '').match(/[A-Za-zء-ي]/g) || []).length, 0); if (n > best) { best = n; iDesc = i; } } }
  const hasNeg = rows.some(r => iAmt >= 0 && (parseAmt(r[iAmt]) || 0) < 0);
  const positiveIsSpend = opts.positiveIsSpend != null ? opts.positiveIsSpend : (!hasNeg && iCre < 0);
  const out = []; let credits = 0, bad = 0;
  for (const r of rows) {
    const d = iDate >= 0 ? parseDate(r[iDate] || '') : null, desc = iDesc >= 0 ? (r[iDesc] || '') : '';
    if (!d || !desc) { bad++; continue; }
    let amt = null;
    if (iDeb >= 0 || iCre >= 0) {
      const deb = iDeb >= 0 ? parseAmt(r[iDeb] || '') : null, cre = iCre >= 0 ? parseAmt(r[iCre] || '') : null;
      if (deb && Math.abs(deb) > 0) amt = Math.abs(deb); else if (cre && Math.abs(cre) > 0) { credits++; continue; }
    } else {
      const a = iAmt >= 0 ? parseAmt(r[iAmt] || '') : null;
      if (a == null) { bad++; continue; }
      if (a < 0) amt = -a; else if (positiveIsSpend) amt = a; else { credits++; continue; }
    }
    if (!amt) { bad++; continue; }
    out.push({ date: iso(d), desc: desc.slice(0, 60), amount: Math.round(amt * 100) / 100 });
  }
  return { rows: out, credits, bad, positiveIsSpend };
}

/* ---------- analysis of the current pay cycle ---------- */
function analyze(S, now) {
  const today = d0(now || new Date()), set = S.set, income = +set.income || 0, saving = +set.saving || 0;
  const cy = cycleOf(today, +set.payday || 27);
  const t = Math.round((today - cy.start) / DAY), elapsed = t + 1, toPay = cy.len - t, left = cy.len - elapsed;
  const tx = S.tx.filter(x => { const d = parseISO(x.date); return d >= cy.start && d <= today; });
  const spent = sum(tx.map(x => x.amount));
  const by = { need: 0, fun: 0, commit: 0 }; tx.forEach(x => { by[x.bucket] += x.amount; });
  const varTx = tx.filter(x => x.bucket !== 'commit'), varSpent = sum(varTx.map(x => x.amount));
  const last7 = sum(varTx.filter(x => (today - parseISO(x.date)) / DAY < 7).map(x => x.amount)) / Math.min(7, elapsed);
  const avgAll = varSpent / elapsed, avgDaily = elapsed >= 10 ? (avgAll + last7) / 2 : avgAll;
  const commitTotal = sum(set.commitments.map(c => +c.amount || 0));
  const cmTx = tx.filter(x => x.bucket === 'commit'), used = new Set(), paidIdx = new Set();
  const take = (i, test) => { const k = cmTx.findIndex((x, j) => !used.has(j) && test(x)); if (k >= 0) { used.add(k); paidIdx.add(i); } };
  set.commitments.forEach((c, i) => { const nn = NORM(c.name); if (nn) take(i, x => NORM(x.desc).includes(nn)); });
  set.commitments.forEach((c, i) => { if (!paidIdx.has(i)) take(i, x => Math.abs(x.amount - c.amount) <= c.amount * .1); });
  const cm = set.commitments.map((c, i) => {
    let cand = new Date(cy.start.getFullYear(), cy.start.getMonth(), Math.min(c.due, dim(cy.start.getFullYear(), cy.start.getMonth())));
    if (cand < cy.start) cand = new Date(cy.start.getFullYear(), cy.start.getMonth() + 1, Math.min(c.due, dim(cy.start.getFullYear(), cy.start.getMonth() + 1)));
    return Object.assign({}, c, { date: cand, paid: paidIdx.has(i) });
  });
  const unpaid = cm.filter(c => !c.paid), overdue = sum(unpaid.filter(c => c.date <= today).map(c => c.amount)), upcoming = sum(unpaid.filter(c => c.date > today).map(c => c.amount));
  const remaining = income - spent;
  let bal = remaining - overdue, runout = null;
  for (let d = 1; d <= left; d++) {
    const day = new Date(today.getTime() + d * DAY); bal -= avgDaily;
    unpaid.forEach(c => { if (c.date > today && iso(c.date) === iso(day)) bal -= c.amount; });
    if (bal < 0 && !runout) runout = day;
  }
  const projectedEnd = bal;
  const allowed = Math.max(0, remaining - overdue - upcoming - saving) / Math.max(1, toPay);
  const spendable = Math.max(0, income - commitTotal - saving), needLimit = Math.round(spendable * .6), funLimit = Math.round(spendable - needLimit);
  const cum = []; let run = 0;
  for (let d = 0; d <= t; d++) { const ds = iso(new Date(cy.start.getTime() + d * DAY)); run += sum(tx.filter(x => x.date === ds).map(x => x.amount)); cum.push(run); }
  // habits
  const insights = [], vs = {};
  varTx.forEach(x => { const k = x.sub; vs[k] = vs[k] || { sum: 0, n: 0 }; vs[k].sum += x.amount; vs[k].n++; });
  const small = varTx.filter(x => x.amount < 40);
  if (small.length >= 5) insights.push(`${small.length} عملية صغيرة (أقل من 40 ر.س) مجموعها ${Math.round(sum(small.map(x => x.amount)))} ر.س، تمثل ${Math.round(sum(small.map(x => x.amount)) / Math.max(1, varSpent) * 100)}% من صرفك المتغير.`);
  Object.entries(vs).filter(e => e[0] !== 'أخرى').sort((a, b) => b[1].sum - a[1].sum).slice(0, 2).forEach(e => insights.push(`${e[0]}: ${e[1].n} عملية بمجموع ${Math.round(e[1].sum)} ر.س (${income ? Math.round(e[1].sum / income * 100) : 0}% من راتبك).`));
  const eat = (vs['مطاعم ومقاهي'] ? vs['مطاعم ومقاهي'].sum : 0) + (vs['توصيل طعام'] ? vs['توصيل طعام'].sum : 0);
  if (eat > 0 && varSpent) insights.push(`الأكل خارج البيت (مطاعم وتوصيل) ${Math.round(eat / varSpent * 100)}% من صرفك المتغير.`);
  if (varTx.length >= 12) { const w = [0, 0, 0, 0, 0, 0, 0]; varTx.forEach(x => { w[parseISO(x.date).getDay()] += x.amount; }); const mx = w.indexOf(Math.max.apply(null, w)); insights.push(`أكثر يوم تصرف فيه هو ${WD[mx]} (${Math.round(w[mx])} ر.س).`); }
  const mer = {}; varTx.forEach(x => { const k = NORM(x.desc).split(' ')[0]; if (k) { mer[k] = mer[k] || { n: 0, sum: 0, name: x.desc.split(' ')[0] }; mer[k].n++; mer[k].sum += x.amount; } });
  const rep = Object.values(mer).filter(m => m.n >= 4).sort((a, b) => b.sum - a.sum)[0];
  if (rep) insights.push(`${rep.name}: ${rep.n} مرات بمجموع ${Math.round(rep.sum)} ر.س.`);
  // alerts
  const alerts = [];
  if (!income) alerts.push({ hi: true, t: 'أدخل راتبك ويوم نزوله من الإعدادات عشان أحسب لك.' });
  else {
    if (runout) alerts.push({ hi: true, t: `بهالوتيرة بيخلص راتبك يوم ${runout.getDate()}/${runout.getMonth() + 1}، قبل نزول الراتب بـ ${Math.round((cy.end - runout) / DAY)} يوم.` });
    else if (projectedEnd < saving) alerts.push({ hi: false, t: `بهالوتيرة ما تحقق هدف الادخار. ناقصك ${Math.round(saving - projectedEnd)} ر.س.` });
    if (by.need > needLimit && needLimit > 0) alerts.push({ hi: true, t: `تجاوزت حد الاحتياجات (${Math.round(by.need)} من ${needLimit} ر.س).` });
    else if (by.need > needLimit * .8 && needLimit > 0) alerts.push({ hi: false, t: `وصلت ${Math.round(by.need / needLimit * 100)}% من حد الاحتياجات.` });
    if (by.fun > funLimit && funLimit > 0) alerts.push({ hi: true, t: `تجاوزت حد الترفيه (${Math.round(by.fun)} من ${funLimit} ر.س).` });
    else if (by.fun > funLimit * .8 && funLimit > 0) alerts.push({ hi: false, t: `وصلت ${Math.round(by.fun / funLimit * 100)}% من حد الترفيه.` });
    if (avgDaily > allowed * 1.2 && allowed > 0 || (allowed === 0 && avgDaily > 0 && remaining - overdue - upcoming - saving <= 0)) alerts.push({ hi: false, t: `معدل صرفك اليومي ${Math.round(avgDaily)} ر.س، والمسموح ${Math.round(allowed)} ر.س.` });
    const big = varTx.filter(x => x.amount >= income * .2 && (today - parseISO(x.date)) / DAY <= 3)[0];
    if (big) alerts.push({ hi: false, t: `عملية كبيرة: ${big.desc} (${Math.round(big.amount)} ر.س).` });
    if (commitTotal / income > .35) alerts.push({ hi: false, t: `التزاماتك ${Math.round(commitTotal / income * 100)}% من دخلك، فوق الحد المرجعي 35%.` });
    cm.forEach((c, i) => { if (!c.paid && c.date <= today) alerts.push({ hi: true, cm: i, name: c.name, amount: c.amount, due: `${c.date.getDate()}/${c.date.getMonth() + 1}`, t: `التزام «${c.name}» (${Math.round(c.amount)} ر.س) موعده ${c.date.getDate()}/${c.date.getMonth() + 1} وما لقيت دفعته في العمليات.` }); });
  }
  return { today, cy, t, elapsed, toPay, left, income, saving, spent, by, remaining, avgDaily, last7, commitTotal, cm, overdue, upcoming, projectedEnd, runout, allowed, needLimit, funLimit, cum, insights, alerts, vs, tx };
}

/* ---------- what-if simulator ---------- */
function simulate(S, A, o) {
  const income = A.income, monthlyVar = A.avgDaily * A.cy.len, free = income - A.commitTotal - monthlyVar;
  const pay = o.type === 'once' ? 0 : o.amount, n = o.type === 'once' ? 0 : Math.max(1, o.months || 12);
  const rows = []; let a = 0, b = 0;
  for (let m = 1; m <= 6; m++) { a += free; b += free - (o.type === 'once' ? (m === 1 ? o.amount : 0) : (m <= n ? pay : 0)); rows.push({ m, a, b }); }
  const cycleAfter = A.projectedEnd - (o.type === 'once' ? o.amount : pay);
  const monthlyAfter = free - pay, dti = income ? (A.commitTotal + pay) / income : 0, dtiBefore = income ? A.commitTotal / income : 0;
  let verdict, level;
  if (cycleAfter < 0 || (o.type !== 'once' && monthlyAfter < 0)) { verdict = 'غير مناسب حالياً: راتبك ما يكفي له بدون ما تقصّر في التزام أو صرف أساسي.'; level = 2; }
  else if (monthlyAfter < A.saving || cycleAfter < A.saving || (o.type !== 'once' && dti > .35)) { verdict = 'ممكن، لكنه بيضغط ميزانيتك وبينقص ادخارك عن هدفك.'; level = 1; }
  else { verdict = 'مناسب: يظل عندك مجال بعده وما يمس هدف ادخارك.'; level = 0; }
  return { free, monthlyAfter, cycleAfter, dti, dtiBefore, rows, verdict, level, monthlyVar };
}

/* ---------- demo data (relative to today so it always shows a mid-cycle month) ---------- */
function demo(now) {
  const today = d0(now || new Date()), start = new Date(today.getTime() - 17 * DAY);
  let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)], amt = (a, b) => Math.round(a + rnd() * (b - a));
  const day = i => new Date(start.getTime() + i * DAY), tx = []; let id = 1;
  const add = (i, desc, amount) => { const c = classify(desc); tx.push({ id: 'd' + id++, date: iso(day(i)), desc, amount, bucket: c.bucket, sub: c.sub }); };
  for (let i = 0; i <= 17; i++) {
    const wd = day(i).getDay();
    if (rnd() < .72) add(i, pick(['ستاربكس', 'دانكن', 'كوفي دوز', 'بارنز']), amt(14, 32));
    if (i % 4 === 2) add(i, pick(['بنده', 'التميمي', 'كارفور']), amt(140, 320));
    if (rnd() < .38) add(i, pick(['هنقرستيشن', 'جاهز', 'مرسول']), amt(38, 95));
    if ((wd === 4 || wd === 5) && rnd() < .7) add(i, pick(['البيك', 'مطعم شاورما', 'هرفي']), amt(55, 140));
    if (i === 3 || i === 10 || i === 16) add(i, 'محطة الدريس بنزين', amt(90, 140));
  }
  add(5, 'STC فاتورة', 199); add(8, 'سداد الكهرباء', 285); add(7, 'أمازون', 189); add(13, 'نون', 260); add(15, 'شي ان', 145); add(4, 'نتفلكس', 45); add(4, 'سبوتيفاي', 24); add(9, 'صيدلية النهدي', 76);
  const dd = o => Math.min(28, day(o).getDate());
  const commitments = [
    { id: 'c1', name: 'إيجار', amount: 2500, due: dd(1) }, { id: 'c2', name: 'قسط السيارة', amount: 1100, due: dd(4) },
    { id: 'c3', name: 'تمارا', amount: 350, due: dd(9) }, { id: 'c4', name: 'قرض شخصي', amount: 800, due: dd(21) }
  ];
  add(1, 'إيجار الشقة', 2500); add(4, 'قسط السيارة', 1100); add(9, 'تمارا', 350);
  tx.sort((a, b) => a.date < b.date ? 1 : -1);
  return { demo: true, set: { income: 9500, payday: start.getDate(), saving: 900, commitments }, tx, goals: [{ id: 'g1', name: 'صندوق طوارئ', target: 15000, saved: 3000, months: 12 }, { id: 'g2', name: 'سفرة الصيف', target: 6000, saved: 500, months: 8 }] };
}

/* ---------- advisor tools: checking what the model sends (pure functions, no UI, so they can be tested alone) ---------- */
const TOOL_MAX = 1e7, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), round2 = n => Math.round(n * 100) / 100;
function parseNum(v) {
  let s = toAscii(v == null ? '' : v).replace(/[،\s‎‏‪-‮]/g, '');
  s = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  const m = /^-?(\d+(\.\d+)?|\.\d+)/.exec(s); return m ? parseFloat(m[0]) : NaN;
}
const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parseISO(s)) === s && s >= '2020-01-01';
const cleanText = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f‎‏‪-‮]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function pickDate(v, today, notes) {
  if (v == null || v === '') return today;
  if (!validDate(v)) { notes.push('ما فهمت التاريخ، حطيت تاريخ اليوم.'); return today; }
  if (v > today) { notes.push('التاريخ بعد اليوم، حطيت تاريخ اليوم.'); return today; }
  return v;
}
const cycleNote = (date, cyStart, notes) => { if (cyStart && date < iso(cyStart)) notes.push('التاريخ قبل الدورة الحالية، فما بيدخل في حسابات هذي الدورة.'); };
function checkTx(a, today, cyStart) {
  a = a || {};
  const desc = cleanText(a.description != null ? a.description : a.desc, 60);
  if (!desc) return { err: 'الوصف ناقص: اسأل المستخدم عن اسم المتجر أو نوع المصروف ولا تستدعي الأداة قبل ما يوضح.' };
  const amount = parseNum(a.amount);
  if (!(amount > 0)) return { err: 'المبلغ ناقص أو غير صحيح: اسأل المستخدم كم المبلغ ولا تخمّنه.' };
  if (amount > TOOL_MAX) return { err: 'المبلغ كبير بشكل غير معقول: تأكد من المستخدم قبل ما تعيد المحاولة.' };
  const notes = [], date = pickDate(a.date, today, notes), c = classify(desc);
  let bucket, sub, unsure = false;
  if (!c.unsure) { bucket = c.bucket; sub = c.sub; }
  else if (has(BUCKETS, a.bucket)) { bucket = a.bucket; sub = SUBS[bucket].includes(a.sub) ? a.sub : 'أخرى'; }
  else { bucket = 'fun'; sub = 'أخرى'; unsure = true; notes.push('ما قدرت أصنّفها، راجع التصنيف قبل الإضافة.'); }
  cycleNote(date, cyStart, notes);
  return { data: { desc, amount: round2(amount), date, bucket, sub, unsure }, notes };
}
const isDup = (S, d) => S.tx.some(x => x.date === d.date && Math.abs(x.amount - d.amount) < .01 && String(x.desc).toLowerCase() === d.desc.toLowerCase());
function checkSim(a) {
  a = a || {}; const t = String(a.type || '').toLowerCase();
  const type = t === 'once' ? 'once' : t === 'monthly' ? 'monthly' : null;
  if (!type) return { err: 'type لازم يكون once (شراء مرة وحدة) أو monthly (قسط شهري).' };
  if (type === 'once') {
    const amount = parseNum(a.amount);
    if (!(amount > 0)) return { err: 'المبلغ ناقص: اسأل المستخدم كم سعر الشراء.' };
    if (amount > TOOL_MAX) return { err: 'المبلغ كبير بشكل غير معقول: تأكد من المستخدم.' };
    return { type, amount: round2(amount), months: 0, total: round2(amount) };
  }
  const months = Math.round(parseNum(a.months));
  if (!(months >= 1 && months <= 120)) return { err: 'عدد الأشهر ناقص أو غير صحيح (من 1 إلى 120): اسأل المستخدم.' };
  const mp = parseNum(a.monthly_payment), tp = parseNum(a.total_price);
  let pay = mp > 0 ? mp : tp > 0 ? tp / months : NaN;
  if (!(pay > 0)) return { err: 'لازم monthly_payment (القسط الشهري) أو total_price (السعر الكلي): اسأل المستخدم.' };
  if (pay * months > TOOL_MAX) return { err: 'المبلغ كبير بشكل غير معقول: تأكد من المستخدم.' };
  return { type, amount: round2(pay), months, total: round2(pay * months) };
}
function findCommitment(list, name) {
  const n = NORM(cleanText(name, 60)), names = list.map(c => c.name).filter(Boolean).join('، ') || 'لا يوجد';
  if (!n) return { err: 'اسم الالتزام ناقص. التزامات المستخدم: ' + names };
  const all = list.map((c, i) => [c, i]);
  let hit = all.filter(h => NORM(h[0].name) === n);
  if (!hit.length && n.length >= 2) hit = all.filter(h => { const cn = NORM(h[0].name); return cn.length >= 2 && (cn.includes(n) || n.includes(cn)); });
  if (hit.length === 1) return { idx: hit[0][1], c: hit[0][0] };
  return { err: hit.length ? 'أكثر من التزام يطابق الاسم (' + hit.map(h => h[0].name).join('، ') + '): اسأل المستخدم أيهم.' : 'ما لقيت التزام بهذا الاسم. التزامات المستخدم: ' + names };
}
function checkPay(a, S, A, today) {
  a = a || {}; const f = findCommitment(S.set.commitments, a.name); if (f.err) return f;
  if (A.cm[f.idx].paid) return { already: true, name: f.c.name };
  let amount = f.c.amount;
  if (a.amount != null && a.amount !== '') { amount = parseNum(a.amount); if (!(amount > 0) || amount > TOOL_MAX) return { err: 'المبلغ غير صحيح.' }; }
  if (!(amount > 0)) return { err: 'مبلغ هذا الالتزام صفر عند المستخدم: اسأله كم دفع.' };
  const notes = [], date = pickDate(a.date, today, notes), k = classify(f.c.name);
  cycleNote(date, A.cy.start, notes);
  return { data: { desc: f.c.name, amount: round2(amount), date, bucket: 'commit', sub: k.bucket === 'commit' ? k.sub : 'أخرى', unsure: false }, notes };
}

g.M = { DAY, BUCKETS, SUBS, WD, d0, iso, parseISO, cycleOf, classify, parseStatement, analyze, simulate, demo, NORM, sum, parseNum, checkTx, checkSim, checkPay, findCommitment, isDup, TOOL_MAX };
})(window);
