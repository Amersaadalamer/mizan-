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
