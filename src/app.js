/* app.js: Mizan UI (black and white prototype) */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const fmt = n => { const r = Math.round(n); return (r === 0 ? 0 : r).toLocaleString('en-US'); };
const N = n => `<span class="n">${fmt(n)}</span>`;
const R = n => `${N(n)} ر.س`;
const { BUCKETS, SUBS } = M;
const SES = 'mizan.session', USR = 'mizan.u.', THM = 'mizan.theme', OLD = 'mizan.v1';
const lget = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lset = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const ldel = k => { try { localStorage.removeItem(k); } catch (e) {} };
const jget = k => { try { return JSON.parse(lget(k)); } catch (e) { return null; } };
let S = null, P = null; /* S: finance data. P: signed-in profile { phone, first, birth, email, notif }. Each phone number has its own record on this device. */
const save = () => { if (P && !lset(USR + P.phone, JSON.stringify({ p: P, s: S }))) toast('ما قدرت أحفظ في المتصفح'); };
function normS(s) {
  const t = s.set = s.set || {}; t.income = +t.income || 0; t.payday = Math.min(31, Math.max(1, Math.round(+t.payday) || 27)); t.saving = +t.saving || 0;
  t.commitments = (Array.isArray(t.commitments) ? t.commitments : []).filter(c => c && typeof c === 'object').map(c => Object.assign({}, c, { id: c.id || uid(), name: String(c.name || ''), amount: +c.amount || 0, due: Math.min(31, Math.max(1, Math.round(+c.due) || 1)) }));
  s.goals = (Array.isArray(s.goals) ? s.goals : []).filter(g => g && typeof g === 'object').map(g => Object.assign({}, g, { id: g.id || uid(), name: String(g.name || ''), target: +g.target || 0, saved: +g.saved || 0, months: Math.max(1, Math.round(+g.months) || 12) }));
  s.tx = (Array.isArray(s.tx) ? s.tx : []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && isFinite(+x.amount) && Object.prototype.hasOwnProperty.call(BUCKETS, x.bucket)).map(x => Object.assign({}, x, { id: x.id || uid(), desc: String(x.desc || ''), amount: +x.amount, sub: x.sub || 'أخرى' }));
  return s;
}
function loadUser(phone) { const r = jget(USR + phone); if (r && r.p && r.s && r.s.set && Array.isArray(r.s.tx)) { P = r.p; S = normS(r.s); return true; } return false; }
const THEMES = { auto: 'تلقائي', light: 'نهاري', dark: 'ليلي' };
let theme = lget(THM); if (!THEMES[theme]) theme = 'light';
const applyTheme = () => { document.documentElement.dataset.theme = theme; };
applyTheme();
const U = { tab: 'home', allAlerts: false, filter: 'all', period: 'd30', from: '', to: '', menu: null, chat: [], busy: false, sim: { type: 'once', name: '', amount: '', months: 12, res: null }, planTxt: '', hide: false, enter: true, adv: null };


const IC = {
  home: '<path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>',
  tx: '<path fill-rule="evenodd" d="M5 2h14a1 1 0 0 1 1 1v19l-3-2-2.5 2L12 20l-2.5 2L7 20l-3 2V3a1 1 0 0 1 1-1zm3 5v2h8V7H8zm0 4v2h8v-2H8z"/>',
  plan: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
  ask: '<path fill-rule="evenodd" d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 6v2h2V9H7zm4 0v2h2V9h-2zm4 0v2h2V9h-2z"/>',
  cam: '<path fill-rule="evenodd" d="M9 3 7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 6.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/>',
  wallet: '<path fill-rule="evenodd" d="M3 6a3 3 0 0 1 3-3h13v3H6a1 1 0 0 0 0 2h14a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V6zm14 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>',
  eye: '<path fill-rule="evenodd" d="M12 5C7 5 2.7 8.1 1 12c1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
  eyeoff: '<path fill-rule="evenodd" d="M12 5C7 5 2.7 8.1 1 12c1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/><path d="M4 4l16 16" fill="none" stroke-width="2.6" stroke-linecap="round"/>',
  plus: '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>',
  bell: '<path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6v-5a7 7 0 0 0-5-6.7V4a2 2 0 0 0-4 0v.3A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2z"/>',
  check: '<path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" stroke-width="1.6"/>',
  cart: '<path d="M2 3h3l.7 3H21l-2.2 8.2a1.5 1.5 0 0 1-1.4 1.1H8.6a1.5 1.5 0 0 1-1.5-1.2L5.2 5H2V3zM9 17.5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zm8 0a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z"/>',
  car: '<path fill-rule="evenodd" d="M4.2 10.5 5.7 6.4A2 2 0 0 1 7.6 5h8.8a2 2 0 0 1 1.9 1.4l1.5 4.1c.7.3 1.2 1 1.2 1.8V17a1 1 0 0 1-1 1h-1v1.2a.8.8 0 0 1-.8.8h-1.4a.8.8 0 0 1-.8-.8V18H8.2v1.2a.8.8 0 0 1-.8.8H6a.8.8 0 0 1-.8-.8V18h-1a1 1 0 0 1-1-1v-4.7c0-.8.5-1.5 1-1.8zM7.9 7.2 6.9 10h10.2l-1-2.8H7.9zM7 12.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm10 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/>',
  bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/>',
  heart: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/>',
  cap: '<path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3zM5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8-7-3.8z"/>',
  cup: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8zm13 1h1.5a2.5 2.5 0 0 1 0 5H17v-1.8h1.5a.7.7 0 0 0 0-1.4H17V9zM6 3h2v3H6V3zm4 0h2v3h-2V3zM3 20.5h15V22H3z"/>',
  fork: '<path d="M7 2v8.5c0 .8.7 1.5 1.5 1.5H9v10h2V12h.5c.8 0 1.5-.7 1.5-1.5V2h-1.7v5.5h-.8V2H9.7v5.5h-.8V2H7zm9.5 0C14.6 3.7 14 6.3 14 9c0 1.7.9 3 2.5 3H17v10h2V2h-2.5z"/>',
  bag: '<path d="M4.5 8h15l1 13h-17l1-13z"/><path d="M8.5 8V7a3.5 3.5 0 0 1 7 0v1" fill="none" stroke-width="2"/>',
  play: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 5.5 7 4.5-7 4.5v-9z"/>',
  plane: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>',
  card: '<path fill-rule="evenodd" d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm0 4v2h18V9H3zm3 5v2h5v-2H6z"/>',
  shield: '<path fill-rule="evenodd" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3zm-1.2 13.2L7.5 12l1.4-1.4 1.9 1.9 4.3-4.3 1.4 1.4-5.7 5.6z"/>',
  dots: '<path d="M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
  chev: '<path d="M15 5l-7 7 7 7" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  spark: '<path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/>',
  gear: '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>'
};
const SUBIC = { 'بقالة': 'cart', 'مواصلات ووقود': 'car', 'فواتير واتصالات': 'bolt', 'صحة': 'heart', 'تعليم': 'cap', 'مطاعم ومقاهي': 'cup', 'توصيل طعام': 'fork', 'تسوق': 'bag', 'اشتراكات وترفيه': 'play', 'سفر': 'plane', 'سكن وإيجار': 'home', 'أقساط وقروض': 'card', 'تقسيط': 'card', 'تأمين': 'shield' };
const BIC = { need: 'cart', fun: 'bag', commit: 'card' };
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

$('#app').innerHTML = `
  <header class="top"><div class="logo" aria-label="ميزان">ميز<span class="al">ا</span>ن<small>نسخة تجريبية</small></div><button class="btn sm" data-act="settings">${ico('gear')}<span>الإعدادات</span></button></header>
  <main id="main" tabindex="-1"></main>
  <nav class="tabs" aria-label="الأقسام">
    <button class="tab" data-act="tab" data-v="home"><span class="ti">${ico('home')}</span>الرئيسية</button><button class="tab" data-act="tab" data-v="tx"><span class="ti">${ico('tx')}</span>العمليات</button>
    <button class="fab" data-act="quick" aria-label="إضافة عملية أو فاتورة">${ico('plus')}</button><button class="tab" data-act="tab" data-v="plan"><span class="ti">${ico('plan')}</span>الخطة</button><button class="tab" data-act="tab" data-v="ask"><span class="ti">${ico('ask')}</span>المستشار</button></nav>
  <div class="back" id="back" data-act="close"></div><div class="sheet" id="sheet" role="dialog" aria-modal="true" tabindex="-1"></div><div class="toast" id="toast" role="status"></div>`;
const main = $('#main'), sheet = $('#sheet'), back = $('#back');
let tt; const toast = (m, ms) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms || 2600); };

