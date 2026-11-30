/* unit tests for netlify/functions/otp.mjs with a fake Twilio (no network). run: cd src && node otp_unit.mjs */
let ok = 0, bad = 0; const ck = (n, c, x) => { if (c) ok++; else { bad++; console.log('FAIL', n, x === undefined ? '' : JSON.stringify(x)); } };
const SITE = 'https://mizan-beta-bdsc.netlify.app';
let seq = 0; const load = async () => (await import('../netlify/functions/otp.mjs?i=' + (++seq))).default;
const setEnv = on => { for (const k of ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_VERIFY_SID', 'OTP_LENGTH', 'ALLOWED_ORIGINS', 'URL']) delete process.env[k]; if (on) Object.assign(process.env, { TWILIO_ACCOUNT_SID: 'ACtest123', TWILIO_AUTH_TOKEN: 'tok_SECRET_456', TWILIO_VERIFY_SID: 'VAtest789', URL: SITE }); };
let calls = [], reply = null; const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); if (reply === 'throw') throw Object.assign(new Error('net'), { name: 'AbortError' }); const r = reply || { http: 200, body: { status: 'pending' } }; return new Response(typeof r.body === 'string' ? r.body : JSON.stringify(r.body), { status: r.http }); };
const logs = []; const origErr = console.error; console.error = (...a) => logs.push(a.join(' '));
const R = (path, body, o = {}) => new Request(SITE + '/api/otp/' + path, { method: o.method || 'POST', headers: Object.assign({ 'content-type': 'application/json', origin: SITE }, o.headers || {}), body: o.method === 'GET' ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
const go = async (h, req, ip = '1.1.1.1') => { const r = await h(req, { ip }); return { s: r.status, j: await r.json(), h: r.headers }; };

setEnv(true); let h = await load();
/* --- start --- */
reply = null; calls = []; let r = await go(h, R('start', { phone: '0501234567'.slice(1) }));
ck('start ok: 200 + code length + expiry', r.s === 200 && r.j.ok === true && r.j.len === 6 && r.j.expiresIn === 600, r);
ck('start calls Twilio Verify Verifications once', calls.length === 1 && calls[0].url === 'https://verify.twilio.com/v2/Services/VAtest789/Verifications' && calls[0].init.method === 'POST', calls[0] && calls[0].url);
let f = new URLSearchParams(calls[0].init.body); ck('form: To=+9665…, Channel=sms, Locale=ar', f.get('To') === '+966501234567' && f.get('Channel') === 'sms' && f.get('Locale') === 'ar', [...f]);
ck('Basic auth built from SID:token', calls[0].init.headers.authorization === 'Basic ' + Buffer.from('ACtest123:tok_SECRET_456').toString('base64'));
ck('response is no-store JSON', /no-store/.test(r.h.get('cache-control')) && /json/.test(r.h.get('content-type')));
ck('response never contains a key or the full phone number', !JSON.stringify(r.j).includes('SECRET') && !JSON.stringify(r.j).includes('501234567'));
process.env.OTP_LENGTH = '4'; r = await go(h, R('start', { phone: '512345678' }), '2.2.2.2'); ck('OTP_LENGTH tells the page how many digits to expect', r.j.len === 4, r); delete process.env.OTP_LENGTH;
/* --- phone validation: Saudi mobile only, nothing else ever reaches the provider --- */
calls = [];
for (const [n, v] of [['international', '+14155550100'], ['landline 011', '0112345678'], ['too short', '50123'], ['letters', '5012abcde'], ['with 0 prefix', '0501234567'], ['empty', ''], ['null', null], ['number type', 501234567.5], ['sql-ish', "5' OR 1=1"], ['unicode digits', '٥٠١٢٣٤٥٦٧'], ['array', ['501234567']], ['object', { a: 1 }]]) {
  const x = await go(h, R('start', { phone: v }), '3.3.3.' + Math.floor(Math.random() * 200)); ck('rejects phone: ' + n, x.s === 400 && x.j.error === 'bad_phone', x);
}
ck('no provider call for any rejected phone (no SMS pumping to other countries)', calls.length === 0, calls.length);
r = await go(h, R('start', { phone: '50 123-4567' }), '4.4.4.4'); ck('spaces/dashes tolerated, still Saudi mobile', r.s === 200, r);
/* --- request hygiene --- */
r = await go(h, R('start', { phone: '501234567' }, { method: 'GET' }), '5.5.5.5'); ck('GET -> 405', r.s === 405, r);
r = await go(h, R('start', 'not json'), '5.5.5.6'); ck('invalid JSON -> 400', r.s === 400 && r.j.error === 'bad_request', r);
r = await go(h, R('start', '[1,2]'), '5.5.5.7'); ck('JSON array -> 400', r.s === 400, r);
r = await go(h, R('start', JSON.stringify({ phone: '501234567', pad: 'x'.repeat(600) })), '5.5.5.8'); ck('oversized body -> 400', r.s === 400, r);
r = await go(h, R('start', { phone: '501234567' }, { headers: { origin: 'https://evil.example' } }), '5.5.5.9'); ck('another site cannot call it (Origin check) -> 403', r.s === 403 && r.j.error === 'origin', r);
r = await go(h, R('start', { phone: '501234567' }, { headers: { origin: SITE + '/' } }), '5.5.5.10'); ck('own origin with trailing slash accepted', r.s === 200, r);
r = await go(h, new Request(SITE + '/api/otp/start', { method: 'POST', body: JSON.stringify({ phone: '501234567' }) }), '5.5.5.11'); ck('no Origin header (curl/server) accepted: the limits and provider caps are the defence there', r.s === 200, r);
r = await go(h, R('nope', { phone: '501234567' }), '5.5.5.12'); ck('unknown path -> 404', r.s === 404, r);
/* --- provider answers --- */
const seqIp = (() => { let i = 100; return () => '9.9.' + (i++) + '.1'; })(), ph = (() => { let i = 600000; return () => '5' + String(i++).padStart(8, '0'); })();
const trial = async (op, rep, body) => { reply = rep; return go(h, R(op, Object.assign({ phone: ph() }, body || {})), seqIp()); };
r = await trial('start', { http: 429, body: { code: 20429 } }); ck('start: provider 429 -> too_many', r.s === 429 && r.j.error === 'too_many', r);
r = await trial('start', { http: 400, body: { code: 60203, message: 'Max send attempts reached' } }); ck('start: max send attempts -> too_many', r.j.error === 'too_many', r);
r = await trial('start', { http: 400, body: { code: 60200 } }); ck('start: invalid parameter -> bad_phone', r.s === 400 && r.j.error === 'bad_phone', r);
r = await trial('start', { http: 400, body: { code: 60205 } }); ck('start: number cannot receive SMS -> not_sms_capable', r.j.error === 'not_sms_capable', r);
r = await trial('start', { http: 404, body: { code: 20404 } }); ck('start: wrong service id (404) is a provider fault, not "expired"', r.s === 502 && r.j.error === 'provider', r);
r = await trial('start', { http: 401, body: { code: 20003, message: 'Authenticate' } }); ck('start: bad credentials -> generic provider error (no detail leaked)', r.s === 502 && r.j.error === 'provider' && !JSON.stringify(r.j).includes('Authenticate'), r);
r = await trial('start', { http: 500, body: '<html>oops</html>' }); ck('start: provider HTML error page -> provider', r.s === 502, r);
r = await trial('start', { http: 200, body: { status: 'canceled' } }); ck('start: 200 but not pending -> provider', r.s === 502, r);
r = await trial('start', 'throw'); ck('start: network/timeout -> provider 502', r.s === 502 && r.j.error === 'provider', r);
/* --- check --- */
calls = []; const P1 = '5' + '77777777'; reply = { http: 200, body: { status: 'approved' } };
r = await go(h, R('check', { phone: P1, code: '123456' }), '6.6.6.1'); ck('check approved -> ok', r.s === 200 && r.j.ok === true, r);
ck('check calls VerificationCheck with To + Code', calls[0].url.endsWith('/Services/VAtest789/VerificationCheck') && new URLSearchParams(calls[0].init.body).get('Code') === '123456' && new URLSearchParams(calls[0].init.body).get('To') === '+966' + P1, calls[0].init.body);
r = await go(h, R('check', { phone: P1, code: '١٢٣٤٥٦' }), '6.6.6.2'); ck('Arabic digits in the code are not accepted as-is by the server (page converts first)', r.s === 400 || (calls.at(-1) && new URLSearchParams(calls.at(-1).init.body).get('Code') === ''), r);
reply = { http: 200, body: { status: 'pending' } }; r = await go(h, R('check', { phone: P1, code: '000000' }), '6.6.6.3'); ck('check wrong code (status pending) -> 401 wrong_code', r.s === 401 && r.j.error === 'wrong_code', r);
reply = { http: 200, body: { status: 'max_attempts_reached' } }; r = await go(h, R('check', { phone: P1, code: '000000' }), '6.6.6.4'); ck('check max attempts -> too_many', r.s === 429, r);
reply = { http: 404, body: { code: 20404 } }; r = await go(h, R('check', { phone: P1, code: '123456' }), '6.6.6.5'); ck('check expired/unknown (404) -> 410 expired', r.s === 410 && r.j.error === 'expired', r);
reply = { http: 200, body: { status: 'expired' } }; r = await go(h, R('check', { phone: P1, code: '123456' }), '6.6.6.6'); ck('check status expired -> 410', r.s === 410, r);
reply = { http: 200, body: { status: 'approved' } };
for (const [n, c] of [['short', '123'], ['long', '12345678901'], ['empty', ''], ['letters', 'abcdef'], ['missing', undefined]]) { const x = await go(h, R('check', { phone: P1, code: c }), '6.6.7.' + n.length); ck('check rejects code: ' + n, x.s === 400 && x.j.error === 'bad_code', x); }
reply = { http: 200, body: { status: 'approved' } }; r = await go(h, R('check', { phone: P1, code: '12-34-56' }), '6.6.8.1'); ck('check strips separators from the code', r.s === 200, r);
/* --- limits --- */
setEnv(true); h = await load(); reply = null; calls = [];
const same = '5' + '11111111'; const codes = []; for (let i = 0; i < 7; i++) codes.push((await go(h, R('start', { phone: same }), '7.7.' + i + '.1')).s);
ck('one phone: 5 sends per hour then 429', codes.slice(0, 5).every(c => c === 200) && codes[5] === 429 && codes[6] === 429, codes); ck('the 429s never reached the provider', calls.length === 5, calls.length);
setEnv(true); h = await load(); calls = []; const ipc = []; for (let i = 0; i < 14; i++) ipc.push((await go(h, R('start', { phone: '5' + String(20000000 + i) }), '8.8.8.8')).s);
ck('one IP: 12 sends per hour then 429', ipc.slice(0, 12).every(c => c === 200) && ipc[12] === 429, ipc);
setEnv(true); h = await load(); reply = { http: 200, body: { status: 'pending' } }; const chk = []; for (let i = 0; i < 12; i++) chk.push((await go(h, R('check', { phone: '5' + '33333333', code: '111111' }), '10.0.' + i + '.1')).s);
ck('one phone: 10 code checks per 10 min then 429 (brute-force brake)', chk.slice(0, 10).every(c => c === 401) && chk[10] === 429, chk);
/* --- not configured / secrets --- */
setEnv(false); h = await load(); calls = []; r = await go(h, R('start', { phone: '501234567' })); ck('no keys set -> 503 not_configured (page then falls back to the demo code)', r.s === 503 && r.j.error === 'not_configured' && calls.length === 0, r);
process.env.TWILIO_ACCOUNT_SID = 'AC1'; r = await go(h, R('start', { phone: '501234567' })); ck('partly configured is still "not configured"', r.s === 503, r);
setEnv(true); h = await load(); reply = { http: 400, body: { code: 60200, message: 'secret tok_SECRET_456' } }; await go(h, R('start', { phone: '501234567' }), '11.1.1.1');
ck('server logs never contain the token, the code or the full number', logs.every(l => !l.includes('SECRET') && !l.includes('501234567')) && logs.length > 0, logs.slice(0, 3));
ck('log line keeps only the last 3 digits', logs.some(l => l.includes('***567')), logs.slice(0, 3));
setEnv(true); process.env.ALLOWED_ORIGINS = 'https://mizan.example.com, https://www.mizan.example.com'; h = await load(); reply = null;
r = await go(h, new Request('https://mizan.example.com/api/otp/start', { method: 'POST', headers: { origin: 'https://www.mizan.example.com' }, body: JSON.stringify({ phone: '501234567' }) }), '12.1.1.1'); ck('ALLOWED_ORIGINS adds a custom domain', r.s === 200, r);
console.error = origErr; globalThis.fetch = realFetch; console.log(`${ok}/${ok + bad} passed`); process.exit(bad ? 1 : 0);
