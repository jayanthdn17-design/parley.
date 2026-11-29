/* Caches the app shell so Parley opens quickly. Messages and accounts are never cached here. */
var CACHE = "parley-v6";
var SHELL = ["./", "index.html", "styles.css", "qr.js", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin || url.pathname.indexOf("/api/") === 0) return;
  /* Show the saved copy at once, and refresh it in the background for next time. */
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; });
      if (hit) { net.catch(function () {}); return hit; }
      return net;
    });
  }));
});

/* Push alerts. The text is always generic; the server never sends message content. */
self.addEventListener("push", function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  var call = d.t === "call", test = d.t === "test";
  var title = call ? "Incoming call" : test ? "Parley test" : "New message";
  var body = call ? "Open Parley to answer" : test ? "Notifications are working" : "Open Parley to read it";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    var visible = cs.some(function (c) { return c.visibilityState === "visible"; });
    if (visible && !test) return;
    return self.registration.showNotification(title, { body: body, tag: call ? "parleycall" : test ? "parleytest" : "parleymsg", renotify: true, icon: "icon-192.png", badge: "icon-192.png", requireInteraction: call, vibrate: call ? [300, 150, 300, 150, 300] : [150], data: { t: d.t || "msg" } });
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ("focus" in cs[i]) return cs[i].focus(); }
    return self.clients.openWindow("./");
  }));
});
