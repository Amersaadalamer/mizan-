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
