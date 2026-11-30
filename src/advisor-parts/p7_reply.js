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
