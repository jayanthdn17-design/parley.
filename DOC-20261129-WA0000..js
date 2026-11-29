/*
 * Parley server. No dependencies: runs on Node 18 or newer.
 *   node server.js            (PORT and DATA_DIR are optional environment variables)
 *
 * Provides accounts, sessions, one-to-one messages and live delivery (Server-Sent Events),
 * and serves the app files that sit next to it.
 *
 * Messages are encrypted on each phone (ECDH P-256 + HKDF + AES-GCM) and the server stores only
 * ciphertext and public keys. This is an unreviewed prototype. The server still sees usernames,
 * who talks to whom, and when. Use HTTPS in front of it (hosting platforms do this).
 */
"use strict";
var http = require("http");
var fs = require("fs");
var path = require("path");
var crypto = require("crypto");
var util = require("util");
var https = require("https");

var PORT = parseInt(process.env.PORT || "3000", 10);
var DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
var DATA_FILE = path.join(DATA_DIR, "parley-data.json");
var PUBLIC_DIR = __dirname;
var PUBLIC_FILES = /^\/(index\.html|styles\.css|app\.js|qr\.js|assetlinks\.json|sw\.js|manifest\.webmanifest|icon-192\.png|icon-512\.png|icon-maskable-512\.png)$/;
var SESSION_MS = 30 * 24 * 3600 * 1000;
var HUES = [12, 38, 160, 190, 220, 265, 300, 340];
var scrypt = util.promisify(crypto.scrypt);

/* ---------- storage: one JSON file, written atomically ---------- */
var db = { users: {}, handles: {}, sessions: {}, messages: {}, files: {}, push: {}, vapid: null };
var FILES_DIR = path.join(DATA_DIR, "files");
var MAX_FILE = 10 * 1024 * 1024; /* 10 MB of ciphertext per file */
var USER_QUOTA = 100 * 1024 * 1024;
try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.mkdirSync(FILES_DIR, { recursive: true }); } catch (e) {}
try {
  var raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  db.users = raw.users || {}; db.handles = raw.handles || {}; db.sessions = raw.sessions || {}; db.messages = raw.messages || {}; db.files = raw.files || {}; db.push = raw.push || {}; db.vapid = raw.vapid || null;
} catch (e) { /* first run */ }
var saveTimer = null, saving = false, dirty = false;
function save() {
  dirty = true;
  if (saveTimer) return;
  saveTimer = setTimeout(function () {
    saveTimer = null;
    if (saving) { save(); return; }
    saving = true; dirty = false;
    var tmp = DATA_FILE + ".tmp";
    fs.writeFile(tmp, JSON.stringify(db), function (err) {
      if (err) { saving = false; console.error("save failed", err.message); return; }
      fs.rename(tmp, DATA_FILE, function (err2) { saving = false; if (err2) console.error("save failed", err2.message); if (dirty) save(); });
    });
  }, 150);
}
function flushSync() { try { fs.writeFileSync(DATA_FILE, JSON.stringify(db)); } catch (e) {} }
process.on("SIGTERM", function () { flushSync(); process.exit(0); });
process.on("SIGINT", function () { flushSync(); process.exit(0); });

/* ---------- helpers ---------- */
function sha(s) { return crypto.createHash("sha256").update(s).digest("hex"); }
function rid(n) { return crypto.randomBytes(n).toString("hex"); }
function hashHue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
function send(res, code, obj, extra) {
  var body = JSON.stringify(obj);
  var h = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
  res.writeHead(code, h); res.end(body);
}
function fail(res, code, msg) { send(res, code, { error: msg }); }
function readJson(req, res, max) {
  max = max || 16 * 1024;
  return new Promise(function (resolve) {
    var size = 0, chunks = [];
    req.on("data", function (c) {
      size += c.length;
      if (size > max) { fail(res, 413, "Request too large."); req.destroy(); resolve(null); return; }
      chunks.push(c);
    });
    req.on("end", function () {
      if (!chunks.length) return resolve({});
      try { var o = JSON.parse(Buffer.concat(chunks).toString("utf8")); resolve(o && typeof o === "object" ? o : {}); }
      catch (e) { fail(res, 400, "Invalid request."); resolve(null); }
    });
    req.on("error", function () { resolve(null); });
  });
}
function readBinary(req, res, max) {
  return new Promise(function (resolve) {
    var len = parseInt(req.headers["content-length"] || "0", 10);
    if (!len || len < 0) { fail(res, 411, "Missing file size."); req.resume(); return resolve(null); }
    if (len > max) { fail(res, 413, "That file is too large. The limit is 10 MB."); req.resume(); return resolve(null); }
    var size = 0, chunks = [], done = false;
    req.on("data", function (c) {
      if (done) return;
      size += c.length;
      if (size > max) { done = true; fail(res, 413, "That file is too large. The limit is 10 MB."); req.destroy(); return resolve(null); }
      chunks.push(c);
    });
    req.on("end", function () { if (!done) { done = true; resolve(Buffer.concat(chunks)); } });
    req.on("error", function () { if (!done) { done = true; resolve(null); } });
  });
}
function clientIp(req) {
  var f = req.headers["x-forwarded-for"];
  return (f ? String(f).split(",")[0].trim() : req.socket.remoteAddress) || "?";
}

