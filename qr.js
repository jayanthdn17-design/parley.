/* Tiny QR code maker (byte mode, error correction L, sizes 1 to 4, so up to 78 characters). Draws on a canvas. */
(function () {
  var DATA = [0, 19, 34, 55, 80], ECC = [0, 7, 10, 15, 20];
  var EXP = [], LOG = [], x = 1, i;
  for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  function mul(a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; }
  function rs(data, n) {
    var g = [1], j, k;
    for (j = 0; j < n; j++) { var ng = new Array(g.length + 1).fill(0); for (k = 0; k < g.length; k++) { ng[k] ^= g[k]; ng[k + 1] ^= mul(g[k], EXP[j]); } g = ng; }
    var r = new Array(n).fill(0);
    data.forEach(function (d) { var f = d ^ r.shift(); r.push(0); for (var k2 = 0; k2 < n; k2++) r[k2] ^= mul(g[k2 + 1], f); });
    return r;
  }
  function make(text) {
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(text)), v;
    for (v = 1; v <= 4; v++) if (bytes.length <= DATA[v] - 2) break;
    if (v > 4) throw new Error("too long");
    var bits = []; function put(val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1); }
    put(4, 4); put(bytes.length, 8); bytes.forEach(function (b) { put(b, 8); });
    var cap = DATA[v] * 8; for (var t = 0; t < 4 && bits.length < cap; t++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var cw = []; for (i = 0; i < bits.length; i += 8) { var b = 0; for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; cw.push(b); }
    for (var pad = 0xec; cw.length < DATA[v]; pad ^= 0xec ^ 0x11) cw.push(pad);
    cw = cw.concat(rs(cw, ECC[v]));
    var size = 17 + 4 * v, best = null, bestScore = 1e9;
    for (var mask = 0; mask < 8; mask++) {
      var m = build(v, size, cw, mask), sc = penalty(m, size);
      if (sc < bestScore) { bestScore = sc; best = m; }
    }
    return { size: size, m: best };
  }
  function build(v, size, cw, mask) {
    var m = [], fn = [], r, c;
    for (r = 0; r < size; r++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function set(x, y, val) { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = val; fn[y][x] = true; } }
    function finder(cx, cy) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); } }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    for (c = 8; c < size - 8; c++) { set(c, 6, c % 2 === 0); set(6, c, c % 2 === 0); }
    if (v >= 2) { var a = size - 7; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(a + dx, a + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
    // format info
    var data = (1 << 3) | mask, rem = data; for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var f = ((data << 10) | rem) ^ 0x5412;
    function fb(k) { return ((f >>> k) & 1) === 1; }
    for (i = 0; i <= 5; i++) set(8, i, fb(i)); set(8, 7, fb(6)); set(8, 8, fb(7)); set(7, 8, fb(8));
    for (i = 9; i < 15; i++) set(14 - i, 8, fb(i));
    for (i = 0; i < 8; i++) set(size - 1 - i, 8, fb(i));
    for (i = 8; i < 15; i++) set(8, size - 15 + i, fb(i));
    set(8, size - 8, true);
    // data
    var bitI = 0, up = true;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (var j = 0; j < 2; j++) {
        var x = right - j, y = up ? size - 1 - vert : vert;
        if (fn[y][x]) continue;
        var bit = bitI < cw.length * 8 ? ((cw[bitI >> 3] >>> (7 - (bitI & 7))) & 1) === 1 : false; bitI++;
        var inv = [(x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0, (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x * y) % 2 + (x * y) % 3 === 0, ((x * y) % 2 + (x * y) % 3) % 2 === 0, ((x + y) % 2 + (x * y) % 3) % 2 === 0][mask];
        m[y][x] = bit !== inv;
      }
      up = !up;
    }
    return m;
  }
  function penalty(m, n) {
    var p = 0, r, c, k;
    function runs(get) {
      for (var a = 0; a < n; a++) {
        var run = 1;
        for (var b = 1; b < n; b++) { if (get(a, b) === get(a, b - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; }
        for (var b2 = 0; b2 + 10 < n; b2++) {
          var s = ""; for (k = 0; k < 11; k++) s += get(a, b2 + k) ? 1 : 0;
          if (s === "10111010000" || s === "00001011101") p += 40;
        }
      }
    }
    runs(function (a, b) { return m[a][b]; }); runs(function (a, b) { return m[b][a]; });
    var dark = 0;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) { if (m[r][c]) dark++; if (r < n - 1 && c < n - 1 && m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) p += 3; }
    p += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    return p;
  }
  window.ParleyQR = {
    draw: function (canvas, text, px) {
      var q = make(text), quiet = 4, total = q.size + quiet * 2, scale = Math.max(1, Math.floor(px / total));
      canvas.width = canvas.height = total * scale;
      var g = canvas.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = "#000";
      for (var r = 0; r < q.size; r++) for (var c = 0; c < q.size; c++) if (q.m[r][c]) g.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
    },
    matrix: make
  };
})();
