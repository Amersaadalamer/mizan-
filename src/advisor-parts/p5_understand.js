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