/* ---------- passwords and sessions ---------- */
async function hashPassword(pw, saltHex) {
  var buf = await scrypt(pw, Buffer.from(saltHex, "hex"), 64);
  return buf.toString("hex");
}
function equalHex(a, b) {
  var x = Buffer.from(a, "hex"), y = Buffer.from(b, "hex");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
/* ---------- recovery codes ---------- */
var RC_ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newRecoveryCode() {
  var b = crypto.randomBytes(20), t = "";
  for (var i = 0; i < 20; i++) t += RC_ALPHA[b[i] % 32];
  return t.match(/.{5}/g).join("-");
}
function normCode(c) { return String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
async function setRecovery(u) {
  var code = newRecoveryCode();
  u.rsalt = rid(16); u.rhash = await hashPassword(normCode(code), u.rsalt); save();
  return code;
}
function dropSessions(uid, keepKey) {
  Object.keys(db.sessions).forEach(function (k) { if (db.sessions[k].uid === uid && k !== keepKey) delete db.sessions[k]; });
}

function newSession(uid) {
  var token = rid(32);
  db.sessions[sha(token)] = { uid: uid, ts: Date.now() };
  save();
  return token;
}
function authOf(req) {
  var h = req.headers["authorization"] || "";
  var m = /^Bearer ([a-f0-9]{64})$/.exec(h);
  if (!m) return null;
  var key = sha(m[1]), s = db.sessions[key];
  if (!s) return null;
  if (Date.now() - s.ts > SESSION_MS) { delete db.sessions[key]; save(); return null; }
  var u = db.users[s.uid];
  return u ? { user: u, key: key } : null;
}

var attempts = {}; /* login throttling: ip+username -> {n, until} */
function throttled(key) { var a = attempts[key]; return a && a.until > Date.now(); }
function noteFail(key) {
  var a = attempts[key] || { n: 0, until: 0 };
  a.n++; if (a.n >= 5) { a.until = Date.now() + 60000; a.n = 0; }
  attempts[key] = a;
}
setInterval(function () { var t = Date.now(); Object.keys(attempts).forEach(function (k) { if (attempts[k].until < t && attempts[k].n === 0) delete attempts[k]; }); }, 300000).unref();

/* ---------- encryption helpers (the server only checks shapes; it never sees plaintext) ---------- */
var B64 = /^[A-Za-z0-9+/]+={0,2}$/;
function validPub(p) {
  if (typeof p !== "string" || p.length !== 88 || !B64.test(p)) return false;
  var b = Buffer.from(p, "base64"); return b.length === 65 && b[0] === 4;
}
function validEnc(e, maxCt) {
  if (!e || typeof e !== "object" || e.v !== 1) return false;
  if (typeof e.s !== "string" || e.s.length !== 24 || !B64.test(e.s)) return false;
  if (typeof e.iv !== "string" || e.iv.length !== 16 || !B64.test(e.iv)) return false;
  if (typeof e.ct !== "string" || e.ct.length < 24 || e.ct.length > (maxCt || 11000) || !B64.test(e.ct)) return false;
  return validPub(e.spub) && validPub(e.rpub);
}

/* ---------- views of users ---------- */
function ownView(u) {
  return { uid: u.uid, username: u.username, displayName: u.displayName, bio: u.bio, hue: u.hue,
    discoverable: u.discoverable !== false, showLastSeen: u.showLastSeen !== false, readReceipts: u.readReceipts !== false,
    blocked: u.blocked || [], pubkey: u.pubkey || null, hasRecovery: !!u.rhash, lastSeen: u.lastSeen, created: u.created };
}
function publicView(u) {
  var show = u.showLastSeen !== false;
  var o = { uid: u.uid, username: u.username, displayName: u.displayName, bio: u.bio, hue: u.hue, showLastSeen: show, pubkey: u.pubkey || null };
  if (show) { o.lastSeen = u.lastSeen; o.online = !!streams[u.uid]; }
  return o;
}
function touch(u) {
  if (Date.now() - (u.lastSeen || 0) > 60000) { u.lastSeen = Date.now(); save(); }
}

/* ---------- live events (SSE) ---------- */
var streams = {}; /* uid -> Set of res */
/* people who have chatted with this user and haven't blocked each other */
function contactsOf(uid) {
  var out = {}, me = db.users[uid]; if (!me) return [];
  Object.keys(db.messages).forEach(function (k) {
    var mm = db.messages[k]; if (mm.participants.indexOf(uid) < 0) return;
    mm.participants.forEach(function (o) {
      if (o === uid || out[o]) return; var ou = db.users[o]; if (!ou) return;
      if ((me.blocked || []).indexOf(o) >= 0 || (ou.blocked || []).indexOf(uid) >= 0) return;
      out[o] = 1;
    });
  });
  return Object.keys(out);
}
function announce(uid, online) {
  var u = db.users[uid]; if (!u) return;
  if (!online) { u.lastSeen = Date.now(); save(); }
  if (u.showLastSeen === false) return;
  var d = { uid: uid, online: online }; if (!online) d.lastSeen = u.lastSeen;
  contactsOf(uid).forEach(function (o) { emit(o, "presence", d); });
}
var offlineTimers = {};
function emit(uid, type, data) {
  var set = streams[uid]; if (!set) return;
  var line = "event: " + type + "\ndata: " + JSON.stringify(data) + "\n\n";
  set.forEach(function (r) { try { r.write(line); } catch (e) {} });
}
setInterval(function () {
  Object.keys(streams).forEach(function (uid) { streams[uid].forEach(function (r) { try { r.write(": ping\n\n"); } catch (e) {} }); });
}, 25000).unref();

/* ---------- web push (RFC 8030 / 8291 / 8292), no dependencies ---------- */
var pendingCalls = {}; /* callee uid -> { cid, from, list, ts } so a call can ring after the app wakes from a push */
var sigRate = {};
var PUSH_HOSTS = ["fcm.googleapis.com", "android.googleapis.com", "updates.push.services.mozilla.com", "push.services.mozilla.com", "web.push.apple.com", "notify.windows.com"];
function pushHostOk(ep) {
  if (typeof ep !== "string" || ep.length > 1000) return false;
  var u; try { u = new URL(ep); } catch (e) { return false; }
  if (u.protocol !== "https:" || u.port || u.username || u.password) return false;
  return PUSH_HOSTS.some(function (h) { return u.hostname === h || u.hostname.slice(-(h.length + 1)) === "." + h; });
}
function vapid() {
  if (!db.vapid) {
    var kp = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    var jwk = kp.privateKey.export({ format: "jwk" });
    db.vapid = { d: jwk.d, x: jwk.x, y: jwk.y, pub: Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]).toString("base64url") };
    save();
  }
  return db.vapid;
}
function vapidAuth(endpoint) {
  var v = vapid(), key = crypto.createPrivateKey({ key: { kty: "EC", crv: "P-256", x: v.x, y: v.y, d: v.d }, format: "jwk" });
  var h = Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })).toString("base64url");
  var c = Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: process.env.VAPID_SUBJECT || "mailto:noreply@parley.invalid" })).toString("base64url");
  var sig = crypto.sign("sha256", Buffer.from(h + "." + c), { key: key, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return "vapid t=" + h + "." + c + "." + sig + ", k=" + v.pub;
}
function encryptPush(plain, uaPub, auth, o) {
  var ecdh = crypto.createECDH("prime256v1");
  if (o && o.asPriv) ecdh.setPrivateKey(o.asPriv); else ecdh.generateKeys();
  var asPub = ecdh.getPublicKey(), secret = ecdh.computeSecret(uaPub);
  var keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub]);
  var ikm = Buffer.from(crypto.hkdfSync("sha256", secret, auth, keyInfo, 32));
  var salt = (o && o.salt) || crypto.randomBytes(16);
  var cek = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  var nonce = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  var ci = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  var ct = Buffer.concat([ci.update(Buffer.concat([Buffer.from(plain), Buffer.from([2])])), ci.final(), ci.getAuthTag()]);
  var rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPub.length]), asPub, ct]);
}
var lastPush = {};
function sendPush(uid, payload, urgent) {
  var subs = db.push[uid]; if (!subs) return;
  var now = Date.now(); if (!urgent && lastPush[uid] && now - lastPush[uid] < 3000) return; lastPush[uid] = now;
  var body = JSON.stringify(payload);
  Object.keys(subs).forEach(function (k) {
    var sub = subs[k];
    try {
      var data = encryptPush(body, Buffer.from(sub.p256dh, "base64url"), Buffer.from(sub.auth, "base64url"));
      var u = new URL(sub.endpoint);
      var r = https.request({ method: "POST", hostname: u.hostname, path: u.pathname + u.search, timeout: 10000, headers: {
        "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", "Content-Length": data.length,
        "TTL": payload.t === "call" ? "30" : "86400", "Urgency": "high", "Topic": payload.t === "msg" ? "parleymsg" : payload.t === "call" ? "parleycall" : "parleytest",
        "Authorization": vapidAuth(sub.endpoint) } }, function (resp) {
        resp.resume();
        if (resp.statusCode === 404 || resp.statusCode === 410) { delete subs[k]; save(); }
        else if (resp.statusCode >= 400) console.error("push rejected", resp.statusCode, u.hostname);
      });
      r.on("error", function () {}); r.on("timeout", function () { r.destroy(); });
      r.end(data);
    } catch (e) { console.error("push failed", e.message); }
  });
}