/* ---------- helpers ---------- */
const bar = (v, max, lim) => { const p = max > 0 ? v / max : 0; return `<div class="bar${p > 1 ? ' over' : lim && p >= .8 ? ' warn' : ''}" role="img" aria-label="${Math.round(p * 100)}%"><i style="width:${Math.min(100, p * 100)}%"></i></div>`; };
const h3i = (ic, t) => `<h3 class="h3i"><span class="ia">${ico(ic)}</span>${t}</h3>`;
const greet = () => new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير';
const brow = (l, v, max, k) => `<div class="brow"><div class="bl"><b class="bn">${k ? `<span class="ia s b-${k}">${ico(BIC[k])}</span>` : ''}${l}</b><span>${R(v)} / ${R(max)}</span></div>${bar(v, max, true)}</div>`;
function needSetup() { return !(+S.set.income > 0); }
function wipeDemo() { if (S.demo) { S.demo = false; S.tx = []; S.goals = []; S.set.commitments = []; S.set.income = 0; S.set.saving = 0; S.set.payday = 27; save(); toast('مسحت البيانات التجريبية'); } }
/* ---------- views ---------- */
const ALERT_MIN = 3;
function alertsBox(A) {
  if (!A.alerts.length) return `<section class="box">${h3i('bell', 'التنبيهات')}<p class="okline"><span class="ia t">${ico('check')}</span>ما فيه تنبيهات. أنت ماشي على الخطة.</p></section>`;
  const act = A.alerts.filter(a => a.cm != null), rest = A.alerts.filter(a => a.cm == null).sort((a, b) => (b.hi ? 1 : 0) - (a.hi ? 1 : 0));
  const room = Math.max(0, ALERT_MIN - act.length), shown = U.allAlerts ? rest : rest.slice(0, room), hidden = rest.length - shown.length;
  const li = a => a.cm != null ? `<li class="al hi"><span class="ia r">${ico('bell')}</span><span class="tx-a"><b>${esc(a.name)} · ${R(a.amount)}</b><small>موعده ${a.due} وما لقيت دفعته في العمليات</small></span><button class="btn sm" data-act="pay-cm" data-id="${a.cm}">أضف الدفعة</button></li>` : `<li class="${a.hi ? 'hi' : ''}"><span class="ia ${a.hi ? 'r' : 'n'}">${ico(a.hi ? 'bell' : 'check')}</span><span class="tx-a">${esc(a.t)}</span></li>`;
  return `<section class="box">${h3i('bell', 'التنبيهات')}<ul class="list">${act.concat(shown).map(li).join('')}</ul>${hidden > 0 ? `<button class="btn sm" data-act="alerts-more">عرض باقي التنبيهات (${hidden})</button>` : (U.allAlerts && rest.length > room ? '<button class="btn sm" data-act="alerts-more">إخفاء</button>' : '')}</section>`;
}
function viewHome() {
  const hello = `<div class="hello"><span class="av" aria-hidden="true">${esc(Array.from(P.first)[0] || '؟')}</span><div><small>${greet()}</small><h2>مرحباً، ${esc(P.first)}</h2></div></div>`;
  const A = M.analyze(S), banner = S.demo ? `<div class="demo"><span><b>بيانات تجريبية.</b> جرّب التطبيق عليها، وبعدها ابدأ ببياناتك.</span><button class="btn solid" data-act="fresh">ابدأ ببياناتي</button></div>` : '';
  if (needSetup()) return `${hello}${banner}<div class="box"><h3>خلنا نبدأ</h3><p>أدخل راتبك ويوم نزوله، وبعدها أضف مصروفاتك أو صوّر فواتيرك.</p><div class="row"><button class="btn solid" data-act="finance">أدخل راتبي</button><button class="btn" data-act="scan">صوّر فاتورة</button></div></div>`;
  const pct = A.cy.len ? A.elapsed / A.cy.len : 0;
  const verdictLine = A.runout ? `بهالوتيرة بيخلص الراتب قبل نزوله بـ ${Math.round((A.cy.end - A.runout) / M.DAY)} يوم.` : (A.projectedEnd >= 0 ? `بهالوتيرة بيتبقى لك ${fmt(A.projectedEnd)} ر.س عند نزول الراتب.` : '');
  return `${hello}${banner}
  <section class="box inv"><div class="bal-top"><p class="sm">المتبقي من راتبك</p><button class="eye" data-act="hide" aria-pressed="${U.hide}" aria-label="${U.hide ? 'إظهار المبلغ' : 'إخفاء المبلغ'}">${ico(U.hide ? 'eyeoff' : 'eye')}</button></div><div class="big">${U.hide ? '<span class="n">•••••</span> ر.س' : R(A.remaining)}</div><p class="sm">اليوم ${A.elapsed} من ${A.cy.len} · باقي ${A.toPay} يوم على نزول الراتب</p><div class="bar" aria-hidden="true"><i style="width:${pct * 100}%"></i></div></section>
  <section class="box">${h3i('plan', 'التوقع المالي')}${verdictLine ? `<div class="insight ${A.runout ? 'bad' : 'good'}"><span class="ia ${A.runout ? 'r' : 't'}">${ico(A.runout ? 'bell' : 'check')}</span><p class="lead">${verdictLine}</p></div>` : ''}
    ${A.elapsed < 7 ? '<p class="muted"><b>تنبيه:</b> التوقع مبني على أيام قليلة، وبيصير أدق كل ما زادت عملياتك.</p>' : ''}<dl><div><dt>معدل صرفك اليومي</dt><dd>${R(A.avgDaily)}</dd></div><div><dt>المسموح لك يومياً</dt><dd>${R(A.allowed)}</dd></div><div><dt>التزامات لم تُدفع بعد</dt><dd>${R(A.overdue + A.upcoming)}</dd></div><div><dt>المتوقع عند نزول الراتب</dt><dd>${R(A.projectedEnd)}</dd></div></dl></section>
  ${alertsBox(A)}
  <section class="box">${h3i('wallet', 'وين راح راتبك')}${brow(BUCKETS.commit, A.by.commit, A.commitTotal || A.by.commit, 'commit')}${brow(BUCKETS.need, A.by.need, A.needLimit, 'need')}${brow(BUCKETS.fun, A.by.fun, A.funLimit, 'fun')}<p class="muted">الحدود محسوبة من راتبك بعد الالتزامات وهدف الادخار (60% احتياجات و40% ترفيه). تقدر تغيّر الهدف من الإعدادات.</p></section>`;
}

