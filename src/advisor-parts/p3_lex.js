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