var regs = {}, typingAt = {};
setInterval(function () { var t = Date.now(); Object.keys(typingAt).forEach(function (k) { if (t - typingAt[k] > 10000) delete typingAt[k]; }); }, 60000).unref();
setInterval(function () { var t = Date.now(); Object.keys(regs).forEach(function (k) { if (t - regs[k].t > 3600000) delete regs[k]; }); }, 600000).unref();
function visibleTo(mm, uid) { return mm.participants.indexOf(uid) >= 0 && (mm.hide || []).indexOf(uid) < 0; }

/* ---------- API ---------- */
async function api(req, res, url) {
  var p = url.pathname, m = req.method;

  if (p === "/api/register" && m === "POST") {
    var rkey0 = "reg:" + clientIp(req), rn = regs[rkey0] || { n: 0, t: Date.now() };
    if (Date.now() - rn.t > 3600000) rn = { n: 0, t: Date.now() };
    if (++rn.n > 30) { regs[rkey0] = rn; return fail(res, 429, "Too many new IDs from this network. Try again later."); }
    regs[rkey0] = rn;
    var b = await readJson(req, res); if (!b) return;
    var uname = String(b.username || "").trim(), pw = String(b.password || ""), dn = String(b.displayName || "").trim().slice(0, 30);
    if (!/^[A-Za-z0-9_]{3,20}$/.test(uname)) return fail(res, 400, "Usernames are 3 to 20 letters, numbers or underscores.");
    if (pw.length < 8 || pw.length > 200) return fail(res, 400, "Use a password of 8 to 200 characters.");
    if (!validPub(b.pubkey)) return fail(res, 400, "Your device could not create an encryption key.");
    var lower = uname.toLowerCase();
    if (db.handles[lower]) return fail(res, 409, "That username is taken. Try another.");
    var uid = "u_" + rid(12), salt = rid(16);
    db.handles[lower] = uid; /* claim before the slow hash so two requests cannot both win */
    try {
      var hash = await hashPassword(pw, salt);
      db.users[uid] = { uid: uid, username: uname, usernameLower: lower, displayName: dn || uname, bio: "", hue: HUES[hashHue(lower) % HUES.length],
        discoverable: true, showLastSeen: true, readReceipts: true, blocked: [], pubkey: b.pubkey, keyUpdated: Date.now(), lastSeen: Date.now(), created: Date.now(), salt: salt, hash: hash };
    } catch (e) { delete db.handles[lower]; return fail(res, 500, "Could not create the account."); }
    var recovery = await setRecovery(db.users[uid]);
    var token = newSession(uid); save();
    return send(res, 201, { token: token, me: ownView(db.users[uid]), recovery: recovery });
  }

  if (p === "/api/login" && m === "POST") {
    var b2 = await readJson(req, res); if (!b2) return;
    var ln = String(b2.username || "").trim().toLowerCase(), lp = String(b2.password || "");
    var tkey = clientIp(req) + ":" + ln;
    if (throttled(tkey)) return fail(res, 429, "Too many attempts. Wait a minute and try again.");
    var id = db.handles[ln], u = id && db.users[id];
    var ok = false;
    if (u && lp.length <= 200) { try { ok = equalHex(await hashPassword(lp, u.salt), u.hash); } catch (e) { ok = false; } }
    else { try { await hashPassword(lp.slice(0, 200), "00".repeat(16)); } catch (e) {} } /* keep timing similar */
    if (!ok) { noteFail(tkey); return fail(res, 401, "Username or password is wrong."); }
    delete attempts[tkey]; u.lastSeen = Date.now();
    return send(res, 200, { token: newSession(u.uid), me: ownView(u) });
  }

  if (p === "/api/reset" && m === "POST") {
    var br = await readJson(req, res); if (!br) return;
    var rn = String(br.username || "").trim().toLowerCase(), rcode = normCode(br.code), npw = String(br.password || "");
    var rkey = "reset:" + clientIp(req) + ":" + rn;
    if (throttled(rkey)) return fail(res, 429, "Too many attempts. Wait a minute and try again.");
    if (npw.length < 8 || npw.length > 200) return fail(res, 400, "Use a password of 8 to 200 characters.");
    var rid0 = db.handles[rn], ru = rid0 && db.users[rid0], rok = false;
    if (ru && ru.rhash && rcode.length === 20) { try { rok = equalHex(await hashPassword(rcode, ru.rsalt), ru.rhash); } catch (e) { rok = false; } }
    else { try { await hashPassword(rcode, "00".repeat(16)); } catch (e) {} }
    if (!rok) { noteFail(rkey); return fail(res, 401, "That username and recovery code don't match."); }
    delete attempts[rkey];
    ru.salt = rid(16); ru.hash = await hashPassword(npw, ru.salt);
    dropSessions(ru.uid); db.push[ru.uid] = {};
    var newrc = await setRecovery(ru); ru.lastSeen = Date.now();
    return send(res, 200, { token: newSession(ru.uid), me: ownView(ru), recovery: newrc });
  }

  var auth = authOf(req);
  if (!auth) return fail(res, 401, "Please log in.");
  var me = auth.user; touch(me);

  if (p === "/api/password" && m === "POST") {
    var bp = await readJson(req, res); if (!bp) return;
    var cur = String(bp.current || ""), np2 = String(bp.password || ""), pkey = "pw:" + me.uid;
    if (throttled(pkey)) return fail(res, 429, "Too many attempts. Wait a minute and try again.");
    if (np2.length < 8 || np2.length > 200) return fail(res, 400, "Use a password of 8 to 200 characters.");
    var pok = false; try { pok = cur.length <= 200 && equalHex(await hashPassword(cur, me.salt), me.hash); } catch (e) {}
    if (!pok) { noteFail(pkey); return fail(res, 401, "Your current password is wrong."); }
    me.salt = rid(16); me.hash = await hashPassword(np2, me.salt);
    dropSessions(me.uid, auth.key); save();
    return send(res, 200, { ok: true });
  }
  if (p === "/api/recovery" && m === "POST") {
    var bq = await readJson(req, res); if (!bq) return;
    var qpw = String(bq.password || ""), qkey = "pw:" + me.uid;
    if (throttled(qkey)) return fail(res, 429, "Too many attempts. Wait a minute and try again.");
    var qok = false; try { qok = qpw.length <= 200 && equalHex(await hashPassword(qpw, me.salt), me.hash); } catch (e) {}
    if (!qok) { noteFail(qkey); return fail(res, 401, "Your password is wrong."); }
    var code2 = await setRecovery(me);
    return send(res, 200, { recovery: code2, me: ownView(me) });
  }

  if (p === "/api/ice" && m === "GET") {
    var ice = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }];
    if (process.env.TURN_URLS && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
      ice.push({ urls: process.env.TURN_URLS.split(",").map(function (x) { return x.trim(); }).filter(Boolean), username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL });
    }
    return send(res, 200, { iceServers: ice, relay: !!process.env.TURN_URLS });
  }

  if (p === "/api/push/key" && m === "GET") return send(res, 200, { key: vapid().pub });
  if (p === "/api/push/subscribe" && m === "POST") {
    var bs = await readJson(req, res); if (!bs) return;
    var ep = String(bs.endpoint || ""), k1 = bs.keys && String(bs.keys.p256dh || ""), k2 = bs.keys && String(bs.keys.auth || "");
    if (!pushHostOk(ep)) return fail(res, 400, "Unsupported notification service.");
    var kb = k1 && /^[A-Za-z0-9_-]{87}$/.test(k1) ? Buffer.from(k1, "base64url") : null, ab = k2 && /^[A-Za-z0-9_-]{22}$/.test(k2) ? Buffer.from(k2, "base64url") : null;
    if (!kb || kb.length !== 65 || kb[0] !== 4 || !ab || ab.length !== 16) return fail(res, 400, "Invalid notification keys.");
    var subs = db.push[me.uid] || (db.push[me.uid] = {});
    subs[sha(ep)] = { endpoint: ep, p256dh: k1, auth: k2, ts: Date.now() };
    var ids = Object.keys(subs).sort(function (a, b) { return subs[a].ts - subs[b].ts; });
    while (ids.length > 5) delete subs[ids.shift()];
    save();
    return send(res, 200, { ok: true });
  }
  if (p === "/api/push/unsubscribe" && m === "POST") {
    var bu = await readJson(req, res); if (!bu) return;
    var us = db.push[me.uid]; if (us && typeof bu.endpoint === "string") { delete us[sha(bu.endpoint)]; save(); }
    return send(res, 200, { ok: true });
  }
  if (p === "/api/push/test" && m === "POST") {
    var n0 = Object.keys(db.push[me.uid] || {}).length;
    if (n0) sendPush(me.uid, { t: "test" }, true);
    return send(res, 200, { devices: n0 });
  }

  if (p === "/api/signal" && m === "POST") {
    var bg = await readJson(req, res, 64 * 1024); if (!bg) return;
    var sto = String(bg.to || ""), skind = String(bg.kind || ""), scid = String(bg.cid || "");
    if (!/^[a-f0-9]{16,32}$/.test(scid) || ["offer", "answer", "ice", "end", "decline", "busy"].indexOf(skind) < 0) return fail(res, 400, "Invalid call signal.");
    var st = db.users[sto]; if (!st || sto === me.uid) return fail(res, 404, "That user does not exist.");
    if ((st.blocked || []).indexOf(me.uid) >= 0 || (me.blocked || []).indexOf(sto) >= 0) return fail(res, 403, "You can't call this user.");
    if (!validEnc(bg.enc, 40000)) return fail(res, 400, "Call signals must be encrypted.");
    if (bg.enc.spub !== me.pubkey || bg.enc.rpub !== st.pubkey) return send(res, 409, { error: "Encryption keys changed. Try again.", code: "key_mismatch" });
    var now = Date.now(), win = sigRate[me.uid] || (sigRate[me.uid] = []);
    while (win.length && now - win[0] > 60000) win.shift();
    if (win.length >= 300) return fail(res, 429, "Too many call signals. Wait a moment.");
    win.push(now);
    var sig = { from: me.uid, to: sto, kind: skind, cid: scid, enc: { v: 1, s: bg.enc.s, iv: bg.enc.iv, ct: bg.enc.ct, spub: bg.enc.spub, rpub: bg.enc.rpub }, ts: now };
    var pend = pendingCalls[sto];
    if (skind === "offer") { pendingCalls[sto] = { cid: scid, from: me.uid, list: [sig], ts: now }; if (!streams[sto]) sendPush(sto, { t: "call" }, true); }
    else if (skind === "ice" && pend && pend.cid === scid && pend.list.length < 60) pend.list.push(sig);
    else if (skind !== "ice") {
      if (pend && pend.cid === scid) delete pendingCalls[sto];
      var mine = pendingCalls[me.uid]; if (mine && mine.cid === scid) delete pendingCalls[me.uid];
    }
    emit(sto, "signal", sig);
    return send(res, 200, { ok: true, online: !!streams[sto] });
  }

  if (p === "/api/logout" && m === "POST") { delete db.sessions[auth.key]; save(); return send(res, 200, { ok: true }); }
  if (p === "/api/me" && m === "GET") return send(res, 200, { me: ownView(me) });

  if (p === "/api/me" && m === "PATCH") {
    var b3 = await readJson(req, res); if (!b3) return;
    if (typeof b3.displayName === "string") me.displayName = b3.displayName.trim().slice(0, 30) || me.username;
    if (typeof b3.bio === "string") me.bio = b3.bio.trim().slice(0, 120);
    if (typeof b3.hue === "number" && HUES.indexOf(b3.hue) >= 0) me.hue = b3.hue;
    ["discoverable", "showLastSeen", "readReceipts"].forEach(function (k) { if (typeof b3[k] === "boolean") me[k] = b3[k]; });
    if (b3.pubkey !== undefined) {
      if (!validPub(b3.pubkey)) return fail(res, 400, "Invalid encryption key.");
      if (me.pubkey !== b3.pubkey) { me.pubkey = b3.pubkey; me.keyUpdated = Date.now(); }
    }
    if (Array.isArray(b3.blocked)) {
      me.blocked = b3.blocked.filter(function (x) { return typeof x === "string" && db.users[x] && x !== me.uid; }).slice(0, 500);
    }
    save();
    return send(res, 200, { me: ownView(me) });
  }

  var um = /^\/api\/users\/(u_[a-f0-9]{24})$/.exec(p);
  if (um && m === "GET") {
    var tu = db.users[um[1]]; if (!tu) return fail(res, 404, "Not found.");
    return send(res, 200, { user: publicView(tu) });
  }

  if (p === "/api/search" && m === "GET") {
    /* exact ID only: no browsing or guessing from a few letters */
    var q = String(url.searchParams.get("q") || "").trim().replace(/^@/, "").toLowerCase().replace(/[\s-]/g, "");
    var skey = "search:" + clientIp(req);
    if (throttled(skey)) return fail(res, 429, "Too many lookups. Wait a minute.");
    if (!/^[a-z0-9_]{3,20}$/.test(q)) return send(res, 200, { users: [] });
    var exact = db.handles[q];
    if (!exact || !db.users[exact]) { noteFail(skey); return send(res, 200, { users: [] }); }
    return send(res, 200, { users: [publicView(db.users[exact])] });
  }

  if (p === "/api/messages" && m === "GET") {
    var list = [];
    Object.keys(db.messages).forEach(function (k) { var mm = db.messages[k]; if (visibleTo(mm, me.uid)) list.push(mm); });
    list.sort(function (a, b) { return a.ts - b.ts; });
    return send(res, 200, { messages: list.slice(-2000) });
  }

  if (p === "/api/messages" && m === "POST") {
    var b4 = await readJson(req, res); if (!b4) return;
    var to = String(b4.to || ""), enc = b4.enc;
    var target = db.users[to];
    if (!target) return fail(res, 404, "That user does not exist.");
    if (!validEnc(enc)) return fail(res, 400, "Messages must be encrypted on your device before sending.");
    if (to !== me.uid && (target.blocked || []).indexOf(me.uid) >= 0) return fail(res, 403, "You can't message this user.");
    if (to !== me.uid && (me.blocked || []).indexOf(to) >= 0) return fail(res, 403, "Unblock this user to message them.");
    if (enc.spub !== me.pubkey || enc.rpub !== target.pubkey) return send(res, 409, { error: "Encryption keys changed. Try again.", code: "key_mismatch" });
    var parts = to === me.uid ? [me.uid] : [me.uid, to];
    var msg = { id: "m" + rid(10), chat: [me.uid, to].sort().join("~"), participants: parts, from: me.uid, to: to,
      enc: { v: 1, s: enc.s, iv: enc.iv, ct: enc.ct, spub: enc.spub, rpub: enc.rpub }, ts: Date.now() };
    db.messages[msg.id] = msg; save();
    parts.forEach(function (uid) { emit(uid, "msg", msg); });
    if (to !== me.uid && !streams[to]) sendPush(to, { t: "msg" }, false);
    return send(res, 201, { message: msg });
  }

  var dm = /^\/api\/messages\/(m[a-f0-9]{20})$/.exec(p);
  if (dm && m === "DELETE") {
    var tm = db.messages[dm[1]], scope = url.searchParams.get("scope") === "me" ? "me" : "all";
    if (!tm || tm.participants.indexOf(me.uid) < 0) return fail(res, 404, "Not found.");
    if (scope === "me") {
      tm.hide = tm.hide || []; if (tm.hide.indexOf(me.uid) < 0) tm.hide.push(me.uid);
      if (tm.participants.every(function (u) { return tm.hide.indexOf(u) >= 0; })) delete db.messages[tm.id];
      save(); emit(me.uid, "del", { id: tm.id });
      return send(res, 200, { ok: true });
    }
    if (tm.from !== me.uid) return fail(res, 403, "You can only delete your own messages for everyone.");
    delete db.messages[tm.id]; save();
    tm.participants.forEach(function (uid) { emit(uid, "del", { id: tm.id }); });
    return send(res, 200, { ok: true });
  }

  if (p === "/api/chat/delete" && m === "POST") {
    var bc = await readJson(req, res); if (!bc) return;
    var cw = String(bc.with || ""), cs = bc.scope === "all" ? "all" : "me", chatKey = [me.uid, cw].sort().join("~"), cn = 0;
    Object.keys(db.messages).forEach(function (k) {
      var mm = db.messages[k]; if (mm.chat !== chatKey || mm.participants.indexOf(me.uid) < 0) return;
      if (cs === "all") { delete db.messages[k]; mm.participants.forEach(function (u) { emit(u, "del", { id: mm.id }); }); cn++; }
      else if (visibleTo(mm, me.uid)) {
        mm.hide = mm.hide || []; mm.hide.push(me.uid); cn++;
        if (mm.participants.every(function (u) { return mm.hide.indexOf(u) >= 0; })) delete db.messages[k];
        emit(me.uid, "del", { id: mm.id });
      }
    });
    save();
    return send(res, 200, { ok: true, deleted: cn });
  }

  if (p === "/api/me" && m === "DELETE") {
    var uidDel = me.uid;
    Object.keys(db.messages).forEach(function (k) { var mm = db.messages[k]; if (mm.participants.indexOf(uidDel) >= 0) { delete db.messages[k]; mm.participants.forEach(function (u) { if (u !== uidDel) emit(u, "del", { id: mm.id }); }); } });
    Object.keys(db.files).forEach(function (k) { if (db.files[k].owner === uidDel) { fs.unlink(path.join(FILES_DIR, k), function () {}); delete db.files[k]; } });
    dropSessions(uidDel, null); delete db.push[uidDel]; delete db.handles[me.usernameLower]; delete db.users[uidDel]; save();
    return send(res, 200, { ok: true });
  }

  if (p === "/api/files" && m === "POST") {
    var fto = String(url.searchParams.get("to") || ""), ftarget = db.users[fto];
    if (!ftarget) { req.resume(); return fail(res, 404, "That user does not exist."); }
    if (fto !== me.uid && ((ftarget.blocked || []).indexOf(me.uid) >= 0 || (me.blocked || []).indexOf(fto) >= 0)) { req.resume(); return fail(res, 403, "You can't send files to this user."); }
    var used = 0; Object.keys(db.files).forEach(function (k) { if (db.files[k].owner === me.uid) used += db.files[k].size; });
    if (used >= USER_QUOTA) { req.resume(); return fail(res, 403, "Your file storage is full. Delete some messages with files first."); }
    var buf = await readBinary(req, res, MAX_FILE + 64); if (!buf) return;
    if (buf.length < 17) return fail(res, 400, "Empty file.");
    if (used + buf.length > USER_QUOTA) return fail(res, 403, "Your file storage is full. Delete some messages with files first.");
    var fid = "f" + rid(12);
    try { await fs.promises.writeFile(path.join(FILES_DIR, fid), buf); } catch (e) { return fail(res, 500, "Could not store the file."); }
    db.files[fid] = { id: fid, owner: me.uid, participants: fto === me.uid ? [me.uid] : [me.uid, fto], size: buf.length, ts: Date.now() }; save();
    return send(res, 201, { id: fid, size: buf.length });
  }
  var fm = /^\/api\/files\/(f[a-f0-9]{24})$/.exec(p);
  if (fm && m === "GET") {
    var fr = db.files[fm[1]];
    if (!fr || fr.participants.indexOf(me.uid) < 0) return fail(res, 404, "Not found.");
    var fp = path.join(FILES_DIR, fr.id);
    return fs.stat(fp, function (err, st) {
      if (err) return fail(res, 404, "Not found.");
      res.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": st.size, "Cache-Control": "private, no-store", "Content-Disposition": "attachment; filename=\"file.bin\"" });
      fs.createReadStream(fp).pipe(res);
    });
  }
  if (fm && m === "DELETE") {
    var fd = db.files[fm[1]];
    if (!fd || fd.owner !== me.uid) return fail(res, 404, "Not found.");
    delete db.files[fd.id]; save();
    fs.unlink(path.join(FILES_DIR, fd.id), function () {});
    return send(res, 200, { ok: true });
  }

  if (p === "/api/read" && m === "POST") {
    var b5 = await readJson(req, res); if (!b5) return;
    var other = String(b5.with || "");
    if (me.readReceipts === false || other === me.uid) return send(res, 200, { ok: true, updated: 0 });
    var n = 0, now = Date.now();
    Object.keys(db.messages).forEach(function (k) {
      var mm = db.messages[k];
      if (mm.from === other && mm.to === me.uid && !mm.readAt) { mm.readAt = now; n++; mm.participants.forEach(function (uid) { if (visibleTo(mm, uid)) emit(uid, "msg", mm); }); }
    });
    if (n) save();
    return send(res, 200, { ok: true, updated: n });
  }

  if (p === "/api/typing" && m === "POST") {
    var bt = await readJson(req, res, 2000); if (!bt) return;
    var tto = String(bt.to || ""), tu = db.users[tto];
    if (!tu || tto === me.uid) return send(res, 200, { ok: true });
    var tk = me.uid + ">" + tto, nowT = Date.now(); typingAt = typingAt || {};
    if (nowT - (typingAt[tk] || 0) < 1500) return send(res, 200, { ok: true });
    typingAt[tk] = nowT;
    if ((tu.blocked || []).indexOf(me.uid) < 0 && (me.blocked || []).indexOf(tto) < 0) emit(tto, "typing", { from: me.uid });
    return send(res, 200, { ok: true });
  }

  if (p === "/api/events" && m === "GET") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "Connection": "keep-alive", "X-Accel-Buffering": "no" });
    res.write("retry: 3000\n\n");
    var set = streams[me.uid] || (streams[me.uid] = new Set()), wasOff = !set.size;
    clearTimeout(offlineTimers[me.uid]); delete offlineTimers[me.uid];
    set.add(res);
    if (wasOff) { me.lastSeen = Date.now(); announce(me.uid, true); }
    var pcall = pendingCalls[me.uid];
    if (pcall && Date.now() - pcall.ts < 45000) pcall.list.forEach(function (sg) { res.write("event: signal\ndata: " + JSON.stringify(sg) + "\n\n"); });
    else if (pcall) delete pendingCalls[me.uid];
    req.on("close", function () {
      set.delete(res);
      if (!set.size) {
        delete streams[me.uid]; var uid0 = me.uid;
        /* wait a few seconds: phones reconnect quickly when the network blips */
        offlineTimers[uid0] = setTimeout(function () { delete offlineTimers[uid0]; if (!streams[uid0]) announce(uid0, false); }, 4000);
      }
    });
    return;
  }

  return fail(res, 404, "Not found.");
}

