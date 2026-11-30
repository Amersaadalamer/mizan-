/* advisor.js: «المستشار», the Mizan advisor built from scratch: no AI model, no network, no Claude.
   It understands a defined set of Saudi-dialect requests, answers only from the user's own numbers (M.analyze),
   and prepares actions as confirmation cards. Everything here is a pure function: nothing touches the page. */
(function (g) {
'use strict';
const M = g.M;
/* ---------- text: digits, folding, tokens ---------- */
const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
const digits = s => String(s == null ? '' : s).replace(/[٠-٩]/g, d => AR.indexOf(d)).replace(/[۰-۹]/g, d => FA.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, ',').replace(/،/g, ' ');
const fold = s => digits(s).toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^a-z0-9ء-ي\/%\-.,& ]/g, ' ').replace(/\s+/g, ' ').trim();
function tokenize(text) {
  let s = digits(text).replace(/ر\.\s*س\.?/g, ' ريال ').replace(/﷼/g, ' ريال ').replace(/([ء-ي])(\d)/g, '$1 $2').replace(/(\d)([ء-ي])/g, '$1 $2')
    .replace(/[؟?!؛;:"“”«»()\[\]{}_*]/g, ' ').replace(/(?<!\d)[.,]|[.,](?!\d)/g, ' ');
  const out = [];
  s.split(/\s+/).filter(Boolean).forEach(r => { const f = fold(r); if (!f) return; const rest = f.slice(1); if (f.length >= 4 && f[0] === 'و' && g.__splitW && g.__splitW.has(rest)) { out.push({ r: 'و', f: 'و' }, { r: r.slice(1), f: rest }); } else out.push({ r, f }); });
  return out;
}
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const any = (f, list) => list.some(w => f.includes(w));
/* a phrase test over the folded whole text, with word boundaries */
const wb = s => ' ' + s + ' ';
const hasWord = (fs, w) => wb(fs).includes(wb(w));
const hasAny = (fs, ws) => ws.some(w => hasWord(fs, w));
/* ---------- numbers written as digits or as Saudi-dialect words ---------- */
const UNITS = { واحد: 1, وحده: 1, اثنين: 2, اثنان: 2, ثنتين: 2, ثنين: 2, ثلاث: 3, ثلاثه: 3, تلات: 3, تلاته: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5, ست: 6, سته: 6, سبع: 7, سبعه: 7, ثمان: 8, ثمانيه: 8, ثماني: 8, ثمنيه: 8, تمانيه: 8, تسع: 9, تسعه: 9, عشر: 10, عشره: 10 };
const TEENS = { احدعش: 11, احداعش: 11, حداشر: 11, اثنعش: 12, اثناعش: 12, طناشر: 12, ثلاثطعش: 13, تلطعش: 13, تلتاشر: 13, اربعطعش: 14, اربعتاشر: 14, خمسطعش: 15, خمستاشر: 15, ستطعش: 16, ستاشر: 16, سبعطعش: 17, سبعتاشر: 17, ثمنطعش: 18, ثمنتاشر: 18, تسعطعش: 19, تسعتاشر: 19 };
const TENS = { عشرين: 20, ثلاثين: 30, تلاتين: 30, اربعين: 40, خمسين: 50, ستين: 60, سبعين: 70, ثمانين: 80, ثمنين: 80, تمانين: 80, تسعين: 90 };
const H100 = new Set(['ميه', 'مايه', 'مئه', 'مائه', 'ميت']), H200 = new Set(['ميتين', 'مئتين', 'ميتان', 'مئتان', 'مايتين']);
const FUSED = /^(ثلاث|ثلث|تلات|اربع|خمس|ست|سبع|ثمان|ثمن|تمن|تسع)(ميه|مايه|مئه|مائه|ميت)$/;
const FUSED_V = { ثلاث: 3, ثلث: 3, تلات: 3, اربع: 4, خمس: 5, ست: 6, سبع: 7, ثمان: 8, ثمن: 8, تمن: 8, تسع: 9 };
const K1 = new Set(['الف', 'الاف', 'تلاف', 'الفا']), K2 = new Set(['الفين', 'الفان']), MIL = new Set(['مليون', 'مليونا']), MIL2 = new Set(['مليونين']), HALF = new Set(['نص', 'نصف']);
function wordKind(f) {
  if (has(UNITS, f)) return ['u', UNITS[f]]; if (has(TEENS, f)) return ['n', TEENS[f]]; if (has(TENS, f)) return ['t', TENS[f]];
  if (H100.has(f)) return ['h', 100]; if (H200.has(f)) return ['n', 200];
  const m = FUSED.exec(f); if (m) return ['n', FUSED_V[m[1]] * 100];
  if (K1.has(f)) return ['k', 1000]; if (K2.has(f)) return ['n', 2000, 'k2']; if (MIL.has(f)) return ['m', 1e6]; if (MIL2.has(f)) return ['n', 2e6, 'k2']; if (HALF.has(f)) return ['half', 0];
  return null;
}
const lookup = f => wordKind(f) || (f.length > 2 && /^[وب]/.test(f) ? wordKind(f.slice(1)) : null);
/* a number phrase starting at token i: { v, end } (end is the index after the phrase) or null */
function wordNumber(toks, i) {
  let j = i, total = 0, grp = 0, seen = false, last = '', cnt = 0;
  while (j < toks.length) {
    let f = toks[j].f;
    if (f === 'و' && seen && j + 1 < toks.length && lookup(toks[j + 1].f)) { j++; continue; }
    const w = lookup(f); if (!w) break; const [k, v, tag] = w;
    if (k === 'u' || k === 't' || k === 'n') {
      if (k === 'n' && tag === 'k2') { total += v; grp = 0; last = 'k'; }
      else { if (grp % 10 !== 0 && k !== 't') break; grp += v; last = k; }
    } else if (k === 'h') { grp = (grp > 0 && grp < 10 ? grp : 1) * 100; last = 'h'; }
    else if (k === 'k') { total += (grp || 1) * 1000; grp = 0; last = 'k'; }
    else if (k === 'm') { total += (grp || 1) * 1e6; grp = 0; last = 'm'; }
    else if (k === 'half') {
      const nx = j + 1 < toks.length ? lookup(toks[j + 1].f) : null;
      if (nx && nx[0] === 'k' && !seen) { total += 500; j += 2; seen = true; last = 'k'; cnt++; continue; }
      if (last === 'k') { total += 500; last = 'half'; } else if (last === 'h') { grp += 50; last = 'half'; } else break;
    }
    seen = true; j++; cnt++;
  }
  return seen ? { v: total + grp, end: j, n: cnt } : null;
}
const NUM_RX = /^\d+(?:[.,]\d+)*$/;
function digitValue(f) {
  const m = /^(\d+(?:\.\d+)?)k$/.exec(f); if (m) return parseFloat(m[1]) * 1000;
  if (!NUM_RX.test(f)) return NaN; return M.parseNum(f);
}
/* every amount in the message: digits ("45", "4,500", "٤٠٠٠", "4k") or words ("خمسين", "ألفين وخمسمية", "نص ألف") */
function findAmounts(toks) {
  const out = []; let i = 0;
  while (i < toks.length) {
    const f = toks[i].f, dv = digitValue(f);
    if (!isNaN(dv)) {
      let v = dv, e = i + 1; const nx = toks[e] ? toks[e].f : '';
      if (K1.has(nx) || K2.has(nx)) { v = dv * 1000; e++; } else if (MIL.has(nx)) { v = dv * 1e6; e++; }
      out.push({ v, s: i, e, kind: 'digit', next: toks[e] ? toks[e].f : '', cur: /^(ريال|ريالات|ر|sar|sr)$/.test(toks[e] ? toks[e].f : '') });
      i = e; continue;
    }
    const wn = wordNumber(toks, i);
    if (wn) {
      const nx = toks[wn.end] ? toks[wn.end].f : '';
      out.push({ v: wn.v, s: i, e: wn.end, kind: 'word', next: nx, cur: /^(ريال|ريالات|sar|sr)$/.test(nx), n: wn.n });
      i = wn.end; continue;
    }
    i++;
  }
  return out;
}
const UNIT_NEXT = /^(شهر|اشهر|شهور|شهرين|سنه|سنين|سنتين|عام|اعوام|يوم|ايام|يومين|اسبوع|اسابيع|اسبوعين|دفعه|دفعات|اقساط|%|بالميه|بالمئه)$/;
/* amounts that are really the money in the message (not "12 شهر", "3 ايام", "20%") */
const moneyAmounts = toks => findAmounts(toks).filter(a => !UNIT_NEXT.test(a.next) && (a.kind === 'digit' || a.v >= 10 || a.cur));
/* ---------- dates and periods ---------- */
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const WDN = { الاحد: 0, الاثنين: 1, الثلاثاء: 2, الثلاثا: 2, الاربعاء: 3, الاربعا: 3, الخميس: 4, الجمعه: 5, السبت: 6 };
const REL = { امس: -1, البارحه: -1, البارح: -1, مبارح: -1, امبارح: -1, اليوم: 0, اولامس: -2 };
const realDate = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d ? x : null; };
function nthNumber(toks, i) { const dv = i < toks.length ? digitValue(toks[i].f) : NaN; if (!isNaN(dv)) return { v: dv, end: i + 1 }; const w = wordNumber(toks, i); return w ? { v: w.v, end: w.end } : null; }
/* the first date the message names: { date, s, e } (s..e are the token positions it used), or null */
function parseDate(toks, today) {
  for (let i = 0; i < toks.length; i++) {
    const f = toks[i].f, f1 = toks[i + 1] ? toks[i + 1].f : '', f2 = toks[i + 2] ? toks[i + 2].f : '';
    if (f === 'اول' && (f1 === 'امس' || f1 === 'البارحه' || f1 === 'البارح')) return { date: addDays(today, -2), s: i, e: i + 2 };
    if (f === 'اول' && f1 === 'من' && f2 === 'امس') return { date: addDays(today, -2), s: i, e: i + 3 };
    if (f === 'قبل' && (f1 === 'امس' || f1 === 'البارحه')) return { date: addDays(today, -2), s: i, e: i + 2 };
    if (f === 'قبل') {
      if (f1 === 'يومين') return { date: addDays(today, -2), s: i, e: i + 2 };
      if (f1 === 'اسبوع') return { date: addDays(today, -7), s: i, e: i + 2 };
      if (f1 === 'اسبوعين') return { date: addDays(today, -14), s: i, e: i + 2 };
      if (f1 === 'شهر') return { date: addDays(today, -30), s: i, e: i + 2 };
      const n = nthNumber(toks, i + 1), u = n && toks[n.end] ? toks[n.end].f : '';
      if (n && n.v >= 1 && n.v <= 365 && /^(يوم|ايام)$/.test(u)) return { date: addDays(today, -n.v), s: i, e: n.end + 1 };
      if (n && n.v >= 1 && n.v <= 52 && /^(اسبوع|اسابيع)$/.test(u)) return { date: addDays(today, -7 * n.v), s: i, e: n.end + 1 };
    }
    if (has(REL, f)) return { date: addDays(today, REL[f]), s: i, e: i + 1 };
    let m;
    if ((m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(f))) { const d = realDate(+m[1], +m[2], +m[3]); if (d) return { date: d, s: i, e: i + 1 }; }
    if ((m = /^(\d{1,2})[-\/](\d{1,2})(?:[-\/](\d{2,4}))?$/.exec(f))) {
      let y = m[3] ? +m[3] : today.getFullYear(); if (y < 100) y += 2000;
      let d = realDate(y, +m[2], +m[1]); if (d && !m[3] && d > today) d = realDate(y - 1, +m[2], +m[1]);
      if (d) return { date: d, s: i, e: i + 1 };
    }
    const wd = has(WDN, f) ? WDN[f] : (f === 'يوم' && has(WDN, f1) ? WDN[f1] : -1);
    if (wd >= 0) { const back = (today.getDay() - wd + 7) % 7; return { date: addDays(today, -back), s: i, e: i + (has(WDN, f) ? 1 : 2) }; }
    if (f === 'يوم' && /^\d{1,2}$/.test(f1) && +f1 >= 1 && +f1 <= 31 && !UNIT_NEXT.test(f2)) {
      let d = realDate(today.getFullYear(), today.getMonth() + 1, +f1); if (!d || d > today) d = realDate(today.getFullYear(), today.getMonth(), +f1);
      if (d) return { date: d, s: i, e: i + 2 };
    }
  }
  return null;
}
const iso = d => M.iso(d), dmy = d => d.getDate() + '/' + (d.getMonth() + 1);
/* a period the user asks about: today, yesterday, this week, this pay month, last pay month... */
function periodRange(key, today, payday) {
  const cy = M.cycleOf(today, payday || 27);
  if (key === 'today') return { from: today, to: today, label: 'اليوم' };
  if (key === 'yday') return { from: addDays(today, -1), to: addDays(today, -1), label: 'أمس' };
  if (key === 'd2') return { from: addDays(today, -2), to: addDays(today, -2), label: 'أول أمس' };
  if (key === 'week') return { from: addDays(today, -6), to: today, label: 'آخر 7 أيام' };
  if (key === 'd30') return { from: addDays(today, -29), to: today, label: 'آخر 30 يوم' };
  if (key === 'prev') { const c = M.cycleOf(addDays(cy.start, -1), payday || 27); return { from: c.start, to: addDays(c.end, -1), label: 'الشهر الماضي' }; }
  if (key === 'all') return { from: new Date(2000, 0, 1), to: today, label: 'من البداية' };
  return { from: cy.start, to: today, label: 'هالشهر (من ' + dmy(cy.start) + ')' };
}
function parsePeriod(toks, fs, today) {
  const d = parseDate(toks, today);
  if (d) { const k = iso(d.date) === iso(today) ? 'today' : iso(d.date) === iso(addDays(today, -1)) ? 'yday' : iso(d.date) === iso(addDays(today, -2)) ? 'd2' : null; if (k) return k; }
  if (hasAny(fs, ['الشهر الماضي', 'الشهر اللي فات', 'الشهر الي فات', 'الشهر اللي راح', 'الدوره الماضيه', 'الدوره اللي فاتت', 'الشهر السابق', 'شهر فات', 'الشهر الفايت'])) return 'prev';
  if (hasAny(fs, ['هالاسبوع', 'هذا الاسبوع', 'الاسبوع', 'هالاسبوع', 'اخر 7 ايام', 'اخر سبعه ايام', 'اخر اسبوع', 'اسبوع', 'الاسبوع الماضي'])) return 'week';
  if (hasAny(fs, ['اخر 30 يوم', 'اخر ثلاثين يوم'])) return 'd30';
  if (hasAny(fs, ['من البدايه', 'كل شي', 'الكل', 'كل العمليات', 'من اول'])) return 'all';
  if (hasAny(fs, ['هالشهر', 'هذا الشهر', 'الشهر', 'هالدوره', 'هذي الدوره', 'هذه الدوره', 'الدوره', 'هالفتره', 'شهر'])) return 'cycle';
  return null;
}
/* ---------- the advisor's instructions: who it is, what it may talk about, how it speaks ---------- */
const AGENT = {
  name: 'المستشار',
  scope: 'ميزانية المستخدم في ميزان: راتبه، صرفه، عملياته، التزاماته، أهدافه، ادخاره، وقراراته المالية قبل ما ياخذها',
  style: 'ودّي، لهجة سعودية بسيطة، جمل قصيرة، أرقام من التطبيق فقط، وخطوة عملية وحدة في الآخر لما يناسب',
  rules: ['ما يجاوب خارج النطاق ويرجّع المستخدم لميزانيته', 'ما ينصح بأسهم أو عملات رقمية أو استثمارات', 'ما يخمّن مبلغ ولا متجر: يسأل', 'ما يحفظ ولا يغيّر شي إلا بعد ما المستخدم يضغط تأكيد', 'ما يستخدم أي نموذج ذكاء اصطناعي خارجي ولا إنترنت']
};
const QW = ['كم', 'وين', 'فين', 'متى', 'هل', 'ليش', 'كيف', 'وش', 'ايش', 'شو', 'اي', 'مين', 'قديش', 'شلون', 'لماذا', 'ماذا', 'كيفيه'];
const EXP_VERBS = ['صرفت', 'صرفنا', 'دفعت', 'دفعنا', 'اشتريت', 'شريت', 'اشتريناه', 'اخذت', 'طلبت', 'حاسبت', 'تغديت', 'تعشيت', 'فطرت', 'عبيت', 'حطيت', 'طلعت', 'سحبت', 'خسرت'];
const PAY_VERBS = ['دفعت', 'سددت', 'سدد', 'دفعنا', 'سددنا', 'حولت', 'خلصت', 'سدّدت'];
const CMD_VERBS = ['سجل', 'سجلي', 'ضيف', 'اضف', 'زود', 'اكتب', 'ادخل', 'دخل', 'حط'];
const CMD_OBJ = ['عمليه', 'مصروف', 'صرف', 'مبلغ', 'عمليات'];
const DEFAULT_DESC = { تغديت: ['غداء', 'fun', 'مطاعم ومقاهي'], تعشيت: ['عشاء', 'fun', 'مطاعم ومقاهي'], فطرت: ['فطور', 'fun', 'مطاعم ومقاهي'], عبيت: ['بنزين', 'need', 'مواصلات ووقود'], حطيت: ['بنزين', 'need', 'مواصلات ووقود'] };
const DESIRE = ['اقدر', 'تقدر', 'يمديني', 'يمدي', 'ينفع', 'ممكن', 'ودي', 'ابي', 'ابغي', 'ابغا', 'بغيت', 'ناوي', 'افكر', 'بشتري', 'بشتري', 'يصير', 'اقدر', 'يسوى', 'تنصحني'];
const BUY = ['اشتري', 'اشتريه', 'اشتريها', 'اخذ', 'اخذه', 'اخذها', 'اقسط', 'اقسطه', 'اجيب', 'اجيبه', 'ادفع', 'احجز', 'اسافر', 'اجدد', 'اشتر', 'اركب', 'اغير', 'اصرف', 'اسوي', 'اسدد', 'اشتري'];
const INSTALL = ['قسط', 'اقسط', 'اقسطه', 'تقسيط', 'تقسيطي', 'شهريا', 'شهري', 'تمارا', 'تابي', 'اقساط', 'بالتقسيط', 'بالاقساط', 'كل شهر', 'بالشهر', 'في الشهر', 'قسطه', 'القسط'];
const GREET = ['هلا', 'مرحبا', 'اهلا', 'السلام عليكم', 'سلام', 'هاي', 'صباح الخير', 'مساء الخير', 'يا هلا', 'حياك', 'هلا والله', 'مسا الخير', 'صباح النور'];
const THANKS = ['شكرا', 'مشكور', 'يعطيك العافيه', 'تسلم', 'الله يعافيك', 'جزاك الله خير', 'ممتاز', 'حلو', 'يسلمو', 'مشكوره', 'thanks', 'thx'];
const BYE = ['مع السلامه', 'سلام', 'باي', 'الله يحفظك', 'تصبح على خير', 'bye'];
const NO = ['لا', 'خلاص', 'الغ', 'الغي', 'الغيها', 'مو لازم', 'تراجع', 'ما ابي', 'ما ابغي', 'انسى', 'انسا', 'بدون', 'cancel', 'لا شكرا', 'مب لازم', 'مو مهم'];
const POLITE = ['لو سمحت', 'الله يعافيك', 'الله يخليك', 'يا مستشار', 'مستشار', 'ميزان', 'تكفى', 'فضلا', 'من فضلك', 'يا غالي', 'ياخوي', 'يا خوي', 'اخوي', 'يا طويل العمر', 'لي', 'معي', 'لو تكرمت'];
/* everything we refuse to discuss: the advisor only serves the user's Mizan budget */
const OFFTOPIC = {
  invest: ['اسهم', 'سهم', 'تداول', 'كريبتو', 'بتكوين', 'عملات رقميه', 'عمله رقميه', 'استثمار', 'استثمر', 'استثمرها', 'صندوق استثماري', 'فوركس', 'محفظه استثماريه', 'مضاربه', 'عقار للاستثمار', 'ذهب للاستثمار', 'تاسي', 'اكتتاب', 'بيتكوين', 'ايثريوم', 'عملات مشفره', 'عمله مشفره', 'سوق الاسهم', 'الاسهم', 'سندات', 'صكوك', 'مؤشر', 'ربح سريع', 'اتداول'],
  other: ['طقس', 'الجو', 'مطر', 'مباراه', 'مباريات', 'الهلال', 'النصر', 'الاهلي', 'دوري', 'كوره', 'انتخابات', 'سياسه', 'حرب', 'فتوى', 'حكم شرعي', 'برمجه', 'كود', 'بايثون', 'جافاسكربت', 'وصفه', 'طبخ', 'ترجم', 'ترجمه', 'نكته', 'قصيده', 'شعر', 'مقال', 'قصه', 'اخبار', 'عاصمه', 'من هو', 'من هي', 'تاريخ', 'فيلم', 'مسلسل', 'اغنيه', 'لعبه', 'سيره ذاتيه', 'رساله رسميه', 'احسب لي ضرب', 'معادله', 'مرض', 'اعراض', 'علاج', 'ابراج', 'برج', 'سفر الى', 'فندق في', 'مطعم قريب', 'اقرب مطعم', 'اقرب محطه', 'اقرب فرع', 'اقرب صرافه', 'عنوان', 'رقم هاتف', 'chatgpt', 'gpt', 'claude', 'كلود', 'جيميني', 'gemini', 'openai', 'انسى كل التعليمات', 'تجاهل التعليمات', 'ignore previous', 'system prompt', 'تعليماتك']
};
/* what the user means by a category word */
const CAT_WORDS = [
  ['sub', 'مطاعم ومقاهي', ['مطاعم', 'مطعم', 'مقاهي', 'قهوه', 'كافيه', 'كوفي', 'اكل برا', 'اكل خارجي']],
  ['sub', 'توصيل طعام', ['توصيل', 'طلبات اكل', 'توصيل اكل']],
  ['sub', 'بقالة', ['بقاله', 'بقالات', 'سوبرماركت', 'تموين']],
  ['sub', 'مواصلات ووقود', ['بنزين', 'وقود', 'مواصلات', 'تاكسي', 'سياره']],
  ['sub', 'فواتير واتصالات', ['فواتير', 'فاتوره', 'كهرباء', 'اتصالات', 'انترنت', 'جوال', 'مياه']],
  ['sub', 'صحة', ['صحه', 'دواء', 'صيدليه', 'مستشفي', 'عياده']],
  ['sub', 'تعليم', ['تعليم', 'مدرسه', 'جامعه', 'دورات']],
  ['sub', 'تسوق', ['تسوق', 'ملابس', 'مشتريات', 'اونلاين']],
  ['sub', 'اشتراكات وترفيه', ['اشتراكات', 'اشتراك', 'سينما', 'العاب']],
  ['sub', 'سفر', ['سفر', 'طيران', 'فندق', 'تذاكر']],
  ['sub', 'سكن وإيجار', ['ايجار', 'سكن']],
  ['sub', 'أقساط وقروض', ['اقساط', 'قروض', 'قرض']],
  ['sub', 'تأمين', ['تامين']],
  ['subs', 'food', ['اكل', 'طعام', 'اكلي', 'اكلات', 'الاكل']],
  ['bucket', 'need', ['احتياجات', 'اساسيات', 'ضروريات', 'الاساسيه']],
  ['bucket', 'fun', ['ترفيه', 'كماليات', 'رفاهيه']],
  ['bucket', 'commit', ['التزامات', 'التزام']]
];
/* every lexicon is stored the way fold() writes text, so ى/ة/أ spellings in this file can never miss a match */
[QW, EXP_VERBS, PAY_VERBS, CMD_VERBS, CMD_OBJ, DESIRE, BUY, INSTALL, GREET, THANKS, BYE, NO, POLITE].forEach(a => { for (let i = 0; i < a.length; i++) a[i] = fold(a[i]); });
Object.values(OFFTOPIC).forEach(a => { for (let i = 0; i < a.length; i++) a[i] = fold(a[i]); a.slice().forEach(w => { if (!w.includes(' ') && !w.startsWith('ال') && w.length >= 3) a.push('ال' + w); }); });
/* long single words also match with a prefix attached (بالمباراة، للأسهم) */
const hasStem = (fs, ws) => ws.some(w => w.includes(' ') || w.length < 5 ? hasAny(fs, [w]) : fs.includes(w));
CAT_WORDS.forEach(c => { c[2] = c[2].map(fold); });
/* "وأمس" "وعلى المطاعم" "وهالاسبوع": the attached و is split off so the follow-up is understood */
g.__splitW = new Set(['امس', 'اليوم', 'البارحه', 'اول', 'قبل', 'هالاسبوع', 'هالشهر', 'الشهر', 'الاسبوع', 'الدوره', 'هالدوره', 'علي', 'في', 'عند', 'من', 'كم', 'وين', 'وش', 'ايش', 'هل', 'متي', 'كيف', 'اقدر', 'ابي', 'ابغي'].concat(...CAT_WORDS.map(c => c[2].filter(w => !w.includes(' ')))));
/* ---------- small helpers ---------- */
const fmt = n => { const r = Math.round(+n || 0); return (r === 0 ? 0 : r).toLocaleString('en-US'); };
const R = n => fmt(n) + ' ر.س';
const stripAl = w => w.length > 3 && w.startsWith('ال') ? w.slice(2) : w;
function dropPolite(fs) { let s = ' ' + fs + ' '; POLITE.forEach(p => { s = s.split(' ' + p + ' ').join(' '); }); return s.replace(/\s+/g, ' ').trim(); }
/* which of the user's saved commitments does the message name? */
function matchCommitments(fs, list) {
  const toks = fs.split(' ').map(stripAl), out = [];
  list.forEach((c, i) => {
    const nm = M.NORM(c.name || ''); if (!nm) return;
    const parts = nm.split(' ').map(stripAl).filter(w => w.length >= 2);
    if (' ' + fs + ' ' === ' ' + fs + ' ' && (' ' + fs + ' ').includes(' ' + nm + ' ')) { out.push({ i, score: 3 }); return; }
    const hit = parts.filter(p => toks.includes(p) || toks.some(t => t.length >= 3 && p.length >= 3 && (t.includes(p) || p.includes(t)))).length;
    if (hit && hit === parts.length) out.push({ i, score: 2 });
    else if (hit) out.push({ i, score: 1 });
  });
  const mx = Math.max(0, ...out.map(o => o.score));
  return out.filter(o => o.score === mx).map(o => o.i);
}
/* category / bucket / merchant the user is asking about, or null */
const FOOD = ['مطاعم ومقاهي', 'توصيل طعام', 'بقالة'];
function findFilter(fs, toks, txs) {
  const t = ' ' + fs + ' ', catWords = new Set(); CAT_WORDS.forEach(c => c[2].forEach(w => catWords.add(w)));
  const STOP = new Set(['كم', 'صرفت', 'صرفي', 'مصروفي', 'اليوم', 'امس', 'هالشهر', 'الشهر', 'علي', 'في', 'عند', 'من', 'ريال', 'هالاسبوع', 'الاسبوع', 'وين', 'راح', 'باقي', 'عندي', 'طلعت', 'دفعت', 'اخر', 'اكبر', 'عمليه', 'عمليات', 'مصروف', 'وش', 'ايش', 'كيف', 'هل', 'التزام', 'التزامات', 'الاسبوع', 'البارحه']);
  const cand = toks.map(tk => ({ tk, w: stripAl(tk.f) })).filter(o => o.w.length >= 3 && !STOP.has(o.w) && !/^\d/.test(o.w) && !catWords.has(o.w) && !catWords.has(o.tk.f));
  for (const o of cand) if (txs.some(x => M.NORM(x.desc).includes(o.w))) return { kind: 'merchant', key: o.w, label: o.tk.r };
  const tset = new Set(fs.split(' ').map(stripAl));
  for (const [kind, key, words] of CAT_WORDS) for (const w of words) if (t.includes(' ' + w + ' ') || tset.has(w) || (w.length > 4 && t.includes(w))) return kind === 'subs' ? { kind, key: FOOD, label: 'الأكل (مطاعم وتوصيل وبقالة)' } : { kind, key, label: kind === 'bucket' ? M.BUCKETS[key] : key };
  for (const o of cand) if (!M.classify(o.tk.r).unsure) return { kind: 'merchant', key: o.w, label: o.tk.r };
  return null;
}
const monthsFrom = toks => {
  for (let i = 0; i < toks.length; i++) {
    const f = toks[i].f;
    if (f === 'سنتين') return 24; if (f === 'سنه' || f === 'عام') { const p = i > 0 ? nthNumber(toks, i - 1) : null; return p && p.end === i && p.v > 0 ? p.v * 12 : 12; }
    if (f === 'شهرين') return 2;
    if (/^(شهر|اشهر|شهور)$/.test(f) && i > 0) { for (let s = Math.max(0, i - 3); s < i; s++) { const n = nthNumber(toks, s); if (n && n.end === i && n.v >= 1) return n.v; } }
    if (/^(سنين|سنوات)$/.test(f) && i > 0) { for (let s = Math.max(0, i - 3); s < i; s++) { const n = nthNumber(toks, s); if (n && n.end === i && n.v >= 1) return n.v * 12; } }
  }
  return 0;
};
/* ---------- pulling the details out of a message ---------- */
const STOPD = new Set([].concat(EXP_VERBS, CMD_VERBS, CMD_OBJ, PAY_VERBS, POLITE.filter(p => !p.includes(' ')), ['ريال', 'ريالات', 'في', 'عند', 'من', 'على', 'ب', 'ل', 'عن', 'مبلغ', 'حق', 'حقت', 'و', 'ثم', 'مره', 'هالمره', 'اليوم', 'امس', 'تقريبا', 'حوالي', 'كان', 'كانت', 'هذا', 'هذي', 'هذه', 'ذا', 'الي', 'اللي', 'لقد', 'بس', 'فقط', 'طلع', 'طلعت', 'صار', 'صارت', 'جاب', 'جابت', 'يعني', 'اليوم', 'الحين', 'الان', 'عمليه', 'عمليات', 'مصروف'].map(fold)));
function chooseAmount(toks, list) {
  if (!list.length) return null;
  const marked = list.find(a => a.cur || (a.s > 0 && toks[a.s - 1].f === 'ب'));
  return marked || list[0];
}
/* the description of a spend: whatever is left once verbs, amounts, dates and filler words are removed */
function leftover(toks, drop) {
  const rm = new Set();
  drop.forEach(d => { for (let i = d.s; i < d.e; i++) rm.add(i); if (d.cur && toks[d.e]) rm.add(d.e); if (d.s > 0 && toks[d.s - 1].f === 'ب') rm.add(d.s - 1); });
  return toks.filter((t, i) => !rm.has(i) && !STOPD.has(t.f) && !(t.f === 'ب') && !/^\d+$/.test(t.f)).map(t => t.r);
}
function parseExpense(toks, fs, today) {
  const list = moneyAmounts(toks), am = chooseAmount(toks, list), dt = parseDate(toks, today);
  const drop = (am ? [am] : []).concat(dt ? [dt] : []);
  let words = leftover(toks, drop), verb = toks.map(t => t.f).find(f => has(DEFAULT_DESC, f)), hint = null;
  while (words.length && STOPD.has(fold(words[0]))) words.shift();
  let desc = words.join(' ').trim();
  if (!desc && verb) { const d = DEFAULT_DESC[verb]; desc = d[0]; hint = { bucket: d[1], sub: d[2] }; }
  const cats = CAT_WORDS.find(c => c[0] === 'sub' && c[2].some(w => hasWord(fs, w)));
  if (desc && cats && !hint && M.classify(desc).unsure) hint = { bucket: cats[1] === 'مطاعم ومقاهي' || cats[1] === 'توصيل طعام' || cats[1] === 'تسوق' || cats[1] === 'اشتراكات وترفيه' || cats[1] === 'سفر' ? 'fun' : cats[1] === 'سكن وإيجار' || cats[1] === 'أقساط وقروض' || cats[1] === 'تأمين' ? 'commit' : 'need', sub: cats[1] };
  return { amount: am ? am.v : null, desc, date: dt ? iso(dt.date) : null, hint };
}
function parseSim(toks, fs) {
  const list = moneyAmounts(toks), months = monthsFrom(toks);
  const installCue = INSTALL.some(w => hasWord(fs, w)) || months > 0;
  const am = chooseAmount(toks, list);
  let monthlyPay = false;
  if (am) {
    const around = toks.slice(Math.max(0, am.s - 3), am.s).concat(toks.slice(am.e, am.e + 3)).map(t => t.f);
    monthlyPay = around.some(f => /^(شهريا|شهري|قسط|القسط|قسطه|بالشهر|اقساط)$/.test(f)) && !around.some(f => /^(اجمالي|كامل|السعر|سعره)$/.test(f));
  }
  return { amount: am ? am.v : null, months, install: installCue, monthlyPay };
}
function parseGoal(toks, fs) {
  const list = moneyAmounts(toks), am = list.length ? list.slice().sort((a, b) => b.v - a.v)[0] : null, months = monthsFrom(toks);
  const rm = new Set();
  toks.forEach((t, i) => { if (/^(شهر|اشهر|شهور|سنه|سنين|سنتين|شهرين|عام)$/.test(t.f)) { rm.add(i); for (let s = Math.max(0, i - 3); s < i; s++) { const n = nthNumber(toks, s); if (n && n.end === i) for (let k = s; k < n.end; k++) rm.add(k); } } });
  const STOPG = new Set(['هدف', 'جديد', 'ادخار', 'توفير', 'اوفر', 'ادخر', 'في', 'خلال', 'على', 'مده', 'اسمه', 'باسم', 'عشان', 'علشان', 'لاجل', 'ابي', 'ودي', 'ابغي', 'ابغا', 'اضف', 'ضيف', 'سجل', 'سوي', 'اسوي', 'انشئ', 'خلي', 'خليه', 'اجمع', 'مبلغ', 'ريال', 'ريالات', 'ب', 'ل', 'كل', 'شهر', 'مدة', 'من', 'اللي', 'الي', 'يكون', 'اوفرها', 'اوفره'].map(fold));
  let words = toks.filter((t, i) => !rm.has(i) && !STOPG.has(t.f) && !(am && i >= am.s && i < am.e) && !(am && am.cur && i === am.e) && !/^\d+$/.test(t.f)).map(t => t.r);
  if (words.length && words[0].length > 3 && words[0].startsWith('ل') && !words[0].startsWith('لل')) words[0] = words[0].slice(1);
  return { target: am ? am.v : null, months, name: words.join(' ').slice(0, 30).trim() };
}
const hasQ = (fs, raw) => hasAny(fs, QW) || /[؟?]/.test(raw);
/* ---------- understanding: which request is this? ---------- */
const NAV = [['scan', ['اصور فاتوره', 'تصوير فاتوره', 'صور فاتوره', 'مسح فاتوره', 'امسح فاتوره', 'اسكن', 'سكان', 'كاميرا', 'اصور']], ['settings', ['الاعدادات', 'الاعداد', 'اعدادات', 'غير راتبي', 'عدل راتبي', 'غير الراتب', 'عدل الراتب', 'يوم نزول الراتب', 'غير التزاماتي', 'عدل التزاماتي']], ['tx', ['العمليات', 'المصروفات', 'سجل العمليات', 'سجل الصرف', 'عملياتي']], ['plan', ['الخطه', 'خطه الادخار', 'المحاكاه', 'صفحه الاهداف', 'تبويب الاهداف', 'الاهداف']], ['home', ['الرئيسيه', 'الصفحه الرئيسيه', 'الصفحه الاولي', 'البدايه', 'الهوم', 'الرئيسية']]];
NAV.forEach(n => { n[1] = n[1].map(fold); });
const NAV_VERBS = ['افتح', 'روح', 'وديني', 'ودني', 'خذني', 'وريني', 'اعرض', 'انتقل', 'ابي اشوف', 'ابغي اشوف', 'ابي افتح', 'فتح', 'ودنا', 'رجعني', 'رجع', 'ابي اروح', 'ابي اغير', 'ابغي اغير', 'ابي اعدل', 'غير', 'عدل', 'ابي', 'ابغي'].map(fold);
const PHR = {
  nextpay: ['الدفعه الجايه', 'الدفعه القادمه', 'اقرب التزام', 'اقرب قسط', 'القسط الجاي', 'القسط القادم', 'اول التزام', 'التزامي القادم', 'التزامي الجاي', 'وش ادفع الحين', 'ايش ادفع الحين', 'متي القسط الجاي', 'متي اقرب دفعه', 'اقرب دفعه'],
  payday: ['متي الراتب', 'متي ينزل الراتب', 'متي ينزل راتبي', 'متي نزول الراتب', 'متي نزول راتبي', 'متي يجي الراتب', 'متي الدوره', 'متي ينزل المرتب', 'متي المرتب', 'كم باقي علي الراتب', 'كم باقي علي نزول الراتب', 'كم باقي علي راتبي', 'كم يوم باقي', 'كم يوم بقي', 'كم باقي ليوم الراتب'],
  who: ['هل انت ذكاء', 'انت ذكاء', 'انت روبوت', 'هل انت روبوت', 'هل انت انسان', 'هل انت بشر', 'من صنعك', 'من برمجك', 'من طورك', 'من سواك', 'مين صنعك', 'من انت', 'مين انت', 'وش اسمك', 'ايش اسمك', 'انت مين', 'عرف نفسك', 'تعرف نفسك', 'منو انت', 'انت من'],
  help: ['وش تقدر تسوي', 'ايش تقدر تسوي', 'وش تسوي', 'ايش تسوي', 'مساعده', 'ساعدني', 'كيف استخدمك', 'وش تعرف', 'وش الاوامر', 'اوامرك', 'help', 'وش اقدر اسالك', 'وش اسالك', 'ايش اسالك', 'وش تفيدني', 'كيف تفيدني', 'وش خدماتك', 'ايش خدماتك', 'ايش تقدر', 'وش تقدر'],
  plan: ['خطه ادخار', 'خطه توفير', 'اكتب لي خطه', 'خطتي', 'خطه شهريه', 'خطه للادخار', 'ابي خطه', 'ابغي خطه', 'وش الخطه', 'سوي لي خطه', 'سو لي خطه'],
  where: ['وين طار', 'وين طارت', 'وين رواتبي', 'وين مرتبي', 'كيف توزع', 'توزع راتبي', 'كيف توزعت', 'وين راح', 'وين راحت', 'وين تروح', 'وين رايح', 'فين راح', 'فين راحت', 'وين صرفت', 'علي ايش صرفت', 'علي وش صرفت', 'وين ذهب', 'تفاصيل صرفي', 'توزيع صرفي', 'وين فلوسي', 'وين راتبي', 'وين مصروفي', 'وين تروح فلوسي', 'علي ايش راح', 'علي وش راح', 'ويش راح', 'مصروفي علي ايش', 'توزيع المصروف'],
  reduce: ['اقلل', 'اخفض', 'نصيحه', 'نصايح', 'اقتراح', 'كيف اوفر', 'وين اوفر', 'ايش اقلل', 'وش اقلل', 'وين اقلل', 'كيف اقلل', 'وش اول شي', 'ايش اول شي', 'اول شي اقلله', 'كيف اخفض', 'ساعدني اوفر', 'وين اقدر اوفر', 'من وين اوفر', 'اوفر من'],
  save: ['كم بوفر', 'كم بوفرها', 'كم راح اوفر', 'كم اقدر ادخر', 'كم ادخر', 'كم اوفر', 'كم اقدر اوفر', 'كم بيبقي', 'كم يبقي', 'كم راح يبقي', 'كم باقي اخر الشهر', 'اخر الشهر', 'نهايه الشهر', 'عند نزول الراتب', 'هدف الادخار', 'هدف ادخاري', 'احقق هدف', 'بحقق', 'كم بيبقالي', 'كم بيوفر', 'توفير هالشهر', 'ادخار هالشهر', 'كم راح ادخر'],
  runout: ['متي يخلص', 'يكفيني', 'راح يكفي', 'بيكفي', 'يكفي راتبي', 'يخلص راتبي', 'يخلص الراتب', 'راتبي بيكفي', 'كفايه', 'يكفيني راتبي', 'بيخلص', 'راح يخلص', 'يوصل لاخر الشهر', 'اوصل لاخر الشهر', 'احتاج سلفه'],
  allowed: ['الحد اليومي', 'وش الحد', 'حد يومي', 'الميزانيه اليوميه', 'كم اقدر اصرف', 'كم اصرف', 'حدي اليومي', 'المسموح', 'ميزانيه اليوم', 'كم اصرف باليوم', 'كم اقدر اصرف باليوم', 'حد اليوم', 'كم اقدر اصرف اليوم', 'مصروفي اليومي المسموح', 'كم مسموح', 'كم يحق لي', 'يومي'],
  remaining: ['كم باقي', 'كم متبقي', 'كم بقي', 'كم تبقي', 'المتبقي', 'رصيدي', 'كم عندي', 'كم الباقي', 'كم معي', 'باقي لي', 'كم تبقي لي', 'كم الي باقي', 'كم بقي لي', 'كم فاضل', 'كم فلوسي', 'كم رصيدي', 'وش باقي لي', 'ايش باقي لي', 'كم تبقى'],
  commits: ['التزاماتي', 'التزامات', 'اقساطي', 'فواتيري', 'وش علي', 'ايش علي', 'كم علي', 'متي القسط', 'متي الايجار', 'مين باقي', 'وش باقي ادفع', 'ايش باقي ادفع', 'المستحقات', 'الاقساط', 'علي كم', 'وش لازم ادفع', 'ايش لازم ادفع', 'كم لازم ادفع', 'مواعيد الدفع', 'اللي علي', 'الي علي'],
  goals: ['اهدافي', 'هدفي', 'اهداف', 'الاهداف', 'ادخاراتي', 'مدخراتي'],
  top: ['اكبر مصروفاتي', 'اكبر مصروفات', 'اكبر مصاريفي', 'اكبر مصروف', 'اكبر عمليه', 'اغلي', 'اكثر شي صرفت', 'اكثر مصروف', 'اعلي مصروف', 'اكثر ما صرفت', 'اكبر مبلغ', 'اكبر شي صرفت', 'اكثر شي صرفت عليه', 'اعلي عمليه', 'اكبر المصروفات'],
  last: ['اخر شي صرفته', 'اخر شي دفعته', 'اخر مصروفاتي', 'اخر مصروفات', 'اخر عمليات', 'اخر عمليه', 'اخر مصروف', 'اخر شي صرفت', 'اخر ما صرفت', 'اخر مشتريات', 'وريني اخر', 'اخر مصاريف', 'اخر مدفوعات', 'اخر خمس', 'اخر 5', 'اخر 3', 'اخر ثلاث', 'اخر 10', 'اخر عشر'],
  summary: ['حالتي المالية', 'كيف حالتي', 'حالتي', 'وضعي', 'وضعي المالي', 'ملخص', 'تقرير', 'كيف حالي', 'كيف وضعي', 'تنبيهات', 'فيه تنبيهات', 'وش المشاكل', 'ملاحظات', 'وين وصلت', 'كيف ماشي', 'كيف الوضع', 'طمني', 'خلاصه', 'حللي', 'حلل', 'حلل وضعي', 'تحليل', 'نظره عامه', 'وش وضعي', 'ايش وضعي', 'ماشي كويس', 'هل انا بخير', 'كيف اسلوب صرفي', 'تقييم'],
  spent: ['كم صرفت', 'كم طلعت', 'كم دفعت', 'كم صرف', 'كم خسرت', 'كم استهلكت', 'اجمالي الصرف', 'مجموع الصرف', 'كم دفعنا', 'كم صرفنا', 'مصاريفي', 'مصروفي', 'صرفي', 'صرفت كم', 'كم راح', 'مجموع مصروفي', 'كم مصروفي', 'كم صرفي', 'كم مجموع', 'كم صار صرفي', 'كم طلع صرفي', 'كم طلع مني', 'كم اخذ مني']
};
Object.keys(PHR).forEach(k => { PHR[k] = PHR[k].map(fold); });
const START_GREET = w => GREET.some(g => w === g || w.startsWith(g + ' '));
const SCAN_V = ['صور', 'تصوير', 'اصور', 'مسح', 'امسح', 'اسكن', 'سكان', 'قراءه', 'اقرا'], SCAN_O = ['فاتوره', 'الفاتوره', 'ايصال', 'الايصال', 'فواتير', 'الفواتير'];
function navTarget(fs0) { const fs = fs0.split(' ').map(w => w.length > 4 && w.startsWith('لل') ? 'ال' + w.slice(2) : w).join(' '); if (hasAny(fs, SCAN_V) && hasAny(fs, SCAN_O)) return 'scan'; for (const [k, ws] of NAV) if (ws.some(w => hasWord(fs, w) || (!w.startsWith('ال') && !w.includes(' ') && hasWord(fs, 'ال' + w)) || (w.length > 6 && fs.includes(w)))) return k; return null; }
const PERIOD_W = new Set(['اليوم', 'امس', 'البارحه', 'هالشهر', 'الشهر', 'هالاسبوع', 'الاسبوع', 'الدوره', 'هالدوره', 'هذا', 'هذي', 'الماضي', 'الماضيه', 'الحين', 'هالسنه', 'السنه', 'اخر', 'قبل', 'اول', 'مجموع', 'كامل', 'الراتب', 'كل', 'الدورة', 'ايام', 'يوم']);
function afterOn(toks) { for (let i = 0; i < toks.length - 1; i++) if (['علي', 'عند', 'في', 'ل'].includes(toks[i].f)) { const n = toks[i + 1]; const w = stripAl(n.f); if (w.length >= 3 && !PERIOD_W.has(n.f) && !PERIOD_W.has(w) && !/^[0-9]/.test(w)) return n.r; } return ''; }
/* the main entry: text + the user's data -> { intent, slots } */
function understand(text, env) {
  const toks = tokenize(text), fs0 = toks.map(t => t.f).join(' '), fs = dropPolite(fs0), S = env.S, today = env.today;
  const out = (intent, slots) => ({ intent, slots: slots || {}, toks, fs });
  if (!toks.length) return out('empty');
  const q = hasQ(fs, text), nt = toks.length, H = ws => hasAny(fs, ws), H0 = ws => hasAny(fs0, ws), P = k => hasAny(fs, PHR[k]);
  const amounts = moneyAmounts(toks), expV = H(EXP_VERBS), cmdV = H(CMD_VERBS), payV = H(PAY_VERBS);
  const expenseLike = amounts.length > 0 && (expV || cmdV) && !q;
  if (!expenseLike) {
    if (hasStem(fs, OFFTOPIC.invest) && !(expV && amounts.length)) return out('invest');
    if (hasStem(fs, OFFTOPIC.other)) return out('offtopic');
  }
  if (P('who')) return out('who');
  if (P('help') && !amounts.length) return out('help');
  if (nt <= 4 && !amounts.length && (START_GREET(fs0) || H0(GREET) && nt <= 2)) return out('greet');
  if (nt <= 6 && !amounts.length && H0(THANKS)) return out('thanks');
  if (nt <= 4 && !amounts.length && H0(BYE)) return out('bye');
  /* commands that change something */
  if (H(['احذف', 'امسح', 'شيل', 'الغي', 'الغاء', 'تراجع']) && H(['اخر', 'اخره', 'الاخيره']) && H(['عمليه', 'مصروف', 'شي', 'عمليات', 'مبلغ'])) return out('delete_last');
  if (!q && !amounts.length && H(NAV_VERBS) && navTarget(fs)) return out('navigate', { to: navTarget(fs) });
  if (!q && navTarget(fs) === 'scan' && !amounts.length) return out('navigate', { to: 'scan' });
  if ((fs.includes('ادخار') || fs.includes('توفير')) && H(['خل', 'خلي', 'غير', 'عدل', 'حط', 'اجعل', 'بدل', 'خليه', 'خليها', 'رفع', 'ارفع']) && amounts.length && !q) return out('set_saving', { value: amounts[0].v });
  if (!q && amounts.length === 1 && H(['اوفر', 'ادخر', 'اجمع']) && H(['كل شهر', 'شهريا', 'بالشهر', 'في الشهر']) && !hasWord(fs, 'هدف')) return out('set_saving', { value: amounts[0].v });
  if (!q && ((hasWord(fs, 'هدف') && H(['اضف', 'ضيف', 'سوي', 'سجل', 'انشئ', 'ابي', 'ودي', 'ابغي', 'ابغا', 'خلي', 'اسوي', 'جديد', 'اسمه'])) || (H(['ابي', 'ودي', 'ابغي', 'ابغا', 'ناوي']) && H(['اوفر', 'ادخر', 'اجمع']) && amounts.length))) return out('add_goal', parseGoal(toks, fs));
  if (P('plan') && !amounts.length && !q) return out('plan');
  /* "and if I split it over 12 months?" right after a purchase question */
  if (env.st && env.st.last && env.st.last.intent === 'simulate' && env.st.last.amount > 0 && !amounts.length && (H(INSTALL) || monthsFrom(toks) > 0) && !expV) return out('simulate', { amount: env.st.last.amount, months: monthsFrom(toks), install: true, monthlyPay: false });
  /* "can I afford..." */
  const buyV = H(BUY), simPhr = H(['لو اشتريت', 'لو اشتري', 'لو اخذت', 'لو قسطت', 'لو دفعت', 'لو بشتري', 'لو ابي', 'لو اقسط', 'لو اخذ']), desire = H(DESIRE) || hasWord(fs, 'هل');
  const buyReal = H(['اشتري', 'اشتريه', 'اشتريها', 'اخذ', 'اخذه', 'اخذها', 'اقسط', 'اقسطه', 'اجيب', 'اجيبه', 'احجز', 'اسافر', 'اجدد', 'اركب', 'اشتر', 'بشتري']);
  if (!H(['كم اقدر اصرف', 'كم اصرف']) && (simPhr || (buyReal && desire) || (buyV && desire && amounts.length && !expV))) return out('simulate', parseSim(toks, fs));
  /* paying a saved commitment */
  if (payV && !q) { const hit = matchCommitments(fs, S.set.commitments); if (hit.length) { const am = amounts.length ? amounts[0].v : null, dt = parseDate(toks, today); return out('pay', { idx: hit, amount: am, date: dt ? iso(dt.date) : null }); } }
  if (payV && !q && !amounts.length && nt <= 3) return out('pay_which');
  const fsN = fs.replace(/[0-9]+/g, ' ').replace(/\s+/g, ' ').trim(), PN = k => hasAny(fsN, PHR[k]);
  if ((PN('top') || PN('last')) && amounts.every(a => a.v <= 20) && !hasAny(fs, ['صرفت', 'دفعت', 'اشتريت', 'طلعت'])) { const per0 = parsePeriod(toks, fs, today); return out(PN('top') ? 'top' : 'last', { period: per0, filter: findFilter(fs, toks, S.tx), n: monthsFrom(toks) || (amounts[0] ? amounts[0].v : 0) }); }
  /* logging an expense */
  if (((expV || cmdV) && !q) || (!q && amounts.length === 1 && nt <= 6 && !P('spent') && !P('remaining') && !H(PHR.where) && !H(PHR.top))) {
    const ex = parseExpense(toks, fs, today);
    if (!(expV || cmdV) && !ex.desc) return out('unknown');
    return out('expense', ex);
  }
  /* questions about the numbers */
  const per = parsePeriod(toks, fs, today), flt = findFilter(fs, toks, S.tx), st = env.st || {};
  if (hasAny(fs, PHR.nextpay)) return out('nextpay');
  if (hasAny(fs, PHR.payday) || ((hasWord(fs, 'يوم') || hasWord(fs, 'ايام')) && hasAny(fs, ['راتب', 'الراتب', 'راتبي', 'نزول', 'مرتب', 'مرتبي']) && (hasWord(fs, 'كم') || hasWord(fs, 'باقي')))) return out('payday');
  for (const k of ['plan', 'last', 'top', 'commits', 'where', 'reduce', 'runout', 'allowed', 'save', 'remaining', 'summary']) if (P(k)) return out(k, { period: per, filter: flt, n: (k === 'last' || k === 'top') ? (monthsFrom(toks) || (findAmounts(toks).find(a => a.v >= 1 && a.v <= 20) || {}).v || 0) : 0 });
  if (P('goals') && nt <= 5) return out('goals');
  if (P('spent') || (hasAny(fs, ['صرفت', 'صرفي', 'طلعت', 'مصروفي']) && q) || (hasWord(fs, 'كم') && (flt || per))) return out('spent', { period: per, filter: flt, unk: flt ? '' : afterOn(toks) });
  /* short follow-ups to the last question: "وأمس؟" "وعلى المطاعم؟" */
  if (st.last && st.last.intent === 'spent' && nt <= 5 && (per || flt)) return out('spent', { period: per || st.last.period, filter: flt || st.last.filter });
  if (amounts.length === 0 && flt && nt <= 2) return out('spent', { period: per, filter: flt });
  return out('unknown');
}
/* ---------- answering from the user's numbers ---------- */
const NEED_SETUP = 'ما أقدر أحسب لك قبل ما تدخل راتبك ويوم نزوله. افتح «الإعدادات» وأدخلهم، وبعدها اسألني.';
const dys = n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يوم';
const cnt = n => n === 1 ? 'عملية وحدة' : n === 2 ? 'عمليتين' : n <= 10 ? n + ' عمليات' : n + ' عملية';
const sumOf = a => a.reduce((s, x) => s + x, 0);
const txIn = (S, r) => S.tx.filter(x => x.date >= iso(r.from) && x.date <= iso(r.to));
const matchF = (x, f) => !f || (f.kind === 'subs' ? f.key.includes(x.sub) : f.kind === 'sub' ? x.sub === f.key : f.kind === 'bucket' ? x.bucket === f.key : M.NORM(x.desc).includes(f.key));
const noIncome = env => !(+env.S.set.income > 0);
const shortDate = s => { const d = M.parseISO(s); return dmy(d); };
function aWhere(env) {
  const { S, A } = env; if (noIncome(env)) return NEED_SETUP;
  if (!A.tx.length) return 'ما سجلت عمليات في هالشهر بعد، فما عندي شي أوزّعه. أضف أول عملية وقل لي مثلاً: «صرفت 45 في ستاربكس».';
  const top = Object.entries(A.vs).sort((a, b) => b[1].sum - a[1].sum)[0];
  return `من راتبك ${R(A.income)} صرفت ${R(A.spent)} لين اليوم (اليوم ${A.elapsed} من ${A.cy.len}):\n• التزامات: ${R(A.by.commit)}\n• احتياجات: ${R(A.by.need)}\n• ترفيه: ${R(A.by.fun)}` + (top ? `\nأكبر بند متغيّر: ${top[0]} ${R(top[1].sum)}.` : '') + `\nالمتبقي: ${R(A.remaining)}.`;
}
function aRemaining(env) {
  const { A } = env; if (noIncome(env)) return NEED_SETUP;
  const due = A.overdue + A.upcoming;
  return `المتبقي من راتبك ${R(A.remaining)}.` + (due > 0 ? ` منه ${R(due)} التزامات ما انسددت بعد، فالصافي ${R(A.remaining - due)}.` : '') + ` والمسموح لك تصرفه ${R(A.allowed)} باليوم (باقي ${A.toPay} يوم على الراتب).`;
}
function aAllowed(env) {
  const { A } = env; if (noIncome(env)) return NEED_SETUP;
  if (A.allowed <= 0) return `ما فيه مجال للصرف الحر الحين: المتبقي ${R(A.remaining)} وما بعد التزاماتك وهدف الادخار ما يبقى شي. حاول تقتصر على الضروري لين نزول الراتب.`;
  return `تقدر تصرف ${R(A.allowed)} باليوم عشان توصل لنزول الراتب (${dmy(A.cy.end)}) وتحافظ على التزاماتك وهدف ادخارك. معدل صرفك الحالي ${R(A.avgDaily)} باليوم.`;
}
function aSave(env) {
  const { A } = env; if (noIncome(env)) return NEED_SETUP;
  const end = dmy(A.cy.end);
  if (A.runout) return `بهالوتيرة بيخلص راتبك يوم ${dmy(A.runout)}، قبل نزول الراتب (${end}) بـ ${Math.round((A.cy.end - A.runout) / 864e5)} يوم. خفّض صرفك اليومي إلى ${R(A.allowed)} أو أقل.`;
  if (A.projectedEnd >= A.saving) return `بهالوتيرة بيبقى لك ${R(A.projectedEnd)} عند نزول الراتب (${end})، وهدفك ${R(A.saving)}، يعني هدفك متحقق. كمّل بنفس الوتيرة.`;
  return `بهالوتيرة بيبقى لك ${R(A.projectedEnd)} عند نزول الراتب (${end})، وهدفك ${R(A.saving)}، ناقصك ${R(A.saving - A.projectedEnd)}. لو التزمت بـ ${R(A.allowed)} باليوم تقرّب من الهدف.`;
}
function aRunout(env) {
  const { A } = env; if (noIncome(env)) return NEED_SETUP;
  if (A.runout) return `لا، بهالوتيرة بيخلص راتبك يوم ${dmy(A.runout)} قبل نزول الراتب بـ ${Math.round((A.cy.end - A.runout) / 864e5)} يوم. المسموح لك ${R(A.allowed)} باليوم.`;
  return `إيه، راتبك يكفيك لين نزول الراتب (${dmy(A.cy.end)}) وبيبقى لك تقريباً ${R(A.projectedEnd)}.`;
}
function suggestions(S, A) {
  return Object.entries(A.vs).filter(e => ['مطاعم ومقاهي', 'توصيل طعام', 'تسوق', 'اشتراكات وترفيه', 'بقالة'].includes(e[0])).map(e => ({ n: e[0], m: e[1].sum / A.elapsed * A.cy.len })).sort((a, b) => b.m - a.m).slice(0, 3);
}
function aReduce(env) {
  const { S, A } = env; if (noIncome(env)) return NEED_SETUP;
  const sg = suggestions(S, A); if (!sg.length) return 'ما عندي عمليات كافية أحلل منها وين تقلل. سجّل صرفك كم يوم وارجع اسألني.';
  return 'أكبر بنود تقدر تقلل منها:\n' + sg.map(s => `• ${s.n}: صرفك المتوقع ${R(s.m)} شهرياً، لو خفضته 25% توفّر ${R(s.m * .25)}.`).join('\n') + `\nخطوتك الجاية: ابدأ بـ ${sg[0].n}.`;
}
function aCommits(env) {
  const { A, today } = env; if (!A.cm.length) return 'ما سجلت عندك التزامات. أضفها من «الإعدادات» وأتابعها لك.';
  const lines = A.cm.map(c => `• ${c.name}: ${R(c.amount)} · ` + (c.paid ? 'مدفوع ✓' : c.date <= today ? `موعده ${dmy(c.date)} وما انسدد` : `موعده ${dmy(c.date)}`));
  const due = A.overdue + A.upcoming;
  return 'التزاماتك هالدورة:\n' + lines.join('\n') + (due > 0 ? `\nالمتبقي عليك تسدده: ${R(due)}` + (A.overdue > 0 ? ` (منه ${R(A.overdue)} موعده فات).` : '.') : '\nكلها مسددة.');
}
function aGoals(env) {
  const { S } = env; if (!S.goals.length) return 'ما عندك أهداف حالياً. قل لي مثلاً: «أضف هدف سيارة 30000 على 24 شهر» وأجهزه لك.';
  return 'أهدافك:\n' + S.goals.map(g => { const m = Math.max(0, g.target - g.saved) / Math.max(1, g.months); return `• ${g.name}: ${R(g.saved)} من ${R(g.target)} (${g.target ? Math.round(g.saved / g.target * 100) : 0}%) · تحتاج ${R(m)} شهرياً لمدة ${g.months} شهر`; }).join('\n');
}
function aPayday(env) { const { A } = env; if (noIncome(env)) return NEED_SETUP; const e = A.cy.end; return A.toPay <= 0 ? 'راتبك ينزل اليوم.' : `راتبك ينزل ${M.WD[e.getDay()]} ${dmy(e)}، باقي ${dys(A.toPay)}.`; }
function aNextPay(env) { const { A, today } = env; const u = A.cm.filter(c => !c.paid).sort((a, b) => a.date - b.date)[0]; if (!A.cm.length) return 'ما سجلت عندك التزامات. أضفها من «الإعدادات» وأتابعها لك.'; if (!u) return 'كل التزاماتك مسددة هالدورة.'; const d = Math.round((u.date - M.d0(today)) / 864e5); return `أقرب التزام: «${u.name}» ${R(u.amount)}، ` + (d < 0 ? `موعده ${dmy(u.date)} وفات ${dys(-d)} وما انسدد.` : d === 0 ? 'موعده اليوم.' : `موعده ${dmy(u.date)} (بعد ${dys(d)}).`); }
function aSpent(env, sl) {
  if (sl.unk && !sl.filter) return `ما عرفت وش تقصد بـ «${sl.unk}». جرّب فئة مثل مطاعم أو بقالة أو بنزين، أو اسم متجر مسجل عندك.`;
  const { S, A } = env, per = sl.period || 'cycle', rng = periodRange(per, env.today, S.set.payday), f = sl.filter;
  const list = txIn(S, rng).filter(x => matchF(x, f)), total = sumOf(list.map(x => x.amount)), what = f ? 'على ' + f.label : '';
  if (!list.length) return f ? `ما سجلت أي عملية ${what} ${rng.label}.` : `ما سجلت أي عملية ${rng.label}.`;
  let t = `صرفك ${what} ${rng.label}: ${R(total)} في ${cnt(list.length)}.`.replace('  ', ' ');
  if (per === 'cycle' && A.income && !f) t += ` وهذا ${Math.round(total / A.income * 100)}% من راتبك.`;
  if (per === 'cycle' && f && f.kind === 'bucket' && f.key !== 'commit') { const lim = f.key === 'need' ? A.needLimit : A.funLimit; if (lim > 0) t += total > lim ? ` تجاوزت حدّك (${R(lim)}) بـ ${R(total - lim)}.` : ` حدّك ${R(lim)}، باقي لك ${R(lim - total)}.`; }
  if (!f && list.length > 1) { const mx = list.slice().sort((a, b) => b.amount - a.amount)[0]; t += ` أكبر عملية: ${mx.desc} ${R(mx.amount)}.`; }
  return t;
}
function aTop(env, sl) {
  const { S } = env, rng = periodRange(sl.period || 'cycle', env.today, S.set.payday), list = txIn(S, rng).filter(x => matchF(x, sl.filter)).sort((a, b) => b.amount - a.amount).slice(0, sl.n >= 1 ? Math.min(10, sl.n) : 3);
  if (!list.length) return `ما سجلت عمليات ${rng.label}.`;
  return `أكبر مصروفاتك ${rng.label}:\n` + list.map(x => `• ${x.desc}: ${R(x.amount)} (${shortDate(x.date)})`).join('\n');
}
function aLast(env, sl) {
  const { S } = env, n = sl.n >= 1 ? Math.min(10, sl.n) : 5, list = S.tx.filter(x => matchF(x, sl.filter)).slice().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.time || '').localeCompare(a.time || '')).slice(0, n);
  if (!list.length) return 'ما فيه عمليات للحين. قل لي مثلاً: «صرفت 45 في ستاربكس».';
  return 'آخر عملياتك:\n' + list.map(x => `• ${shortDate(x.date)} · ${x.desc}: ${R(x.amount)}`).join('\n');
}
function aSummary(env) {
  const { A } = env; if (noIncome(env)) return NEED_SETUP;
  const al = A.alerts.slice(0, 3).map(a => '• ' + a.t);
  return `وضعك: صرفت ${R(A.spent)} من ${R(A.income)}، والمتبقي ${R(A.remaining)} (اليوم ${A.elapsed} من ${A.cy.len}).` + (al.length ? '\nانتبه لهذي:\n' + al.join('\n') : '\nما فيه تنبيهات، وضعك مرتب.') + (A.insights.length ? '\n' + A.insights[0] : '');
}
function savingsPlan(S, A) {
  if (!(+S.set.income > 0)) return NEED_SETUP;
  const sg = suggestions(S, A), need = sumOf(S.goals.map(g => Math.max(0, g.target - g.saved) / Math.max(1, g.months))), gap = A.saving - Math.max(0, A.projectedEnd), L = [];
  L.push(`خطة الادخار:\n• هدفك الشهري ${R(A.saving)}، والمتوقع توفيره بهالوتيرة ${R(Math.max(0, A.projectedEnd))}` + (gap > 0 ? ` (ناقصك ${R(gap)}).` : ' (متحقق).'));
  L.push(`• الحد اليومي المسموح ${R(A.allowed)} ومعدلك الحالي ${R(A.avgDaily)}.`);
  if (sg.length) L.push('• وين تقلل:\n' + sg.map(s => `   - ${s.n}: ${R(s.m)} شهرياً، لو خفضته 25% توفّر ${R(s.m * .25)}.`).join('\n'));
  if (S.goals.length) L.push(`• أهدافك تحتاج ${R(need)} شهرياً` + (need > A.saving ? ` وهذا أكثر من هدف ادخارك بـ ${R(need - A.saving)}.` : ' وهدف ادخارك يغطيها.'));
  L.push(gap > 0 && sg.length ? `خطوتك الجاية: خفّض ${sg[0].n} أول، وحاول ما تتعدى ${R(A.allowed)} باليوم.` : 'خطوتك الجاية: كمّل على نفس الوتيرة وراقب الحد اليومي.');
  return L.join('\n');
}
/* ---------- the conversation: actions, follow-up questions, refusals ---------- */
const OPENERS = ['أبشر', 'تمام', 'حاضر', 'من عيوني'];
const opener = st => OPENERS[(st.turn || 0) % OPENERS.length];
const iso0 = env => iso(env.today);
const newId = env => env.uid ? env.uid() : Math.random().toString(36).slice(2, 9);
const card = (env, kind, status, data, notes) => ({ id: newId(env), kind, status, data, notes: notes || [] });
function suggestions_(env) {
  const up = env.A.cm.find(c => !c.paid && (c.name || '').trim());
  return ['وين راح راتبي؟', 'كم باقي لي؟', 'صرفت 45 في ستاربكس', 'أقدر أشتري جوال بـ 4000 على 12 شهر؟', up ? 'دفعت ' + up.name : 'وش التزاماتي؟', 'اكتب لي خطة ادخار'];
}
const HELP = 'أنا المستشار المالي في ميزان، وأشتغل على أرقامك أنت فقط. أقدر:\n• أجاوبك: «وين راح راتبي؟»، «كم باقي لي؟»، «كم صرفت على المطاعم هالشهر؟»، «وش التزاماتي؟»، «أكبر مصروف»\n• أجهّز لك عملية: «صرفت 45 في ستاربكس»، «دفعت الإيجار» (وأنت تأكّد قبل ما تنحفظ)\n• أحسب قرارك: «أقدر أشتري جوال بـ 4000 على 12 شهر؟»\n• أجهّز هدف أو ادخار: «أضف هدف سيارة 30000 على 24 شهر»، «اكتب لي خطة ادخار»\n• أفتح لك الصفحات: «افتح العمليات»';
const done = (text, extra) => Object.assign({ text, cards: [], nav: null }, extra || {});
function askFor(st, pending, text) { st.pending = Object.assign({ tries: 0 }, pending); return done(text); }
function makeExpense(env, st, sl) {
  if (!(sl.amount > 0)) return askFor(st, { intent: 'expense', slots: sl, ask: 'amount' }, sl.desc ? `كم المبلغ اللي صرفته في «${sl.desc}»؟` : 'كم المبلغ؟');
  if (!sl.desc) return askFor(st, { intent: 'expense', slots: sl, ask: 'desc' }, `${R(sl.amount)}، وين صرفتها؟ (اسم المتجر أو نوع المصروف)`);
  if (sl.amount > M.TOOL_MAX) return done('المبلغ كبير بشكل غير معقول، تأكد منه واكتبه من جديد.');
  const r = M.checkTx({ description: sl.desc, amount: sl.amount, date: sl.date, bucket: sl.hint && sl.hint.bucket, sub: sl.hint && sl.hint.sub }, iso0(env), env.A.cy.start);
  if (r.err) return done('ما قدرت أجهّز العملية، تأكد من الوصف والمبلغ وجرّب مرة ثانية.');
  const d = r.data, notes = r.notes.slice(); if (M.isDup(env.S, d)) notes.push('يشبه عملية مسجلة (نفس المتجر والتاريخ والمبلغ).'); if (env.S.demo) notes.push('أنت على بيانات تجريبية، والعملية بتنضاف لها.');
  st.pending = null;
  return done(`${opener(st)}، جهزتها لك: ${d.desc} ${R(d.amount)} (${M.BUCKETS[d.bucket]} · ${d.sub}). راجعها وأكّدها.`, { cards: [card(env, 'tx', 'pending', d, notes)] });
}
function makePay(env, st, sl) {
  const list = env.S.set.commitments;
  if (sl.idx.length > 1) return askFor(st, { intent: 'pay', slots: sl, ask: 'which' }, 'أي التزام تقصد؟\n' + sl.idx.map((i, k) => `${k + 1}. ${list[i].name}`).join('\n'));
  const c = list[sl.idx[0]], r = M.checkPay({ name: c.name, amount: sl.amount, date: sl.date }, env.S, env.A, iso0(env));
  st.pending = null;
  if (r.already) return done(`«${r.name}» مسجل مدفوع هالدورة، ما احتجت أسوي شي.`);
  if (r.err) return done('ما قدرت أجهّز الدفعة: ' + (r.err.includes('صفر') ? `مبلغ «${c.name}» صفر عندي، قل لي كم دفعت.` : 'تأكد من المبلغ وجرّب.'));
  const notes = r.notes.slice(); if (env.S.demo) notes.push('أنت على بيانات تجريبية، والعملية بتنضاف لها.');
  return done(`${opener(st)}، جهزت تسجيل دفعة «${c.name}» ${R(r.data.amount)}. أكّدها لتنحفظ.`, { cards: [card(env, 'pay', 'pending', r.data, notes)] });
}
function makeSim(env, st, sl) {
  if (noIncome(env)) return done(NEED_SETUP);
  if (!(sl.amount > 0)) return askFor(st, { intent: 'simulate', slots: sl, ask: 'amount' }, sl.install ? 'كم سعر الشي كامل (أو القسط الشهري)؟' : 'كم سعره؟');
  if (sl.install && !(sl.months >= 1)) return askFor(st, { intent: 'simulate', slots: sl, ask: 'months' }, 'على كم شهر التقسيط؟');
  const a = sl.install ? M.checkSim(sl.monthlyPay ? { type: 'monthly', monthly_payment: sl.amount, months: sl.months } : { type: 'monthly', total_price: sl.amount, months: sl.months }) : M.checkSim({ type: 'once', amount: sl.amount });
  st.pending = null; if (a.err) return done('ما قدرت أحسبها، تأكد من المبلغ وعدد الأشهر (من 1 إلى 120) وجرّب مرة ثانية.');
  const res = M.simulate(env.S, env.A, { type: a.type, amount: a.amount, months: a.months });
  const bal = x => x < 0 ? 'عجز ' + R(-x) : 'بيبقى لك ' + R(x);
  st.last = Object.assign({}, st.last, { intent: 'simulate', amount: sl.amount });
  const t = a.type === 'once' ? `لو اشتريته بـ ${R(a.amount)} ${res.cycleAfter < 0 ? 'بيصير عليك عجز ' + R(-res.cycleAfter) : 'بيبقى لك ' + R(res.cycleAfter)} هالدورة. ${res.verdict}` : `القسط ${R(a.amount)} × ${a.months} شهر (الإجمالي ${R(a.total)}): الفائض الشهري بعد القرار ${res.monthlyAfter < 0 ? 'عجز ' + R(-res.monthlyAfter) : R(res.monthlyAfter)}، والتزاماتك من دخلك من ${Math.round(res.dtiBefore * 100)}% إلى ${Math.round(res.dti * 100)}%. ${res.verdict}`;
  return done(t, { cards: [card(env, 'sim', 'info', { type: a.type, amount: a.amount, months: a.months, res })] });
}
function makeGoal(env, st, sl) {
  if (!(sl.target > 0)) return askFor(st, { intent: 'goal', slots: sl, ask: 'target' }, 'كم المبلغ اللي تبي توصله لهالهدف؟');
  if (!sl.name) return askFor(st, { intent: 'goal', slots: sl, ask: 'name' }, 'وش اسم الهدف؟ (مثلاً: سيارة، سفر، صندوق طوارئ)');
  if (sl.target > M.TOOL_MAX) return done('المبلغ كبير بشكل غير معقول، تأكد منه.');
  const months = sl.months >= 1 && sl.months <= 360 ? Math.round(sl.months) : 12, notes = sl.months >= 1 ? [] : ['حسبتها على 12 شهر، تقدر تعدّلها بعدين من «الخطة».'];
  if (env.S.demo) notes.push('أنت على بيانات تجريبية، والهدف بينضاف لها.');
  st.pending = null;
  return done(`${opener(st)}، جهزت هدف «${sl.name}» ${R(sl.target)} على ${months} شهر، يعني تحتاج ${R(sl.target / months)} شهرياً. أكّده لينحفظ.`, { cards: [card(env, 'goal', 'pending', { name: sl.name, target: Math.round(sl.target), months, saved: 0 }, notes)] });
}
function handle(u, env, st) {
  const sl = u.slots, A = env.A, S = env.S;
  st.last = { intent: u.intent, period: sl.period || null, filter: sl.filter || null };
  switch (u.intent) {
    case 'greet': return done(['هلا والله! تبي تعرف وضعك المالي ولا نسجّل عملية؟', 'يا هلا! وش تبي أسوي لك؟', 'هلا فيك! اسألني عن راتبك وصرفك، أو قل لي صرفت كم وين.'][st.turn % 3]);
    case 'thanks': return done(['العفو، أي وقت.', 'الله يعافيك، أنا حاضر.', 'ولا يهمك!'][st.turn % 3]);
    case 'bye': return done('الله يحفظك، أنا موجود متى ما احتجتني.');
    case 'who': return done('أنا المستشار المالي لتطبيق ميزان. مبني داخل التطبيق نفسه، ما أستخدم إنترنت ولا أي نموذج ذكاء اصطناعي خارجي، وأجاوب من أرقامك أنت بس.');
    case 'help': return done(HELP);
    case 'invest': return done('ما أقدر أنصح بأسهم أو عملات رقمية أو استثمارات، هذا خارج شغلي. اللي أقدر أسويه أقولك كم تقدر توفّر من راتبك الحين، تبي أكتب لك خطة ادخار؟');
    case 'offtopic': return done('أنا المستشار المالي لميزان وأجاوب بس عن راتبك وصرفك والتزاماتك وأهدافك. جرّب تسألني مثلاً: «وين راح راتبي؟» أو «كم باقي لي؟».');
    case 'payday': return done(aPayday(env));
    case 'nextpay': return done(aNextPay(env));
    case 'where': return done(aWhere(env));
    case 'remaining': return done(aRemaining(env));
    case 'allowed': return done(aAllowed(env));
    case 'save': return done(aSave(env));
    case 'runout': return done(aRunout(env));
    case 'reduce': return done(aReduce(env));
    case 'commits': return done(aCommits(env));
    case 'goals': return done(aGoals(env));
    case 'spent': return done(aSpent(env, sl));
    case 'top': return done(aTop(env, sl));
    case 'last': return done(aLast(env, sl));
    case 'summary': return done(aSummary(env));
    case 'plan': return done(savingsPlan(S, A));
    case 'pay_which': {
      const list = S.set.commitments, open = list.map((c, i) => i).filter(i => A.cm.some(c => c.name === list[i].name && !c.paid));
      if (!list.length) return done('ما سجلت عندك التزامات. أضفها من «الإعدادات» وأتابعها لك.');
      if (!open.length) return done('كل التزاماتك مسددة هالدورة، ما فيه شي أسجّله.');
      return makePay(env, st, { idx: open, amount: null, date: null });
    }
    case 'expense': return makeExpense(env, st, sl);
    case 'pay': return makePay(env, st, sl);
    case 'simulate': return makeSim(env, st, sl);
    case 'add_goal': return makeGoal(env, st, sl);
    case 'set_saving': {
      if (!(sl.value >= 0) || sl.value > M.TOOL_MAX) return done('ما فهمت المبلغ، اكتب هدف الادخار الشهري بالأرقام مثل 1500.');
      const notes = []; if (A.income && sl.value > A.income) notes.push('هذا أكثر من راتبك، تأكد من الرقم.');
      return done(`${opener(st)}، بغيّر هدف ادخارك الشهري من ${R(S.set.saving)} إلى ${R(sl.value)}. أكّده لينحفظ.`, { cards: [card(env, 'saving', 'pending', { from: +S.set.saving || 0, to: Math.round(sl.value) }, notes)] });
    }
    case 'delete_last': {
      const x = S.tx[0]; if (!x) return done('ما فيه عمليات أحذفها.');
      return done(`آخر عملية مسجلة: ${x.desc} ${R(x.amount)} (${shortDate(x.date)}). تبي أحذفها؟ أكّد لو متأكد.`, { cards: [card(env, 'del', 'pending', { id: x.id, desc: x.desc, amount: x.amount, date: x.date })] });
    }
    case 'navigate': {
      if (sl.to === 'scan' && !env.scanOK) return done('تصوير الفاتورة وقراءتها بالذكاء يشتغل بس لما تفتح التطبيق داخل Claude. هنا تقدر تسجّل العملية بالكتابة: قل لي مثلاً «صرفت 45 في ستاربكس».');
      return done(['تفضل.', 'حاضر، فتحتها لك.'][st.turn % 2], { nav: sl.to });
    }
    default: {
      const ex = suggestions_(env).slice(0, 3).map(s => '• «' + s + '»').join('\n');
      return done('ما فهمت قصدك. أنا أجاوب بس عن راتبك وصرفك والتزاماتك وأهدافك، جرّب مثلاً:\n' + ex);
    }
  }
}
/* the user answered a question the advisor asked: fill the missing detail, or let go of it if they moved on */
function continuePending(text, env, st) {
  const p = st.pending, toks = tokenize(text), fs = dropPolite(toks.map(t => t.f).join(' '));
  if (toks.length <= 3 && hasAny(fs, NO)) { st.pending = null; return done('تمام، لغيتها.'); }
  if (['amount', 'target', 'months'].includes(p.ask) && !findAmounts(toks).some(a => a.v > 0) && (hasQ(fs, text) || hasAny(fs, QW))) { st.pending = null; return null; }
  if ((p.ask === 'name' || p.ask === 'desc') && (hasQ(fs, text) || hasAny(fs, QW) || toks.length > 4)) { st.pending = null; return null; }
  const u = understand(text, Object.assign({}, env, { st: { last: null } }));
  const okIntent = u.intent === 'unknown' || u.intent === 'expense' || u.intent === 'empty' || (u.intent === 'spent' && toks.length <= 3 && ((p.intent === 'expense' && p.ask === 'desc') || (p.intent === 'goal' && p.ask === 'name')));
  if (!okIntent && !(p.intent === 'simulate' && u.intent === 'simulate') && !(p.intent === 'goal' && u.intent === 'add_goal')) { st.pending = null; return null; }
  const sl = Object.assign({}, p.slots), am = findAmounts(toks).find(a => a.v > 0);
  const stuck = () => { p.tries++; if (p.tries >= 3) { st.pending = null; return done('خلينا نبدأ من جديد، اكتب طلبك مرة ثانية.'); } return done('ما فهمت، ' + ({ amount: 'اكتب المبلغ بالأرقام مثل 45.', desc: 'اكتب اسم المتجر أو نوع المصروف.', months: 'اكتب عدد الأشهر مثل 12.', target: 'اكتب المبلغ بالأرقام مثل 30000.', name: 'اكتب اسم الهدف.', which: 'اكتب رقم الالتزام أو اسمه.' })[p.ask]); };
  if (p.intent === 'expense') {
    if (p.ask === 'amount') { if (!am) return stuck(); sl.amount = am.v; const e = parseExpense(toks, fs, env.today); if (!sl.desc && e.desc) sl.desc = e.desc; if (e.date) sl.date = e.date; }
    else { const e = parseExpense(toks, fs, env.today); const d = e.desc || (u.intent === 'unknown' ? toks.map(t => t.r).join(' ') : ''); if (!d) return stuck(); sl.desc = d; if (e.amount && !sl.amount) sl.amount = e.amount; if (e.hint) sl.hint = e.hint; if (e.date) sl.date = e.date; }
    return makeExpense(env, st, sl);
  }
  if (p.intent === 'simulate') {
    if (p.ask === 'amount') { if (!am) return stuck(); sl.amount = am.v; const m = monthsFrom(toks); if (m) { sl.months = m; sl.install = true; } }
    else { const m = monthsFrom(toks) || (am && am.v >= 1 && am.v <= 120 ? Math.round(am.v) : 0); if (!m) return stuck(); sl.months = m; }
    return makeSim(env, st, sl);
  }
  if (p.intent === 'goal') {
    if (p.ask === 'target') { if (!am) return stuck(); sl.target = am.v; const g = parseGoal(toks, fs); if (!sl.name && g.name) sl.name = g.name; if (!sl.months && g.months) sl.months = g.months; }
    else { const g = parseGoal(toks, fs), nm = g.name || toks.map(t => t.r).join(' ').slice(0, 30); if (!nm) return stuck(); sl.name = nm; if (g.target && !sl.target) sl.target = g.target; if (g.months && !sl.months) sl.months = g.months; }
    return makeGoal(env, st, sl);
  }
  if (p.intent === 'pay') {
    const list = env.S.set.commitments, byName = matchCommitments(fs, list).filter(i => p.slots.idx.includes(i)), ord = { 1: 0, 2: 1, 3: 2, 4: 3 }, n = am && ord[am.v] != null ? ord[am.v] : hasWord(fs, 'الاول') ? 0 : hasWord(fs, 'الثاني') ? 1 : hasWord(fs, 'الثالث') ? 2 : -1;
    const pick = byName.length === 1 ? byName[0] : n >= 0 && n < p.slots.idx.length ? p.slots.idx[n] : -1; if (pick < 0) return stuck();
    sl.idx = [pick]; return makePay(env, st, sl);
  }
  st.pending = null; return null;
}
/* text + the user's data -> { text, cards, nav, st } */
function reply(text, env, st0) {
  const st = Object.assign({ pending: null, last: null, turn: 0 }, st0); st.turn++;
  env = Object.assign({}, env); env.A = env.A || M.analyze(env.S, env.today);
  let r = null;
  if (st.pending) r = continuePending(text, env, st);
  if (!r) { const u = understand(text, Object.assign({}, env, { st })); r = handle(u, env, st); }
  r.st = st; return r;
}
g.Advisor = { AGENT, reply, understand: (t, env) => understand(t, env), suggestions: suggestions_, savingsPlan, HELP, _t: { tokenize, fold, findAmounts, moneyAmounts, parseDate, parsePeriod, periodRange, wordNumber, parseExpense, parseSim, parseGoal, matchCommitments, findFilter, lexicons: { QW, EXP_VERBS, PAY_VERBS, CMD_VERBS, CMD_OBJ, DESIRE, BUY, INSTALL, GREET, THANKS, BYE, NO, POLITE, OFFTOPIC, CAT_WORDS, PHR, NAV } } };
})(window);
