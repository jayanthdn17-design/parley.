(function () {
  var root = document.getElementById("app");
  var ICON = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.4 20.4l17.5-8.1a.3.3 0 000-.6L3.4 3.6a.3.3 0 00-.4.4l2.2 7 9.3 1-9.3 1-2.2 7a.3.3 0 00.4.4z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.7A8 8 0 1121 12z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5h0a1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9v0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0122 16.92z"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="13" height="12" rx="2"/><path d="M22 8l-7 4 7 4z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v4"/></svg>',
    attach: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 118 0v3"/></svg>',
    chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'
  };
  var HUES = [12, 38, 160, 190, 220, 265, 300, 340];

  var S = {
    phase: "boot", token: null, live: null, uid: null, me: null, prefs: { blocked: [] },
    tab: "chats", main: null, msgs: [], loaded: false, profiles: {}, filter: "",
    seen: {}, armed: null, receiptsTried: {}, authTab: "login", keys: null, keyState: "ok", pins: {}, plain: {}, deciding: {}, notice: "", pending: null, attachErr: "", call: null, typing: {}, lastTypeSent: 0, seenCalls: {}, hideTimer: null, pend: null, blobs: {}, picBusy: {}, picQ: Promise.resolve(), sending: false
  };

  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function $(id) { return document.getElementById(id); }
  function hashHue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function nameOf(p) { return p ? (p.displayName || fmtId(p.username) || "Unknown") : "Unknown"; }
  function av(p, sz) {
    var n = nameOf(p), h = p && typeof p.hue === "number" ? p.hue : hashHue(n);
    return '<span class="av" style="--h:' + h + ';--sz:' + (sz || 44) + 'px">' + esc(n.charAt(0).toUpperCase()) + '</span>';
  }
  function chatId(a, b) { return [a, b].sort().join("~"); }
  function fmtTime(ts) { return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
  function fmtDay(ts) {
    var d = new Date(ts), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1);
    if (d.toDateString() === t.toDateString()) return "Today";
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  }
  function fmtShort(ts) {
    var d = new Date(ts), t = new Date();
    if (d.toDateString() === t.toDateString()) return fmtTime(ts);
    var diff = (t - d) / 864e5;
    if (diff < 6) return d.toLocaleDateString([], { weekday: "short" });
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  }
  function setView(v) { document.body.setAttribute("data-view", v); }
  function isBlocked(uid) { return S.prefs.blocked.indexOf(uid) >= 0; }

  /* ---------- server API ---------- */
  function api(method, url, body) {
    var h = { "Content-Type": "application/json" };
    if (S.token) h["Authorization"] = "Bearer " + S.token;
    return fetch(url, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        if (r.status === 401 && S.token && url.indexOf("/api/login") < 0) forceLogout();
        throw { msg: j.error || "Something went wrong.", status: r.status, code: j.code };
      });
    }, function () { throw { msg: "Can't reach the server. Check your connection.", status: 0 }; });
  }
  function forceLogout() { reauth(); }

  /* ---------- encryption (Web Crypto: ECDH P-256 + HKDF + AES-GCM) ---------- */
  var subtle = window.crypto && window.crypto.subtle;
  var te = new TextEncoder(), td = new TextDecoder();
  var ECDH = { name: "ECDH", namedCurve: "P-256" };
  function toB64(buf) { var b = new Uint8Array(buf), t = ""; for (var i = 0; i < b.length; i++) t += String.fromCharCode(b[i]); return btoa(t); }
  function fromB64(t) { var r = atob(t), b = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return b; }

  function idb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error("no idb"));
      var r = indexedDB.open("parley-keys", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("keys"); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbGet(k) { return idb().then(function (d) { return new Promise(function (res, rej) { var q = d.transaction("keys").objectStore("keys").get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { rej(q.error); }; }); }); }
  function idbPut(k, v) { return idb().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction("keys", "readwrite"); t.objectStore("keys").put(v, k); t.oncomplete = function () { res(); }; t.onerror = function () { rej(t.error); }; }); }); }

  /* The private key is created as non-extractable and kept only in this browser's IndexedDB. It is never sent anywhere. */
  function makeKeyPair() {
    return subtle.generateKey(ECDH, false, ["deriveBits"]).then(function (kp) {
      return subtle.exportKey("raw", kp.publicKey).then(function (raw) { return { priv: kp.privateKey, pub: toB64(raw) }; });
    });
  }

  function setupKeys(fresh) {
    if (!subtle) return Promise.reject({ msg: "This browser has no encryption support." });
    return idbGet(S.uid).then(function (rec) {
      var serverPub = S.me.pubkey;
      if (rec && rec.pub && rec.priv) {
        S.keys = rec;
        if (serverPub === rec.pub) { S.keyState = "ok"; return; }
        if (fresh || !serverPub) return api("PATCH", "/api/me", { pubkey: rec.pub }).then(function (r) { S.me.pubkey = r.me.pubkey; S.keyState = "ok"; });
        S.keyState = "mismatch"; return;
      }
      if (!fresh && serverPub) { S.keys = null; S.keyState = "missing"; return; }
      return makeKeyPair().then(function (nk) {
        return idbPut(S.uid, nk).then(function () { S.keys = nk; return api("PATCH", "/api/me", { pubkey: nk.pub }); }).then(function (r) {
          S.me.pubkey = r.me.pubkey; S.keyState = "ok";
          if (serverPub) S.notice = "A new encryption key was created on this device. Messages from your earlier device can't be read here.";
        });
      });
    });
  }

  function msgKey(theirPubB64, salt) {
    return subtle.importKey("raw", fromB64(theirPubB64), ECDH, false, []).then(function (pk) {
      return subtle.deriveBits({ name: "ECDH", public: pk }, S.keys.priv, 256);
    }).then(function (bits) { return subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]); })
    .then(function (hk) {
      return subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: salt, info: te.encode("parley-msg-v1") }, hk, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    });
  }
  function aad(from, to) { return te.encode(JSON.stringify([1, from, to])); }

  function encryptMsg(text, toUid, theirPub) {
    var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    return msgKey(theirPub, salt).then(function (k) {
      return subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: aad(S.uid, toUid) }, k, te.encode(text));
    }).then(function (ct) { return { v: 1, s: toB64(salt), iv: toB64(iv), ct: toB64(ct), spub: S.keys.pub, rpub: theirPub }; });
  }

  /* Contact keys are remembered the first time they are seen. A different key later is treated as a warning. */
  function loadPins() { try { S.pins = JSON.parse(ls("parley.pins." + S.uid) || "{}") || {}; } catch (e) { S.pins = {}; } }
  function savePins() { ls("parley.pins." + S.uid, JSON.stringify(S.pins)); }
  function pinCheck(uid, pub) {
    if (uid === S.uid) return S.keys && pub === S.keys.pub ? "ok" : "changed";
    var p = S.pins[uid];
    if (!p) { S.pins[uid] = { keys: [pub], cur: pub, verified: false }; savePins(); return "ok"; }
    return p.keys.indexOf(pub) >= 0 ? "ok" : "changed";
  }
  function keyChanged(uid) {
    if (uid === S.uid) return false;
    var p = S.profiles[uid], pin = S.pins[uid];
    return !!(p && p.pubkey && pin && pin.keys.indexOf(p.pubkey) < 0);
  }
  function acceptKey(uid) {
    var p = S.profiles[uid]; if (!p || !p.pubkey) return;
    var pin = S.pins[uid] || (S.pins[uid] = { keys: [], cur: null, verified: false });
    if (pin.keys.indexOf(p.pubkey) < 0) pin.keys.push(p.pubkey);
    pin.cur = p.pubkey; pin.verified = false; savePins();
    Object.keys(S.plain).forEach(function (id) { if (S.plain[id].err) delete S.plain[id]; });
  }

  var FILE_PREFIX = "\u0001parley-file:", MAX_FILE = 10 * 1024 * 1024, MAX_PIC = 8 * 1024 * 1024;
  var IMG_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
  function cleanName(n) { n = String(n || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim().slice(0, 100); return n || "file"; }
  function fmtSize(n) { if (n < 1024) return n + " B"; if (n < 1048576) return (n / 1024).toFixed(0) + " KB"; return (n / 1048576).toFixed(1) + " MB"; }
  function parsePlain(t) {
    if (t.indexOf(FILE_PREFIX) !== 0) return { text: t };
    try {
      var o = JSON.parse(t.slice(FILE_PREFIX.length));
      if (!o || typeof o.fid !== "string" || !/^f[a-f0-9]{24}$/.test(o.fid) || typeof o.key !== "string" || o.key.length !== 44 || typeof o.iv !== "string" || o.iv.length !== 16 || typeof o.size !== "number" || o.size < 0 || o.size > MAX_FILE) return { err: "fail" };
      return { text: typeof o.cap === "string" ? o.cap.slice(0, 2000) : "", file: { fid: o.fid, key: o.key, iv: o.iv, name: cleanName(o.name), type: typeof o.type === "string" ? o.type.slice(0, 100) : "", size: o.size } };
    } catch (e) { return { err: "fail" }; }
  }
  function decryptMsg(m) {
    if (typeof m.text === "string" && !m.enc) return Promise.resolve({ text: m.text, legacy: true });
    var e = m.enc; if (!e) return Promise.resolve({ err: "fail" });
    if (!S.keys) return Promise.resolve({ err: "nokey" });
    var mine = m.from === S.uid, ownPub = mine ? e.spub : e.rpub, otherPub = mine ? e.rpub : e.spub;
    if (ownPub !== S.keys.pub) return Promise.resolve({ err: "otherkey" });
    if (!mine && pinCheck(m.from, e.spub) !== "ok") return Promise.resolve({ err: "untrusted" });
    return msgKey(otherPub, fromB64(e.s)).then(function (k) {
      return subtle.decrypt({ name: "AES-GCM", iv: fromB64(e.iv), additionalData: aad(m.from, m.to) }, k, fromB64(e.ct));
    }).then(function (pt) { return parsePlain(td.decode(pt)); }, function () { return { err: "fail" }; });
  }
  function decryptPending() {
    var todo = S.msgs.filter(function (m) { return !S.plain[m.id] && !S.deciding[m.id]; });
    if (!todo.length) return;
    todo.forEach(function (m) { S.deciding[m.id] = 1; });
    Promise.all(todo.map(function (m) {
      return decryptMsg(m).then(function (r) { S.plain[m.id] = r; delete S.deciding[m.id]; }, function () { S.plain[m.id] = { err: "fail" }; delete S.deciding[m.id]; });
    })).then(function () { renderList(); if (S.main && S.main.kind === "conv") renderThread(false); });
  }
  var ERR = { nokey: "Can't decrypt: this device has no encryption key.", otherkey: "Encrypted for an earlier key. Can't be read on this device.",
    untrusted: "Hidden: this contact's security code changed. Review it before reading.", fail: "Couldn't decrypt this message." };
  function textOf(m) { var r = S.plain[m.id]; if (!r) return "…"; return r.text !== undefined ? r.text : (ERR[r.err] || ERR.fail); }
  function previewOf(m) {
    var r = S.plain[m.id];
    if (r && r.file) return (IMG_TYPES.indexOf(r.file.type) >= 0 ? "Photo" : "File: " + r.file.name) + (r.text ? " - " + r.text : "");
    return r && r.text !== undefined ? r.text : (r ? "Encrypted message" : "…");
  }

  /* ---------- files: encrypted on this phone before upload; the key travels inside the encrypted message ---------- */
  function fetchFile(file) {
    return fetch("/api/files/" + encodeURIComponent(file.fid), { headers: { Authorization: "Bearer " + S.token }, cache: "no-store" }).then(function (r) {
      if (!r.ok) throw { msg: r.status === 404 ? "This file is no longer available." : "Could not download the file." };
      return r.arrayBuffer();
    }, function () { throw { msg: "Can't reach the server. Check your connection." }; }).then(function (ct) {
      return subtle.importKey("raw", fromB64(file.key), "AES-GCM", false, ["decrypt"]).then(function (k) {
        return subtle.decrypt({ name: "AES-GCM", iv: fromB64(file.iv) }, k, ct);
      }).catch(function () { throw { msg: "This file could not be decrypted." }; });
    });
  }
  function loadPics() {
    if (!S.main || S.main.kind !== "conv") return;
    var u = S.main.uid;
    S.msgs.forEach(function (m) {
      var r = S.plain[m.id];
      if (!r || !r.file || !m.participants || otherOf(m) !== u) return;
      if (IMG_TYPES.indexOf(r.file.type) < 0 || r.file.size > MAX_PIC || S.blobs[m.id] || S.picBusy[m.id]) return;
      S.picBusy[m.id] = 1;
      S.picQ = S.picQ.then(function () {
        return fetchFile(r.file).then(function (buf) { S.blobs[m.id] = URL.createObjectURL(new Blob([buf], { type: r.file.type })); }, function () { S.blobs[m.id] = "failed"; });
      }).then(function () { delete S.picBusy[m.id]; if (S.main && S.main.kind === "conv" && S.main.uid === u) renderThread(false); });
    });
  }
  function downloadFile(id, btn) {
    var r = S.plain[id]; if (!r || !r.file) return;
    btn.disabled = true; btn.textContent = "Downloading…";
    fetchFile(r.file).then(function (buf) {
      var url = URL.createObjectURL(new Blob([buf], { type: "application/octet-stream" }));
      var a = document.createElement("a"); a.href = url; a.download = r.file.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      btn.textContent = "Saved";
    }, function (e) { btn.textContent = (e && e.msg) || "Failed"; }).then(function () { setTimeout(function () { if (btn.isConnected) { btn.disabled = false; btn.textContent = "Download"; } }, 2500); });
  }
  function bubbleInner(m) {
    var r = S.plain[m.id];
    if (!r || !r.file) return esc(textOf(m));
    var f = r.file, h = "";
    if (IMG_TYPES.indexOf(f.type) >= 0 && f.size <= MAX_PIC) {
      var b = S.blobs[m.id];
      h += b && b !== "failed" ? '<img class="pic" src="' + b + '" alt="' + esc(f.name) + '">' : '<div class="pic pending">' + (b === "failed" ? "Photo unavailable" : "Loading photo…") + '</div>';
    }
    h += '<div class="fcard"><div class="fmeta"><b>' + esc(f.name) + '</b><small>' + esc(fmtSize(f.size)) + '</small></div><button type="button" class="btn alt sm" data-act="dl" data-id="' + esc(m.id) + '">Download</button></div>';
    if (r.text) h += '<div class="cap">' + esc(r.text) + '</div>';
    return h;
  }
  function renderAttachChip() {
    var c = $("achip"); if (!c) return;
    if (S.pending) c.innerHTML = '<div class="chip"><span class="nm">' + esc(S.pending.name) + '</span><small>' + esc(fmtSize(S.pending.size)) + '</small><button type="button" class="iconbtn" data-act="clearattach" aria-label="Remove file">&times;</button></div>';
    else if (S.attachErr) c.innerHTML = '<div class="chip err">' + esc(S.attachErr) + '</div>';
    else c.innerHTML = "";
  }


  function safetyCode(a, b) {
    var pair = [a, b].sort().join("|");
    return subtle.digest("SHA-256", te.encode("parley-safety-v1|" + pair)).then(function (d) {
      var v = new DataView(d), out = [];
      for (var i = 0; i < 6; i++) out.push(String(v.getUint32(i * 4) % 100000).padStart(5, "0"));
      return out.join(" ");
    });
  }

  function brand() { return '<div class="brand"><span class="mark">' + ICON.chat + '</span><h1>Parley</h1></div>'; }

  function renderUnavailable(msg) {
    setView("list");
    root.innerHTML = '<div class="auth gut"><div class="auth-card">' + brand() +
      '<h2>Can\'t reach Parley.</h2><p>' + esc(msg || "Check your internet connection and try again.") + '</p><button class="btn" data-act="retry" type="button">Try again</button></div></div>';
  }

  var ID_CH = "abcdefghjkmnpqrstuvwxyz23456789";
  function fmtId(u) { u = String(u || "").toUpperCase(); return /^[A-Z0-9]{10}$/.test(u) ? u.slice(0, 5) + "-" + u.slice(5) : u; }
  function newId() { var b = crypto.getRandomValues(new Uint8Array(10)), t = ""; for (var i = 0; i < b.length; i++) t += ID_CH.charAt(b[i] % ID_CH.length); return t; }
  function randPw() { return toB64(crypto.getRandomValues(new Uint8Array(24)).buffer); }
  function getCred() { try { var c = JSON.parse(ls("parley.cred") || "null"); return c && c.u && c.p ? c : null; } catch (e) { return null; } }

  function renderSetup(msg) {
    setView("list");
    root.innerHTML = '<div class="auth gut"><div class="auth-card">' + brand() + (msg ?
      '<h2>Couldn\'t set up Parley</h2><p>' + esc(msg) + '</p><button class="btn" data-act="retry" type="button">Try again</button>' :
      '<h2>Setting up your private ID</h2><p>One moment. No sign-up needed.</p>') + '</div></div>';
  }

  function startSession(r, fresh) {
    S.token = r.token; ls("parley.token", r.token);
    S.me = r.me; S.uid = r.me.uid; enterApp(fresh);
  }

  /* A phone's identity is a random ID plus a random password kept on the phone. Nobody types either one. */
  function createIdentity(o) {
    o = o || {}; var id = o.id || newId(), pw = o.pw || randPw(), kp = null;
    return idb().then(function () { return makeKeyPair(); }, function () { throw { msg: "This browser can't store encryption keys. Turn off private browsing and try again." }; })
      .then(function (k) { kp = k; return api("POST", "/api/register", { username: id, displayName: "Guest " + id.slice(0, 4).toUpperCase(), password: pw, pubkey: k.pub }); })
      .then(function (r) {
        return idbPut(r.me.uid, kp).then(function () {
          ls("parley.cred", JSON.stringify({ u: id, p: pw }));
          if (!o.id) S.notice = "Your Parley ID is ready. Tap + to show your QR code or enter a friend's ID.";
          startSession(r, true);
        }, function () { throw { msg: "This browser could not save the encryption key. Allow site storage and try again." }; });
      })
      .catch(function (e) { if (e && e.status === 409 && !o.tries) return createIdentity({ tries: 1 }); throw e; });
  }
  function loginOrRecreate() {
    var c = getCred(); if (!c) return createIdentity();
    return api("POST", "/api/login", { username: c.u, password: c.p }).then(function (r) { startSession(r, true); }, function (e) {
      if (e && e.status === 401) /* the server forgot this ID (free hosting restarts wipe it): claim it again */
        return createIdentity({ id: c.u, pw: c.p, tries: 1 }).catch(function (e2) { if (e2 && e2.status === 409) return createIdentity(); throw e2; });
      throw e;
    });
  }
  function setupFail(e) { if (e && e.status === 0) renderUnavailable(e.msg); else renderSetup((e && e.msg) || "Please try again."); }
  function reauth() {
    if (S.phase !== "app" || S.reauthing) return; S.reauthing = true; stopLive(); S.token = null; ls("parley.token", ""); S.phase = "boot"; renderSetup();
    loginOrRecreate().catch(setupFail).then(function () { S.reauthing = false; });
  }

  /* ---------- app ---------- */
  function enterApp(fresh) {
    setupKeys(!!fresh).then(openApp, function (e) {
      if (e && e.status === 0) { renderUnavailable(e.msg); return; }
      S.keys = null; S.keyState = "missing"; openApp();
    });
  }
  function openApp() {
    S.phase = "app"; S.tab = "chats"; S.main = null; S.msgs = []; S.loaded = false; S.receiptsTried = {};
    S.prefs = { blocked: (S.me.blocked || []).slice() };
    S.profiles = {}; S.profiles[S.uid] = S.me; S.plain = {}; S.deciding = {}; loadPins();
    try { S.seen = JSON.parse(ls("parley.seen." + S.uid) || "{}") || {}; } catch (e) { S.seen = {}; }
    root.innerHTML = '<div class="shell"><section class="pane pane-list" id="lp" aria-label="Chats"></section><section class="pane pane-main" id="mp" aria-label="Conversation"></section></div>';
    setView("list");
    renderList(); renderMain();
    loadMessages(); startLive(); syncPush(); checkHash();
  }

  function loadMessages() {
    return api("GET", "/api/messages").then(function (r) { S.msgs = r.messages; S.loaded = true; onMessages(); }).catch(function () { S.loaded = true; });
  }
  function clearTyping(u) { if (S.typing[u]) { clearTimeout(S.typing[u]); delete S.typing[u]; } }
  function gotTyping(u) {
    if (!u || isBlocked(u)) return; clearTimeout(S.typing[u]);
    S.typing[u] = setTimeout(function () { delete S.typing[u]; renderList(); if (S.main && S.main.kind === "conv" && S.main.uid === u) renderConvHead(); }, 4500);
    renderList(); if (S.main && S.main.kind === "conv" && S.main.uid === u) renderConvHead();
  }
  function upsert(m) {
    if (m && m.from && m.from !== S.uid && S.typing[m.from]) clearTyping(m.from);
    var i = -1; for (var k = 0; k < S.msgs.length; k++) if (S.msgs[k].id === m.id) { i = k; break; }
    if (i >= 0) S.msgs[i] = m; else { S.msgs.push(m); S.msgs.sort(function (a, b) { return a.ts - b.ts; }); }
  }
  function handleEvent(block) {
    var type = "", data = "";
    block.split("\n").forEach(function (l) { if (l.indexOf("event:") === 0) type = l.slice(6).trim(); else if (l.indexOf("data:") === 0) data += l.slice(5).trim(); });
    if (!type || !data) return;
    var d; try { d = JSON.parse(data); } catch (e) { return; }
    if (type === "msg") { upsert(d); S.loaded = true; onMessages(); }
    else if (type === "signal") { onSignal(d); }
    else if (type === "presence") {
      var pp = S.profiles[d.uid]; if (pp) { pp.online = !!d.online; if (d.lastSeen) pp.lastSeen = d.lastSeen; if (!d.online) clearTyping(d.uid); renderList(); if (S.main && S.main.kind === "conv" && S.main.uid === d.uid) renderConvHead(); }
    }
    else if (type === "typing") { gotTyping(d.from); }
    else if (type === "del") { S.msgs = S.msgs.filter(function (m) { return m.id !== d.id; }); onMessages(); }
  }
  function stopLive() { if (S.live) { S.live.abort(); S.live = null; } }
  function startLive() {
    stopLive();
    var ctl = new AbortController(); S.live = ctl; var delay = 1000;
    (function loop() {
      if (ctl.signal.aborted) return;
      fetch("/api/events", { headers: { Authorization: "Bearer " + S.token }, signal: ctl.signal }).then(function (r) {
        if (r.status === 401) { forceLogout(); return; }
        if (!r.ok || !r.body) throw 0;
        delay = 1000; loadMessages();
        var rd = r.body.getReader(), dec = new TextDecoder(), buf = "";
        return (function pump() {
          return rd.read().then(function (x) {
            if (x.done) return;
            buf += dec.decode(x.value, { stream: true });
            var parts = buf.split("\n\n"); buf = parts.pop(); parts.forEach(handleEvent);
            return pump();
          });
        })();
      }).catch(function () {}).then(function () {
        if (ctl.signal.aborted) return;
        setTimeout(loop, delay); delay = Math.min(delay * 2, 15000);
      });
    })();
  }

  function wipeLocal() {
    stopLive(); S.token = null; ls("parley.token", ""); ls("parley.cred", ""); S.keys = null; S.keyState = "ok"; S.plain = {}; S.pins = {}; S.notice = "";
    Object.keys(S.blobs).forEach(function (k) { if (S.blobs[k] && S.blobs[k] !== "failed") URL.revokeObjectURL(S.blobs[k]); });
    S.blobs = {}; S.picBusy = {}; S.pending = null; S.attachErr = ""; S.seenCalls = {}; clearTimeout(S.hideTimer); S.msgs = []; S.main = null; S.armed = null;
    S.uid = null; S.me = null; S.prefs = { blocked: [] }; S.profiles = {}; S.seen = {}; S.filter = ""; S.phase = "boot";
  }
  function deleteMyId() {
    if (S.call) endCall("", true);
    var tok = S.token; pushOffFor(tok);
    var done = function () { wipeLocal(); renderSetup(); createIdentity().catch(setupFail); };
    api("DELETE", "/api/me").then(done, done);
  }

  /* ---------- derived ---------- */
  function otherOf(m) { return m.participants.length === 1 ? S.uid : (m.participants[0] === S.uid ? m.participants[1] : m.participants[0]); }
  function convs() {
    var map = {};
    S.msgs.forEach(function (m) {
      if (!m.participants) return;
      var o = otherOf(m); if (!o || isBlocked(o)) return;
      var c = map[o] || (map[o] = { uid: o, last: null, unread: 0 });
      c.last = m;
      if (m.from !== S.uid && m.ts > (S.seen[o] || 0)) c.unread++;
    });
    var arr = Object.keys(map).map(function (k) { return map[k]; });
    arr.sort(function (a, b) { return b.last.ts - a.last.ts; });
    return arr;
  }
  function totalUnread() { return convs().reduce(function (n, c) { return n + c.unread; }, 0); }
  function markSeen(uid) {
    var latest = 0;
    S.msgs.forEach(function (m) { if (m.participants && otherOf(m) === uid && m.ts > latest) latest = m.ts; });
    if (latest && (S.seen[uid] || 0) < latest) { S.seen[uid] = latest; ls("parley.seen." + S.uid, JSON.stringify(S.seen)); }
  }
  function fetchProfile(uid, force) {
    if (!uid || (!force && S.profiles[uid])) return Promise.resolve(S.profiles[uid]);
    if (uid === S.uid) return Promise.resolve(S.me);
    return api("GET", "/api/users/" + encodeURIComponent(uid)).then(function (r) { S.profiles[uid] = r.user; return r.user; }).catch(function () { return S.profiles[uid]; });
  }
  function ensureProfiles() {
    var need = convs().map(function (c) { return c.uid; }).filter(function (u) { return !S.profiles[u]; });
    if (!need.length) return;
    Promise.all(need.map(function (u) { return fetchProfile(u); })).then(function () { renderList(); if (S.main && S.main.kind === "conv") renderConvHead(); });
  }

  function onMessages() {
    ensureProfiles(); decryptPending();
    var viewing = S.main && S.main.kind === "conv" && (window.innerWidth >= 900 || document.body.getAttribute("data-view") === "main");
    if (viewing) { markSeen(S.main.uid); sendReceipts(); }
    renderList();
    if (S.main && S.main.kind === "conv") renderThread(false);
  }

  function sendReceipts() {
    if (!S.main || S.main.kind !== "conv" || S.main.uid === S.uid || !S.me || S.me.readReceipts === false) return;
    var u = S.main.uid, fresh = S.msgs.filter(function (m) { return m.from === u && !m.readAt && !S.receiptsTried[m.id]; });
    if (!fresh.length) return;
    fresh.forEach(function (m) { S.receiptsTried[m.id] = 1; });
    api("POST", "/api/read", { with: u }).catch(function () { fresh.forEach(function (m) { delete S.receiptsTried[m.id]; }); });
  }

  /* ---------- list pane ---------- */
  function renderList() {
    var lp = $("lp"); if (!lp) return;
    var h = "";
    if (S.tab === "chats") {
      h += '<header class="bar gut"><h1>Chats</h1><button class="iconbtn" data-act="new" aria-label="New chat">' + ICON.plus + '</button></header>';
      if (S.notice) h += '<div class="note" style="margin:10px var(--gr) 0 var(--gl)"><p>' + esc(S.notice) + '</p><button class="btn alt sm" data-act="dismissnotice" type="button">Got it</button></div>';
      if (PUSH_OK && Notification.permission === "default" && ls("parley.pushask") !== "1") h += '<div class="note" style="margin:10px var(--gr) 0 var(--gl)"><b>Get alerts</b><p>Turn on notifications so you hear about new messages and calls.</p><div style="display:flex;gap:8px"><button class="btn sm" data-act="sub" data-k="notify" type="button">Turn on</button><button class="btn alt sm" data-act="pushlater" type="button">Not now</button></div></div>';
      if (S.keyState !== "ok") h += '<div class="note" style="margin:10px var(--gr) 0 var(--gl)"><b>Encryption is off on this device</b><p>Close and reopen Parley. If this stays, delete your ID in Settings to start fresh. You can\'t send messages until then.</p></div>';
      h += '<div class="search"><input type="text" id="flt" placeholder="Search your chats" aria-label="Search your chats" value="' + esc(S.filter) + '" autocomplete="off"></div>';
      var q = S.filter.trim().toLowerCase();
      var list = convs().filter(function (c) {
        if (!q) return true; var p = S.profiles[c.uid] || {};
        return (nameOf(p).toLowerCase().indexOf(q) >= 0) || ((p.username || "").toLowerCase().indexOf(q) >= 0);
      });
      h += '<div class="scroll" id="chatscroll">';
      if (!list.length) {
        h += S.msgs.length || q ? '<div class="empty"><h3>No matches</h3>Nothing in your chats matches that search.</div>' :
          (!S.loaded ? '<div class="empty">Loading your chats</div>' :
          '<div class="empty"><h3>No conversations yet</h3><p>Show your QR code or enter a friend\'s ID to start your first private chat.</p><button class="btn" data-act="new">Start a chat</button></div>');
      }
      list.forEach(function (c) {
        var p = S.profiles[c.uid] || { username: "…" }, self = c.uid === S.uid;
        var prev = (c.last.from === S.uid ? "You: " : "") + previewOf(c.last);
        h += '<button class="chat" data-act="open" data-u="' + esc(c.uid) + '" aria-current="' + (S.main && S.main.kind === "conv" && S.main.uid === c.uid) + '">' + av(p, 48) +
          '<div class="mid"><div class="top"><b>' + esc(self ? "Saved messages" : nameOf(p)) + '</b>' + (!self && p.online && p.showLastSeen !== false ? '<span class="on" title="Online"></span>' : '') + '<time>' + esc(fmtShort(c.last.ts)) + '</time></div>' +
          '<div class="bot"><span class="prev"' + (S.typing[c.uid] ? ' style="color:var(--accent)"' : '') + '>' + esc(S.typing[c.uid] ? "typing…" : prev) + '</span>' + (c.unread ? '<span class="badge">' + c.unread + '</span>' : '') + '</div></div></button>';
      });
      h += '</div>';
    } else {
      var me = S.me || {};
      h += '<header class="bar gut"><h1>Settings</h1></header><div class="scroll">';
      h += '<div class="card">' + av(me, 56) + '<div class="who"><b>' + esc(nameOf(me)) + '</b><small>ID ' + esc(fmtId(me.username)) + '</small></div></div>';
      h += '<div class="menu">' +
        mi("profile", "Profile", "Name, bio and avatar color") +
        mi("privacy", "Privacy", "What others see about you") +
        mi("new", "My ID and QR code", "Share it so people can message you") +
        mi("notify", "Notifications", "Alerts for messages and calls") +
        mi("blocked", "Blocked users", S.prefs.blocked.length ? S.prefs.blocked.length + " blocked" : "No one blocked") +
        mi("security", "Security and storage", "How messages are stored today") +
        '<button class="mi danger" data-act="wipe"><span class="t">' + (S.armedWipe ? 'Tap again to delete everything' : 'Delete my ID and data') + '<small>Erases your messages and ID. You get a new ID.</small></span></button></div></div>';
    }
    var unread = totalUnread();
    h += '<nav class="tabs" role="tablist" aria-label="Sections">' +
      '<button class="tab" role="tab" data-act="tab" data-t="chats" aria-selected="' + (S.tab === "chats") + '">' + ICON.chat + 'Chats' + (unread ? '<span class="badge">' + unread + '</span>' : '') + '</button>' +
      '<button class="tab" role="tab" data-act="tab" data-t="settings" aria-selected="' + (S.tab === "settings") + '">' + ICON.gear + 'Settings</button></nav>';
    var keepFocus = document.activeElement && document.activeElement.id === "flt";
    var pos = keepFocus ? document.activeElement.selectionStart : 0;
    lp.innerHTML = h;
    if (keepFocus) { var f = $("flt"); f.focus(); try { f.setSelectionRange(pos, pos); } catch (e) {} }
  }
  function mi(k, t, s) { return '<button class="mi" data-act="sub" data-k="' + k + '"><span class="t">' + t + '<small>' + s + '</small></span><span class="chev">' + ICON.chev + '</span></button>'; }

  /* ---------- main pane ---------- */
  function backBtn() { return '<button class="iconbtn only-narrow" data-act="back" aria-label="Back">' + ICON.back + '</button>'; }

  function renderMain() {
    var mp = $("mp"); if (!mp) return;
    var m = S.main;
    if (!m) {
      mp.innerHTML = '<div class="ph">' + ICON.chat.replace("<svg", '<svg style="width:48px;height:48px"') + '<h3 style="color:var(--fg)">Select a conversation</h3><span>Pick a chat, or start a new one with an ID.</span></div>';
      return;
    }
    if (m.kind === "conv") return renderConv();
    if (m.kind === "new") return renderNew();
    if (m.kind === "profile") return renderProfile();
    if (m.kind === "privacy") return renderPrivacy();
    if (m.kind === "blocked") return renderBlocked();
    if (m.kind === "security") return renderSecurity();
    if (m.kind === "safety") return renderSafety();
    if (m.kind === "account") return renderAccount();
    if (m.kind === "notify") return renderNotify();
  }

  function renderConv() {
    var mp = $("mp");
    mp.innerHTML = '<header class="bar gut" id="chead"></header><div id="alert"></div><div class="msgs" id="msgs" aria-live="polite"></div><div id="comp"></div>';
    renderConvHead(); renderThread(true); renderComposer();
    fetchProfile(S.main.uid, true).then(function () { renderConvHead(); renderList(); });
  }
  function renderConvHead() {
    var hd = $("chead"); if (!hd || !S.main || S.main.kind !== "conv") return;
    var u = S.main.uid, p = S.profiles[u] || { username: "…" }, self = u === S.uid, sub, bad = false;
    if (self) sub = "Notes to yourself";
    else if (keyChanged(u)) { sub = "Code changed"; bad = true; }
    else if (isBlocked(u)) sub = "Blocked";
    else if (S.typing[u]) { sub = "typing…"; }
    else if (p.showLastSeen !== false && p.online) sub = "Online";
    else if (p.showLastSeen !== false && p.lastSeen) sub = "Last seen " + (Date.now() - p.lastSeen < 300000 ? "just now" : fmtDay(p.lastSeen).toLowerCase() + " at " + fmtTime(p.lastSeen));
    else sub = fmtId(p.username || "");
    hd.innerHTML = backBtn() + av(p, 40) + '<div class="who"><b>' + esc(self ? "Saved messages" : nameOf(p)) + '</b><small' + (bad ? ' style="color:var(--danger)"' : (sub === "typing…" || sub === "Online") ? ' style="color:var(--accent)"' : '') + '>' + esc(sub) + '</small></div>' +
      (self ? '' : '<button class="iconbtn" data-act="call" data-v="0" aria-label="Voice call">' + ICON.phone + '</button><button class="iconbtn" data-act="call" data-v="1" aria-label="Video call">' + ICON.video + '</button><button class="iconbtn" data-act="safety" aria-label="Contact info and security code">' + ICON.lock + '</button>');
    var al = $("alert");
    if (al) al.innerHTML = bad ? '<div class="alertbar"><span>' + esc(nameOf(p)) + '\'s security code changed. Their new messages stay hidden until you review it.</span><button class="btn sm" data-act="safety" type="button">Review</button></div>' : "";
  }
  function renderComposer() {
    var c = $("comp"); if (!c || !S.main) return;
    if (S.keyState !== "ok") { c.innerHTML = '<div class="ro"><span>Encryption is off on this device. Close and reopen Parley to fix it.</span></div>'; return; }
    if (isBlocked(S.main.uid)) { c.innerHTML = '<div class="ro"><span>You blocked this user.</span><button class="btn alt sm" data-act="toggleblock">Unblock</button></div>'; return; }
    c.innerHTML = '<div id="achip"></div><form class="composer" id="cf"><button type="button" class="iconbtn" data-act="attach" aria-label="Attach a file">' + ICON.attach + '</button><input type="file" id="fi" hidden><textarea id="mi" rows="1" maxlength="2000" placeholder="Message" aria-label="Message"></textarea><button class="send" type="submit" aria-label="Send">' + ICON.send + '</button></form>';
    renderAttachChip();
    var ta = $("mi");
    function grow() { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 140) + "px"; }
    ta.addEventListener("input", grow);
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 900) { e.preventDefault(); $("cf").requestSubmit(); } });
    $("cf").addEventListener("submit", function (e) {
      e.preventDefault(); var t = ta.value.trim();
      if (S.pending) { var pf = S.pending; S.pending = null; S.attachErr = ""; renderAttachChip(); ta.value = ""; grow(); sendFile(pf, t); return; }
      if (!t) return; ta.value = ""; grow(); sendMsg(t);
    });
  }
  function renderThread(force) {
    var box = $("msgs"); if (!box || !S.main || S.main.kind !== "conv") return;
    var u = S.main.uid, near = force || box.scrollHeight - box.scrollTop - box.clientHeight < 90;
    var list = S.msgs.filter(function (m) { return m.participants && otherOf(m) === u; });
    if (!list.length) {
      box.innerHTML = '<div class="empty"><h3>' + (!S.loaded ? 'Loading' : 'Say hello') + '</h3>' + (!S.loaded ? '' : 'This is the start of your conversation with ' + esc(u === S.uid ? "yourself" : nameOf(S.profiles[u])) + '.') + '</div>';
      return;
    }
    var h = "", day = "", lastMine = -1;
    list.forEach(function (m, i) { if (m.from === S.uid) lastMine = i; });
    list.forEach(function (m, i) {
      var d = new Date(m.ts).toDateString();
      if (d !== day) { h += '<div class="day">' + esc(fmtDay(m.ts)) + '</div>'; day = d; }
      var mine = m.from === S.uid, status = "";
      if (mine && i === lastMine && u !== S.uid) status = m.pending ? "Sending…" : m.readAt ? "Seen" : "Sent";
      h += '<div class="m' + (mine ? ' mine' : '') + '"><div class="bub">' + bubbleInner(m) + '</div><div class="mt"><span>' + esc(fmtTime(m.ts)) + '</span>' + (S.plain[m.id] && S.plain[m.id].legacy ? '<span>Not encrypted</span>' : '') +
        (status ? '<span>' + status + '</span>' : '') +
        (S.armed === m.id ? '<button type="button" data-act="delme" data-id="' + esc(m.id) + '" class="armed">Delete for me</button>' + (mine ? '<button type="button" data-act="delall" data-id="' + esc(m.id) + '" class="armed">Delete for everyone</button>' : '') + '<button type="button" data-act="delcancel">Cancel</button>' : (m.pending ? '' : '<button type="button" data-act="del" data-id="' + esc(m.id) + '">Delete</button>')) +
        '</div></div>';
    });
    box.innerHTML = h;
    if (near) box.scrollTop = box.scrollHeight;
    loadPics();
  }

  function sendMsg(text) { trySend(text, S.main.uid, 0); }
  function sendFile(file, caption) {
    var o = S.main.uid, fkey, iv, meta;
    if (S.keyState !== "ok" || !S.keys) { S.pending = file; renderAttachChip(); return showSendError(caption, { msg: "Encryption isn't set up on this device." }); }
    var hd = $("chead"), sm = hd && hd.querySelector("small"); if (sm) { sm.textContent = "Encrypting and uploading…"; sm.style.color = ""; }
    file.arrayBuffer().then(function (buf) {
      iv = crypto.getRandomValues(new Uint8Array(12));
      return subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]).then(function (k) { fkey = k; return subtle.encrypt({ name: "AES-GCM", iv: iv }, k, buf); });
    }).then(function (ct) {
      return subtle.exportKey("raw", fkey).then(function (raw) {
        meta = { key: toB64(raw), iv: toB64(iv) };
        return fetch("/api/files?to=" + encodeURIComponent(o), { method: "POST", headers: { Authorization: "Bearer " + S.token, "Content-Type": "application/octet-stream" }, body: ct });
      });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw { msg: j.error || "Upload failed." }; return j; });
    }, function (e) { throw (e && e.msg) ? e : { msg: "Can't reach the server. Check your connection." }; }).then(function (j) {
      var text = FILE_PREFIX + JSON.stringify({ fid: j.id, key: meta.key, iv: meta.iv, name: cleanName(file.name), type: file.type || "", size: j.size, cap: caption });
      trySend(text, o, 0, { fid: j.id, file: file, cap: caption });
    }).catch(function (e) { S.pending = file; renderAttachChip(); showSendError(caption, e); renderConvHead(); });
  }
  function showSendError(text, e) {
    var ta = $("mi"); if (ta && !ta.value) ta.value = text;
    var h = $("chead"); if (h) { var s = h.querySelector("small"); if (s) { s.textContent = (e && e.msg) || "Message not sent. Try again."; s.style.color = "var(--danger)"; } }
  }
  function trySend(text, o, attempt, ctx, tmp) {
    var restore = ctx ? ctx.cap : text;
    if (!ctx && !tmp && S.keyState === "ok" && S.keys) {
      /* show the message at once; it is replaced by the real one when the server confirms */
      tmp = { id: "tmp" + Date.now().toString(36), from: S.uid, to: o, participants: o === S.uid ? [S.uid] : [S.uid, o], ts: Date.now(), pending: true };
      S.plain[tmp.id] = parsePlain(text); S.msgs.push(tmp); renderThread(true); renderList();
    }
    function dropTmp() { if (tmp) { S.msgs = S.msgs.filter(function (x) { return x !== tmp; }); delete S.plain[tmp.id]; } }
    function failed(e) {
      dropTmp(); renderThread(false); renderList();
      if (ctx) { api("DELETE", "/api/files/" + ctx.fid).catch(function () {}); S.pending = ctx.file; }
      showSendError(restore, e); renderAttachChip(); renderConvHead();
    }
    if (S.keyState !== "ok" || !S.keys) return failed({ msg: "Encryption isn't set up on this device." });
    fetchProfile(o, attempt > 0 || !(S.profiles[o] && S.profiles[o].pubkey)).then(function (p) {
      var pub = o === S.uid ? S.keys.pub : (p && p.pubkey);
      if (!pub) throw { msg: "This person has not turned on encryption yet. They need to open the updated app and log in once." };
      if (o !== S.uid && pinCheck(o, pub) !== "ok") throw { msg: "Security code changed. Review it before sending." };
      return encryptMsg(text, o, pub);
    }).then(function (env) { return api("POST", "/api/messages", { to: o, enc: env }); })
      .then(function (r) {
        dropTmp(); S.plain[r.message.id] = parsePlain(text);
        if (ctx && ctx.file && IMG_TYPES.indexOf(ctx.file.type) >= 0 && ctx.file.size <= MAX_PIC) S.blobs[r.message.id] = URL.createObjectURL(ctx.file);
        upsert(r.message); onMessages(); renderThread(true);
      })
      .catch(function (e) {
        if (e && e.code === "key_mismatch" && attempt < 1) return trySend(text, o, attempt + 1, ctx, tmp);
        failed(e);
      });
  }

  /* ---------- sub pages ---------- */
  function subHead(t) { return '<header class="bar gut">' + backBtn() + '<h2>' + t + '</h2></header>'; }

  function myLink() { return location.origin + "/#add=" + String(S.me.username || "").toLowerCase(); }
  function renderNew() {
    var link = myLink(), id = fmtId(S.me.username), canShare = !!navigator.share, canScan = "BarcodeDetector" in window && !!navigator.mediaDevices;
    $("mp").innerHTML = subHead("Start a chat") + '<div class="scroll"><div class="form">' +
      '<div class="idcard"><canvas id="qrc" role="img" aria-label="Your QR code"></canvas><div class="idtxt">' + esc(id) + '</div>' +
      '<p class="hint">Your Parley ID. Let a friend scan this code, or send them the ID or link. Anyone who has it can message and call you.</p>' +
      '<div class="idbtns"><button class="btn alt sm" data-act="copycode" data-code="' + esc(id) + '" type="button">Copy ID</button><button class="btn alt sm" data-act="copycode" data-code="' + esc(link) + '" type="button">Copy link</button>' + (canShare ? '<button class="btn sm" data-act="shareid" type="button">Share</button>' : '') + '</div></div>' +
      '<h3>Chat with someone</h3><form id="addf" style="display:grid;gap:12px" novalidate><label class="lab">Their Parley ID<input type="text" id="nq" maxlength="60" placeholder="XXXXX-XXXXX" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
      '<div class="hint" id="nr" role="status"></div><button class="btn" type="submit">Start chat</button></form>' +
      (canScan ? '<button class="btn alt" data-act="scan" type="button">Scan their QR code</button>' : '<p class="hint">This browser can\'t scan QR codes inside Parley. Scan it with your phone\'s camera app, which opens Parley, or type the ID.</p>') +
      '</div></div>';
    try { ParleyQR.draw($("qrc"), link, 232); } catch (e) { $("qrc").remove(); }
    $("addf").addEventListener("submit", function (e) { e.preventDefault(); openById($("nq").value, $("nr")); });
  }
  function openById(raw, msgEl) {
    var t = String(raw || ""), k = t.indexOf("#add="); if (k >= 0) t = t.slice(k + 5);
    var q = t.toLowerCase().replace(/[^a-z0-9_]/g, "");
    function say(m) { if (msgEl && msgEl.isConnected) { msgEl.className = "hint err"; msgEl.textContent = m; } else toast(m); }
    if (q.length < 3) return say("Enter the full ID, like K7QX9-2MDAB.");
    if (msgEl && msgEl.isConnected) { msgEl.className = "hint"; msgEl.textContent = "Looking…"; }
    return api("GET", "/api/search?q=" + encodeURIComponent(q)).then(function (r) {
      var p = (r.users || [])[0]; if (!p) return say("No one has that ID. Check it and try again.");
      S.profiles[p.uid] = p; S.tab = "chats"; openMain({ kind: "conv", uid: p.uid });
    }, function (e) { say((e && e.msg) || "Lookup failed."); });
  }
  function checkHash() {
    var m = /^#add=([A-Za-z0-9_-]{3,30})$/.exec(location.hash || ""); if (!m || S.phase !== "app") return;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    openById(m[1], null);
  }
  window.addEventListener("hashchange", checkHash);

  var scanner = null;
  function closeScan() { if (!scanner) return; scanner.stop = true; try { scanner.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} var el = $("scan"); if (el) el.remove(); scanner = null; }
  function scanQR() {
    var det; try { det = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) { return toast("Scanning isn't supported here. Type the ID instead."); }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then(function (stream) {
      var el = document.createElement("div"); el.id = "scan"; el.className = "callui"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Scan a QR code");
      el.innerHTML = '<video id="sv" class="rv" style="display:block" autoplay playsinline muted></video><div class="ctop"><h2>Scan a Parley QR code</h2><p>Point the camera at your friend\'s code</p></div><div class="cbar"><div class="cl"><button type="button" class="cbtn end" data-scan="close" aria-label="Cancel">\u2715</button><span>Cancel</span></div></div>';
      document.body.appendChild(el); var v = $("sv"); v.srcObject = stream; v.play().catch(function () {});
      var sc = scanner = { stream: stream, stop: false };
      (function tick() {
        if (sc.stop) return;
        det.detect(v).then(function (codes) {
          for (var i = 0; i < codes.length; i++) { var t = codes[i].rawValue || ""; if (/#add=/.test(t)) { closeScan(); openById(t, $("nr")); return; } }
          setTimeout(tick, 250);
        }, function () { setTimeout(tick, 400); });
      })();
    }, function () { toast("Allow camera access to scan, or type the ID."); });
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-scan]"); if (b) closeScan(); });

  function renderProfile() {
    var p = S.me, hue = typeof p.hue === "number" ? p.hue : hashHue(nameOf(p));
    var sw = HUES.map(function (x) { return '<button type="button" class="sw" data-act="hue" data-h="' + x + '" style="--h:' + x + '" aria-label="Avatar color ' + x + '" aria-pressed="' + (x === hue) + '"></button>'; }).join("");
    $("mp").innerHTML = subHead("Profile") + '<div class="scroll"><form class="form" id="pf">' +
      '<div style="display:flex;align-items:center;gap:14px"><span id="pav">' + av(p, 72) + '</span><div class="who"><b>@' + esc(p.username) + '</b><small>Your username can\'t be changed.</small></div></div>' +
      '<label class="lab">Display name<input type="text" id="pn" maxlength="30" value="' + esc(p.displayName) + '"></label>' +
      '<label class="lab">Bio<textarea id="pb" rows="3" maxlength="120" placeholder="A line about you">' + esc(p.bio || "") + '</textarea></label>' +
      '<div class="lab">Avatar color<div class="swatches" id="sws">' + sw + '</div></div>' +
      '<div class="hint" id="ph" role="status"></div><button class="btn" type="submit">Save profile</button></form></div>';
    var pick = hue;
    $("sws").addEventListener("click", function (e) {
      var b = e.target.closest("[data-h]"); if (!b) return; pick = +b.getAttribute("data-h");
      Array.prototype.forEach.call($("sws").children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      $("pav").innerHTML = av({ displayName: $("pn").value || p.username, hue: pick }, 72);
    });
    $("pf").addEventListener("submit", function (e) {
      e.preventDefault();
      var patch = { displayName: $("pn").value.trim() || p.username, bio: $("pb").value.trim(), hue: pick };
      api("PATCH", "/api/me", patch).then(function (r) {
        S.me = r.me; S.profiles[S.uid] = S.me; $("ph").textContent = "Saved."; renderList();
      }).catch(function (e) { $("ph").textContent = (e && e.msg) || "Could not save."; });
    });
  }

  function toggleRow(key, title, sub) {
    var on = S.me[key] !== false;
    return '<div class="row-t"><div class="t">' + title + '<small>' + sub + '</small></div><button class="switch" role="switch" data-act="tog" data-k="' + key + '" aria-checked="' + on + '" aria-label="' + title + '"></button></div>';
  }
  function renderPrivacy() {
    $("mp").innerHTML = subHead("Privacy") + '<div class="scroll"><div class="form" style="gap:4px">' +
      '<p class="hint" style="padding-bottom:8px">Nobody can browse or search for you. Someone can only message you if they have your exact Parley ID or your QR code. Block anyone who bothers you.</p>' +
      toggleRow("showLastSeen", "Show last seen", "Lets people see when you were last active.") +
      toggleRow("readReceipts", "Send read receipts", "Lets senders see when you have read their messages.") +
      '<p class="hint" style="padding-top:14px">These switches change what the app shows others. For how messages are stored, see Security and storage.</p></div></div>';
  }

  function renderBlocked() {
    var list = S.prefs.blocked, h = subHead("Blocked users") + '<div class="scroll"><div class="form">';
    h += list.length ? "" : '<p class="hint">You have not blocked anyone. Blocked people disappear from your chats and cannot be messaged from here.</p>';
    list.forEach(function (u) {
      var p = S.profiles[u] || { username: "Unknown user" };
      h += '<div class="row-t">' + av(p, 40) + '<div class="t"><b>' + esc(nameOf(p)) + '</b><small>' + esc(fmtId(p.username)) + '</small></div><button class="btn alt sm" data-act="unblock" data-u="' + esc(u) + '">Unblock</button></div>';
    });
    $("mp").innerHTML = h + '</div></div>';
    list.forEach(function (u) { if (!S.profiles[u]) fetchProfile(u).then(function () { if (S.main && S.main.kind === "blocked") renderBlocked(); }); });
  }

  function histButtons() {
    return '<h3 style="margin-top:14px">Chat history</h3><button class="btn alt" data-act="clearme" type="button">Clear chat for me</button><button class="btn danger" data-act="clearall" type="button">Delete chat for everyone</button><div class="hint" id="clrm" role="status"></div>';
  }
  function clearChat(scope, el) {
    var u = S.main && S.main.uid; if (!u) return;
    if (el.getAttribute("data-sure") !== "1") {
      el.setAttribute("data-sure", "1"); el.dataset.old = el.textContent; el.textContent = "Tap again to confirm";
      var h = $("clrm"); if (h) h.textContent = scope === "all" ? "This erases every message in this chat, yours and theirs, for both of you. It can't be undone." : "This clears the chat on this phone only. They keep their copy.";
      setTimeout(function () { if (el.isConnected) { el.removeAttribute("data-sure"); el.textContent = el.dataset.old || el.textContent; } }, 6000); return;
    }
    el.disabled = true;
    if (scope === "all") S.msgs.forEach(function (m) { if (m.from === S.uid && otherOf(m) === u) { var r = S.plain[m.id]; if (r && r.file) api("DELETE", "/api/files/" + encodeURIComponent(r.file.fid)).catch(function () {}); } });
    api("POST", "/api/chat/delete", { with: u, scope: scope }).then(function () {
      S.msgs = S.msgs.filter(function (m) { return otherOf(m) !== u; }); onMessages(); toast(scope === "all" ? "Chat deleted for everyone." : "Chat cleared."); openMain({ kind: "conv", uid: u });
    }, function (e) { el.disabled = false; toast((e && e.msg) || "Couldn't delete the chat."); });
  }
  function renderSafety() {
    var u = S.main.uid, p = S.profiles[u] || {}, changed = keyChanged(u), pin = S.pins[u] || {};
    var theirs = p.pubkey, mine = S.keys ? S.keys.pub : null;
    $("mp").innerHTML = subHead("Contact info") + '<div class="scroll"><div class="form"><div class="empty" style="padding:8px 0">Working out the code</div></div></div>';
    if (!theirs || !mine) { $("mp").innerHTML = subHead("Contact info") + '<div class="scroll"><div class="form"><p class="hint">A security code needs both people to have encryption turned on.</p><button class="btn danger" data-act="toggleblock" type="button">' + (isBlocked(u) ? "Unblock" : "Block") + '</button>' + histButtons() + '</div></div>'; return; }
    safetyCode(mine, theirs).then(function (code) {
      if (!S.main || S.main.kind !== "safety") return;
      $("mp").innerHTML = subHead("Contact info") + '<div class="scroll"><div class="form">' +
        '<div class="who" style="display:flex;align-items:center;gap:12px">' + av(p, 44) + '<div class="who"><b>' + esc(nameOf(p)) + '</b><small>' + esc(fmtId(p.username || "")) + '</small></div></div>' +
        (changed ? '<div class="note" style="border-left-color:var(--danger)"><b>This code is new</b><p>' + esc(nameOf(p)) + ' now uses a different encryption key. This happens when they log in on a new phone or reinstall. It can also happen if someone is interfering. Compare the code below with them in person or on a call before accepting.</p><button class="btn" data-act="acceptkey" type="button">Accept new code</button></div>' : '') +
        '<div class="code" aria-label="Security code">' + esc(code) + '</div>' +
        '<p class="hint">Ask ' + esc(nameOf(p)) + ' to open this same screen on their phone. If the numbers are identical, nobody has swapped your keys. Compare them in person or on a call, not by message.</p>' +
        (changed ? '' : '<div class="row-t"><div class="t">Verified<small>Only a note for you on this phone.</small></div><button class="switch" role="switch" data-act="verify" aria-checked="' + (!!pin.verified) + '" aria-label="Mark as verified"></button></div>') +
        histButtons() + '<button class="btn danger" data-act="toggleblock" type="button" style="margin-top:12px">' + (isBlocked(u) ? "Unblock " : "Block ") + esc(nameOf(p)) + '</button>' +
        '</div></div>';
    });
  }

  function renderSecurity() {
    $("mp").innerHTML = subHead("Security and storage") + '<div class="scroll"><div class="form">' +
      '<div class="note"><b>Encrypted prototype, not reviewed</b><p>Message text is locked on your phone and unlocked on the other person\'s phone. The server stores only scrambled text. No independent expert has checked this code, so do not rely on it for anything sensitive.</p></div>' +
      '<div class="note"><b>What is protected</b><p>The words of your messages. Your private key is created on your phone, kept in this browser\'s storage, and never sent to the server.</p></div>' +
      '<div class="note"><b>Files</b><p>Files are locked on your phone with a random key before upload. The key is sent inside the encrypted message, so the server stores only an unreadable file. File names are hidden too. The server can see file sizes and when they were sent. The limit is 10 MB per file.</p></div>' +
      '<div class="note"><b>What is not protected</b><p>The server still sees usernames, profile details, who messages whom, when, and message and file sizes. Past messages are not protected if a key is stolen later, because this version has no forward secrecy.</p></div>' +
      '<div class="note"><b>Limits to know</b><p><b>Your ID lives on this phone.</b> There is no login, password or recovery. Clearing this app\'s data, or changing phones, means a new ID and the loss of your chats.</p>' +
      '<p><b>Clearing this app\'s data deletes your key.</b> Messages then become unreadable and cannot be recovered. There is no backup or password reset.</p>' +
      '<p><b>Check security codes.</b> The first time you message someone, the app trusts the key the server gives it. Comparing the security code with them is how you catch a swapped key.</p></div>' +
      '<div class="note"><b>Also true</b><p>Anyone who has your ID can send you a message or call you until you block them. Block, last seen and read receipts are enforced by the server. Use HTTPS when you open the app.</p></div></div></div>';
  }

  /* ---------- small helpers ---------- */
  function toast(msg) {
    var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4200);
  }
  function copyText(text, btn) {
    function done(ok) { if (btn) { var o = btn.textContent; btn.textContent = ok ? "Copied" : "Select and copy it"; setTimeout(function () { if (btn.isConnected) btn.textContent = o; }, 2000); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else done(false);
  }

  /* ---------- notifications (web push; the alert never contains message text) ---------- */
  var PUSH_OK = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  function swReady() { return Promise.race([navigator.serviceWorker.ready, new Promise(function (_, rej) { setTimeout(function () { rej(new Error("sw")); }, 4000); })]); }
  function b64uToU8(t) { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; return fromB64(t); }
  function sameBytes(a, b) { if (!a || a.byteLength !== b.byteLength) return false; var x = new Uint8Array(a); for (var i = 0; i < b.length; i++) if (x[i] !== b[i]) return false; return true; }
  function pushSubscribe() {
    return Promise.all([swReady(), api("GET", "/api/push/key")]).then(function (r) {
      var reg = r[0], key = b64uToU8(r[1].key);
      return reg.pushManager.getSubscription().then(function (sub) {
        if (sub && sameBytes(sub.options && sub.options.applicationServerKey, key)) return sub;
        return (sub ? sub.unsubscribe() : Promise.resolve()).then(function () { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }); });
      });
    }).then(function (sub) { return api("POST", "/api/push/subscribe", sub.toJSON()); }).then(function () { ls("parley.push." + S.uid, "1"); });
  }
  function pushEnable() {
    if (!PUSH_OK) return Promise.reject({ msg: "This browser doesn't support notifications." });
    return Notification.requestPermission().then(function (perm) {
      if (perm !== "granted") throw { msg: perm === "denied" ? "Notifications are blocked. Allow them in your browser's site settings, then try again." : "Permission was not given." };
      return pushSubscribe();
    });
  }
  function pushOffFor(token) {
    if (!PUSH_OK || !token || !S.uid) return;
    var uid = S.uid; ls("parley.push." + uid, "0");
    swReady().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return;
      fetch("/api/push/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(function () {});
      return sub.unsubscribe();
    }).catch(function () {});
  }
  function syncPush() { if (PUSH_OK && ls("parley.push." + S.uid) === "1" && Notification.permission === "granted") pushSubscribe().catch(function () {}); }
  function pushState() {
    if (!PUSH_OK) return Promise.resolve({ supported: false });
    var perm = Notification.permission;
    return swReady().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) { return { supported: true, perm: perm, on: !!sub && perm === "granted" && ls("parley.push." + S.uid) === "1" }; }, function () { return { supported: true, perm: perm, on: false, noSw: true }; });
  }
  function renderNotify() {
    $("mp").innerHTML = subHead("Notifications") + '<div class="scroll"><div class="form"><p class="hint">Checking…</p></div></div>';
    pushState().then(function (st) {
      if (!S.main || S.main.kind !== "notify") return;
      var body;
      if (!st.supported) body = '<div class="note"><b>Not available here</b><p>This browser can\'t show notifications for Parley. On Android, open Parley in Chrome and use "Install app".</p></div>';
      else if (st.noSw) body = '<div class="note"><b>Not ready</b><p>Notifications need the installed or secure (https) version of Parley. Reload the page and try again.</p></div>';
      else {
        body = '<div class="row-t"><div class="t">Message and call alerts<small>' + (st.perm === "denied" ? "Blocked in your browser settings" : st.on ? "On for this phone" : "Off") + '</small></div><button class="switch" role="switch" data-act="pushon" aria-checked="' + st.on + '" aria-label="Message and call alerts"' + (st.perm === "denied" ? " disabled" : "") + '></button></div>' +
          (st.perm === "denied" ? '<div class="note" style="border-left-color:var(--danger)"><p>Notifications are blocked for this site. Open your browser\'s site settings for Parley, allow notifications, then come back here.</p></div>' : '') +
          (st.on ? '<button class="btn alt" data-act="pushtest" type="button">Send a test notification</button><div class="hint" id="ptm" role="status"></div>' : '');
      }
      $("mp").innerHTML = subHead("Notifications") + '<div class="scroll"><div class="form" style="gap:12px">' + body +
        '<div class="note"><b>What to expect</b><p>Alerts appear when Parley is closed or in the background. They only say "New message" or "Incoming call", never the message itself or who sent it, because the notification service (such as Google\'s) can see what it delivers.</p>' +
        '<p>Phones may delay alerts when the battery saver is on. Turn alerts on again after logging in on a new phone. Switching them off here only affects this phone.</p></div></div></div>';
    });
  }
  function pushToggle(btn) {
    var on = btn.getAttribute("aria-checked") === "true"; btn.disabled = true;
    var job = on ? swReady().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return; return api("POST", "/api/push/unsubscribe", { endpoint: sub.endpoint }).catch(function () {}).then(function () { return sub.unsubscribe(); });
    }).then(function () { ls("parley.push." + S.uid, "0"); }) : pushEnable();
    job.then(renderNotify, function (e) { toast((e && e.msg) || "Couldn't change notifications."); renderNotify(); });
  }
  function pushTest(btn) {
    btn.disabled = true; var m = $("ptm");
    api("POST", "/api/push/test", {}).then(function (r) {
      if (m) m.textContent = r.devices ? "Sent. Switch to another app or lock your screen to see it." : "No device is registered. Switch alerts off and on again.";
    }, function (e) { if (m) m.textContent = (e && e.msg) || "Could not send."; }).then(function () { setTimeout(function () { btn.disabled = false; }, 3000); });
  }

  /* ---------- calls (WebRTC). Audio and video go phone to phone; the setup messages are encrypted like chat messages ---------- */
  var CALL_RING_MS = 45000;
  var tone = { ctx: null, timer: null, vib: null };
  function startTone(kind) {
    stopTone();
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        tone.ctx = tone.ctx || new AC(); var ctx = tone.ctx; if (ctx.state === "suspended") ctx.resume();
        var beep = function (f, at, d) {
          var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === "in" ? 0.25 : 0.1, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.start(t); o.stop(t + d + 0.05);
        };
        var pat = function () { if (kind === "in") { beep(880, 0, 0.3); beep(660, 0.4, 0.3); beep(880, 0.8, 0.3); } else beep(440, 0, 0.8); };
        pat(); tone.timer = setInterval(pat, kind === "in" ? 2600 : 3200);
      }
    } catch (e) {}
    if (kind === "in" && navigator.vibrate) { navigator.vibrate([400, 200, 400]); tone.vib = setInterval(function () { navigator.vibrate([400, 200, 400]); }, 2600); }
  }
  function stopTone() { clearInterval(tone.timer); clearInterval(tone.vib); tone.timer = tone.vib = null; try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) {} }

  function newCall(peer, video, role) {
    var b = crypto.getRandomValues(new Uint8Array(16)), cid = ""; for (var i = 0; i < b.length; i++) cid += b[i].toString(16).padStart(2, "0");
    return { cid: cid, peer: peer, video: !!video, role: role, state: "starting", q: Promise.resolve(), iceBuf: [], pc: null, local: null, remote: null };
  }
  function callSend(c, kind, obj) {
    var text = JSON.stringify(obj || { t: kind });
    c.q = c.q.then(function () {
      return fetchProfile(c.peer).then(function (p) {
        if (!p || !p.pubkey || !S.keys) throw new Error("nokey");
        function post(pub) { return encryptMsg(text, c.peer, pub).then(function (env) { return api("POST", "/api/signal", { to: c.peer, kind: kind, cid: c.cid, enc: env }); }); }
        return post(p.pubkey).catch(function (e) {
          if (e && e.code === "key_mismatch") return fetchProfile(c.peer, true).then(function (p2) { return post(p2.pubkey); });
          throw e;
        });
      });
    }).catch(function () {});
    return c.q;
  }
  function getMedia(video) {
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: video ? { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } : false }).catch(function (e) {
      throw { msg: e && (e.name === "NotAllowedError" || e.name === "SecurityError") ? "Allow microphone" + (video ? " and camera" : "") + " access to make calls." : "Couldn't use the microphone" + (video ? " or camera" : "") + "." };
    });
  }
  function makePc(c, iceServers) {
    var pc = new RTCPeerConnection({ iceServers: iceServers, bundlePolicy: "max-bundle" }); c.pc = pc;
    c.local.getTracks().forEach(function (t) { pc.addTrack(t, c.local); });
    pc.onicecandidate = function (e) { if (e.candidate) callSend(c, "ice", { c: e.candidate.toJSON() }); };
    pc.ontrack = function (e) { c.remote = e.streams[0] || c.remote; attachRemote(c); };
    pc.onconnectionstatechange = function () {
      if (S.call !== c) return; var st = pc.connectionState;
      if (st === "connected") { clearTimeout(c.dropT); if (c.state !== "active") { c.state = "active"; c.t0 = Date.now(); stopTone(); c.tick = setInterval(updateCallUI, 1000); updateCallUI(); } }
      else if (st === "disconnected") { clearTimeout(c.dropT); c.dropT = setTimeout(function () { if (S.call === c && pc.connectionState !== "connected") endCall("Connection lost", true); }, 8000); }
      else if (st === "failed") endCall("The call couldn't connect. Your network may block direct calls.", true);
    };
    return pc;
  }
  function attachRemote(c) {
    if (S.call !== c || !c.remote) return;
    var v = $("rv"), a = $("ra");
    if (c.video) { if (v && v.srcObject !== c.remote) { v.srcObject = c.remote; v.play().catch(function () {}); } }
    else if (a && a.srcObject !== c.remote) { a.srcObject = c.remote; a.play().catch(function () {}); }
    updateCallUI();
  }
  function startCall(video) {
    var peer = S.main && S.main.uid; if (!peer || peer === S.uid) return;
    if (S.call) return toast("You're already in a call.");
    if (S.keyState !== "ok" || !S.keys) return toast("Encryption isn't set up on this device. Log out and log in again.");
    if (isBlocked(peer)) return toast("Unblock this person to call them.");
    if (!navigator.mediaDevices || !window.RTCPeerConnection) return toast("Calls aren't supported in this browser.");
    var c = newCall(peer, video, "out"); S.call = c; showCallUI();
    fetchProfile(peer, true).then(function (p) {
      if (!p || !p.pubkey) throw { msg: "This person hasn't turned on encryption yet." };
      if (pinCheck(peer, p.pubkey) !== "ok") throw { msg: "Their security code changed. Review it first." };
      return Promise.all([api("GET", "/api/ice"), getMedia(video)]);
    }).then(function (r) {
      if (S.call !== c) { r[1].getTracks().forEach(function (t) { t.stop(); }); return; }
      c.local = r[1]; var pc = makePc(c, r[0].iceServers); showLocal(c);
      return pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () {
        if (S.call !== c) return;
        c.state = "calling"; updateCallUI(); startTone("out");
        callSend(c, "offer", { sdp: pc.localDescription.sdp, video: video });
        c.ringT = setTimeout(function () { if (S.call === c && c.state === "calling") endCall("No answer", true); }, CALL_RING_MS);
      });
    }).catch(function (e) { if (S.call === c) endCall((e && e.msg) || "Couldn't start the call.", false); });
  }
  function onSignal(sig) {
    if (S.phase !== "app" || !S.keys || !sig || !sig.enc) return;
    if (sig.kind === "offer" && Date.now() - sig.ts > 60000) return;
    decryptMsg({ from: sig.from, to: sig.to, enc: sig.enc }).then(function (r) {
      if (r.err) { if (r.err === "untrusted" && sig.kind === "offer") toast("A call was blocked because that contact's security code changed."); return; }
      var d; try { d = JSON.parse(r.text); } catch (e) { return; } if (!d || typeof d !== "object") return;
      handleSignal(sig, d);
    });
  }
  function handleSignal(sig, d) {
    var c = S.call, kind = sig.kind;
    if (kind === "offer") {
      if (S.seenCalls[sig.cid]) return; S.seenCalls[sig.cid] = 1;
      if (typeof d.sdp !== "string" || d.sdp.length > 60000 || isBlocked(sig.from)) return;
      if (c) { callSend({ cid: sig.cid, peer: sig.from, q: Promise.resolve() }, "busy"); return; }
      c = newCall(sig.from, !!d.video, "in"); c.cid = sig.cid; c.offer = d.sdp; c.state = "ringing"; S.call = c;
      c.ringT = setTimeout(function () { if (S.call === c && c.state === "ringing") endCall("Missed call", false); }, CALL_RING_MS);
      fetchProfile(sig.from).then(function () { if (S.call === c) { showCallUI(); startTone("in"); } });
      return;
    }
    if (!c || c.cid !== sig.cid || c.peer !== sig.from) return;
    if (kind === "ice") addIce(c, d.c);
    else if (kind === "answer" && c.role === "out" && c.pc && typeof d.sdp === "string") {
      clearTimeout(c.ringT); stopTone(); c.state = "connecting"; updateCallUI();
      c.pc.setRemoteDescription({ type: "answer", sdp: d.sdp }).then(function () { flushIce(c); }).catch(function () { endCall("The call failed.", true); });
    }
    else if (kind === "end") endCall(c.state === "ringing" ? "Missed call" : "Call ended", false);
    else if (kind === "decline") endCall("Call declined", false);
    else if (kind === "busy") endCall("They're on another call", false);
  }
  function addIce(c, cand) {
    if (!cand || typeof cand !== "object") return;
    if (c.pc && c.pc.remoteDescription) c.pc.addIceCandidate(cand).catch(function () {}); else c.iceBuf.push(cand);
  }
  function flushIce(c) { c.iceBuf.splice(0).forEach(function (x) { addIce(c, x); }); }
  function acceptCall() {
    var c = S.call; if (!c || c.role !== "in" || c.state !== "ringing") return;
    clearTimeout(c.ringT); stopTone(); c.state = "connecting"; updateCallUI();
    Promise.all([api("GET", "/api/ice"), getMedia(c.video)]).then(function (r) {
      if (S.call !== c) { r[1].getTracks().forEach(function (t) { t.stop(); }); return; }
      c.local = r[1]; var pc = makePc(c, r[0].iceServers); showLocal(c);
      return pc.setRemoteDescription({ type: "offer", sdp: c.offer }).then(function () { flushIce(c); return pc.createAnswer(); })
        .then(function (a) { return pc.setLocalDescription(a); }).then(function () { callSend(c, "answer", { sdp: pc.localDescription.sdp }); });
    }).catch(function (e) { if (S.call === c) endCall((e && e.msg) || "Couldn't answer the call.", true); });
  }
  function endCall(reason, notify) {
    var c = S.call; if (!c) return; S.call = null;
    if (notify && c.peer && c.state !== "starting") callSend(c, c.role === "in" && c.state === "ringing" ? "decline" : "end");
    clearTimeout(c.ringT); clearTimeout(c.dropT); clearInterval(c.tick); stopTone();
    try { if (c.local) c.local.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    try { if (c.pc) c.pc.close(); } catch (e) {}
    hideCallUI(); if (reason) toast(reason);
  }

  /* call screen */
  function showCallUI() {
    var c = S.call; if (!c) return; hideCallUI();
    var p = S.profiles[c.peer] || { username: "…" }, el = document.createElement("div");
    el.id = "call"; el.className = "callui"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Call");
    el.innerHTML = '<video id="rv" class="rv" autoplay playsinline></video><audio id="ra" autoplay></audio><video id="lv" class="lv" autoplay playsinline muted></video>' +
      '<div class="ctop">' + av(p, 96) + '<h2 id="cname"></h2><p id="cstat" role="status"></p></div><div class="cbar" id="cbar"></div>';
    document.body.appendChild(el); el.querySelector("#cname").textContent = nameOf(p); updateCallUI();
  }
  function hideCallUI() { var el = $("call"); if (el) el.remove(); }
  function showLocal(c) { var lv = $("lv"); if (lv && c.video && c.local) { lv.srcObject = c.local; lv.play().catch(function () {}); } }
  function fmtDur(ms) { var s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m + ":" + String(s % 60).padStart(2, "0"); }
  function cbtn(cls, act, icon, label, on) { return '<div class="cl"><button type="button" class="cbtn ' + cls + (on ? " on" : "") + '" data-call="' + act + '" aria-label="' + label + '"' + (on !== undefined ? ' aria-pressed="' + !!on + '"' : "") + '>' + icon + '</button><span>' + label + '</span></div>'; }
  function updateCallUI() {
    var c = S.call, el = $("call"); if (!c || !el) return;
    var kind = c.video ? "video" : "voice", st = $("cstat"), bar = $("cbar");
    var text = { starting: "Starting…", calling: "Calling…", ringing: "Incoming " + kind + " call", connecting: "Connecting…", active: c.t0 ? fmtDur(Date.now() - c.t0) : "Connected" }[c.state] || "";
    if (st) st.textContent = text;
    el.classList.toggle("vid", !!(c.video && c.remote && c.state === "active"));
    el.classList.toggle("hasvid", !!(c.video && c.local));
    var key = c.state === "ringing" ? "ring" : "live:" + c.video + ":" + !!c.muted + ":" + !!c.camOff;
    if (bar && bar.getAttribute("data-k") !== key) {
      bar.setAttribute("data-k", key);
      bar.innerHTML = c.state === "ringing"
        ? cbtn("no", "decline", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(135deg)"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0122 16.92z"/></svg>', "Decline") + cbtn("yes", "accept", ICON.phone, "Accept")
        : cbtn("", "mute", ICON.mic, c.muted ? "Unmute" : "Mute", !!c.muted) + (c.video ? cbtn("", "cam", ICON.video, c.camOff ? "Camera on" : "Camera off", !!c.camOff) : "") +
          cbtn("end", "end", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(135deg)"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0122 16.92z"/></svg>', "End call");
    }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-call]"); if (!b) return;
    var c = S.call, a = b.getAttribute("data-call"); if (!c) return;
    if (a === "accept") acceptCall();
    else if (a === "decline") endCall("", true);
    else if (a === "end") endCall(c.state === "calling" ? "" : "Call ended", true);
    else if (a === "mute" && c.local) { c.muted = !c.muted; c.local.getAudioTracks().forEach(function (t) { t.enabled = !c.muted; }); updateCallUI(); }
    else if (a === "cam" && c.local) { c.camOff = !c.camOff; c.local.getVideoTracks().forEach(function (t) { t.enabled = !c.camOff; }); updateCallUI(); }
  });

  /* ---------- events ---------- */
  function openMain(m) {
    if (!(m.kind === "conv" && S.main && S.main.kind === "conv" && S.main.uid === m.uid) && m.kind !== "safety") { S.pending = null; S.attachErr = ""; }
    S.main = m; S.armed = null; setView("main"); renderMain(); renderList();
    if (m.kind === "conv") { markSeen(m.uid); sendReceipts(); renderList(); }
  }
  function savePrefs() {
    return api("PATCH", "/api/me", { blocked: S.prefs.blocked }).then(function (r) { S.me.blocked = r.me.blocked; }).catch(function () {});
  }

  root.addEventListener("change", function (e) {
    if (!e.target || e.target.id !== "fi") return;
    var f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    if (f.size === 0) { S.pending = null; S.attachErr = "That file is empty."; }
    else if (f.size > MAX_FILE) { S.pending = null; S.attachErr = "That file is over 10 MB. Choose a smaller one."; }
    else { S.pending = f; S.attachErr = ""; }
    renderAttachChip();
  });
  root.addEventListener("input", function (e) {
    if (e.target.id === "mi" && e.target.value && S.main && S.main.kind === "conv" && S.main.uid !== S.uid && !isBlocked(S.main.uid) && Date.now() - S.lastTypeSent > 2500) {
      S.lastTypeSent = Date.now(); api("POST", "/api/typing", { to: S.main.uid }).catch(function () {});
    }
    if (e.target.id === "flt") { S.filter = e.target.value; renderList(); }
  });
  root.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]"); if (!el) return;
    var a = el.getAttribute("data-act");
    if (a === "retry") { boot(); return; }
    if (a === "copycode") { copyText(el.getAttribute("data-code") || "", el); return; }
    if (a === "shareid") { navigator.share({ title: "Parley", text: "Message me on Parley. My ID: " + fmtId(S.me.username), url: myLink() }).catch(function () {}); return; }
    if (a === "scan") { scanQR(); return; }
    if (a === "pushlater") { ls("parley.pushask", "1"); renderList(); return; }
    if (a === "clearme") { clearChat("me", el); return; }
    if (a === "clearall") { clearChat("all", el); return; }
    if (a === "wipe") { if (!S.armedWipe) { S.armedWipe = true; renderList(); setTimeout(function () { S.armedWipe = false; renderList(); }, 6000); } else { S.armedWipe = false; deleteMyId(); } return; }
    if (a === "delcancel") { S.armed = null; renderThread(false); return; }
    if (a === "delme") { var di = el.getAttribute("data-id"); S.armed = null; api("DELETE", "/api/messages/" + encodeURIComponent(di) + "?scope=me").catch(function () {}); S.msgs = S.msgs.filter(function (m) { return m.id !== di; }); onMessages(); return; }
    if (a === "delall") { var dj = el.getAttribute("data-id"); S.armed = null; var dq = S.plain[dj]; if (dq && dq.file) { api("DELETE", "/api/files/" + encodeURIComponent(dq.file.fid)).catch(function () {}); } api("DELETE", "/api/messages/" + encodeURIComponent(dj)).catch(function () {}); S.msgs = S.msgs.filter(function (m) { return m.id !== dj; }); onMessages(); return; }
    if (a === "call") { startCall(el.getAttribute("data-v") === "1"); return; }
    if (a === "pushon") { pushToggle(el); return; }
    if (a === "pushtest") { pushTest(el); return; }
    if (a === "attach") { var fi = $("fi"); if (fi) fi.click(); return; }
    if (a === "clearattach") { S.pending = null; S.attachErr = ""; renderAttachChip(); return; }
    if (a === "dl") { downloadFile(el.getAttribute("data-id"), el); return; }
    if (a === "dismissnotice") { S.notice = ""; renderList(); return; }
    if (a === "safety") { var su = S.main && S.main.uid; if (su) { fetchProfile(su, true).then(function () { openMain({ kind: "safety", uid: su }); }); } return; }
    if (a === "acceptkey") { var au = S.main.uid; acceptKey(au); decryptPending(); renderSafety(); renderList(); return; }
    if (a === "verify") { var vu = S.main.uid; if (S.pins[vu]) { S.pins[vu].verified = !S.pins[vu].verified; savePins(); el.setAttribute("aria-checked", String(!!S.pins[vu].verified)); } return; }
    if (a === "tab") { S.tab = el.getAttribute("data-t"); renderList(); }
    else if (a === "new") openMain({ kind: "new" });
    else if (a === "open") { S.tab = "chats"; openMain({ kind: "conv", uid: el.getAttribute("data-u") }); }
    else if (a === "sub") openMain({ kind: el.getAttribute("data-k") });
    else if (a === "back") { if (S.main && S.main.kind === "safety") { openMain({ kind: "conv", uid: S.main.uid }); } else { S.main = null; setView("list"); renderMain(); renderList(); } }
    else if (a === "del") { S.armed = el.getAttribute("data-id"); renderThread(false); }
    else if (a === "toggleblock") {
      var u = S.main.uid, i = S.prefs.blocked.indexOf(u);
      if (i >= 0) S.prefs.blocked.splice(i, 1); else S.prefs.blocked.push(u);
      savePrefs(); renderConvHead(); renderComposer(); renderList();
      if (isBlocked(u)) { S.main = null; setView("list"); renderMain(); }
      else if (S.main && S.main.kind === "safety") renderSafety();
    }
    else if (a === "unblock") {
      var uu = el.getAttribute("data-u"), j = S.prefs.blocked.indexOf(uu); if (j >= 0) S.prefs.blocked.splice(j, 1);
      savePrefs(); renderBlocked(); renderList();
    }
    else if (a === "tog") {
      var k = el.getAttribute("data-k"), v = !(S.me[k] !== false);
      S.me[k] = v; el.setAttribute("aria-checked", String(v));
      var patch = {}; patch[k] = v;
      api("PATCH", "/api/me", patch).catch(function () { S.me[k] = !v; el.setAttribute("aria-checked", String(!v)); });
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (S.phase !== "app") return;
    clearTimeout(S.hideTimer);
    if (document.visibilityState === "visible") { if (!S.live) startLive(); loadMessages(); }
    else S.hideTimer = setTimeout(function () { if (document.hidden && !S.call) stopLive(); }, 8000);
  });

  /* ---------- boot ---------- */
  function boot() {
    renderSetup();
    setTimeout(function () { if (S.phase !== "app") { var p = document.querySelector(".auth-card p"); if (p && /One moment/.test(p.textContent)) p.textContent = "Waking up the server. Free hosting can take up to a minute after a quiet spell. Hang on…"; } }, 3500);
    var t = ls("parley.token");
    if (t) {
      S.token = t;
      api("GET", "/api/me").then(function (r) { S.me = r.me; S.uid = r.me.uid; enterApp(false); }, function (e) {
        S.token = null; ls("parley.token", "");
        if (e && e.status === 0) return renderUnavailable(e.msg);
        loginOrRecreate().catch(setupFail);
      });
      return;
    }
    loginOrRecreate().catch(setupFail);
  }
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
  boot();
})();