/* ---------- static files ---------- */
var TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8" };
function serveStatic(req, res, url) {
  var rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  if (rel === "/.well-known/assetlinks.json") rel = "/assetlinks.json"; /* lets the Android app hide the address bar */
  if (!PUBLIC_FILES.test(rel)) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
  var full = path.normalize(path.join(PUBLIC_DIR, rel));
  if (full.indexOf(PUBLIC_DIR + path.sep) !== 0) { res.writeHead(403); return res.end("Forbidden"); }
  fs.stat(full, function (err, st) {
    if (err || !st.isFile()) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
    var ext = path.extname(full).toLowerCase();
    var h = { "Content-Type": TYPES[ext] || "application/octet-stream", "Content-Length": st.size };
    h["Cache-Control"] = /\.(png)$/.test(ext) ? "public, max-age=86400" : "no-cache";
    res.writeHead(200, h);
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(full).pipe(res);
  });
}

var CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

var server = http.createServer(function (req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", CSP);
  if (req.headers["x-forwarded-proto"] === "https") res.setHeader("Strict-Transport-Security", "max-age=31536000");
  var url;
  try { url = new URL(req.url, "http://localhost"); } catch (e) { res.writeHead(400); return res.end(); }
  if (url.pathname === "/healthz") { res.writeHead(200, { "Content-Type": "text/plain" }); return res.end("ok"); }
  if (url.pathname.indexOf("/api/") === 0) {
    api(req, res, url).catch(function (e) { console.error(e); if (!res.headersSent) fail(res, 500, "Something went wrong."); });
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
  serveStatic(req, res, url);
});
server.keepAliveTimeout = 65000;
if (require.main === module) server.listen(PORT, function () { console.log("Parley listening on port " + PORT + ", data in " + DATA_DIR); });
module.exports = { encryptPush: encryptPush, pushHostOk: pushHostOk, server: server };
