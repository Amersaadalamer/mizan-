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
