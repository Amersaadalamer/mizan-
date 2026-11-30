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
