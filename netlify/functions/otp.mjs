/* ميزان: SMS verification code. The browser never sees any provider key: it only talks to this function.
   POST /api/otp/start  { phone: "5XXXXXXXX" }            -> sends the code by SMS
   POST /api/otp/check  { phone: "5XXXXXXXX", code: "123456" } -> { ok: true } when the code is right
   Provider: Twilio Verify (it creates, sends, expires and counts attempts for the code, so this function stores nothing).
   Set in Netlify (Project configuration -> Environment variables): TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SID. Optional: OTP_LENGTH (default 6, only tells the page how many digits to expect), ALLOWED_ORIGINS (comma list; default: this site only). */

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const out = (status, body) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
const FAIL = {
  method: [405, 'method'], origin: [403, 'origin'], body: [400, 'bad_request'], phone: [400, 'bad_phone'], code: [400, 'bad_code'],
  not_configured: [503, 'not_configured'], too_many: [429, 'too_many'], wrong: [401, 'wrong_code'], expired: [410, 'expired'], not_sms: [400, 'not_sms_capable'], provider: [502, 'provider'], notfound: [404, 'not_found']
};
const fail = (k, extra) => out(FAIL[k][0], Object.assign({ ok: false, error: FAIL[k][1] }, extra || {}));

/* ---- best-effort limits. Memory lives per server instance, so this slows abuse but is not a hard cap: the provider's own limits and a spend cap in its dashboard are the real brake. ---- */
const hits = new Map();
function limited(key, max, ms, now) {
  const t = now || Date.now(), arr = (hits.get(key) || []).filter(x => t - x < ms);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(t); hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || t - v[v.length - 1] > 3600e3) hits.delete(k);
  return false;
}

const normPhone = v => { if (typeof v !== 'string') return null; const d = v.replace(/[\s\-().+]/g, ''); return /^5\d{8}$/.test(d) ? d : null; };
const tail = p => '***' + String(p).slice(-3);

function allowedOrigin(req, env) {
  const o = req.headers.get('origin'); if (!o) return true; /* non-browser callers have no Origin; browsers always send it on POST */
  const list = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (env.URL) list.push(env.URL.replace(/\/$/, ''));
  try { const u = new URL(req.url); list.push(u.origin); } catch (e) { /* ignore */ }
  return list.includes(o.replace(/\/$/, ''));
}

async function twilio(env, path, form) {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(`https://verify.twilio.com/v2/Services/${env.TWILIO_VERIFY_SID}/${path}`, {
      method: 'POST', signal: ctl.signal,
      headers: { authorization: 'Basic ' + Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams(form).toString()
    });
    let j = null; try { j = await r.json(); } catch (e) { /* non-JSON error page */ }
    return { http: r.status, body: j || {} };
  } finally { clearTimeout(tm); }
}

/* provider answer -> our error kind (unknown codes become a generic "provider" failure, never a guess about the cause) */
function mapError(res) {
  const c = res.body && res.body.code, h = res.http;
  if (h === 429 || c === 20429 || c === 60203 || c === 60202) return 'too_many';
  if (c === 60200) return 'phone';
  if (c === 60205) return 'not_sms';
  if (h === 404 || c === 20404) return 'expired';
  return 'provider';
}

export default async (req, context) => {
  const env = process.env;
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  const op = path.endsWith('/start') ? 'start' : path.endsWith('/check') ? 'check' : null;
  if (!op) return fail('notfound');
  if (req.method !== 'POST') return fail('method');
  if (!allowedOrigin(req, env)) return fail('origin');
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_VERIFY_SID) return fail('not_configured');

  let raw = ''; try { raw = await req.text(); } catch (e) { return fail('body'); }
  if (raw.length > 512) return fail('body');
  let b; try { b = JSON.parse(raw); } catch (e) { return fail('body'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return fail('body');
  const ph = normPhone(b.phone); if (!ph) return fail('phone');
  const ip = (context && context.ip) || (req.headers.get('x-nf-client-connection-ip')) || 'unknown';

  try {
    if (op === 'start') {
      if (limited('s-ip:' + ip, 12, 3600e3) || limited('s-ph:' + ph, 5, 3600e3)) return fail('too_many');
      const r = await twilio(env, 'Verifications', { To: '+966' + ph, Channel: 'sms', Locale: 'ar' });
      if (r.http >= 200 && r.http < 300 && r.body.status === 'pending') return out(200, { ok: true, len: Math.min(10, Math.max(4, parseInt(env.OTP_LENGTH, 10) || 6)), expiresIn: 600 });
      const k = mapError(r); console.error('otp start failed', tail(ph), r.http, r.body && r.body.code);
      return fail(k === 'expired' ? 'provider' : k);
    }
    /* check */
    const code = String(b.code == null ? '' : b.code).replace(/\D/g, '');
    if (code.length < 4 || code.length > 10) return fail('code');
    if (limited('c-ph:' + ph, 10, 600e3) || limited('c-ip:' + ip, 40, 600e3)) return fail('too_many');
    const r = await twilio(env, 'VerificationCheck', { To: '+966' + ph, Code: code });
    if (r.http >= 200 && r.http < 300) {
      if (r.body.status === 'approved') return out(200, { ok: true });
      if (r.body.status === 'pending') return fail('wrong');
      if (r.body.status === 'max_attempts_reached') return fail('too_many');
      return fail('expired');
    }
    const k = mapError(r); if (k === 'provider') console.error('otp check failed', tail(ph), r.http, r.body && r.body.code);
    return fail(k);
  } catch (e) { console.error('otp provider unreachable', e && e.name); return fail('provider'); }
};

export const config = { path: ['/api/otp/start', '/api/otp/check'] };
