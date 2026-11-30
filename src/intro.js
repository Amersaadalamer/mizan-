/* Intro: the opening scene, designed in Stewdio and replayed here on a canvas.
   Same drawing scripts, same keyframes: wallet rises, cards fan out, coins drop in, the balance counts up,
   then the wordmark appears and the balance scale settles on the orange alef. 7 s, then it idles. */
(function () {
  'use strict';
  const DUR = 7, W0 = 1080, H0 = 1920;
  const FAM = 'Cairo, "Segoe UI", Tahoma, system-ui, sans-serif';
  const defineRenderer = f => f;
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.max(0, Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2));
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
    };
  }

  /* ---------- easing + keyframes ---------- */
  const bez = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for (let k = 0; k < 22; k++) { const xv = ((ax * t + bx) * t + cx) * t; if (xv < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return ((ay * t + by) * t + cy) * t;
    };
  };
  const EO = bez(0.16, 1, 0.3, 1), IO = bez(0.65, 0, 0.35, 1), IO2 = bez(0.45, 0, 0.55, 1);
  const BO = bez(0.34, 1.56, 0.64, 1), GR = bez(0.5, 0, 0.9, 0.6), CNT = bez(0.2, 0.8, 0.2, 1);
  const sample = (keys, t) => {
    const n = keys.length;
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (i < n - 2 && t >= keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], u = (t - a[0]) / (b[0] - a[0]), e = a[2] ? a[2](u) : u, va = a[1], vb = b[1];
    return Array.isArray(va) ? va.map((v, k) => v + (vb[k] - v) * e) : va + (vb - va) * e;
  };
  const rgb = h => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255, a: 1 });

  /* ---------- drawing scripts (from the Stewdio file) ---------- */
  const F_bg = defineRenderer((graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const { glow, pulse, top, mid, bottom } = graphic.inputs;
    const css = (c) => `rgb(${Math.round(c.r * 255)} ${Math.round(c.g * 255)} ${Math.round(c.b * 255)})`;
    const clamp = (v) => Math.max(0, Math.min(1, v));
    return {
      render() {
        const { width: w, height: h } = graphic.size;
        const g = ctx.createLinearGradient(w * 0.2, 0, w * 0.8, h);
        g.addColorStop(0, css(top.value)); g.addColorStop(0.46, css(mid.value)); g.addColorStop(1, css(bottom.value));
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        const gl = clamp(glow.value), pu = clamp(pulse.value);
        const r = ctx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.44, w * (0.95 + 0.12 * pu));
        r.addColorStop(0, `rgba(63,191,201,${0.34 * gl + 0.18 * pu})`); r.addColorStop(1, 'rgba(63,191,201,0)');
        ctx.fillStyle = r; ctx.fillRect(0, 0, w, h);
        const o = ctx.createRadialGradient(w * 0.5, h * 1.03, 0, w * 0.5, h * 1.03, w * 0.95);
        o.addColorStop(0, `rgba(242,107,29,${0.24 * gl})`); o.addColorStop(1, 'rgba(242,107,29,0)');
        ctx.fillStyle = o; ctx.fillRect(0, 0, w, h);
      }
    };
  });

  const F_rings = defineRenderer((graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const { t, on, cy } = graphic.inputs;
    return {
      render() {
        const { width: w } = graphic.size;
        const k = Math.max(0, Math.min(1, on.value));
        if (k <= 0) return;
        for (let i = 0; i < 4; i++) {
          const p = (((t.value + i / 4) % 1) + 1) % 1;
          const r = 170 + p * 650;
          const a = Math.pow(1 - p, 1.6) * 0.32 * k;
          ctx.lineWidth = 2 + (1 - p) * 4;
          ctx.strokeStyle = `rgba(255,249,236,${a})`;
          ctx.beginPath(); ctx.arc(w / 2, cy.value, r, 0, Math.PI * 2); ctx.stroke();
        }
      }
    };
  });

  const F_sparkles = defineRenderer((graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const { t, appear } = graphic.inputs;
    const R = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
    const star = (x, y, s) => {
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 - Math.PI / 2, rad = k % 2 === 0 ? s : s * 0.26;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    };
    return {
      render() {
        const { width: w, height: h } = graphic.size;
        const ap = Math.max(0, Math.min(1, appear.value));
        if (ap <= 0) return;
        for (let i = 0; i < 20; i++) {
          const x = 60 + R(i, 1) * (w - 120), y = 80 + R(i, 2) * (h - 160), s = 8 + R(i, 3) * 18;
          const tw = 0.5 + 0.5 * Math.sin((t.value * 0.55 + R(i, 4)) * Math.PI * 2);
          const a = (0.12 + 0.7 * tw) * ap;
          ctx.fillStyle = i % 5 === 0 ? `rgba(255,138,69,${a})` : `rgba(255,249,236,${a})`;
          star(x, y, s);
        }
      }
    };
  });

  const F_shadow = defineRenderer((graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const { s } = graphic.inputs;
    return {
      render() {
        const k = Math.max(0, Math.min(1, s.value));
        if (k <= 0) return;
        ctx.save(); ctx.translate(500, 150); ctx.scale(1, 0.24);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 400);
        g.addColorStop(0, `rgba(0,0,0,${0.5 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 400, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    };
  });

  const F_back = defineRenderer((graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const { cards } = graphic.inputs;
    const lerp = (a, b, t) => a + (b - a) * t;
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
    const card = (cx, cy, rot, kind) => {
      const w = 400, h = 250;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((rot * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 30 * graphic.pixelRatio; ctx.shadowOffsetY = 12 * graphic.pixelRatio;
      const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      if (kind === 0) { g.addColorStop(0, '#FFF9EC'); g.addColorStop(1, '#E4D6B6'); }
      else { g.addColorStop(0, '#363B43'); g.addColorStop(1, '#17191D'); }
      ctx.fillStyle = g; rr(-w / 2, -h / 2, w, h, 34); ctx.fill();
      ctx.shadowColor = 'transparent';
      if (kind === 0) {
        ctx.fillStyle = '#0B6E76'; rr(-w / 2 + 36, -h / 2 + 40, 120, 18, 9); ctx.fill();
        ctx.fillStyle = '#E0B56A'; rr(-w / 2 + 36, -h / 2 + 88, 66, 50, 12); ctx.fill();
        ctx.fillStyle = 'rgba(35,38,43,0.22)';
        rr(-w / 2 + 36, h / 2 - 62, 200, 14, 7); ctx.fill(); rr(-w / 2 + 36, h / 2 - 38, 120, 14, 7); ctx.fill();
      } else {
        ctx.fillStyle = '#F26B1D'; ctx.fillRect(-w / 2, -h / 2 + 52, w, 48);
        ctx.fillStyle = 'rgba(247,238,220,0.22)'; rr(-w / 2 + 36, h / 2 - 62, 200, 14, 7); ctx.fill();
        ctx.fillStyle = 'rgba(242,107,29,0.9)'; ctx.beginPath(); ctx.arc(w / 2 - 82, h / 2 - 50, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(247,238,220,0.85)'; ctx.beginPath(); ctx.arc(w / 2 - 54, h / 2 - 50, 24, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };
    return {
      render() {
        const e = Math.max(0, cards.value);
        const bg = ctx.createLinearGradient(190, 400, 810, 860);
        bg.addColorStop(0, '#B84A0E'); bg.addColorStop(1, '#7A2D05');
        ctx.fillStyle = bg; rr(190, 400, 620, 460, 76); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.30)'; rr(214, 420, 572, 130, 56); ctx.fill();
        card(575, lerp(700, 405, e), lerp(0, 7, e), 1);
        card(430, lerp(690, 370, e), lerp(0, -8, e), 0);
      }
    };
  });

  const F_coins = defineRenderer((graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const ins = graphic.inputs;
    const keys = ['c1', 'c2', 'c3', 'c4', 'c5'];
    const S = [[170, 220], [350, 150], [500, 125], [680, 150], [830, 220]];
    const T = [[440, 640], [490, 650], [540, 640], [470, 660], [520, 650]];
    const coin = (x, y, r, rot, alpha) => {
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
      ctx.scale(Math.abs(Math.cos(rot)) * 0.62 + 0.38, 1);
      ctx.shadowColor = 'rgba(255,196,110,0.65)'; ctx.shadowBlur = 26 * graphic.pixelRatio;
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#FFF3DA'); g.addColorStop(1, '#E2A84C');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = r * 0.12; ctx.strokeStyle = '#C98A2E'; ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = r * 0.07; ctx.strokeStyle = 'rgba(201,138,46,0.7)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(201,138,46,0.85)'; ctx.beginPath(); ctx.roundRect(-r * 0.08, -r * 0.34, r * 0.16, r * 0.68, r * 0.08); ctx.fill();
      ctx.restore();
    };
    return {
      render() {
        for (let i = 0; i < 5; i++) {
          const p = ins[keys[i]].value;
          if (p <= 0 || p >= 1) continue;
          const [sx, sy] = S[i], [tx, ty] = T[i];
          const cx = (sx + tx) / 2, cy = 80, u = 1 - p;
          const x = u * u * sx + 2 * u * p * cx + p * p * tx;
          const y = u * u * sy + 2 * u * p * cy + p * p * ty;
          const a = p < 0.1 ? p / 0.1 : p > 0.95 ? (1 - p) / 0.05 : 1;
          coin(x, y, 66 * (1 - 0.2 * p), p * 6.5 + i, a);
        }
      }
    };
  });

  const F_front = defineRenderer((graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const { sheen } = graphic.inputs;
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
    return {
      render() {
        const g = ctx.createLinearGradient(170, 540, 830, 880);
        g.addColorStop(0, '#FFA35F'); g.addColorStop(0.45, '#F26B1D'); g.addColorStop(1, '#B8480A');
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 40 * graphic.pixelRatio; ctx.shadowOffsetY = 16 * graphic.pixelRatio;
        ctx.fillStyle = g; rr(170, 540, 660, 340, 84); ctx.fill();
        ctx.restore();
        ctx.save(); rr(170, 540, 660, 340, 84); ctx.clip();
        const hg = ctx.createLinearGradient(0, 540, 0, 650);
        hg.addColorStop(0, 'rgba(255,255,255,0.30)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hg; ctx.fillRect(170, 540, 660, 110);
        const bs = ctx.createLinearGradient(0, 760, 0, 880);
        bs.addColorStop(0, 'rgba(0,0,0,0)'); bs.addColorStop(1, 'rgba(60,20,0,0.28)');
        ctx.fillStyle = bs; ctx.fillRect(170, 760, 660, 120);
        const s = sheen.value;
        if (s > 0 && s < 1) {
          const x = -200 + s * 1300;
          const sg = ctx.createLinearGradient(x - 110, 0, x + 110, 0);
          sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.34)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sg; ctx.beginPath();
          ctx.moveTo(x - 110 + 90, 520); ctx.lineTo(x + 110 + 90, 520); ctx.lineTo(x + 110 - 90, 900); ctx.lineTo(x - 110 - 90, 900);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        ctx.save(); ctx.setLineDash([16, 14]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,249,236,0.45)';
        rr(204, 574, 592, 272, 56); ctx.stroke(); ctx.restore();
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 24 * graphic.pixelRatio; ctx.shadowOffsetY = 8 * graphic.pixelRatio;
        const cg = ctx.createLinearGradient(640, 650, 850, 780);
        cg.addColorStop(0, '#3C424A'); cg.addColorStop(1, '#17191D');
        ctx.fillStyle = cg; rr(640, 650, 210, 130, 65); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#FFF9EC'; ctx.beginPath(); ctx.arc(745, 715, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F26B1D'; ctx.beginPath(); ctx.arc(745, 715, 10, 0, Math.PI * 2); ctx.fill();
      }
    };
  });

  const F_balance = defineRenderer(async (graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const fH = await graphic.inputs.heading.load();
    const fL = await graphic.inputs.label.load();
    const { value, show } = graphic.inputs;
    return {
      render() {
        const { width: w, height: h } = graphic.size;
        const sh = Math.max(0, Math.min(1, show.value));
        if (sh <= 0) return;
        ctx.save(); ctx.globalAlpha = sh; ctx.translate(0, (1 - sh) * 36);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.38)'; ctx.shadowBlur = 40 * graphic.pixelRatio; ctx.shadowOffsetY = 18 * graphic.pixelRatio;
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#32373F'); g.addColorStop(1, '#17191D');
        ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(20, 10, w - 40, h - 50, 64); ctx.fill();
        ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.roundRect(20, 10, w - 40, h - 50, 64); ctx.clip();
        const og = ctx.createRadialGradient(60, 20, 0, 60, 20, 360);
        og.addColorStop(0, 'rgba(242,107,29,0.34)'); og.addColorStop(1, 'rgba(242,107,29,0)');
        ctx.fillStyle = og; ctx.fillRect(0, 0, w, h);
        ctx.restore();
        ctx.textBaseline = 'alphabetic'; ctx.direction = 'rtl'; ctx.textAlign = 'right';
        ctx.font = `700 32px ${fL}`; ctx.fillStyle = 'rgba(247,238,220,0.86)';
        ctx.fillText('المتبقي من راتبك', w - 70, 76);
        ctx.direction = 'ltr'; ctx.font = `900 108px ${fH}`;
        const boxW = ctx.measureText('8,888').width;
        const num = Math.round(value.value).toLocaleString('en-US');
        ctx.fillStyle = '#FF8A45'; ctx.fillText(num, w - 70, 186);
        ctx.direction = 'rtl'; ctx.font = `900 50px ${fH}`; ctx.fillStyle = '#F7EEDC';
        ctx.fillText('ر.س', w - 70 - boxW - 18, 186);
        ctx.restore();
      }
    };
  });

  const F_word = defineRenderer(async (graphic) => {
    const ctx = graphic.canvas.getContext('2d');
    const fam = await graphic.inputs.brand.load();
    const { reveal, alef, tilt, beam, ink, accent } = graphic.inputs;
    const css = (c, a = 1) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
    return {
      render() {
        const { width: w, height: h } = graphic.size;
        const fs = 300;
        ctx.font = `800 ${fs}px ${fam}`; ctx.direction = 'rtl'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        const w1 = ctx.measureText('ميز').width, m2 = ctx.measureText('ا'), w2 = m2.width, w3 = ctx.measureText('ن').width;
        const x0 = (w - (w1 + w2 + w3)) / 2, base = h * 0.76, ax = x0 + w3 + w2 / 2;
        const ay = base - m2.actualBoundingBoxAscent;
        const rv = reveal.value, pA = ease(rv * 2), pN = ease(rv * 2 - 0.5), a = alef.value, aa = clamp(a * 3);
        if (aa > 0) {
          const gl = ctx.createRadialGradient(ax, base - 120, 0, ax, base - 120, 260);
          gl.addColorStop(0, css(accent.value, 0.26 * clamp(a))); gl.addColorStop(1, css(accent.value, 0));
          ctx.fillStyle = gl; ctx.fillRect(0, 0, w, h);
        }
        ctx.globalAlpha = pA; ctx.fillStyle = css(ink.value);
        ctx.fillText('ميز', x0 + w3 + w2, base + (1 - pA) * 60);
        ctx.globalAlpha = pN; ctx.fillText('ن', x0, base + (1 - pN) * 60);
        ctx.globalAlpha = aa; ctx.fillStyle = css(accent.value);
        ctx.fillText('ا', x0 + w3, base - (1 - a) * 330);
        ctx.globalAlpha = 1;
        const bm = clamp(beam.value);
        if (bm > 0) {
          ctx.save(); ctx.globalAlpha = bm;
          const px = ax, py = ay - 58, th = (tilt.value * Math.PI) / 180, L = 255 * (0.6 + 0.4 * bm);
          const e1 = [px - Math.cos(th) * L, py - Math.sin(th) * L], e2 = [px + Math.cos(th) * L, py + Math.sin(th) * L];
          ctx.lineCap = 'round'; ctx.strokeStyle = css(accent.value, 0.9); ctx.lineWidth = 8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, ay + 4); ctx.stroke();
          ctx.strokeStyle = css(ink.value, 0.95); ctx.lineWidth = 12;
          ctx.beginPath(); ctx.moveTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.stroke();
          for (let k = 0; k < 2; k++) {
            const e = k === 0 ? e1 : e2, py2 = e[1] + 66;
            ctx.strokeStyle = css(ink.value, 0.7); ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] - 34, py2 - 6); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] + 34, py2 - 6); ctx.stroke();
            ctx.fillStyle = css(ink.value, 0.96); ctx.beginPath(); ctx.arc(e[0], py2 - 8, 40, 0, Math.PI); ctx.closePath(); ctx.fill();
            ctx.fillStyle = k === 0 ? css(accent.value) : '#E2A84C';
            ctx.beginPath(); ctx.arc(e[0], py2 - 30, 17, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = css(accent.value); ctx.beginPath(); ctx.arc(px, py, 17, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = css(ink.value); ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    };
  });

  /* ---------- timeline (same keyframes as the Stewdio file) ---------- */
  const K = {
    glow: [[0, 0, EO], [1.6, 1]],
    pulse: [[2.6, 0], [2.67, 0.5], [2.86, 0], [2.89, 0.5], [3.08, 0], [3.11, 0.5], [3.3, 0], [3.33, 0.5], [3.52, 0], [3.55, 0.9], [4.2, 0]],
    ringsOn: [[0, 0], [0.5, 0, EO], [1.4, 1]],
    ringsCy: [[0, 1000], [3.9, 1000, IO], [4.9, 710]],
    sparkOn: [[0.4, 0], [1.8, 1]],
    sPos: [[0, [540, 1260], EO], [1.1, [540, 910]], [3.9, [540, 910], IO], [4.9, [540, 650], IO2], [5.9, [540, 636], IO2], [6.9, [540, 650]]],
    sScale: [[0, [0.8, 0.8], EO], [1.1, [1, 1]], [2.6, [1, 1]], [2.67, [1.035, 1.035]], [2.85, [1, 1]], [2.89, [1.035, 1.035]], [3.07, [1, 1]], [3.11, [1.035, 1.035]], [3.29, [1, 1]], [3.33, [1.035, 1.035]], [3.5, [1, 1]], [3.55, [1.045, 1.045]], [3.8, [1, 1]], [3.9, [1, 1], IO], [4.9, [0.62, 0.62]]],
    sRot: [[0, -8, EO], [1.1, 0]],
    sOp: [[0, 0], [0.5, 1]],
    shadow: [[0, 0, EO], [1.1, 1]],
    cards: [[0, 0], [1.25, 0, BO], [2.15, 1]],
    c: [1.9, 2.12, 2.34, 2.56, 2.78].map(s => [[s, 0, GR], [s + 0.85, 1]]),
    sheen: [[0, 0], [1.1, 0, IO2], [2.0, 1], [2.01, 0], [3.7, 0, IO2], [4.7, 1]],
    bShow: [[2.5, 0, EO], [3.0, 1], [3.7, 1, IO], [4.15, 0]],
    bVal: [[2.5, 0, CNT], [3.6, 2850]],
    reveal: [[4.15, 0, EO], [5, 1]],
    alef: [[4.5, 0, BO], [5.15, 1]],
    beam: [[4.9, 0, EO], [5.25, 1]],
    tilt: [[5, 13, IO2], [5.28, -7, IO2], [5.55, 4, IO2], [5.8, -2, IO2], [6.05, 0.8, IO2], [6.3, 0]],
    tagOp: [[5.3, 0, EO], [5.9, 1]], tagY: [[5.3, 1590, EO], [5.9, 1560]],
    subOp: [[5.55, 0, EO], [6.15, 0.82]], subY: [[5.55, 1676, EO], [6.15, 1650]]
  };

  function mount(host, opts) {
    opts = opts || {};
    const reduce = !!opts.reduce;
    const canvas = document.createElement('canvas');
    canvas.className = 'w-intro'; canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return null; }
    let W = 0, H = 0, DPR = 1, ready = false, dead = false, running = false, raf = 0, t0 = 0, lastT = 6.9, gen = 0, insT = 0, insB = 0;

    const mk = (w, h, spec) => {
      const inputs = {};
      for (const k in spec) {
        const s = spec[k];
        if (s.font) inputs[k] = { kind: 'font', load: async () => FAM };
        else if (s.color) inputs[k] = { kind: 'color', value: s.color };
        else inputs[k] = { kind: 'number', value: s.v };
      }
      return { size: { width: w, height: h }, pixelRatio: 1, canvas: { getContext: () => ctx }, inputs };
    };
    const num = (...ks) => { const o = {}; ks.forEach(k => { o[k] = { v: 0 }; }); return o; };
    const G = {
      bg: mk(W0, H0, { top: { color: rgb('#0E7C85') }, mid: { color: rgb('#0A4F57') }, bottom: { color: rgb('#15262B') }, glow: { v: 0 }, pulse: { v: 0 } }),
      rings: mk(W0, H0, { t: { v: 0 }, on: { v: 0 }, cy: { v: 1000 } }),
      spark: mk(W0, H0, { t: { v: 0 }, appear: { v: 0 } }),
      shadow: mk(1000, 300, num('s')),
      back: mk(1000, 1100, num('cards')),
      coins: mk(1000, 1100, num('c1', 'c2', 'c3', 'c4', 'c5')),
      front: mk(1000, 1100, num('sheen')),
      bal: mk(760, 250, { value: { v: 0 }, show: { v: 0 }, heading: { font: 1 }, label: { font: 1 } }),
      word: mk(1000, 560, { reveal: { v: 0 }, alef: { v: 0 }, tilt: { v: 13 }, beam: { v: 0 }, ink: { color: rgb('#FFF9EC') }, accent: { color: rgb('#FF8A45') }, brand: { font: 1 } })
    };
    let R = {};
    const fontsReady = () => {
      if (!document.fonts || !document.fonts.load) return Promise.resolve();
      const loads = ['600', '700', '800', '900'].map(w => document.fonts.load(`${w} 64px Cairo`, 'ميزان 2,850').catch(() => {}));
      return Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 2500))]);
    };
    const init = fontsReady().then(() => Promise.all([
      F_bg(G.bg), F_rings(G.rings), F_sparkles(G.spark), F_shadow(G.shadow), F_back(G.back), F_coins(G.coins), F_front(G.front), F_balance(G.bal), F_word(G.word)
    ])).then(r => {
      R = { bg: r[0], rings: r[1], spark: r[2], shadow: r[3], back: r[4], coins: r[5], front: r[6], bal: r[7], word: r[8] };
      ready = true;
    });

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      DPR = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.8e6 / (W * H)));
      const tp = host.querySelector('.w-top'), bt = host.querySelector('.w-next');
      insT = tp ? Math.max(0, tp.getBoundingClientRect().bottom - r.top) : 0;
      insB = bt ? Math.max(0, r.bottom - bt.getBoundingClientRect().top) : 0;
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    }
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(() => { resize(); if (ready && (!running || reduce)) draw(lastT); }); ro.observe(canvas); }

    const set = (g, o) => { for (const k in o) g.inputs[k].value = o[k]; };
    function text(str, y, weight, size, color, alpha) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.font = `${weight} ${size}px ${FAM}`; ctx.direction = 'rtl';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(str, 540, y); ctx.restore();
    }
    function draw(t) {
      if (!ready || dead) return;
      if (!W || !H) resize();
      lastT = t;
      const CY0 = 150, CH = 1580, aT = insT + 6, aH = Math.max(120, H - insB - 6 - aT);
      const S = Math.min(W / W0, aH / CH), tx = (W - W0 * S) / 2, ty = aT + (aH - CH * S) / 2 - CY0 * S, cover = Math.max(W / W0, H / H0);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
      set(G.bg, { glow: sample(K.glow, t), pulse: sample(K.pulse, t) });
      G.bg.pixelRatio = DPR * cover;
      ctx.save(); ctx.translate((W - W0 * cover) / 2, (H - H0 * cover) / 2); ctx.scale(cover, cover); R.bg.render(); ctx.restore();
      ctx.save(); ctx.translate(tx, ty); ctx.scale(S, S);
      for (const g of [G.rings, G.spark, G.bal, G.word, G.shadow, G.back, G.coins, G.front]) g.pixelRatio = DPR * S;
      set(G.rings, { t: t * 2 / DUR, on: sample(K.ringsOn, t), cy: sample(K.ringsCy, t) }); R.rings.render();
      set(G.spark, { t, appear: sample(K.sparkOn, t) }); R.spark.render();
      // wallet scene
      const sp = sample(K.sPos, t), ss = sample(K.sScale, t), sr = sample(K.sRot, t), so = sample(K.sOp, t);
      ctx.save();
      ctx.translate(sp[0], sp[1]); ctx.rotate(sr * Math.PI / 180); ctx.scale(ss[0], ss[1]); ctx.translate(-500, -550);
      ctx.globalAlpha = so; ctx.beginPath(); ctx.rect(0, 0, 1000, 1100); ctx.clip();
      for (const g of [G.shadow, G.back, G.coins, G.front]) g.pixelRatio = DPR * S * ss[0];
      set(G.shadow, { s: sample(K.shadow, t) }); set(G.back, { cards: sample(K.cards, t) });
      set(G.coins, { c1: sample(K.c[0], t), c2: sample(K.c[1], t), c3: sample(K.c[2], t), c4: sample(K.c[3], t), c5: sample(K.c[4], t) });
      set(G.front, { sheen: sample(K.sheen, t) });
      ctx.save(); ctx.translate(0, 780); R.shadow.render(); ctx.restore();
      R.back.render(); R.coins.render(); R.front.render();
      ctx.restore();
      // balance, wordmark, text
      set(G.bal, { value: sample(K.bVal, t), show: sample(K.bShow, t) });
      ctx.save(); ctx.translate(540 - 380, 300 - 125); R.bal.render(); ctx.restore();
      set(G.word, { reveal: sample(K.reveal, t), alef: sample(K.alef, t), tilt: sample(K.tilt, t), beam: sample(K.beam, t) });
      ctx.save(); ctx.translate(540 - 500, 1250 - 280); R.word.render(); ctx.restore();
      text('اوزن مصروفك', sample(K.tagY, t), 800, 60, '#FFF9EC', sample(K.tagOp, t));
      text('وخلّ راتبك يكفيك لآخر الشهر', sample(K.subY, t), 600, 38, '#F7EEDC', sample(K.subOp, t));
      ctx.restore();
    }
    function tick(now) { if (!running || dead) return; draw((now - t0) / 1000); raf = requestAnimationFrame(tick); }
    function restart() {
      if (dead) return; running = true; cancelAnimationFrame(raf); const my = ++gen;
      init.then(() => {
        if (my !== gen || !running || dead) return;
        if (reduce) { resize(); draw(6.9); return; }
        t0 = performance.now(); raf = requestAnimationFrame(tick);
      });
    }
    function stop() { running = false; gen++; cancelAnimationFrame(raf); }
    function destroy() { dead = true; stop(); if (ro) ro.disconnect(); canvas.remove(); }
    init.catch(() => { if (opts.onfail) opts.onfail(); destroy(); });
    return { restart, stop, destroy, ready: init, drawAt: t => { stop(); resize(); draw(t); } };
  }
  window.MizanIntro = { mount, DUR };
})();