function txRow(x) { return `<li><button data-act="edit-tx" data-id="${x.id}"><span class="ia b-${x.bucket}">${ico(SUBIC[x.sub] || (x.sub === 'أخرى' ? 'dots' : BIC[x.bucket]))}</span><span class="tx-m"><b>${esc(x.desc)}</b><small>${BUCKETS[x.bucket]} · ${esc(x.sub)}${x.time ? ' · ' + esc(x.time) : ''}${x.items && x.items.length ? ' · فاتورة ' + x.items.length + ' بند' : ''}</small></span><span class="amt">${R(x.amount)}</span></button></li>`; }
const CATS = Object.assign({ all: 'كل التصنيفات' }, BUCKETS);
const PERIODS = { today: 'اليوم', yday: 'أمس', d7: 'آخر 7 أيام', d30: 'آخر 30 يوم', month: 'هذا الشهر', all: 'كل العمليات', custom: 'فترة مخصصة' };
const dm = d => `${d.getDate()}/${d.getMonth() + 1}${d.getFullYear() === new Date().getFullYear() ? '' : '/' + String(d.getFullYear()).slice(2)}`;
const cnt = n => n === 1 ? 'عملية وحدة' : n === 2 ? 'عمليتين' : n <= 10 ? `${n} عمليات` : `${n} عملية`;
function periodRange(k, A) {
  const t = A.today, at = (y, m, d) => new Date(y, m, d);
  if (k === 'today') return { from: t, to: t };
  if (k === 'yday') { const y = at(t.getFullYear(), t.getMonth(), t.getDate() - 1); return { from: y, to: y }; }
  if (k === 'd7') return { from: at(t.getFullYear(), t.getMonth(), t.getDate() - 6), to: t };
  if (k === 'd30') return { from: at(t.getFullYear(), t.getMonth(), t.getDate() - 29), to: t };
  if (k === 'month') return { from: at(t.getFullYear(), t.getMonth(), 1), to: t };
  if (k === 'custom') { const a = U.from || M.iso(at(t.getFullYear(), t.getMonth(), t.getDate() - 29)), b = U.to || M.iso(t); return { from: M.parseISO(a <= b ? a : b), to: M.parseISO(a <= b ? b : a) }; }
  return null;
}
function txMatch(x, A) {
  if (U.filter !== 'all' && x.bucket !== U.filter) return false;
  if (U.period === 'all') return true;
  const r = periodRange(U.period, A); return x.date >= M.iso(r.from) && x.date <= M.iso(r.to);
}
function periodSub(k, A) { if (k === 'today') return dm(A.today); if (k === 'yday') return dm(new Date(A.today.getFullYear(), A.today.getMonth(), A.today.getDate() - 1)); if (k === 'month') return `من 1/${A.today.getMonth() + 1}`; return ''; }
function ddMenu(k, A) {
  const cur = k === 'cat' ? U.filter : U.period, opts = k === 'cat' ? Object.entries(CATS).map(([v, l]) => [v, l, '']) : Object.entries(PERIODS).map(([v, l]) => [v, l, periodSub(v, A)]);
  return `<div class="menu" role="listbox" aria-label="${k === 'cat' ? 'التصنيف' : 'الفترة'}">${opts.map(([v, l, sub]) => `<button type="button" role="option" aria-selected="${v === cur}" data-act="pick-${k}" data-v="${v}"><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>`;
}
const dd = (k, label, on, A) => `<div class="dd"><button type="button" class="btn dd-btn${on ? ' on' : ''}" data-act="dd" data-v="${k}" aria-haspopup="listbox" aria-expanded="${U.menu === k}"><span>${label}</span></button>${U.menu === k ? ddMenu(k, A) : ''}</div>`;
function txOut(A) {
  const list = S.tx.filter(x => txMatch(x, A)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.time || '').localeCompare(a.time || ''));
  if (!list.length) return `<div class="box"><p>${S.tx.length ? 'ما فيه عمليات بهذا الاختيار.' : 'ما فيه عمليات للحين. صوّر أول فاتورة أو أضف عملية.'}</p>${S.tx.length ? '<button class="btn" data-act="show-all">عرض كل العمليات</button>' : ''}</div>`;
  let html = '', cur = ''; const t0 = A.today, ty = M.iso(t0), yy = M.iso(new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - 1)); list.forEach(x => { if (x.date !== cur) { cur = x.date; const d = M.parseISO(x.date); html += `<li class="day">${x.date === ty ? 'اليوم' : x.date === yy ? 'أمس' : M.WD[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}</li>`; } html += txRow(x); });
  return `<div class="sumline" role="status"><span>${cnt(list.length)}</span><b>${R(list.reduce((a, x) => a + x.amount, 0))}</b></div><ul class="tx">${html}</ul>`;
}
function viewTx() {
  const A = M.analyze(S), rg = U.period === 'custom' ? periodRange('custom', A) : null, today = M.iso(A.today);
  return `<div class="row" style="margin-bottom:10px"><button class="btn solid" data-act="scan">${ico('cam')}<span>صوّر فاتورة</span></button><button class="btn" data-act="add-tx">+ عملية</button></div>
    <div class="row" style="margin-bottom:10px">${dd('cat', CATS[U.filter], U.filter !== 'all', A)}${dd('per', rg ? `${dm(rg.from)} – ${dm(rg.to)}` : PERIODS[U.period], U.period !== 'd30', A)}</div>
    ${rg ? `<div class="two" style="margin-bottom:10px"><label class="field">من<input id="p-from" type="date" value="${M.iso(rg.from)}" max="${today}"></label><label class="field">إلى<input id="p-to" type="date" value="${M.iso(rg.to)}" max="${today}"></label></div>` : ''}
    ${txOut(A)}`;
}

function viewPlan() {
  const A = M.analyze(S), monthlyVar = A.avgDaily * A.cy.len;
  const sugg = Object.entries(A.vs).filter(e => ['مطاعم ومقاهي', 'توصيل طعام', 'تسوق', 'اشتراكات وترفيه', 'بقالة'].includes(e[0])).map(e => ({ n: e[0], m: e[1].sum / A.elapsed * A.cy.len })).sort((a, b) => b.m - a.m).slice(0, 3);
  const need = sum(S.goals.map(g => Math.max(0, g.target - g.saved) / Math.max(1, g.months)));
  const goals = S.goals.map(g => { const m = Math.max(0, g.target - g.saved) / Math.max(1, g.months); return `<div class="box"><div class="bl"><b>${esc(g.name)}</b><button class="btn sm" data-act="edit-goal" data-id="${g.id}">تعديل</button></div>${bar(g.saved, g.target)}<p class="sm">${R(g.saved)} من ${R(g.target)} · تحتاج ${R(m)} شهرياً لمدة ${g.months} شهر</p></div>`; }).join('');
  const S_ = U.sim, r = S_.res;
  const simOut = r ? `<div class="box ${r.level === 0 ? '' : r.level === 1 ? '' : 'inv'}"><p class="lead">${esc(r.verdict)}</p>
    <dl><div><dt>المتبقي المتوقع هذي الدورة بعد القرار</dt><dd>${R(r.cycleAfter)}</dd></div>${S_.type === 'monthly' ? `<div><dt>الفائض الشهري بعد القرار</dt><dd>${R(r.monthlyAfter)}</dd></div><div><dt>التزاماتك من دخلك</dt><dd>${Math.round(r.dtiBefore * 100)}% ← ${Math.round(r.dti * 100)}%</dd></div>` : ''}</dl>
    <table class="t"><tr><th>الشهر</th><th>تراكم الفائض بدون القرار</th><th>مع القرار</th></tr>${r.rows.map(x => `<tr><td>${x.m}</td><td><span class="n">${fmt(x.a)}</span></td><td><span class="n">${fmt(x.b)}</span></td></tr>`).join('')}</table>
    <p class="muted">الفائض الشهري = الراتب − الالتزامات − صرفك المتغير بمعدلك الحالي.</p></div>` : '';
  return `<section class="box"><h3>خطة الادخار</h3>
    <dl><div><dt>هدف ادخارك الشهري</dt><dd>${R(S.set.saving)}</dd></div><div><dt>المتوقع توفيره هذي الدورة</dt><dd>${R(Math.max(0, A.projectedEnd))}</dd></div><div><dt>صرفك المتغير الشهري بمعدلك الحالي</dt><dd>${R(monthlyVar)}</dd></div>${S.goals.length ? `<div><dt>مجموع ما تحتاجه الأهداف شهرياً</dt><dd>${R(need)}</dd></div>` : ''}</dl>
    ${S.goals.length && need > S.set.saving ? `<p class="lead">أهدافك تحتاج أكثر من هدف ادخارك الشهري بـ ${fmt(need - S.set.saving)} ر.س.</p>` : ''}
    ${sugg.length ? `<h3>وين تقدر توفر</h3><ul class="plain">${sugg.map(s => `<li>${esc(s.n)}: صرفك المتوقع شهرياً ${fmt(s.m)} ر.س. لو خفضته 25% توفر ${fmt(s.m * .25)} ر.س.</li>`).join('')}</ul>` : ''}
    <button class="btn solid" data-act="adv-plan">${U.planTxt ? 'حدّث الخطة المكتوبة' : 'اكتب لي خطة ادخار مفصلة'}</button>
    ${U.planTxt ? `<div class="msg ai" style="max-width:100%">${esc(U.planTxt)}</div>` : ''}</section>
  <h3 style="margin:4px 0 8px">أهدافي</h3>${goals}<button class="btn" style="width:100%;margin-bottom:14px" data-act="add-goal">+ هدف ادخار</button>
  <section class="box"><h3>محاكاة قرار</h3><p class="sm">شوف تأثير شراء كبير أو التزام جديد قبل ما تقرر.</p>
    <div class="chips"><button class="chip" aria-pressed="${S_.type === 'once'}" data-act="sim-type" data-v="once">شراء مرة وحدة</button><button class="chip" aria-pressed="${S_.type === 'monthly'}" data-act="sim-type" data-v="monthly">التزام شهري (قسط)</button></div>
    <label class="field">${S_.type === 'once' ? 'المبلغ (ر.س)' : 'القسط الشهري (ر.س)'}<input id="s-amt" inputmode="decimal" dir="ltr" value="${esc(S_.amount)}" placeholder="مثلاً 4000"></label>
    ${S_.type === 'monthly' ? `<label class="field">عدد الأشهر<input id="s-mon" inputmode="numeric" dir="ltr" value="${esc(S_.months)}"></label>` : ''}
    <button class="btn solid" data-act="simulate">احسب التأثير</button></section>${simOut}`;
}
const sum = M.sum;

const GREET_MSG = 'هلا! أنا المستشار، أجاوبك من أرقامك أنت وأجهّز لك العمليات (وأنت اللي تأكّد). اسألني مثلاً «وين راح راتبي؟» أو قل «صرفت 45 في ستاربكس».';
function viewAsk() {
  const chips = Advisor.suggestions(advEnv()).map(q => `<button class="chip" data-act="q" data-v="${esc(q)}" ${U.busy ? 'disabled' : ''}>${esc(q)}</button>`).join('');
  const msgs = U.chat.map((m, i) => `<div class="msg ${m.role === 'user' ? 'me' : 'ai'}${m.typing ? ' typing' : ''}" data-i="${i}">${esc(m.content)}</div>${(m.cards || []).map(cardHtml).join('')}`).join('');
  return `<p class="muted" style="margin:2px 4px 8px">للتوعية فقط، وليس استشارة مالية مرخصة.</p>
    <div class="chips" role="group" aria-label="أسئلة جاهزة">${chips}</div>
    <div class="chat" id="chat" aria-live="polite"><div class="msg ai">${esc(GREET_MSG)}</div>${msgs}</div>
    <div class="ask"><form id="ask-form"><input id="ask-in" placeholder="اسأل أو اكتب: صرفت 45 في ستاربكس" aria-label="رسالتك للمستشار" autocomplete="off"><button class="btn solid" ${U.busy ? 'disabled' : ''}>إرسال</button></form></div>`;
}
function render() {
  $('#app').classList.toggle('noauth', !P);
  if (!P) { main.innerHTML = `<div class="pane auth">${viewAuth()}</div>`; main.scrollTop = 0; if (AU.step === 'code') { tickResend(); const c = $('#cd'); if (c) c.focus({ preventScroll: true }); } return; }
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-current', t.dataset.v === U.tab ? 'page' : 'false'));
  const v = U.tab === 'home' ? viewHome() : U.tab === 'tx' ? viewTx() : U.tab === 'plan' ? viewPlan() : viewAsk();
  const enter = U.enter; U.enter = false;
  main.innerHTML = `<div class="pane${U.tab === 'ask' ? ' ask-pane' : ''}${enter ? ' enter' : ''}">${v}</div>`;
}
function setTab(t) { U.tab = t; U.enter = true; render(); main.scrollTop = 0; }

/* ---------- sheets ---------- */
let lastF;
function open(html, kind) { lastF = document.activeElement; sheet.dataset.k = kind || ''; sheet.innerHTML = html; sheet.classList.add('on'); back.classList.add('on'); sheet.scrollTop = 0; sheet.focus({ preventScroll: true }); }
function close() { sheet.classList.remove('on'); back.classList.remove('on'); if (RC && RC.ctl) RC.ctl.abort(); RC = null; if (lastF && lastF.focus) try { lastF.focus({ preventScroll: true }); } catch (e) {} }
const focusDd = k => { const b = document.querySelector(`.dd-btn[data-v="${k}"]`); if (b) b.focus({ preventScroll: true }); };
const focusMenu = () => { const o = document.querySelector('.menu [aria-selected=true]') || document.querySelector('.menu button'); if (o) o.focus({ preventScroll: true }); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (U.menu) { const k = U.menu; U.menu = null; render(); focusDd(k); } else close(); return; }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest && e.target.closest('.menu')) { e.preventDefault(); const o = [...document.querySelectorAll('.menu button')], i = o.indexOf(e.target); (o[(i + (e.key === 'ArrowDown' ? 1 : -1) + o.length) % o.length]).focus(); }
});

const chipRow = (id, obj, cur) => `<div class="chips" id="${id}" role="group">${(Array.isArray(obj) ? obj.map(x => [x, x]) : Object.entries(obj)).map(([k, v]) => `<button type="button" class="chip" aria-pressed="${cur === k}" data-act="${id}" data-v="${esc(k)}">${esc(v)}</button>`).join('')}</div>`;
let TX = null, AC_EDIT = null;
function openTx(id, pre) {
  AC_EDIT = pre && pre.card || null;
  const ex = id && S.tx.find(x => x.id === id);
  TX = ex ? Object.assign({}, ex) : Object.assign({ id: null, date: M.iso(M.d0(new Date())), desc: '', amount: '', bucket: 'need', sub: 'بقالة' }, pre && { desc: pre.desc, amount: pre.amount, date: pre.date, bucket: pre.bucket, sub: pre.sub });
  open(`<h2>${ex ? 'تعديل العملية' : pre && pre.title || 'عملية جديدة'}</h2>
    <label class="field">الوصف<input id="t-desc" value="${esc(TX.desc)}" placeholder="مثلاً: ستاربكس"></label>
    <div class="two"><label class="field">المبلغ (ر.س)<input id="t-amt" inputmode="decimal" dir="ltr" value="${esc(TX.amount)}"></label><label class="field">التاريخ<input id="t-date" type="date" value="${TX.date}"></label></div>
    <b>التصنيف</b>${chipRow('t-bucket', BUCKETS, TX.bucket)}<div id="t-subs">${chipRow('t-sub', SUBS[TX.bucket], TX.sub)}</div>${rcDetails(ex)}
    <div class="row"><button class="btn solid" data-act="save-tx">حفظ</button>${ex ? '<button class="btn" data-act="del-tx">حذف</button>' : ''}<button class="btn" data-act="close">إلغاء</button></div>`);
}
function openFinance() {
  const s = S.set;
  open(`<h2>بياناتي المالية</h2>
    <div class="two"><label class="field">الراتب الشهري (ر.س)<input id="st-inc" inputmode="decimal" dir="ltr" value="${s.income || ''}"></label><label class="field">يوم نزول الراتب<input id="st-pay" inputmode="numeric" dir="ltr" value="${s.payday}"></label></div>
    <label class="field">هدف الادخار الشهري (ر.س)<input id="st-sav" inputmode="decimal" dir="ltr" value="${s.saving || ''}"></label>
    <b>الالتزامات الشهرية</b><div id="st-cm">${cmRows()}</div><button class="btn" data-act="add-cm">+ التزام</button>
    <div class="row"><button class="btn solid" data-act="save-set">حفظ</button><button class="btn" data-act="close">إغلاق</button></div>
    <hr style="border:0;border-top:1.5px solid var(--line);width:100%"><div class="row"><button class="btn" data-act="reset-demo">رجّع البيانات التجريبية</button><button class="btn" data-act="wipe">امسح بياناتي المالية</button></div>
    <p class="muted">بياناتك محفوظة في متصفحك فقط. المستشار وماسح الفواتير يشتغلون داخل جوالك ولا يرسلون منها شي لأي جهة. أول مرة تصوّر فاتورة يحمّل التطبيق قارئ النصوص من الإنترنت (ملفات برمجية فقط، صورتك ما تنرسل).</p>`);
}
const cmHead = '<div style="display:grid;grid-template-columns:2fr 1.2fr .9fr 40px;gap:8px;font:700 12px var(--font);margin-bottom:4px"><span>الاسم</span><span>المبلغ</span><span>يوم الشهر</span><span></span></div>';
const cmRows = () => (S.set.commitments.length ? cmHead : '') + S.set.commitments.map(c => `<div class="two" style="grid-template-columns:2fr 1.2fr .9fr 40px;gap:8px;margin-bottom:8px" data-cm="${c.id}"><input class="txt" data-f="name" value="${esc(c.name)}" aria-label="اسم الالتزام"><input class="txt" data-f="amount" inputmode="decimal" dir="ltr" value="${c.amount}" aria-label="المبلغ"><input class="txt" data-f="due" inputmode="numeric" dir="ltr" value="${c.due}" aria-label="يوم الاستحقاق"><button class="btn" style="padding:0" data-act="del-cm" data-id="${c.id}" aria-label="حذف الالتزام">×</button></div>`).join('') || '<p class="muted">لا يوجد. أضف إيجارك وأقساطك عشان أحسبها في التوقع. الحقول: الاسم، المبلغ، يوم الاستحقاق من الشهر.</p>';
let GL = null;
function openGoal(id) {
  const ex = id && S.goals.find(g => g.id === id); GL = ex ? Object.assign({}, ex) : { id: null, name: '', target: '', saved: 0, months: 12 };
  open(`<h2>${ex ? 'تعديل الهدف' : 'هدف ادخار'}</h2><label class="field">اسم الهدف<input id="g-name" value="${esc(GL.name)}" placeholder="مثلاً: سيارة، زواج، طوارئ"></label>
    <div class="two"><label class="field">المبلغ المطلوب<input id="g-tar" inputmode="decimal" dir="ltr" value="${GL.target}"></label><label class="field">المدخر لين الحين<input id="g-sav" inputmode="decimal" dir="ltr" value="${GL.saved}"></label></div>
    <label class="field">خلال كم شهر<input id="g-mon" inputmode="numeric" dir="ltr" value="${GL.months}"></label>
    <div class="row"><button class="btn solid" data-act="save-goal">حفظ</button>${ex ? '<button class="btn" data-act="del-goal">حذف</button>' : ''}<button class="btn" data-act="close">إلغاء</button></div>`);
}

const findCard = id => { for (const m of U.chat) { const c = (m.cards || []).find(x => x.id === id); if (c) return c; } return null; };
function cardHtml(c) {
  if (c.kind === 'sim') {
    const d = c.data, r = d.res, once = d.type === 'once';
    return `<div class="act sim lv${r.level}" role="group" aria-label="نتيجة المحاكاة"><b>${once ? 'شراء مرة وحدة' : 'التزام شهري'} · ${R(d.amount)}${once ? '' : ` × ${d.months} شهر`}</b><p>${esc(r.verdict)}</p><dl><div><dt>المتبقي المتوقع هذي الدورة</dt><dd>${R(r.cycleAfter)}</dd></div>${once ? '' : `<div><dt>الفائض الشهري بعد القرار</dt><dd>${R(r.monthlyAfter)}</dd></div><div><dt>التزاماتك من دخلك</dt><dd>${Math.round(r.dtiBefore * 100)}% ← ${Math.round(r.dti * 100)}%</dd></div>`}</dl><button class="btn sm" data-act="ac-sim" data-id="${c.id}">افتح التفاصيل في الخطة</button></div>`;
  }
  const d = c.data, K = CARD_KIND[c.kind] || CARD_KIND.tx;
  const foot = c.status === 'done' ? `<p class="ok"><span class="ia t">${ico('check')}</span>${K.done}</p>` : c.status === 'cancelled' ? '<p class="muted">أُلغيت. ما تغيّر شي.</p>' : `<div class="row"><button class="btn solid sm" data-act="ac-ok" data-id="${c.id}">${K.ok}</button>${K.edit ? `<button class="btn sm" data-act="ac-edit" data-id="${c.id}">عدّل</button>` : ''}<button class="btn sm" data-act="ac-no" data-id="${c.id}">إلغاء</button></div>`;
  const rows = K.rows(d).map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
  return `<div class="act" role="group" aria-label="بطاقة تأكيد"><b>${K.title}</b><dl>${rows}</dl>${c.notes.map(n => `<p class="note">${esc(n)}</p>`).join('')}${foot}</div>`;
}
const CARD_KIND = {
  tx: { title: 'عملية جاهزة للإضافة', ok: 'أضف', done: 'تمت الإضافة', edit: true, rows: d => [['المتجر', esc(d.desc)], ['المبلغ', R(d.amount)], ['التاريخ', dm(M.parseISO(d.date))], ['التصنيف', `${BUCKETS[d.bucket]} · ${esc(d.sub)}`]] },
  pay: { title: 'تسجيل دفعة التزام', ok: 'أضف', done: 'تمت الإضافة', edit: true, rows: d => [['الالتزام', esc(d.desc)], ['المبلغ', R(d.amount)], ['التاريخ', dm(M.parseISO(d.date))], ['التصنيف', `${BUCKETS[d.bucket]} · ${esc(d.sub)}`]] },
  goal: { title: 'هدف ادخار جديد', ok: 'أضف الهدف', done: 'انضاف الهدف', edit: false, rows: d => [['الاسم', esc(d.name)], ['المبلغ المطلوب', R(d.target)], ['المدة', d.months + ' شهر'], ['تحتاج شهرياً', R(d.target / d.months)]] },
  saving: { title: 'تغيير هدف الادخار الشهري', ok: 'غيّره', done: 'تغيّر الهدف', edit: false, rows: d => [['الحالي', R(d.from)], ['الجديد', R(d.to)]] },
  del: { title: 'حذف عملية', ok: 'احذفها', done: 'انحذفت العملية', edit: false, rows: d => [['العملية', esc(d.desc)], ['المبلغ', R(d.amount)], ['التاريخ', dm(M.parseISO(d.date))]] }
};
/* ---------- المستشار: built into the app (advisor.js). No network, no AI model; it reads the same numbers the app shows. ---------- */
const advEnv = () => ({ S, A: M.analyze(S), today: M.d0(new Date()), scanOK: true, uid });
let _advT = null;
function ask(q) {
  q = (q || '').trim(); if (!q || U.busy || !P) return;
  const r = Advisor.reply(q, advEnv(), U.adv); U.adv = r.st;
  const bot = { role: 'assistant', content: r.text, cards: r.cards };
  U.chat.push({ role: 'user', content: q }); U.chat.push({ role: 'assistant', content: 'يكتب…', cards: [], typing: true }); U.busy = true; render(); scrollChat();
  const me = U.chat[U.chat.length - 1], delay = typeof window.__advDelay === 'number' ? window.__advDelay : 420;
  clearTimeout(_advT); _advT = setTimeout(() => {
    if (!P) return; const k = U.chat.indexOf(me); if (k >= 0) U.chat[k] = bot; U.busy = false;
    if (U.tab === 'ask') { render(); scrollChat(); const i = $('#ask-in'); if (i && !('ontouchstart' in window)) i.focus({ preventScroll: true }); }
    if (r.nav) goNav(r.nav);
  }, delay);
}
function goNav(to) { if (to === 'settings') openFinance(); else if (to === 'scan') startScan(); else if (['home', 'tx', 'plan'].includes(to)) setTab(to); }
const scrollChat = () => { const c = $('#chat'), l = c && c.lastElementChild; if (l) main.scrollTop += l.getBoundingClientRect().top - main.getBoundingClientRect().top - 8; }; /* input bar is pinned, so bring the newest message to the top of the scroll area; only #main scrolls, never the frame */


/* ---------- sign-in: phone number + SMS code. Live: /api/otp (a Netlify Function holding the SMS provider keys) texts the code and checks it. Where that function does not exist or has no keys (opened from a file, the hackathon zip, claude.ai) the SMS is simulated and the 4-digit code is shown on screen. ---------- */
const AU = { mode: 'login', step: 'phone', phone: '', code: '', exp: 0, tries: 0, sentAt: 0, tm: 0, live: false, len: 4, busy: false };
const toLatin = v => String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
function normPhone(v) { let d = toLatin(v).replace(/[\s\-().+]/g, ''); if (d.startsWith('00966')) d = d.slice(5); else if (d.startsWith('966')) d = d.slice(3); if (d.startsWith('0')) d = d.slice(1); return /^5\d{8}$/.test(d) ? d : null; }
const showPhone = p => '0' + p;
function genCode() { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(1000 + a[0] % 9000); } catch (e) { return String(1000 + Math.floor(Math.random() * 9000)); } }
const OTP_API = '/api/otp';
async function otpCall(op, body) { /* {st: HTTP status (0 = no answer), j: JSON body} */
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  try { const r = await fetch(OTP_API + '/' + op, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal, cache: 'no-store' }); let j = null; try { j = await r.json(); } catch (e) { /* not JSON */ } return { st: r.status, j: j || {} }; }
  catch (e) { return { st: 0, j: {} }; } finally { clearTimeout(t); }
}
/* "no SMS service here" (simulate) vs "the service answered with a problem" (say so; never fall back to the on-screen code) */
const noSmsService = r => r.st === 404 || r.st === 405 || r.st === 501 || (r.st === 503 && r.j.error === 'not_configured') || (r.st === 200 && r.j.ok === undefined);
function otpMsg(r, op) {
  const e = r.j && r.j.error;
  if (r.st === 0) return 'ما قدرت أتصل بالخدمة. تأكد من الإنترنت وجرّب مرة ثانية.';
  if (e === 'too_many') return op === 'check' ? 'تجاوزت عدد المحاولات. اطلب رمزاً جديداً بعد شوي.' : 'طلبت رموز كثيرة. انتظر شوي وجرّب بعدين.';
  if (e === 'bad_phone') return 'اكتب رقم جوال سعودي صحيح، مثلاً 0501234567.';
  if (e === 'not_sms_capable') return 'هذا الرقم ما يستقبل رسائل SMS. جرّب رقم ثاني.';
  if (e === 'wrong_code') return 'الرمز غير صحيح. تأكد منه وجرّب مرة ثانية.';
  if (e === 'expired') return 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.';
  if (e === 'bad_code') return 'اكتب الرمز كامل.';
  return op === 'check' ? 'ما قدرت أتحقق من الرمز الحين. جرّب بعد شوي.' : 'ما قدرت أرسل الرسالة الحين. جرّب بعد شوي.';
}
async function otpSend(mode, phone) { /* -> {} when the code step can be shown, {err} otherwise */
  clearInterval(AU.tm); AU.busy = true; let live = false, len = 4;
  try {
    if (location.protocol !== 'file:') { const r = await otpCall('start', { phone }); if (r.st === 200 && r.j.ok === true) { live = true; len = r.j.len || 6; } else if (!noSmsService(r)) return { err: otpMsg(r, 'start') }; }
    Object.assign(AU, { mode, phone, step: 'code', live, len, code: live ? '' : genCode(), exp: Date.now() + (live ? 10 : 5) * 60000, tries: 0, sentAt: Date.now() }); return {};
  } finally { AU.busy = false; }
}
function tickResend() { clearInterval(AU.tm); const upd = () => { const b = $('#resend'); if (!b) { clearInterval(AU.tm); return; } const left = Math.max(0, 30 - Math.floor((Date.now() - AU.sentAt) / 1000)); b.disabled = left > 0; b.textContent = left > 0 ? `إعادة الإرسال (${left})` : 'إعادة إرسال الرمز'; if (!left) clearInterval(AU.tm); }; upd(); AU.tm = setInterval(upd, 1000); }
const setErr = (id, m) => { const e = $('#' + id); if (e) e.textContent = m || ''; };
const phoneForm = () => `<form id="ph-form" class="box" novalidate><label class="field">رقم الجوال<input id="ph" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="05XXXXXXXX" value="${AU.phone ? showPhone(AU.phone) : ''}"></label><p class="err" id="ph-err" role="alert"></p><button class="btn solid" type="submit">أرسل الرمز</button></form>`;
const codeForm = () => `${AU.live ? '' : `<div class="demo sms" role="status"><span><b>رسالة SMS تجريبية</b><br>رمز التحقق في ميزان: <span class="n" id="sms-code">${AU.code}</span></span></div>`}
  <form id="cd-form" class="box" novalidate><label class="field">رمز التحقق (${AU.len} أرقام)<input id="cd" class="code" inputmode="numeric" maxlength="${AU.len}" dir="ltr" autocomplete="one-time-code" aria-describedby="cd-err"></label><p class="err" id="cd-err" role="alert"></p>
    <button class="btn solid" type="submit">تأكيد</button><div class="row"><button class="btn" type="button" id="resend" data-act="otp-resend" disabled>إعادة الإرسال (30)</button><button class="btn" type="button" data-act="otp-back">تغيير الرقم</button></div></form>
  <p class="muted">${AU.live ? 'الرمز وصلك برسالة SMS على جوالك. إذا ما وصل خلال دقيقة، اضغط «إعادة إرسال الرمز».' : 'هذي محاكاة للتجربة: الرمز يظهر لك فوق. بالنسخة الحقيقية يوصلك برسالة SMS على جوالك ولا يظهر على الشاشة.'}</p>`;
function viewAuth() {
  if (AU.step === 'code') return `<h1>أدخل رمز التحقق</h1><p>${AU.live ? 'أرسلنا رسالة SMS فيها' : 'أرسلنا'} رمزاً من ${AU.len} أرقام إلى <span class="n">${showPhone(AU.phone)}</span></p>${codeForm()}`;
  if (AU.step === 'profile') return `<h1>حياك الله، عرّفنا عليك</h1><p>أسئلة بسيطة. ما نحتاج اسم العائلة.</p>
    <form id="pf-form" class="box" novalidate><label class="field">الاسم الأول<input id="pf-name" maxlength="20" autocomplete="given-name"></label>
      <label class="field">تاريخ الميلاد<input id="pf-birth" type="date" min="1920-01-01" max="${M.iso(new Date())}" autocomplete="bday"></label>
      <label class="field">البريد الإلكتروني (اختياري)<input id="pf-mail" type="email" inputmode="email" dir="ltr" autocomplete="email"></label>
      <p class="err" id="pf-err" role="alert"></p><button class="btn solid" type="submit">ابدأ</button></form>`;
  return `<h1>أهلاً بك في ميزان</h1><p>سجّل دخولك برقم جوالك ونرسل لك رمز تحقق برسالة SMS. مصروفاتك وحسابك خاصين بك.</p>${phoneForm()}<p class="muted">بياناتك المالية محفوظة في جهازك فقط. المستشار وماسح الفواتير يشتغلون داخل جوالك. الشي الوحيد اللي يطلع منه رقم جوالك، وبس لإرسال رمز التحقق برسالة SMS.</p>`;
}
function checkProfile(name, birth, mail) {
  const first = name.trim().replace(/\s+/g, ' '), email = mail.trim(), today = M.iso(new Date());
  if (first.length < 2 || first.length > 20 || !/^[\p{L}\p{M}]+(?: [\p{L}\p{M}]+)?$/u.test(first)) return { err: 'اكتب اسمك الأول فقط: حروف بدون أرقام، من 2 إلى 20 حرف.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || birth < '1920-01-01' || birth > today) return { err: 'اختر تاريخ ميلاد صحيح.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { err: 'البريد الإلكتروني غير صحيح. صححه أو اتركه فاضي.' };
  return { first, birth, email };
}
function otpDone() { clearInterval(AU.tm); AU.code = ''; if (AU.mode === 'change') return finishChange(); if (loadUser(AU.phone)) return enter(false); AU.step = 'profile'; render(); }
async function otpVerify(raw) {
  if (AU.busy) return; const v = toLatin(raw).replace(/\D/g, '');
  if (AU.live) { /* the SMS provider checks the code (expiry and attempt limits included) */
    if (v.length !== AU.len) return setErr('cd-err', `اكتب الرمز المكوّن من ${AU.len} أرقام.`);
    const phone = AU.phone, btn = document.querySelector('#cd-form button[type=submit]'); AU.busy = true; setErr('cd-err', ''); if (btn) btn.disabled = true;
    const r = await otpCall('check', { phone, code: v }); AU.busy = false; if (btn) btn.disabled = false;
    if (AU.step !== 'code' || AU.phone !== phone) return; /* the person went back / changed the number meanwhile */
    if (r.st === 200 && r.j.ok === true) return otpDone();
    const c = $('#cd'); if (c) { c.value = ''; c.focus(); } return setErr('cd-err', otpMsg(r, 'check'));
  }
  if (Date.now() > AU.exp) return setErr('cd-err', 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.');
  if (AU.tries >= 3) return setErr('cd-err', 'تجاوزت عدد المحاولات. اطلب رمزاً جديداً.');
  if (v.length !== 4) return setErr('cd-err', 'اكتب الرمز المكوّن من 4 أرقام.');
  if (v !== AU.code) { AU.tries++; const c = $('#cd'); if (c) { c.value = ''; c.focus(); } const left = 3 - AU.tries; return setErr('cd-err', left <= 0 ? 'الرمز غير صحيح. اطلب رمزاً جديداً.' : `الرمز غير صحيح. باقي ${left === 1 ? 'محاولة وحدة' : 'محاولتين'}.`); }
  otpDone();
}
function enter(isNew) { lset(SES, P.phone); AU.step = 'phone'; AU.mode = 'login'; AU.phone = ''; U.tab = 'home'; render(); main.scrollTop = 0; if (isNew) toast(`أهلاً ${P.first}، جهزنا لك حسابك`); else notifyOnOpen(); }
function notifyOnOpen() { if (!P || !P.notif || needSetup()) return; const a = M.analyze(S).alerts.find(x => x.hi); if (a) setTimeout(() => { if (P && P.notif) toast('تنبيه: ' + a.t, 5200); }, 500); }
function logout() { clearTimeout(_advT); ldel(SES); P = null; S = null; clearInterval(AU.tm); Object.assign(U, { tab: 'home', allAlerts: false, filter: 'all', period: 'd30', from: '', to: '', menu: null, chat: [], busy: false, adv: null, planTxt: '', sim: { type: 'once', name: '', amount: '', months: 12, res: null } }); Object.assign(AU, { mode: 'login', step: 'phone', phone: '', code: '' }); close(); render(); }

/* ---------- settings ---------- */
function openSettings() {
  AU.mode = 'login';
  open(`<h2>الإعدادات</h2>
    <section class="box"><h3>حسابي</h3>
      <label class="field">الاسم الأول<input id="se-name" value="${esc(P.first)}" maxlength="20" autocomplete="given-name"></label>
      <label class="field">تاريخ الميلاد<input id="se-birth" type="date" value="${esc(P.birth)}" min="1920-01-01" max="${M.iso(new Date())}"></label>
      <label class="field">البريد الإلكتروني (اختياري)<input id="se-mail" type="email" inputmode="email" dir="ltr" value="${esc(P.email || '')}" autocomplete="email"></label>
      <p class="err" id="se-err" role="alert"></p><button class="btn solid" data-act="save-profile">حفظ بياناتي</button>
      <dl><div><dt>رقم الجوال</dt><dd><span class="n">${showPhone(P.phone)}</span></dd></div></dl><button class="btn" data-act="chg-phone">تغيير رقم الجوال</button></section>
    <section class="box"><h3>المظهر</h3><div class="chips" role="group" aria-label="المظهر">${Object.entries(THEMES).map(([k, v]) => `<button class="chip" aria-pressed="${theme === k}" data-act="theme" data-v="${k}">${v}</button>`).join('')}</div><p class="muted">النهاري بخلفية سكرية، والليلي بخلفية رصاصية. «تلقائي» يتبع نمط جوالك.</p></section>
    <section class="box"><h3>التنبيهات</h3><button class="sw" role="switch" aria-checked="${!!P.notif}" data-act="notif"><span>${P.notif ? 'التنبيهات مفعّلة' : 'التنبيهات متوقفة'}</span><i></i></button><button class="btn" data-act="notif-test">جرّب تنبيه</button><p class="muted">لما تفتح التطبيق وفيه تنبيه مهم (مثل قرب نفاد الراتب) يطلع لك. الإشعارات خارج التطبيق تحتاج تطبيق جوال حقيقي.</p></section>
    <section class="box"><h3>بياناتي المالية</h3><p class="sm">راتبك ويوم نزوله وهدف الادخار والتزاماتك الشهرية.</p><button class="btn" data-act="finance">الراتب والالتزامات</button></section>
    <button class="btn" data-act="logout">تسجيل الخروج</button><button class="btn" data-act="close">إغلاق</button>`);
}
function openChangePhone() { AU.mode = 'change'; AU.step = 'phone'; AU.phone = ''; open(`<h2>تغيير رقم الجوال</h2><p class="sm">رقمك الحالي <span class="n">${showPhone(P.phone)}</span>. اكتب الرقم الجديد ونرسل له رمز تحقق.</p>${phoneForm()}<button class="btn" data-act="settings">رجوع</button>`); }
function openCodeSheet() { open(`<h2>تأكيد الرقم الجديد</h2><p class="sm">${AU.live ? 'أرسلنا رسالة SMS فيها' : 'أرسلنا'} رمزاً من ${AU.len} أرقام إلى <span class="n">${showPhone(AU.phone)}</span></p>${codeForm()}`); tickResend(); const c = $('#cd'); if (c) c.focus({ preventScroll: true }); }
function finishChange() { ldel(USR + P.phone); P.phone = AU.phone; lset(SES, P.phone); save(); openSettings(); toast('تم تغيير رقم الجوال'); }

/* ---------- receipt scan: camera photo -> our own OCR reads the text on the phone -> our own rules fill the fields -> you review -> saved as one transaction (the photo itself is never stored, never sent) ---------- */
let RC = null;
const fmt2 = n => (+n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const parseNum = M.parseNum;
const toNum = v => parseNum(v);
const RC_MAX = 3;

async function prepImage(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch (e) {
    bmp = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = fr.result; }; fr.onerror = no; fr.readAsDataURL(file); });
  }
  const w0 = bmp.width, h0 = bmp.height; if (!w0 || !h0) throw new Error('empty');
  const k = Math.min(1, 2200 / Math.max(w0, h0)), w = Math.round(w0 * k), h = Math.round(h0 * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.86)); if (!blob) throw new Error('encode');
  const t = document.createElement('canvas'), tk = 160 / h; t.height = 160; t.width = Math.max(40, Math.round(w * tk)); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  if (bmp.close) bmp.close();
  return { blob, w, h, thumb: t };
}
function startScan() { RC = { parts: [], stage: 'pick', err: '', res: null, ctl: null, dupAsked: false }; renderScan(); }
const rcInputs = () => `<input id="rc-cam" type="file" accept="image/*" capture="environment" hidden><input id="rc-pick" type="file" accept="image/*" hidden>`;
function renderScan() {
  if (!RC) return; const r = RC, max = RC_MAX;
  if (r.stage === 'pick') return open(`<h2>صوّر فاتورة</h2><p class="sm">صوّر الفاتورة كاملة بإضاءة كويسة وهي مفرودة. الماسح يقرأ النص من الصورة داخل جوالك ويعبّي المتجر والتاريخ والوقت والبنود والمبلغ، وأنت تراجعها قبل الحفظ.</p>
    ${r.err ? `<p class="err" role="alert">${esc(r.err)}</p>` : ''}<label class="btn solid" for="rc-cam">افتح الكاميرا</label><label class="btn" for="rc-pick">اختر صورة من الجهاز</label>${rcInputs()}
    <p class="muted">الصورة تنقرأ داخل جوالك وما تنرسل لأي جهة وما تنحفظ في التطبيق. يتخزن النص المستخرج بس. أول مرة يحتاج إنترنت عشان يحمّل قارئ النصوص (حوالي 10 ميجا).</p><button class="btn" data-act="close">إلغاء</button>`, 'scan');
  if (r.stage === 'ready') { open(`<h2>الصورة جاهزة</h2><div class="thumbs" id="rc-th"></div>
    ${r.err ? `<p class="err" role="alert">${esc(r.err)}</p>` : ''}<p class="sm">تأكد إن الكتابة واضحة وما فيها ظل أو انعكاس. إذا الفاتورة طويلة صوّر الجزء الباقي في صورة ثانية (من فوق لتحت).</p>
    <button class="btn solid" data-act="rc-read">اقرأ الفاتورة</button>${rcInputs()}
    <div class="row">${r.parts.length < max ? '<label class="btn" for="rc-cam">أضف صورة ثانية</label>' : ''}<button class="btn" data-act="rc-reset">أعد التصوير</button></div><button class="btn" data-act="close">إلغاء</button>`, 'scan');
    const th = $('#rc-th'); if (th) r.parts.forEach(p => th.appendChild(p.thumb)); return; }
  if (r.stage === 'reading') return open(`<h2>جاري قراءة الفاتورة…</h2><div class="bar" role="progressbar" aria-label="جاري القراءة"><i class="ind"></i></div><p class="sm" id="rc-st" role="status" aria-live="polite">${esc(r.status || 'أجهّز القارئ…')}</p><p class="sm">أول مرة ياخذ أطول عشان يحمّل القارئ، بعدها أسرع.</p><button class="btn" data-act="rc-stop">إيقاف</button>`, 'scan');
  if (r.stage === 'error') return open(`<h2>ما قدرت أقرأ الفاتورة</h2><p>${esc(r.err)}</p><div class="row">${r.parts.length ? '<button class="btn solid" data-act="rc-read">جرّب مرة ثانية</button>' : ''}<button class="btn" data-act="rc-reset">صوّر من جديد</button></div><div class="row"><button class="btn" data-act="add-tx">سجّلها يدوياً</button><button class="btn" data-act="close">إغلاق</button></div>`, 'scan');
  if (r.stage === 'review') return viewReview();
}
async function addPart(file) {
  if (!RC || !file) return; const r = RC;
  try { const p = await prepImage(file); if (RC !== r) return; r.parts.push(p); r.err = ''; r.stage = 'ready'; }
  catch (e) { if (RC !== r) return; r.err = 'ما قدرت أفتح الصورة. جرّب صورة JPG أو PNG.'; r.stage = r.parts.length ? 'ready' : 'pick'; }
  renderScan();
}
function rcFail(r, e) {
  const c = e && e.code, m = { engine_load: 'ما قدرت أحمّل قارئ النصوص. أول مرة يحتاج اتصال بالإنترنت. تأكد من الاتصال وجرّب مرة ثانية.', engine_init: 'ما اشتغل قارئ النصوص على هذا الجهاز أو المتصفح. سجّل الفاتورة يدوياً.', ocr_failed: 'صار خلل وأنا أقرأ الصورة. جرّب صورة أوضح أو أصغر.' };
  r.err = m[c] || 'صار خلل مؤقت. جرّب مرة ثانية.'; r.stage = 'error';
}
async function readReceipt() {
  const r = RC; if (!r || !r.parts.length) return;
  r.stage = 'reading'; r.err = ''; r.status = ''; r.ctl = new AbortController(); renderScan();
  try {
    const o = await Scanner.ocr(r.parts.map(p => p.blob), { signal: r.ctl.signal, onStatus: t => { if (RC !== r) return; r.status = t; const el = $('#rc-st'); if (el) el.textContent = t; } });
    if (RC !== r) return;
    const raw = Scanner.parse(o.text, { today: M.iso(new Date()), classify: M.classify, conf: o.conf }), c = cleanReceipt(raw);
    if (c.fail) { r.err = c.fail; r.stage = 'error'; } else { r.res = c; r.stage = 'review'; }
  } catch (e) { if (RC !== r) return; if (e && e.code === 'cancelled') { r.stage = 'ready'; r.err = ''; } else rcFail(r, e); }
  r.ctl = null; renderScan();
}
function cleanReceipt(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { fail: 'ما طلعت نتيجة مفهومة. جرّب صورة أوضح.' };
  if (raw.is_receipt === false) return { fail: 'ما بانت كفاتورة' + (typeof raw.reason === 'string' && raw.reason.trim() ? ': ' + raw.reason.trim().slice(0, 120) : '') + '. صوّرها أقرب وأوضح.' };
  const warn = [], today = M.iso(new Date()), str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
  const merchant = str(raw.merchant, 60); if (!merchant) warn.push('ما انقرأ اسم المتجر. اكتبه.');
  let date = str(raw.date, 10), dOK = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date + 'T00:00:00'));
  if (!dOK) { date = today; warn.push('ما انقرأ التاريخ. حطيت تاريخ اليوم، عدّله إذا غلط.'); }
  else if (date > today) warn.push('التاريخ المقروء بعد اليوم. تأكد منه.');
  else if (Date.parse(today) - Date.parse(date) > 400 * 864e5) warn.push('التاريخ المقروء قديم (أكثر من سنة). تأكد منه.');
  let time = str(raw.time, 8), tm = /^(\d{1,2}):(\d{2})/.exec(time); time = tm && +tm[1] < 24 && +tm[2] < 60 ? String(tm[1]).padStart(2, '0') + ':' + tm[2] : '';
  const items = (Array.isArray(raw.items) ? raw.items : []).slice(0, 80).map(i => ({ n: str(i && i.name, 80), q: toNum(i && i.qty) > 0 ? toNum(i && i.qty) : 1, p: toNum(i && i.total) })).filter(i => i.n || isFinite(i.p)).map(i => ({ n: i.n, q: i.q, p: isFinite(i.p) ? i.p : '' }));
  const sum = items.reduce((a, i) => a + (+i.p || 0), 0), vat = toNum(raw.vat); let total = toNum(raw.total);
  if (!(total > 0)) { if (sum > 0) { total = Math.round(sum * 100) / 100; warn.push('ما انقرأ الإجمالي. حسبته من مجموع البنود، تأكد منه.'); } else { total = ''; warn.push('ما انقرأ الإجمالي. اكتبه.'); } }
  if (!items.length) warn.push('ما انقرأت البنود. تقدر تضيفها بنفسك أو تحفظ بالإجمالي بس.');
  const cur = str(raw.currency, 6).toUpperCase(); if (cur && cur !== 'SAR' && cur !== 'SR' && cur !== 'ر.س') warn.push(`الفاتورة بعملة ${cur} مو بالريال. المبالغ بنفس العملة المطبوعة، حوّلها للريال قبل الحفظ.`);
  if (str(raw.notes, 200)) warn.push(str(raw.notes, 200));
  let bucket = BUCKETS[raw.bucket] ? raw.bucket : null, sub = bucket && SUBS[bucket].includes(raw.sub) ? raw.sub : null;
  if (!bucket || !sub) { const c = M.classify(merchant); bucket = c.bucket; sub = c.sub; }
  return { merchant, date, time, total: total === '' ? '' : String(total), vat: isFinite(vat) && vat >= 0 ? vat : null, pay: str(raw.payment, 20), items: items.map(i => ({ n: i.n, q: String(i.q), p: i.p === '' ? '' : String(i.p) })), bucket, sub, warn };
}
const rcRow = (i, k) => `<div class="two" style="grid-template-columns:minmax(0,2fr) minmax(0,.7fr) minmax(0,1.1fr) 48px;gap:8px;margin-bottom:8px" data-it="${k}"><input class="txt" data-f="n" value="${esc(i.n)}" aria-label="اسم الصنف"><input class="txt" data-f="q" inputmode="decimal" dir="ltr" value="${esc(i.q)}" aria-label="الكمية"><input class="txt" data-f="p" inputmode="decimal" dir="ltr" value="${esc(i.p)}" aria-label="سعر السطر"><button class="btn" style="padding:0" data-act="rc-delitem" data-id="${k}" aria-label="حذف البند">×</button></div>`;
const rcItems = items => (items.length ? '<div style="display:grid;grid-template-columns:minmax(0,2fr) minmax(0,.7fr) minmax(0,1.1fr) 48px;gap:8px;font:700 12px var(--font);margin-bottom:4px"><span>الصنف</span><span>الكمية</span><span>السعر</span><span></span></div>' : '') + items.map(rcRow).join('');
function viewReview() {
  const r = RC.res;
  open(`<h2>راجع الفاتورة</h2><p class="sm">هذا اللي قرأه الماسح من الصورة. القراءة الآلية ممكن تغلط في الأرقام (خصوصاً الوقت والأرقام الصغيرة)، فتأكد منها قبل الحفظ وعدّل أي غلط.</p>
    ${r.warn.map(w => `<p class="err" role="alert">${esc(w)}</p>`).join('')}<p class="err" id="r-err" role="alert"></p>
    <label class="field">المتجر<input id="r-m" value="${esc(r.merchant)}" maxlength="60"></label>
    <div class="two"><label class="field">التاريخ<input id="r-d" type="date" value="${esc(r.date)}"></label><label class="field">الوقت<input id="r-t" type="time" dir="ltr" value="${esc(r.time)}"></label></div>
    <label class="field">الإجمالي (ر.س)<input id="r-tot" inputmode="decimal" dir="ltr" value="${esc(r.total)}"></label>
    <b>البنود</b><div id="r-items">${rcItems(r.items)}</div><p class="sm" id="r-sum"></p><button class="btn" data-act="rc-additem">+ بند</button>
    <b>التصنيف</b>${chipRow('r-bucket', BUCKETS, r.bucket)}<div id="r-subs">${chipRow('r-sub', SUBS[r.bucket], r.sub)}</div>
    <div class="row"><button class="btn solid" data-act="rc-save">حفظ الفاتورة</button><button class="btn" data-act="rc-reset">صوّر من جديد</button></div><button class="btn" data-act="close">إلغاء</button>`, 'scan');
  updRcSum();
}
function collectRc() { const r = RC.res; r.merchant = $('#r-m').value; r.date = $('#r-d').value; r.time = $('#r-t').value; r.total = $('#r-tot').value; r.items = [...document.querySelectorAll('#sheet [data-it]')].map(row => ({ n: row.querySelector('[data-f=n]').value, q: row.querySelector('[data-f=q]').value, p: row.querySelector('[data-f=p]').value })); }
function updRcSum() {
  const el = $('#r-sum'); if (!el) return; const rows = [...document.querySelectorAll('#sheet [data-it]')]; if (!rows.length) { el.textContent = ''; return; }
  const sum = rows.reduce((a, row) => a + (toNum(row.querySelector('[data-f=p]').value) || 0), 0), tot = toNum($('#r-tot').value), vat = RC && RC.res && RC.res.vat || 0;
  const ok = !(tot > 0) || Math.abs(sum - tot) < 0.51 || Math.abs(sum + vat - tot) < 0.51;
  el.textContent = `مجموع البنود: ${fmt2(sum)} ر.س` + (ok ? '' : ` · ما يطابق الإجمالي (${fmt2(tot)}). راجع الأرقام.`); el.style.fontWeight = ok ? '' : '700';
}
function saveReceipt() {
  collectRc(); const r = RC.res, total = toNum(r.total), merchant = r.merchant.trim().slice(0, 60) || 'فاتورة';
  if (!(total > 0)) return setErr('r-err', 'اكتب الإجمالي.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return setErr('r-err', 'اختر التاريخ.');
  const items = r.items.map(i => ({ n: i.n.trim().slice(0, 80), q: toNum(i.q) > 0 ? toNum(i.q) : 1, p: toNum(i.p) })).filter(i => i.n || isFinite(i.p)).map(i => ({ n: i.n || 'صنف', q: i.q, p: isFinite(i.p) ? i.p : 0 }));
  if (!RC.dupAsked && S.tx.some(x => x.date === r.date && Math.abs(x.amount - total) < 0.01 && String(x.desc).toLowerCase() === merchant.toLowerCase())) { RC.dupAsked = true; return setErr('r-err', 'يبدو إن هذي الفاتورة مسجلة من قبل (نفس المتجر والتاريخ والمبلغ). اضغط «حفظ الفاتورة» مرة ثانية إذا تبغى تسجلها.'); }
  wipeDemo();
  const rec = { id: uid(), date: r.date, time: /^\d{2}:\d{2}$/.test(r.time) ? r.time : '', desc: merchant, amount: Math.round(total * 100) / 100, bucket: r.bucket, sub: r.sub, items, vat: r.vat, pay: r.pay || '', src: 'receipt' };
  S.tx.unshift(rec); save(); close(); U.tab = 'tx'; if (!txMatch(rec, M.analyze(S))) { U.filter = 'all'; U.period = 'all'; } render(); main.scrollTop = 0; toast('انحفظت الفاتورة');
}
function rcDetails(x) {
  if (!x || !(x.items && x.items.length || x.time || x.src === 'receipt')) return '';
  return `<section class="box"><h3>تفاصيل الفاتورة</h3>${x.time ? `<p class="sm">الوقت: <span class="n">${esc(x.time)}</span>${x.pay ? ' · الدفع: ' + esc(x.pay) : ''}</p>` : ''}${x.items && x.items.length ? `<ul class="plain">${x.items.map(i => `<li>${esc(i.n)}${i.q > 1 ? ' × ' + fmt2(i.q) : ''}: ${fmt2(i.p)} ر.س</li>`).join('')}</ul>` : ''}${x.vat ? `<p class="sm">الضريبة: ${fmt2(x.vat)} ر.س</p>` : ''}</section>`;
}

/* ---------- events ---------- */
const num = v => { const n = parseNum(v); return isNaN(n) ? 0 : n; };
document.addEventListener('click', e => {
  if (U.menu && !e.target.closest('.dd')) { U.menu = null; render(); }
  const t = e.target.closest('[data-act]'); if (!t) return; const v = t.dataset.v, id = t.dataset.id;
  switch (t.dataset.act) {
    case 'tab': setTab(v); break;
    case 'close': close(); break;
    case 'settings': openSettings(); break;
    case 'finance': openFinance(); break;
    case 'fresh': wipeDemo(); render(); openFinance(); break;
    case 'save-profile': { const r = checkProfile($('#se-name').value, $('#se-birth').value, $('#se-mail').value); if (r.err) { setErr('se-err', r.err); break; } setErr('se-err', ''); P.first = r.first; P.birth = r.birth; P.email = r.email; save(); render(); toast('انحفظت بياناتك'); break; }
    case 'chg-phone': openChangePhone(); break;
    case 'theme': theme = v; lset(THM, v); applyTheme(); document.querySelectorAll('[data-act=theme]').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === v)); break;
    case 'notif': { P.notif = !P.notif; save(); t.setAttribute('aria-checked', P.notif); t.firstElementChild.textContent = P.notif ? 'التنبيهات مفعّلة' : 'التنبيهات متوقفة'; break; }
    case 'notif-test': toast(P.notif ? 'تنبيه تجريبي: هكذا بيطلع لك التنبيه المهم.' : 'التنبيهات متوقفة. فعّلها أول.', 3200); break;
    case 'logout': open(`<h2>تسجيل الخروج</h2><p>بياناتك تبقى محفوظة في هذا الجهاز. ترجع لها برقم جوالك ورمز التحقق.</p><div class="row"><button class="btn solid" data-act="logout-yes">خروج</button><button class="btn" data-act="settings">إلغاء</button></div>`); break;
    case 'logout-yes': logout(); break;
    case 'otp-resend': { if (AU.busy) break; const was = AU.live; t.disabled = true; otpSend(AU.mode, AU.phone).then(r => { if (r.err) { const b = $('#resend'); if (b) b.disabled = false; return setErr('cd-err', r.err); } if (AU.live !== was) { AU.mode === 'change' ? openCodeSheet() : render(); } else { const sc = $('#sms-code'); if (sc) sc.textContent = AU.code; const c = $('#cd'); if (c) { c.value = ''; c.focus(); } setErr('cd-err', ''); tickResend(); } toast('أرسلنا رمزاً جديداً'); }); break; }
    case 'otp-back': clearInterval(AU.tm); AU.step = 'phone'; if (AU.mode === 'change') openChangePhone(); else render(); break;
    case 'dd': U.menu = U.menu === v ? null : v; render(); if (U.menu) focusMenu(); break;
    case 'pick-cat': U.filter = v; U.menu = null; render(); focusDd('cat'); break;
    case 'pick-per': U.period = v; if (v === 'custom') { const r = periodRange('custom', M.analyze(S)); U.from = M.iso(r.from); U.to = M.iso(r.to); } U.menu = null; render(); focusDd('per'); break;
    case 'show-all': U.filter = 'all'; U.period = 'all'; render(); break;
    case 'add-tx': wipeDemo(); openTx(); break;
    case 'pay-cm': { const c = M.analyze(S).cm[+id]; if (!c) break; const k = M.classify(c.name); openTx(null, { desc: c.name, amount: c.amount, date: M.iso(c.date), bucket: 'commit', sub: k.bucket === 'commit' ? k.sub : 'أخرى', title: 'تسجيل دفعة التزام' }); break; }
    case 'alerts-more': U.allAlerts = !U.allAlerts; render(); break;
    case 'edit-tx': openTx(id); break;
    case 't-bucket': TX.bucket = v; TX.sub = SUBS[v][0]; document.querySelectorAll('#t-bucket .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === v)); $('#t-subs').innerHTML = chipRow('t-sub', SUBS[v], TX.sub); break;
    case 't-sub': TX.sub = v; document.querySelectorAll('#t-sub .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === v)); break;
    case 'save-tx': { const a = num($('#t-amt').value), desc = $('#t-desc').value.trim(); if (!desc || a <= 0) { toast('اكتب الوصف والمبلغ'); break; }
      const rec = Object.assign({}, TX, { id: TX.id || uid(), date: $('#t-date').value || M.iso(new Date()), desc, amount: a, bucket: TX.bucket, sub: TX.sub });
      if (TX.id) S.tx = S.tx.map(x => x.id === TX.id ? rec : x); else S.tx.unshift(rec);
      if (!TX.id && AC_EDIT) { const c = findCard(AC_EDIT); if (c) c.status = 'done'; AC_EDIT = null; }
      if (!txMatch(rec, M.analyze(S))) { U.filter = 'all'; U.period = 'all'; }
      save(); close(); render(); toast('انحفظت العملية'); break; }
    case 'del-tx': S.tx = S.tx.filter(x => x.id !== TX.id); save(); close(); render(); break;
    case 'quick': open(`<h2>إضافة</h2><div class="qa">
      <button class="qb" data-act="scan"><span class="ia b-fun">${ico('cam')}</span><span class="tx-m"><b>صوّر فاتورة</b><small>الماسح يقرأها داخل جوالك ويصنّف مشترياتك</small></span></button>
      <button class="qb" data-act="add-tx"><span class="ia b-need">${ico('plus')}</span><span class="tx-m"><b>أضف عملية</b><small>سجّل مصروفك بنفسك</small></span></button>
      <button class="qb" data-act="add-goal"><span class="ia b-commit">${ico('plan')}</span><span class="tx-m"><b>هدف ادخار جديد</b><small>حدد المبلغ والمدة ونحسب لك القسط</small></span></button></div>
      <button class="btn" data-act="close">إغلاق</button>`, 'quick'); break;
    case 'hide': U.hide = !U.hide; render(); break;
    case 'scan': startScan(); break;
    case 'rc-read': readReceipt(); break;
    case 'rc-stop': if (RC && RC.ctl) RC.ctl.abort(); break;
    case 'rc-reset': if (RC) { RC.parts = []; RC.res = null; RC.err = ''; RC.stage = 'pick'; RC.dupAsked = false; renderScan(); } break;
    case 'rc-save': saveReceipt(); break;
    case 'rc-additem': collectRc(); RC.res.items.push({ n: '', q: '1', p: '' }); $('#r-items').innerHTML = rcItems(RC.res.items); updRcSum(); break;
    case 'rc-delitem': collectRc(); RC.res.items.splice(+id, 1); $('#r-items').innerHTML = rcItems(RC.res.items); updRcSum(); break;
    case 'r-bucket': RC.res.bucket = v; RC.res.sub = SUBS[v][0]; document.querySelectorAll('#r-bucket .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === v)); $('#r-subs').innerHTML = chipRow('r-sub', SUBS[v], RC.res.sub); break;
    case 'r-sub': RC.res.sub = v; document.querySelectorAll('#r-sub .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === v)); break;
    case 'add-cm': { collectCm(); S.set.commitments.push({ id: uid(), name: '', amount: 0, due: 1 }); $('#st-cm').innerHTML = cmRows(); break; }
    case 'del-cm': collectCm(); S.set.commitments = S.set.commitments.filter(c => c.id !== id); $('#st-cm').innerHTML = cmRows(); break;
    case 'save-set': { collectCm(); if (S.demo) { S.demo = false; S.tx = []; S.goals = []; } const s = S.set; s.income = num($('#st-inc').value); s.payday = Math.min(31, Math.max(1, Math.round(num($('#st-pay').value)) || 27)); s.saving = num($('#st-sav').value); s.commitments = s.commitments.filter(c => c.name.trim() || c.amount > 0); save(); close(); render(); toast('انحفظت الإعدادات'); break; }
    case 'reset-demo': open(`<h2>ترجع البيانات التجريبية؟</h2><p>بتنمسح بياناتك الحالية (الراتب والعمليات والأهداف) وتحل محلها بيانات تجريبية. ما تقدر تتراجع.</p><div class="row"><button class="btn solid" data-act="reset-demo-yes">نعم، رجّعها</button><button class="btn" data-act="finance">لا، رجوع</button></div>`); break;
    case 'reset-demo-yes': S = M.demo(); save(); close(); render(); toast('رجعت البيانات التجريبية'); break;
    case 'wipe': open(`<h2>تمسح كل بياناتك المالية؟</h2><p>بينمسح راتبك والتزاماتك وكل العمليات والأهداف من هذا الجهاز. ما تقدر تتراجع.</p><div class="row"><button class="btn solid" data-act="wipe-yes">نعم، امسح الكل</button><button class="btn" data-act="finance">لا، رجوع</button></div>`); break;
    case 'wipe-yes': S = { demo: false, set: { income: 0, payday: 27, saving: 0, commitments: [] }, tx: [], goals: [] }; save(); close(); render(); toast('مسحت كل شي'); break;
    case 'add-goal': openGoal(); break;
    case 'edit-goal': openGoal(id); break;
    case 'save-goal': { const name = $('#g-name').value.trim(), target = num($('#g-tar').value); if (!name || target <= 0) { toast('اكتب الاسم والمبلغ'); break; }
      if (S.demo && !GL.id) wipeDemo(); const rec = { id: GL.id || uid(), name, target, saved: num($('#g-sav').value), months: Math.max(1, Math.round(num($('#g-mon').value)) || 12) };
      S.goals = GL.id ? S.goals.map(g => g.id === GL.id ? rec : g) : S.goals.concat([rec]); save(); close(); render(); break; }
    case 'del-goal': S.goals = S.goals.filter(g => g.id !== GL.id); save(); close(); render(); break;
    case 'sim-type': U.sim.type = v; U.sim.res = null; render(); break;
    case 'simulate': { const a = num($('#s-amt').value); U.sim.amount = $('#s-amt').value; const m = $('#s-mon'); if (m) U.sim.months = num(m.value) || 12; if (a <= 0) { toast('اكتب المبلغ'); break; } U.sim.res = M.simulate(S, M.analyze(S), { type: U.sim.type, amount: a, months: U.sim.months }); render(); break; }
    case 'adv-plan': U.planTxt = Advisor.savingsPlan(S, M.analyze(S)); render(); break;
    case 'q': ask(v); break;
    case 'ac-ok': { const c = findCard(id); if (!c || c.status !== 'pending') break; const d = c.data;
      if (c.kind === 'pay') { const r = M.checkPay({ name: d.desc }, S, M.analyze(S), M.iso(M.d0(new Date()))); if (r.err || r.already) { c.status = 'cancelled'; render(); toast(r.already ? 'هذا الالتزام صار مسجل مدفوع' : 'ما عاد لقيت هذا الالتزام'); break; } }
      if (c.kind === 'del') { const k = S.tx.findIndex(x => x.id === d.id); if (k < 0) { c.status = 'cancelled'; render(); toast('هذي العملية ما عادت موجودة'); break; } S.tx.splice(k, 1); c.status = 'done'; save(); render(); toast('انحذفت العملية'); break; }
      if (c.kind === 'saving') { S.set.saving = d.to; c.status = 'done'; save(); render(); toast('تغيّر هدف الادخار'); break; }
      if (c.kind === 'goal') { S.goals = S.goals.concat([{ id: uid(), name: d.name, target: d.target, saved: d.saved || 0, months: d.months }]); c.status = 'done'; save(); render(); toast('انضاف الهدف'); break; }
      c.status = 'done'; S.tx.unshift({ id: uid(), date: d.date, time: '', desc: d.desc, amount: d.amount, bucket: d.bucket, sub: d.sub, src: 'advisor' }); save(); render(); toast(c.kind === 'pay' ? 'سجلت الدفعة' : 'انضافت العملية'); break; }
    case 'ac-no': { const c = findCard(id); if (c && c.status === 'pending') { c.status = 'cancelled'; render(); } break; }
    case 'ac-edit': { const c = findCard(id); if (!c || c.status !== 'pending') break; const d = c.data; openTx(null, { desc: d.desc, amount: d.amount, date: d.date, bucket: d.bucket, sub: d.sub, title: 'راجع العملية قبل الحفظ', card: c.id }); break; }
    case 'ac-sim': { const c = findCard(id); if (!c) break; const d = c.data; U.sim = { type: d.type, name: '', amount: String(d.amount), months: d.months || 12, res: M.simulate(S, M.analyze(S), { type: d.type, amount: d.amount, months: d.months }) }; setTab('plan'); break; }
  }
});
function collectCm() { document.querySelectorAll('[data-cm]').forEach(row => { const c = S.set.commitments.find(x => x.id === row.dataset.cm); if (!c) return; row.querySelectorAll('[data-f]').forEach(i => { const f = i.dataset.f; c[f] = f === 'name' ? i.value : (f === 'due' ? Math.min(31, Math.max(1, Math.round(num(i.value)) || 1)) : num(i.value)); }); }); }
document.addEventListener('submit', e => {
  const f = e.target.id;
  if (f === 'ask-form') { e.preventDefault(); const i = $('#ask-in'), q = i.value; i.value = ''; ask(q); }
  else if (f === 'ph-form') { e.preventDefault(); const ph = normPhone($('#ph').value);
    if (!ph) return setErr('ph-err', 'اكتب رقم جوال سعودي صحيح، مثلاً 0501234567.');
    if (AU.mode === 'change') { if (ph === P.phone) return setErr('ph-err', 'هذا رقمك الحالي.'); if (lget(USR + ph)) return setErr('ph-err', 'هذا الرقم مسجل بحساب ثاني.'); }
    if (AU.busy) return; const btn = e.target.querySelector('button[type=submit]'); setErr('ph-err', ''); if (btn) { btn.disabled = true; btn.textContent = 'جاري الإرسال…'; }
    otpSend(AU.mode, ph).then(r => { if (r.err) { if (btn) { btn.disabled = false; btn.textContent = 'أرسل الرمز'; } return setErr('ph-err', r.err); } if (AU.mode === 'change') openCodeSheet(); else render(); }); }
  else if (f === 'cd-form') { e.preventDefault(); otpVerify($('#cd').value); }
  else if (f === 'pf-form') { e.preventDefault(); const r = checkProfile($('#pf-name').value, $('#pf-birth').value, $('#pf-mail').value); if (r.err) return setErr('pf-err', r.err);
    P = { phone: AU.phone, first: r.first, birth: r.birth, email: r.email, notif: true };
    const old = jget(OLD); S = old && old.set && Array.isArray(old.tx) ? normS(old) : M.demo(); ldel(OLD); save(); enter(true); }
});
document.addEventListener('change', e => { const t = e.target; if ((t.id === 'p-from' || t.id === 'p-to') && t.value) { if (t.id === 'p-from') U.from = t.value; else U.to = t.value; render(); return; } if (t.id === 'rc-cam' || t.id === 'rc-pick') { const f = t.files && t.files[0]; t.value = ''; addPart(f); } });
document.addEventListener('input', e => {
  if (RC && RC.stage === 'review' && (e.target.id === 'r-tot' || (e.target.closest && e.target.closest('[data-it]')))) updRcSum();
  if (e.target.id === 'cd') { const v = toLatin(e.target.value).replace(/\D/g, '').slice(0, AU.len); e.target.value = v; setErr('cd-err', ''); if (v.length === AU.len) otpVerify(v); return; }
  if (e.target.id === 't-desc' && TX && !TX.id) { const c = M.classify(e.target.value); if (!c.unsure) { TX.bucket = c.bucket; TX.sub = c.sub; document.querySelectorAll('#t-bucket .chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === c.bucket)); $('#t-subs').innerHTML = chipRow('t-sub', SUBS[c.bucket], c.sub); } }
});

/* ---------- boot ---------- */
const ses = lget(SES);
if (ses && loadUser(ses)) enter(false); else render();
})();
