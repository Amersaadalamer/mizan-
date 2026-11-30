/* Welcome: the first screen of every session. Three animated scenes (wallet, receipt scan, balance scale),
   progress bars, skip, swipe, keyboard. The app underneath is inert until it closes. Shown once per browser session. */
(function () {
  let seen = false; try { seen = sessionStorage.getItem('mizan.w') === '1'; } catch (e) {}
  const app = document.getElementById('app'); if (!app || seen) return;
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const star = 'M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10z';

  const wallet = `<svg viewBox="0 0 320 300" role="img" aria-label="محفظة برتقالية تطفو فوق قاعدة، وتطلع منها بطاقتان">
  <defs>
    <radialGradient id="w1g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7FE3E8" stop-opacity=".38"/><stop offset="1" stop-color="#7FE3E8" stop-opacity="0"/></radialGradient>
    <linearGradient id="w1b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4601A"/><stop offset="1" stop-color="#A94108"/></linearGradient>
    <linearGradient id="w1f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA35F"/><stop offset=".5" stop-color="#F26B1D"/><stop offset="1" stop-color="#CF5710"/></linearGradient>
    <linearGradient id="w1t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9621A"/><stop offset="1" stop-color="#B94A0C"/></linearGradient>
    <linearGradient id="w1c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF9EC"/><stop offset="1" stop-color="#E6D8BB"/></linearGradient>
    <linearGradient id="w1k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DFAE"/><stop offset="1" stop-color="#C99A4B"/></linearGradient>
    <linearGradient id="w1p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D929B"/><stop offset="1" stop-color="#0D5058"/></linearGradient>
  </defs>
  <circle cx="160" cy="150" r="148" fill="url(#w1g)"/>
  <path d="M56 246v16a104 24 0 0 0 208 0v-16z" fill="#0A3F46"/>
  <ellipse cx="160" cy="246" rx="104" ry="24" fill="url(#w1p)"/>
  <ellipse cx="160" cy="246" rx="104" ry="24" fill="none" stroke="#fff" stroke-opacity=".16"/>
  <ellipse cx="160" cy="246" rx="74" ry="16" fill="none" stroke="#fff" stroke-opacity=".09"/>
  <ellipse class="w1-sh" cx="160" cy="246" rx="70" ry="11" fill="#04222A"/>
  <g class="w1-bob"><g class="w1-in"><g transform="translate(160 164) rotate(-7)">
    <g transform="rotate(11) translate(10 -2)"><g class="w1-card2"><rect x="-52" y="-96" width="104" height="68" rx="11" fill="#1B2D33"/><rect x="-52" y="-80" width="104" height="9" fill="#F26B1D"/><rect x="-40" y="-56" width="34" height="5" rx="2.5" fill="#FFF9EC" opacity=".4"/></g></g>
    <g transform="translate(-8 0) rotate(-5)"><g class="w1-card"><rect x="-52" y="-88" width="104" height="70" rx="11" fill="url(#w1c)"/><rect x="-40" y="-75" width="22" height="16" rx="4" fill="url(#w1k)"/><rect x="-40" y="-48" width="52" height="5" rx="2.5" fill="#23262B" opacity=".26"/><rect x="-40" y="-37" width="32" height="5" rx="2.5" fill="#23262B" opacity=".18"/><circle cx="26" cy="-34" r="9.5" fill="#F26B1D"/><circle cx="38" cy="-34" r="9.5" fill="#23262B" opacity=".28"/></g></g>
    <rect x="-90" y="-34" width="180" height="122" rx="26" fill="url(#w1b)"/>
    <rect x="-90" y="-10" width="180" height="98" rx="26" fill="url(#w1f)"/>
    <path d="M-80 12a22 22 0 0 1 22-22h96" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="3" stroke-linecap="round"/>
    <rect x="-79" y="2" width="158" height="74" rx="17" fill="none" stroke="#FFF9EC" stroke-opacity=".55" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="round"/>
    <rect x="34" y="14" width="68" height="44" rx="15" fill="url(#w1t)"/>
    <rect x="40" y="20" width="56" height="32" rx="10" fill="none" stroke="#FFF9EC" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="4 5" stroke-linecap="round"/>
    <circle cx="74" cy="36" r="10" fill="url(#w1k)"/><circle cx="74" cy="36" r="4.5" fill="#A87420" opacity=".55"/>
  </g></g></g>
  <g transform="translate(58 66)"><path class="tw" d="${star}" fill="#FFF9EC"/></g>
  <g transform="translate(266 84) scale(.8)"><path class="tw b" d="${star}" fill="#FFF9EC"/></g>
  <g transform="translate(250 196) scale(.6)"><path class="tw c" d="${star}" fill="#FFF9EC"/></g>
  <g transform="translate(70 168) scale(.7)"><path class="tw d" d="${star}" fill="#FFF9EC"/></g>
  <g transform="translate(252 138)"><g class="w1-coin"><circle r="15" fill="url(#w1k)"/><circle r="9.5" fill="none" stroke="#A87420" stroke-opacity=".55" stroke-width="2"/></g></g>
</svg>`;

  const scan = `<svg viewBox="0 0 320 300" role="img" aria-label="فاتورة يمر عليها شعاع مسح، وتظهر بجانبها تصنيفات المشتريات">
  <defs>
    <radialGradient id="w2g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7FE3E8" stop-opacity=".34"/><stop offset="1" stop-color="#7FE3E8" stop-opacity="0"/></radialGradient>
    <linearGradient id="w2p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF9EC"/><stop offset="1" stop-color="#E9DCC1"/></linearGradient>
    <linearGradient id="w2l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F26B1D" stop-opacity="0"/><stop offset="1" stop-color="#F26B1D" stop-opacity=".42"/></linearGradient>
  </defs>
  <circle cx="160" cy="150" r="148" fill="url(#w2g)"/>
  <g class="w2-doc">
    <path d="M88 40a6 6 0 0 1 6-6h132a6 6 0 0 1 6 6V248${'l-6 -9 l-6 9 '.repeat(12)}Z" fill="url(#w2p)"/>
    <circle cx="160" cy="62" r="11" fill="#F26B1D"/><path d="M155 62l3.4 3.4 6.6-7" fill="none" stroke="#23262B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="132" y="82" width="56" height="7" rx="3.5" fill="#23262B" opacity=".3"/>
    <g fill="#23262B" opacity=".2"><rect x="104" y="108" width="64" height="6" rx="3"/><rect x="104" y="128" width="48" height="6" rx="3"/><rect x="104" y="148" width="70" height="6" rx="3"/><rect x="104" y="168" width="56" height="6" rx="3"/></g>
    <g fill="#23262B" opacity=".34"><rect x="192" y="108" width="24" height="6" rx="3"/><rect x="198" y="128" width="18" height="6" rx="3"/><rect x="190" y="148" width="26" height="6" rx="3"/><rect x="196" y="168" width="20" height="6" rx="3"/></g>
    <path d="M104 190h112" stroke="#23262B" stroke-opacity=".25" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>
    <rect x="104" y="202" width="46" height="9" rx="4.5" fill="#23262B" opacity=".5"/><rect x="178" y="200" width="38" height="12" rx="6" fill="#F26B1D"/>
    <g fill="#23262B" opacity=".55"><rect x="112" y="222" width="2.5" height="14"/><rect x="118" y="222" width="5" height="14"/><rect x="127" y="222" width="2.5" height="14"/><rect x="134" y="222" width="4" height="14"/><rect x="142" y="222" width="2.5" height="14"/><rect x="149" y="222" width="6" height="14"/><rect x="159" y="222" width="2.5" height="14"/><rect x="166" y="222" width="4" height="14"/><rect x="174" y="222" width="2.5" height="14"/><rect x="181" y="222" width="5" height="14"/><rect x="190" y="222" width="2.5" height="14"/><rect x="197" y="222" width="4" height="14"/></g>
    <g class="w2-scan"><rect x="80" y="-44" width="160" height="44" fill="url(#w2l)"/><rect x="76" y="-2" width="168" height="4" rx="2" fill="#FFB27E"/><rect x="76" y="-6" width="168" height="12" rx="6" fill="#F26B1D" opacity=".35"/></g>
  </g>
  <g class="w2-br" fill="none" stroke="#FF8A45" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M68 56V26a4 4 0 0 1 4-4h30"/><path d="M218 22h30a4 4 0 0 1 4 4v30"/><path d="M252 236v30a4 4 0 0 1-4 4h-30"/><path d="M102 270H72a4 4 0 0 1-4-4v-30"/></g>
  <g transform="translate(236 92)"><g class="w2-chip"><rect width="76" height="30" rx="15" fill="#FFF9EC"/><circle cx="62" cy="15" r="6" fill="#F26B1D"/><text x="28" y="20.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#23262B">ترفيه · 14</text></g></g>
  <g transform="translate(8 150)"><g class="w2-chip b"><rect width="84" height="30" rx="15" fill="#FFF9EC"/><circle cx="70" cy="15" r="6" fill="#0B6E76"/><text x="32" y="20.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#23262B">بقالة · 233</text></g></g>
  <g transform="translate(228 188)"><g class="w2-chip c"><rect width="84" height="30" rx="15" fill="#FFF9EC"/><circle cx="70" cy="15" r="6" fill="#4B5058"/><text x="32" y="20.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#23262B">التزام · 800</text></g></g>
</svg>`;

  const ease = 'calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite"';
  const pan = (cx, body) => `<g><animateTransform attributeName="transform" type="rotate" values="5 ${cx} 74;-5 ${cx} 74;5 ${cx} 74" dur="5.4s" ${ease}/>
      <path d="M${cx} 74L${cx - 34} 170M${cx} 74L${cx + 34} 170" stroke="#FFF9EC" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>
      <path d="M${cx - 42} 170H${cx + 42}A42 26 0 0 1 ${cx - 42} 170Z" fill="url(#w3t)"/>${body}</g>`;
  const scale = `<svg viewBox="0 0 320 300" role="img" aria-label="ميزان بكفتين، كفة فيها عملات وكفة فيها أوراق نقدية، يتمايل ببطء">
  <defs>
    <radialGradient id="w3g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7FE3E8" stop-opacity=".34"/><stop offset="1" stop-color="#7FE3E8" stop-opacity="0"/></radialGradient>
    <linearGradient id="w3o" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF8A45"/><stop offset=".55" stop-color="#F26B1D"/><stop offset="1" stop-color="#C4520F"/></linearGradient>
    <linearGradient id="w3c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF9EC"/><stop offset="1" stop-color="#E2D3B4"/></linearGradient>
    <linearGradient id="w3t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22A0A9"/><stop offset="1" stop-color="#0C5A62"/></linearGradient>
    <linearGradient id="w3k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DFAE"/><stop offset="1" stop-color="#C99A4B"/></linearGradient>
  </defs>
  <circle cx="160" cy="150" r="148" fill="url(#w3g)"/>
  <ellipse cx="160" cy="284" rx="86" ry="9" fill="#04222A" opacity=".45"/>
  <path d="M92 272h136a8 8 0 0 1 8 8v4H84v-4a8 8 0 0 1 8-8z" fill="url(#w3t)"/>
  <rect x="152" y="80" width="16" height="196" rx="8" fill="url(#w3o)"/>
  <g><animateTransform attributeName="transform" type="rotate" values="-5 160 74;5 160 74;-5 160 74" dur="5.4s" ${ease}/>
    <rect x="42" y="68" width="236" height="12" rx="6" fill="url(#w3c)"/>
    <circle cx="48" cy="74" r="8" fill="#FFF9EC"/><circle cx="272" cy="74" r="8" fill="#FFF9EC"/>
    ${pan(48, '<rect x="14" y="156" width="34" height="9" rx="4.5" fill="url(#w3o)"/><rect x="18" y="147" width="34" height="9" rx="4.5" fill="#FFA063"/><rect x="12" y="138" width="34" height="9" rx="4.5" fill="url(#w3o)"/><circle cx="68" cy="152" r="14" fill="url(#w3k)"/><circle cx="68" cy="152" r="8.5" fill="none" stroke="#A87420" stroke-opacity=".55" stroke-width="2"/>')}
    ${pan(272, '<rect x="238" y="152" width="46" height="14" rx="4" fill="#FFF9EC"/><rect x="244" y="143" width="46" height="14" rx="4" fill="#E6D8BB"/><rect x="236" y="134" width="46" height="14" rx="4" fill="#FFF9EC"/><circle cx="259" cy="141" r="4" fill="#F26B1D"/>')}
  </g>
  <circle cx="160" cy="74" r="15" fill="url(#w3o)"/><circle cx="160" cy="74" r="5.5" fill="#FFF9EC"/>
  <g transform="translate(62 40) scale(.7)"><path class="tw" d="${star}" fill="#FFF9EC"/></g>
  <g transform="translate(262 232) scale(.8)"><path class="tw b" d="${star}" fill="#FFF9EC"/></g>
  <g transform="translate(40 232) scale(.6)"><path class="tw c" d="${star}" fill="#FFF9EC"/></g>
</svg>`;

  const SL = [
    { t: 'اوزن مصروفك', p: 'وخلّ راتبك يكفيك لآخر الشهر.', art: wallet },
    { t: 'صوّر فاتورتك والباقي علينا', p: 'الماسح يقرأ الفاتورة داخل جوالك ويعبّي المتجر والمبلغ والبنود، وأنت تراجعها وتحفظ.', art: scan },
    { t: 'قرّر بثقة', p: 'لو اشتريت هذا، وش يصير براتبك؟ جرّب قبل لا تدفع.', art: scale }
  ];
  const chev = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const w = document.createElement('div'); w.className = 'welcome'; w.id = 'welcome'; w.setAttribute('role', 'region'); w.setAttribute('aria-label', 'مرحباً بك في ميزان'); w.setAttribute('aria-roledescription', 'مقدمة');
  w.innerHTML = `<div class="w-top"><div class="w-prog" aria-hidden="true">${SL.map(() => '<i></i>').join('')}</div><button class="w-skip" data-w="skip">تخطّي</button></div>
    <div class="w-logo" aria-label="ميزان">ميز<span class="al">ا</span>ن</div>
    <div class="w-stage">${SL.map((s, i) => `<section class="w-slide" data-i="${i}" aria-label="${i + 1} من ${SL.length}"><div class="w-art">${s.art}</div><div class="w-copy"><h1>${s.t}</h1><p>${s.p}</p></div></section>`).join('')}</div>
    <div class="w-foot"><button class="btn solid w-next" data-w="next"><span id="w-nl">التالي</span>${chev}</button></div>`;
  let intro = null;
  try { if (window.MizanIntro) intro = MizanIntro.mount(w, { reduce, onfail: () => { w.classList.remove('has-intro', 'on-intro'); intro = null; } }); } catch (e) { intro = null; }
  if (intro) { w.classList.add('has-intro'); w._intro = intro; }
  const shell = ['.top', 'main', '.tabs'].map(q => app.querySelector(q)).filter(Boolean);
  shell.forEach(e => e.setAttribute('inert', ''));
  app.appendChild(w);
  const slides = [...w.querySelectorAll('.w-slide')], segs = [...w.querySelectorAll('.w-prog i')], nl = w.querySelector('#w-nl');
  let i = -1, done = false;
  function show(n) {
    n = Math.max(0, Math.min(SL.length - 1, n)); if (n === i) return; i = n;
    slides.forEach((s, k) => { s.classList.toggle('on', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    segs.forEach((g, k) => g.classList.toggle('on', k <= i));
    nl.textContent = i === SL.length - 1 ? 'ابدأ الآن' : 'التالي';
    if (intro) { w.classList.toggle('on-intro', i === 0); if (i === 0) intro.restart(); else intro.stop(); }
  }
  function end() {
    if (done) return; done = true;
    try { sessionStorage.setItem('mizan.w', '1'); } catch (e) {}
    shell.forEach(e => e.removeAttribute('inert'));
    if (intro) intro.stop();
    w.classList.add('out');
    const m = document.getElementById('main'); if (m) m.focus({ preventScroll: true });
    setTimeout(() => { if (intro) intro.destroy(); w.remove(); }, reduce ? 0 : 500);
  }
  w.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b) return; if (b.dataset.w === 'skip') end(); else if (i >= SL.length - 1) end(); else show(i + 1); });
  w.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i + 1); else if (e.key === 'ArrowRight') show(i - 1); else if (e.key === 'Escape') end(); });
  let x0 = null;
  w.addEventListener('pointerdown', e => { if (!e.target.closest('button')) x0 = e.clientX; });
  w.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (dx > 50) show(i + 1); else if (dx < -50) show(i - 1); });
  w.addEventListener('pointercancel', () => { x0 = null; });
  if (reduce) w.querySelectorAll('svg').forEach(s => { try { s.pauseAnimations(); } catch (e) {} });
  show(0);
  w.tabIndex = -1; w.focus({ preventScroll: true });
})();
