/* Olive & Oat Market - 3D models for the "How it works" journey on the home page.
   Needs three.js r128 (js/vendor/three.min.js). Everything is built from primitives
   in code, so there are no model files to download. Units are roughly metres.
   Every builder returns a THREE.Group (or a geometry, under J.geo).
   js/journey.js loads this file and lays the models out in the valley. */
(function () {
  'use strict';
  var OO = (window.OO = window.OO || {});
  var T = window.THREE;
  if (!T) return;

  var J = (OO.journeyModels = {});
  J.glowMats = [];   // windows, lamps and lights: journey.js switches them on at night
  J.repaint = [];    // canvas textures, repainted once the web fonts have loaded

  var BRAND = { emerald: 0x0F4C3A, soft: 0xE8F1EC, gold: 0xC8892B, kraft: 0xD9B48A, kraftDark: 0xC79B6C, ink: 0x111827 };
  var HEAD_FONT = '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  J.BRAND = BRAND;

  /* ---------- helpers ---------- */
  var cache = {};
  /** Shared MeshStandardMaterial. Materials with texture maps are never shared. */
  function mat(color, opts) {
    opts = opts || {};
    if (opts.map || opts.bumpMap) return new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.7, metalness: 0 }, opts));
    var key = color + ':' + JSON.stringify(opts);
    if (!cache[key]) cache[key] = new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.7, metalness: 0 }, opts));
    return cache[key];
  }
  /** A material that glows at night (journey.js sets its emissive colour from userData.night). */
  function glow(dayColor, nightColor, opts) {
    var m = new T.MeshStandardMaterial(Object.assign({ color: dayColor, roughness: 0.35, emissive: 0x000000 }, opts || {}));
    m.userData.night = nightColor;
    J.glowMats.push(m);
    return m;
  }
  function add(parent, geo, material, x, y, z) {
    var m = new T.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function v2(list) { return list.map(function (p) { return new T.Vector2(p[0], p[1]); }); }
  function lathe(points, segs, phiStart, phiLength) {
    return new T.LatheGeometry(v2(points), segs || 24, phiStart || 0, phiLength || Math.PI * 2);
  }
  /** Radius of a lathe profile at height y (profile listed bottom to top). */
  function radiusAt(prof, y) {
    for (var i = 1; i < prof.length; i++) {
      if (y <= prof[i][1]) {
        var a = prof[i - 1], b = prof[i], t = (y - a[1]) / ((b[1] - a[1]) || 1);
        return a[0] + (b[0] - a[0]) * t;
      }
    }
    return 0;
  }
  /** Paints vertex colours along y. stops = [[y, 0xRRGGBB], ...] sorted by y. */
  function tintY(geo, stops) {
    var pos = geo.attributes.position, cols = [], c = new T.Color(), a = new T.Color(), b = new T.Color();
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i), k = 0;
      while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
      var t = Math.min(1, Math.max(0, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0])));
      c.copy(a.setHex(stops[k][1])).lerp(b.setHex(stops[k + 1][1]), t);
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    return geo;
  }
  function vcol(opts) { return mat(0xffffff, Object.assign({ vertexColors: true }, opts || {})); }
  function leafGeo(s, w) {
    var sh = new T.Shape(); w = w || 0.45;
    sh.moveTo(0, 0); sh.quadraticCurveTo(s * w, s * 0.35, 0, s); sh.quadraticCurveTo(-s * w, s * 0.35, 0, 0);
    return new T.ShapeGeometry(sh, 6);
  }
  /** Triangular prism along z (a gable roof), apex up. */
  function prism(width, height, len) {
    var sh = new T.Shape(); sh.moveTo(-width / 2, 0); sh.lineTo(width / 2, 0); sh.lineTo(0, height); sh.lineTo(-width / 2, 0);
    var g = new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
    g.translate(0, 0, -len / 2);
    return g;
  }
  J.prism = prism;

  /* ---------- textures ---------- */
  var peel = null;
  /** Dimpled grey noise used as a bump map for citrus peel and avocado skin. */
  function peelTex() {
    if (peel) return peel;
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 1500; i++) {
      var v = (70 + Math.random() * 110) | 0;
      x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, 0.6 + Math.random() * 1.4, 0, 7); x.fill();
    }
    peel = new T.CanvasTexture(c); peel.wrapS = peel.wrapT = T.RepeatWrapping; peel.repeat.set(3, 2);
    return peel;
  }
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var t = new T.CanvasTexture(c); t.anisotropy = 4;
    function paint() { var x = c.getContext('2d'); x.clearRect(0, 0, w, h); draw(x, w, h); t.needsUpdate = true; }
    paint(); J.repaint.push(paint);
    return t;
  }
  J.canvasTex = canvasTex;
  function roundRect(x, l, t, w, h, r) {
    x.beginPath(); x.moveTo(l + r, t);
    x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r);
    x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath();
  }
  /** The site's logo mark (same paths as #i-logo in icons.js), centred on cx, cy. */
  function drawLogo(x, cx, cy, size) {
    x.save(); x.translate(cx - size / 2, cy - size / 2); x.scale(size / 64, size / 64);
    x.fillStyle = '#0F4C3A'; roundRect(x, 0, 0, 64, 64, 18); x.fill();
    x.fillStyle = '#E8F1EC'; x.fill(new Path2D('M18 44c0-15 9-25 28-25 0 17-11 27-26 27'));
    x.strokeStyle = '#0F4C3A'; x.lineWidth = 3.4; x.lineCap = 'round'; x.stroke(new Path2D('M18 46c5-8 11-13 19-17'));
    x.restore();
  }
  J.drawLogo = drawLogo;
  function font(px, weight) { return (weight || 700) + ' ' + px + 'px ' + HEAD_FONT; }
  J.font = font;

  /* =========================================================
     PRODUCE (about 1 unit across; the floating ones are scaled up)
     ========================================================= */
  var G = (J.geo = {});
  var APPLE = [[0, -0.42], [0.18, -0.46], [0.36, -0.38], [0.48, -0.18], [0.52, 0.04], [0.5, 0.22], [0.4, 0.38], [0.22, 0.44], [0.08, 0.36], [0, 0.3]];
  G.appleBody = function () { return tintY(lathe(APPLE, 28), [[-0.46, 0xA8201A], [0.1, 0xD63E27], [0.44, 0xE9A23B]]); };
  G.orange = function () { var g = new T.SphereGeometry(0.5, 28, 20); g.scale(1, 0.94, 1); return g; };
  G.lemon = function () { var g = lathe([[0, -0.55], [0.06, -0.5], [0.2, -0.4], [0.34, -0.2], [0.38, 0], [0.34, 0.2], [0.2, 0.4], [0.06, 0.5], [0, 0.55]], 24); g.rotateZ(Math.PI / 2); return g; };
  G.tomato = function () {
    var g = new T.SphereGeometry(0.45, 28, 18), p = g.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
      var k = 1 + 0.06 * Math.cos(a * 5) * (1 - Math.abs(y) / 0.45);
      p.setXYZ(i, x * k, y * 0.8, z * k);
    }
    g.computeVertexNormals();
    return g;
  };
  G.lime = function () { var g = new T.SphereGeometry(0.4, 20, 14); g.scale(1.1, 0.95, 0.95); return g; };

  J.apple = function () {
    var g = new T.Group();
    add(g, G.appleBody(), vcol({ roughness: 0.35 }));
    var stem = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, 0.3, 0), new T.Vector3(0.02, 0.48, 0), new T.Vector3(0.1, 0.6, 0)), 8, 0.025, 6);
    add(g, stem, mat(0x6B4A2E));
    var leaf = add(g, leafGeo(0.34), mat(0x4E8F3A, { side: T.DoubleSide }), 0.08, 0.52, 0);
    leaf.rotation.set(0.4, 0.3, -1.0);
    return g;
  };

  J.orange = function () {
    var g = new T.Group();
    add(g, G.orange(), mat(0xF08A24, { roughness: 0.8, bumpMap: peelTex(), bumpScale: 0.02 }));
    var navel = add(g, new T.CircleGeometry(0.05, 10), mat(0x8A7A2A), 0, 0.472, 0); navel.rotation.x = -Math.PI / 2;
    for (var k = 0; k < 5; k++) { var l = add(g, leafGeo(0.09, 0.6), mat(0x5C7A3A, { side: T.DoubleSide }), 0, 0.475, 0); l.rotation.set(-1.45, k * 1.2566, 0, 'YXZ'); }
    return g;
  };

  J.lemon = function () {
    var g = new T.Group();
    add(g, G.lemon(), mat(0xF5CF3A, { roughness: 0.55, bumpMap: peelTex(), bumpScale: 0.015 }));
    add(g, new T.SphereGeometry(0.035, 8, 6), mat(0x8A9A2E), 0.56, 0, 0);
    return g;
  };

  J.strawberry = function () {
    var g = new T.Group();
    var prof = [[0, -0.5], [0.12, -0.42], [0.26, -0.22], [0.36, 0], [0.38, 0.16], [0.3, 0.3], [0.12, 0.36], [0, 0.36]];
    add(g, tintY(lathe(prof, 24), [[-0.5, 0xB3161F], [0.15, 0xE0312F], [0.36, 0xF06A4F]]), vcol({ roughness: 0.3 }));
    // seeds sit on the surface in a golden-angle spiral
    var seeds = new T.InstancedMesh(new T.SphereGeometry(0.02, 5, 4), mat(0xF4D35E), 46), d = new T.Object3D();
    for (var i = 0; i < 46; i++) {
      var y = -0.42 + (i / 46) * 0.7, phi = i * 2.4, r = radiusAt(prof, y) + 0.004;
      d.position.set(Math.sin(phi) * r, y, Math.cos(phi) * r); d.scale.set(1, 1.5, 1); d.updateMatrix(); seeds.setMatrixAt(i, d.matrix);
    }
    g.add(seeds);
    for (var k = 0; k < 6; k++) { var lf = add(g, leafGeo(0.24, 0.5), mat(0x3F8A3C, { side: T.DoubleSide }), 0, 0.34, 0); lf.rotation.set(-1.8, k * 1.047, 0, 'YXZ'); }
    add(g, new T.CylinderGeometry(0.02, 0.03, 0.2, 6), mat(0x3F8A3C), 0, 0.45, 0);
    return g;
  };

  /** One banana: a six-sided tube bent along an arc, tapered, with a brown tip and green stalk. */
  function bananaGeo() {
    var H = 1.3, R = 0.95, geo = new T.CylinderGeometry(0.12, 0.12, H, 6, 22), p = geo.attributes.position, cols = [];
    var yellow = new T.Color(0xF2D04B), tip = new T.Color(0x4A3A22), stalk = new T.Color(0x8FA33A), c = new T.Color();
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y / H + 0.5;
      var taper = t < 0.12 ? 0.25 + (t / 0.12) * 0.75 : t > 0.8 ? 1 - ((t - 0.8) / 0.2) * 0.6 : 1;
      x *= taper; z *= taper;
      var th = y / R;
      p.setXYZ(i, (x + R) * Math.cos(th) - R, (x + R) * Math.sin(th), z);
      c.copy(yellow);
      if (t < 0.06) c.lerp(tip, 1 - t / 0.06);
      if (t > 0.82) c.lerp(stalk, (t - 0.82) / 0.18);
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }
  J.bananas = function () {
    var g = new T.Group(), geo = bananaGeo(), m = vcol({ roughness: 0.5, flatShading: true });
    [-0.42, 0, 0.42].forEach(function (a, i) {
      var pivot = new T.Group(); pivot.rotation.set(0.12 * (i - 1), a, 0); g.add(pivot);
      add(pivot, geo, m, 0.24, -0.6, 0);
    });
    add(g, new T.CylinderGeometry(0.06, 0.08, 0.22, 6), mat(0x6B7A2E), 0, 0.06, 0);
    return g;
  };

  J.carrot = function () {
    var g = new T.Group(), prof = [[0, -0.92]];
    for (var i = 1; i <= 14; i++) { var t = i / 14; prof.push([(0.015 + 0.2 * Math.pow(t, 0.75)) * (i % 2 ? 0.95 : 1), -0.92 + t * 1.45]); }
    prof.push([0.13, 0.56], [0, 0.57]);
    add(g, tintY(lathe(prof, 18), [[-0.92, 0xD45E10], [0.5, 0xF08A2C]]), vcol({ roughness: 0.6 }));
    var green = mat(0x4E9A3A, { flatShading: true });
    for (var k = 0; k < 6; k++) {
      var a = k * 1.047, stalk = new T.Group(); stalk.position.y = 0.55; stalk.rotation.set(Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45); g.add(stalk);
      add(stalk, new T.CylinderGeometry(0.015, 0.025, 0.6, 5), green, 0, 0.3, 0);
      for (var j = 0; j < 3; j++) add(stalk, new T.IcosahedronGeometry(0.08, 0), green, 0, 0.4 + j * 0.13, 0).scale.set(1, 0.6, 1.4);
    }
    return g;
  };

  J.avocado = function () {
    var g = new T.Group();
    var prof = [[0, -0.55], [0.22, -0.5], [0.36, -0.34], [0.4, -0.12], [0.36, 0.08], [0.26, 0.28], [0.16, 0.46], [0.06, 0.56], [0, 0.58]];
    // skin: half a lathe (phi 0..PI), so the cut face is the plane x = 0
    add(g, lathe(prof, 20, 0, Math.PI), mat(0x2F4A1C, { roughness: 0.9, bumpMap: peelTex(), bumpScale: 0.03, side: T.DoubleSide }));
    function face(scale, color, inset) {
      var sh = new T.Shape(), i;
      sh.moveTo(prof[0][0] * scale, prof[0][1] * scale);
      for (i = 1; i < prof.length; i++) sh.lineTo(prof[i][0] * scale, prof[i][1] * scale);
      for (i = prof.length - 1; i >= 0; i--) sh.lineTo(-prof[i][0] * scale, prof[i][1] * scale);
      var geo = new T.ShapeGeometry(sh, 4); geo.rotateY(-Math.PI / 2);
      return add(g, geo, mat(color, { roughness: 0.6, side: T.DoubleSide }), -inset, -0.02 * (1 - scale), 0);
    }
    face(0.98, 0x8DB743, 0.002);
    face(0.8, 0xC9DE7A, 0.004);
    face(0.6, 0xE6EDA4, 0.006);
    add(g, new T.SphereGeometry(0.17, 18, 14), mat(0x7A4A2A, { roughness: 0.35 }), -0.03, -0.12, 0).scale.set(0.7, 1.05, 1);
    return g;
  };

  J.croissant = function () {
    var g = new T.Group(), light = mat(0xDDA25A, { roughness: 0.5 }), dark = mat(0xB8722F, { roughness: 0.5 }), n = 7;
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1), a = -1.15 + t * 2.3, s = 0.15 + 0.2 * Math.sin(t * Math.PI);
      var seg = add(g, new T.SphereGeometry(1, 16, 12), i % 2 ? dark : light, Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55 - 0.55);
      seg.scale.set(s * 1.1, s * 0.85, s * 1.3); seg.rotation.y = a;
    }
    return g;
  };

  J.cheese = function () {
    var g = new T.Group(), sh = new T.Shape();
    sh.moveTo(-0.55, 0); sh.lineTo(0.55, -0.38); sh.lineTo(0.55, 0.38); sh.lineTo(-0.55, 0);
    [[0.25, 0.08, 0.09], [0.05, -0.08, 0.06], [0.36, -0.18, 0.05]].forEach(function (h) {
      var hole = new T.Path(); hole.absarc(h[0], h[1], h[2], 0, Math.PI * 2, true); sh.holes.push(hole);
    });
    var geo = new T.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 10 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, -0.25, 0);
    add(g, geo, mat(0xF3C14B, { roughness: 0.5 }));
    // wax rind along the outer edge
    add(g, new T.BoxGeometry(0.04, 0.5, 0.78), mat(0xE0A02A, { roughness: 0.4 }), 0.58, 0, 0);
    return g;
  };

  J.sourdough = function () {
    var g = new T.Group();
    var prof = [[0, -0.3], [0.5, -0.3], [0.6, -0.22], [0.62, -0.05], [0.56, 0.12], [0.42, 0.26], [0.22, 0.34], [0, 0.36]];
    add(g, tintY(lathe(prof, 32), [[-0.3, 0x7A4520], [-0.1, 0xB8732F], [0.2, 0xD9A35C], [0.36, 0xE8C186]]), vcol({ roughness: 0.95 }));
    // two flour-dusted score marks that follow the dome
    [0, Math.PI / 2].forEach(function (rot) {
      var pts = [];
      for (var i = 0; i <= 8; i++) { var x = -0.45 + i * 0.1125; pts.push(new T.Vector3(x, 0.365 - 0.55 * x * x, 0)); }
      var s = add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.03, 5), mat(0xF3DDB4, { roughness: 1 }));
      s.rotation.y = rot + 0.4;
    });
    return g;
  };

  function milkLabel() {
    return canvasTex(1024, 192, function (x, w, h) {
      x.fillStyle = '#0F4C3A'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#C8892B'; x.fillRect(0, h - 14, w, 6);
      [0, w / 2].forEach(function (ox) {
        drawLogo(x, ox + 90, 92, 104);
        x.fillStyle = '#FFFFFF'; x.font = font(64, 800); x.textBaseline = 'middle'; x.fillText('Whole Milk', ox + 160, 78);
        x.fillStyle = '#CDEBDD'; x.font = font(30, 600); x.fillText('Olive & Oat · 1 L', ox + 162, 132);
      });
    });
  }
  J.milk = function () {
    var g = new T.Group();
    add(g, lathe([[0, -0.6], [0.3, -0.6], [0.32, -0.56], [0.32, 0.1], [0.26, 0.26], [0.16, 0.4], [0.15, 0.52], [0.17, 0.56], [0.15, 0.6], [0, 0.6]], 28), mat(0xFBFBF7, { roughness: 0.2 }));
    add(g, new T.CylinderGeometry(0.17, 0.17, 0.12, 20), mat(BRAND.emerald, { roughness: 0.4 }), 0, 0.64, 0);
    add(g, new T.CylinderGeometry(0.326, 0.326, 0.44, 32, 1, true), new T.MeshStandardMaterial({ map: milkLabel(), roughness: 0.6 }), 0, -0.22, 0);
    return g;
  };

  J.grapes = function () {
    var g = new T.Group(), a = mat(0x6B2E5E, { roughness: 0.25 }), b = mat(0x84406F, { roughness: 0.25 }), ball = new T.SphereGeometry(0.13, 14, 10);
    [5, 5, 4, 3, 2, 1].forEach(function (n, r) {
      for (var i = 0; i < n; i++) {
        var ang = (i / n) * Math.PI * 2 + r * 0.7, rad = n > 1 ? 0.055 * n : 0;
        add(g, ball, (i + r) % 2 ? a : b, Math.cos(ang) * rad, 0.36 - r * 0.17, Math.sin(ang) * rad);
      }
    });
    add(g, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, 0.4, 0), new T.Vector3(0, 0.6, 0), new T.Vector3(0.1, 0.72, 0.05)), 8, 0.025, 5), mat(0x6B5A2E));
    var leaf = add(g, leafGeo(0.4, 0.7), mat(0x4E8F3A, { side: T.DoubleSide }), 0.05, 0.55, 0); leaf.rotation.set(0.5, 0, -1.1);
    return g;
  };

  J.tomato = function () {
    var g = new T.Group();
    add(g, G.tomato(), mat(0xD9301F, { roughness: 0.25 }));
    for (var k = 0; k < 5; k++) { var l = add(g, leafGeo(0.16, 0.35), mat(0x3F7F2E, { side: T.DoubleSide }), 0, 0.355, 0); l.rotation.set(-1.75, k * 1.2566, 0, 'YXZ'); }
    add(g, new T.CylinderGeometry(0.02, 0.025, 0.12, 6), mat(0x3F7F2E), 0, 0.41, 0);
    return g;
  };

  /* Paper grocery bag with the logo and food poking out of the top. */
  function bagLabel() {
    return canvasTex(256, 256, function (x) {
      drawLogo(x, 128, 100, 120);
      x.fillStyle = '#6B4A2B'; x.font = font(34, 800); x.textAlign = 'center'; x.fillText('Olive & Oat', 128, 210);
    });
  }
  J.bag = function () {
    var g = new T.Group(), kraft = mat(BRAND.kraft, { roughness: 0.95 }), dark = mat(BRAND.kraftDark, { roughness: 0.95 });
    add(g, new T.BoxGeometry(0.8, 1, 0.5), kraft, 0, 0.5, 0);
    add(g, new T.BoxGeometry(0.82, 0.1, 0.52), dark, 0, 0.96, 0);
    var label = add(g, new T.PlaneGeometry(0.62, 0.62), new T.MeshStandardMaterial({ map: bagLabel(), transparent: true, roughness: 0.9 }), 0, 0.48, 0.252);
    label.castShadow = false;
    [0.2, -0.2].forEach(function (z) { var h = add(g, new T.TorusGeometry(0.16, 0.022, 6, 16, Math.PI), dark, 0, 1.0, z * 0.6); h.rotation.y = 0; });
    var bread = new T.Group(); bread.position.set(0.18, 1.15, -0.05); bread.rotation.z = -0.35; g.add(bread);
    var crust = mat(0xD9A35C, { roughness: 0.8 });
    add(bread, new T.CylinderGeometry(0.08, 0.08, 0.6, 10), crust); add(bread, new T.SphereGeometry(0.08, 10, 8), crust, 0, 0.3, 0);
    var green = mat(0x4E9A3A, { flatShading: true });
    [[-0.18, 1.05, 0.05, 0.16], [-0.05, 1.1, -0.1, 0.13], [-0.25, 1.0, -0.12, 0.12]].forEach(function (p) { add(g, new T.IcosahedronGeometry(p[3], 0), green, p[0], p[1], p[2]); });
    return g;
  };

  /* =========================================================
     DELIVERY VAN: rounded body, windows, lights, decals, spinning wheels
     ========================================================= */
  function vanDecal() {
    return canvasTex(1024, 448, function (x, w, h) {
      drawLogo(x, 120, 170, 170);
      x.fillStyle = '#0F4C3A'; x.textBaseline = 'alphabetic';
      x.font = font(104, 800); x.fillText('Olive & Oat', 236, 170);
      x.fillStyle = '#4B5563'; x.font = font(48, 600); x.fillText('fresh in 30 min', 240, 240);
      x.fillStyle = '#C8892B'; x.font = font(40, 700); x.fillText('100% electric', 240, 300);
    });
  }
  J.van = function () {
    var g = new T.Group(), W = 2.0;
    var s = new T.Shape();
    s.moveTo(-2.3, 0.45);
    s.lineTo(-2.3, 2.05); s.quadraticCurveTo(-2.3, 2.3, -2.05, 2.3);
    s.lineTo(0.75, 2.3); s.quadraticCurveTo(1.0, 2.3, 1.1, 2.12);
    s.lineTo(1.75, 1.3); s.quadraticCurveTo(1.82, 1.2, 1.95, 1.18);
    s.lineTo(2.15, 1.15); s.quadraticCurveTo(2.3, 1.12, 2.3, 0.95);
    s.lineTo(2.3, 0.45); s.lineTo(-2.3, 0.45);
    var bodyGeo = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 8 });
    bodyGeo.rotateY(-Math.PI / 2); bodyGeo.translate(W / 2, 0, 0);
    add(g, bodyGeo, mat(0xF7F6F1, { roughness: 0.3, metalness: 0.1 }));

    var trim = mat(0x2B3036, { roughness: 0.8 }), emerald = mat(BRAND.emerald, { roughness: 0.4 }), gold = mat(BRAND.gold, { roughness: 0.35, metalness: 0.3 });
    add(g, new T.BoxGeometry(W + 0.2, 0.3, 4.86), trim, 0, 0.52, 0);                 // sills and bumpers
    add(g, new T.BoxGeometry(W + 0.17, 0.26, 3.9), emerald, 0, 0.98, -0.25);          // brand stripe
    add(g, new T.BoxGeometry(W + 0.175, 0.05, 3.9), gold, 0, 1.15, -0.25);           // gold pinstripe
    var decal = new T.MeshStandardMaterial({ map: vanDecal(), transparent: true, roughness: 0.5 });
    [1, -1].forEach(function (side) {
      var d = add(g, new T.PlaneGeometry(2.4, 1.05), decal, side * 1.092, 1.7, -0.95); d.rotation.y = side * Math.PI / 2; d.castShadow = false;
    });

    // glass: windscreen and cab side windows (slightly see-through, so the driver shows)
    var glass = new T.MeshStandardMaterial({ color: 0x1E2A33, roughness: 0.08, metalness: 0.7, transparent: true, opacity: 0.6, side: T.DoubleSide });
    var ws = add(g, new T.PlaneGeometry(1.8, 1.05), glass, 0, 1.71 + 0.062 * 0.9, 1.425 + 0.078 * 0.9);
    ws.rotation.x = -0.67; ws.castShadow = false;
    var win = new T.Shape(); win.moveTo(0.25, 1.38); win.lineTo(1.62, 1.38); win.lineTo(1.05, 2.12); win.lineTo(0.25, 2.12); win.lineTo(0.25, 1.38);
    var winR = new T.ShapeGeometry(win); winR.rotateY(-Math.PI / 2);
    var winL = new T.ShapeGeometry(win); winL.scale(-1, 1, 1); winL.rotateY(Math.PI / 2);
    add(g, winR, glass, -1.085, 0, 0).castShadow = false;
    add(g, winL, glass, 1.085, 0, 0).castShadow = false;

    // driver in an emerald cap
    var skin = mat(0xE0B48F);
    add(g, new T.BoxGeometry(0.42, 0.45, 0.3), emerald, 0.45, 1.42, 0.75);
    add(g, new T.SphereGeometry(0.17, 14, 10), skin, 0.45, 1.8, 0.8);
    add(g, new T.SphereGeometry(0.18, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), emerald, 0.45, 1.86, 0.8);

    // lights, grille, badge
    var head = glow(0xE6ECF0, 0xFFF4D6), tail = glow(0x8E1B1B, 0xFF3B30);
    [-0.72, 0.72].forEach(function (x) {
      add(g, new T.BoxGeometry(0.42, 0.2, 0.06), head, x, 0.98, 2.385).castShadow = false;
      add(g, new T.BoxGeometry(0.24, 0.42, 0.06), tail, x * 1.2, 1.2, -2.385).castShadow = false;
      add(g, new T.BoxGeometry(0.14, 0.08, 0.06), mat(0xF2A33A, { roughness: 0.3 }), x * 1.25, 0.8, 2.385);
    });
    add(g, new T.BoxGeometry(0.95, 0.26, 0.05), trim, 0, 0.75, 2.39);
    var badge = add(g, new T.PlaneGeometry(0.26, 0.26), new T.MeshStandardMaterial({ map: canvasTex(128, 128, function (x) { drawLogo(x, 64, 64, 120); }), transparent: true }), 0, 0.76, 2.42);
    badge.castShadow = false;
    // rear doors: seam, handles, plate
    add(g, new T.BoxGeometry(0.03, 1.65, 0.03), trim, 0, 1.4, -2.39);
    [-0.12, 0.12].forEach(function (x) { add(g, new T.BoxGeometry(0.06, 0.18, 0.05), trim, x, 1.35, -2.4); });
    add(g, new T.BoxGeometry(0.6, 0.18, 0.04), mat(0xF3F4F1), 0, 0.72, -2.4);
    // side mirrors and door handles
    [1, -1].forEach(function (side) {
      add(g, new T.BoxGeometry(0.22, 0.05, 0.05), trim, side * 1.15, 1.55, 1.3);
      add(g, new T.BoxGeometry(0.08, 0.26, 0.18), trim, side * 1.28, 1.6, 1.3);
      add(g, new T.BoxGeometry(0.04, 0.05, 0.22), trim, side * 1.1, 1.3, 0.55);
    });

    // wheels: tyre, alloy hub, emerald cap. g.userData.wheels spin as the van drives.
    var tyre = new T.CylinderGeometry(0.42, 0.42, 0.32, 22), hubGeo = new T.CylinderGeometry(0.25, 0.25, 0.34, 18), capGeo = new T.CylinderGeometry(0.08, 0.08, 0.36, 10);
    var rubber = mat(0x1C1F23, { roughness: 0.95 }), alloy = mat(0xC9CED3, { roughness: 0.25, metalness: 0.7 });
    var wheels = [];
    [[1.0, 1.45], [-1.0, 1.45], [1.0, -1.45], [-1.0, -1.45]].forEach(function (p) {
      var w = new T.Group(); w.position.set(p[0], 0.42, p[1]); g.add(w);
      [tyre, hubGeo, capGeo].forEach(function (geo, i) { var m = add(w, geo, [rubber, alloy, emerald][i]); m.rotation.z = Math.PI / 2; });
      for (var k = 0; k < 5; k++) { var spoke = add(w, new T.BoxGeometry(0.36, 0.045, 0.06), alloy); spoke.rotation.x = k * 1.2566; }
      wheels.push(w);
    });
    g.userData = { wheels: wheels, tail: tail, head: head, radius: 0.42 };
    return g;
  };

  /* =========================================================
     PEOPLE
     ========================================================= */
  J.person = function (shirt, opts) {
    opts = opts || {};
    var g = new T.Group(), skin = mat(opts.skin || 0xE0B48F), pants = mat(opts.pants || 0x2B3036), top = mat(shirt);
    var legs = [];
    [-0.1, 0.1].forEach(function (x) { var l = new T.Group(); l.position.set(x, 0.72, 0); g.add(l); add(l, new T.CylinderGeometry(0.075, 0.07, 0.72, 8), pants, 0, -0.36, 0); add(l, new T.BoxGeometry(0.13, 0.08, 0.22), mat(0x1F2328), 0, -0.7, 0.04); legs.push(l); });
    add(g, new T.CylinderGeometry(0.19, 0.21, 0.66, 12), top, 0, 1.05, 0);
    if (opts.apron) add(g, new T.BoxGeometry(0.34, 0.6, 0.05), mat(opts.apron), 0, 0.98, 0.2);
    var arms = [];
    [-0.27, 0.27].forEach(function (x) { var a = new T.Group(); a.position.set(x, 1.32, 0); g.add(a); add(a, new T.CylinderGeometry(0.06, 0.055, 0.6, 8), top, 0, -0.3, 0); add(a, new T.SphereGeometry(0.065, 8, 6), skin, 0, -0.62, 0); arms.push(a); });
    add(g, new T.CylinderGeometry(0.06, 0.07, 0.1, 8), skin, 0, 1.43, 0);
    add(g, new T.SphereGeometry(0.17, 16, 12), skin, 0, 1.62, 0);
    add(g, new T.SphereGeometry(0.178, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), mat(opts.hair || 0x3B2A20), 0, 1.65, -0.01);
    if (opts.cap) { add(g, new T.SphereGeometry(0.185, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(opts.cap), 0, 1.68, 0); add(g, new T.BoxGeometry(0.22, 0.03, 0.16), mat(opts.cap), 0, 1.69, 0.15); }
    g.userData = { legs: legs, arms: arms };
    return g;
  };

  /* =========================================================
     BUILDINGS AND FARM
     ========================================================= */
  J.storeSign = function () {
    return canvasTex(1024, 160, function (x, w, h) {
      x.fillStyle = '#0F4C3A'; x.fillRect(0, 0, w, h);
      drawLogo(x, 96, 80, 108);
      x.fillStyle = '#E8F1EC'; x.font = font(76, 800); x.textBaseline = 'middle'; x.fillText('Olive & Oat Market', 170, 82);
      x.fillStyle = '#C8892B'; x.fillRect(0, h - 10, w, 10);
    });
  };
  J.chalkboard = function () {
    return canvasTex(256, 320, function (x, w, h) {
      x.fillStyle = '#26302B'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#8B6B4E'; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = '#F3F4F1'; x.textAlign = 'center';
      x.font = font(34, 800); x.fillText('Fresh today', w / 2, 70);
      x.font = font(26, 600); x.fillText('Strawberries', w / 2, 130); x.fillText('2 for $8', w / 2, 164);
      x.fillStyle = '#D9A048'; x.fillText('Sourdough', w / 2, 220); x.fillText('baked at 6 am', w / 2, 254);
    });
  };

  /** The neighbourhood store: shopfront, striped scalloped awning, sign, produce display, plants. */
  J.store = function () {
    var g = new T.Group(), wall = mat(0xF3EDE1, { roughness: 0.9 }), emerald = mat(BRAND.emerald, { roughness: 0.5 }), cream = mat(0xF6EEDD, { roughness: 0.8 });
    add(g, new T.BoxGeometry(12.4, 0.4, 8.4), mat(0xB9B3A6), 0, 0.2, 0);
    add(g, new T.BoxGeometry(12, 5, 8), wall, 0, 2.9, 0);
    add(g, new T.BoxGeometry(12.5, 0.55, 8.5), emerald, 0, 5.65, 0);
    add(g, new T.BoxGeometry(1.6, 0.8, 1.2), mat(0xB8BCC2, { metalness: 0.4, roughness: 0.4 }), -3, 6.3, -1.5);   // rooftop units
    add(g, new T.BoxGeometry(1.2, 0.7, 1.0), mat(0xB8BCC2, { metalness: 0.4, roughness: 0.4 }), 3.5, 6.25, -2);
    // shop windows with frames, door
    var shopGlass = glow(0xA9CBD8, 0xFFD38A, { roughness: 0.1, metalness: 0.3 });
    [-3.4, 3.4].forEach(function (x) {
      add(g, new T.BoxGeometry(4, 2.4, 0.08), shopGlass, x, 2.1, 4.02).castShadow = false;
      add(g, new T.BoxGeometry(4.2, 0.14, 0.16), emerald, x, 3.35, 4.05); add(g, new T.BoxGeometry(4.2, 0.14, 0.16), emerald, x, 0.85, 4.05);
      add(g, new T.BoxGeometry(0.1, 2.4, 0.14), emerald, x, 2.1, 4.05);
    });
    add(g, new T.BoxGeometry(1.7, 2.7, 0.08), shopGlass, 0, 1.75, 4.02).castShadow = false;
    add(g, new T.BoxGeometry(1.9, 0.14, 0.18), emerald, 0, 3.15, 4.05);
    [-0.9, 0.9, 0].forEach(function (x) { add(g, new T.BoxGeometry(0.12, 2.8, 0.16), emerald, x, 1.75, 4.05); });
    var sign = add(g, new T.PlaneGeometry(7.4, 1.16), new T.MeshStandardMaterial({ map: J.storeSign(), roughness: 0.6 }), 0, 4.6, 4.03); sign.castShadow = false;
    // awning: striped panels and a scalloped edge
    var aw = new T.Group(); aw.position.set(0, 3.75, 4.0); aw.rotation.x = 0.38; g.add(aw);
    for (var i = 0; i < 12; i++) {
      var m = i % 2 ? cream : emerald;
      add(aw, new T.BoxGeometry(1, 0.06, 1.9), m, -5.5 + i, 0, 0.95);
      add(aw, new T.CylinderGeometry(0.5, 0.5, 0.05, 14, 1, false, -Math.PI / 2, Math.PI), m, -5.5 + i, -0.02, 1.9).rotation.x = Math.PI / 2;
    }
    // display: two tiered stands of crates full of produce
    var wood = mat(0xA9773F, { roughness: 0.9 }), woodDark = mat(0x7E5530, { roughness: 0.9 });
    var produce = [
      { geo: G.appleBody(), mat: vcol({ roughness: 0.35 }), s: 0.36 },
      { geo: G.orange(), mat: mat(0xF08A24, { roughness: 0.75 }), s: 0.36 },
      { geo: G.lemon(), mat: mat(0xF5CF3A, { roughness: 0.6 }), s: 0.34 },
      { geo: G.tomato(), mat: mat(0xD9301F, { roughness: 0.3 }), s: 0.38 },
      { geo: G.lime(), mat: mat(0x6EA83A, { roughness: 0.5 }), s: 0.38 }
    ];
    var spots = produce.map(function () { return []; });
    [-3.4, 3.4].forEach(function (cx, side) {
      for (var tier = 0; tier < 2; tier++) {
        var hs = 0.55 + tier * 0.55, z = 5.0 - tier * 0.6;
        add(g, new T.BoxGeometry(3.6, hs, 0.6), woodDark, cx, hs / 2, z - 0.05);
        for (var c = 0; c < 3; c++) {
          var x = cx - 1.2 + c * 1.2, type = (side * 3 + tier * 2 + c) % produce.length;
          add(g, new T.BoxGeometry(1.1, 0.32, 0.62), wood, x, hs + 0.16, z);
          for (var k = 0; k < 8; k++) spots[type].push([x - 0.39 + (k % 4) * 0.26, hs + 0.36 + (k > 3 ? 0.03 : 0), z - 0.13 + (k > 3 ? 0.26 : 0)]);
        }
      }
    });
    var d = new T.Object3D();
    produce.forEach(function (p, i) {
      var im = new T.InstancedMesh(p.geo, p.mat, spots[i].length);
      spots[i].forEach(function (s, k) { d.position.set(s[0], s[1], s[2]); d.rotation.set(0, k * 1.3, 0); d.scale.setScalar(p.s); d.updateMatrix(); im.setMatrixAt(k, d.matrix); });
      im.castShadow = true; g.add(im);
    });
    // chalkboard A-frame, planters, wall lamp
    var board = add(g, new T.PlaneGeometry(0.9, 1.15), new T.MeshStandardMaterial({ map: J.chalkboard(), roughness: 0.9, side: T.DoubleSide }), 1.6, 0.75, 6.0);
    board.rotation.set(-0.18, -0.25, 0);
    [-1.3, 1.3].forEach(function (x) {
      add(g, new T.CylinderGeometry(0.32, 0.26, 0.55, 12), mat(0xC9653E, { roughness: 0.9 }), x, 0.67, 4.6);
      add(g, new T.IcosahedronGeometry(0.42, 1), mat(0x3D8B5E, { flatShading: true }), x, 1.2, 4.6);
    });
    add(g, new T.SphereGeometry(0.16, 10, 8), glow(0xF3E7C4, 0xFFD38A), 0, 3.45, 4.25).castShadow = false;
    // loading bay with a roller door on the side
    add(g, new T.BoxGeometry(0.1, 3, 3.2), mat(0x9AA1A8, { metalness: 0.3, roughness: 0.5 }), 6.03, 1.9, -1);
    for (var r = 0; r < 9; r++) add(g, new T.BoxGeometry(0.12, 0.03, 3.2), mat(0x7D848B), 6.05, 0.6 + r * 0.32, -1);
    return g;
  };

  /** Village house. g.userData.door is a hinge you can rotate, g.userData.chimney the chimney top. */
  J.house = function (wallColor, roofColor, opts) {
    opts = opts || {};
    var g = new T.Group(), wall = mat(wallColor, { roughness: 0.9 }), roof = mat(roofColor, { roughness: 0.8 }), white = mat(0xF7F5EF), win = opts.windowMat || mat(0xA9CBD8, { roughness: 0.15 });
    add(g, new T.BoxGeometry(6.2, 0.3, 6.2), mat(0xA7A096), 0, 0.15, 0);
    add(g, new T.BoxGeometry(6, 3.6, 6), wall, 0, 2.1, 0);
    add(g, prism(6.9, 2.6, 6.9), roof, 0, 3.9, 0);
    add(g, new T.BoxGeometry(0.8, 2.2, 0.8), mat(0x9A5A44, { roughness: 0.9 }), 1.6, 5.2, -1.2);
    add(g, new T.BoxGeometry(0.95, 0.18, 0.95), mat(0x6E3F2E), 1.6, 6.35, -1.2);
    // windows with white frames and sills, front and sides
    function windowAt(x, y, z, ry) {
      var w = new T.Group(); w.position.set(x, y, z); w.rotation.y = ry; g.add(w);
      add(w, new T.BoxGeometry(1.1, 1.1, 0.06), win, 0, 0, 0.02).castShadow = false;
      add(w, new T.BoxGeometry(1.26, 0.1, 0.1), white, 0, 0.6, 0.04); add(w, new T.BoxGeometry(1.36, 0.1, 0.2), white, 0, -0.6, 0.08);
      add(w, new T.BoxGeometry(0.08, 1.1, 0.08), white, 0, 0, 0.05); add(w, new T.BoxGeometry(1.1, 0.06, 0.08), white, 0, 0, 0.05);
    }
    windowAt(-1.8, 2.5, 3.0, 0); windowAt(1.8, 2.5, 3.0, 0);
    windowAt(3.0, 2.5, -1, Math.PI / 2); windowAt(-3.0, 2.5, -1, -Math.PI / 2);
    // door on a hinge, frame, step, porch light
    add(g, new T.BoxGeometry(1.2, 2.2, 0.02), opts.insideMat || mat(0x3B2A20), 0, 1.4, 3.01).castShadow = false;
    add(g, new T.BoxGeometry(1.5, 0.14, 0.12), white, 0, 2.57, 3.04);
    [-0.68, 0.68].forEach(function (x) { add(g, new T.BoxGeometry(0.14, 2.45, 0.12), white, x, 1.42, 3.04); });
    var hinge = new T.Group(); hinge.position.set(-0.6, 1.4, 3.06); g.add(hinge);
    add(hinge, new T.BoxGeometry(1.2, 2.2, 0.08), mat(opts.door || 0x7E5530, { roughness: 0.6 }), 0.6, 0, 0);
    add(hinge, new T.SphereGeometry(0.05, 8, 6), mat(BRAND.gold, { metalness: 0.6, roughness: 0.3 }), 1.05, 0, 0.06);
    add(g, new T.BoxGeometry(1.8, 0.2, 0.7), mat(0xB9B3A6), 0, 0.2, 3.35);
    add(g, new T.SphereGeometry(0.1, 8, 6), opts.lampMat || mat(0xF3E7C4), 0.95, 2.4, 3.12).castShadow = false;
    g.userData = { door: hinge, chimney: new T.Vector3(1.6, 6.5, -1.2) };
    return g;
  };

  J.barn = function () {
    var g = new T.Group(), red = mat(0xB8432F, { roughness: 0.85 }), white = mat(0xF4EEE2), roof = mat(0x5E3A2C, { roughness: 0.8 });
    add(g, new T.BoxGeometry(7, 5, 9), red, 0, 2.5, 0);
    add(g, prism(8, 3.2, 9.8), roof, 0, 5, 0);
    // big front doors with white X bracing, hayloft door, trim
    [-0.8, 0.8].forEach(function (x) {
      add(g, new T.BoxGeometry(1.5, 3.2, 0.1), red, x, 1.6, 4.55);
      var a = add(g, new T.BoxGeometry(0.12, 3.5, 0.06), white, x, 1.6, 4.62); a.rotation.z = 0.43;
      var b = add(g, new T.BoxGeometry(0.12, 3.5, 0.06), white, x, 1.6, 4.62); b.rotation.z = -0.43;
      add(g, new T.BoxGeometry(1.6, 0.12, 0.08), white, x, 3.2, 4.62); add(g, new T.BoxGeometry(0.12, 3.2, 0.08), white, x + (x < 0 ? -0.75 : 0.75), 1.6, 4.62);
    });
    add(g, new T.BoxGeometry(1.4, 1.2, 0.08), mat(0x3B2A20), 0, 4.2, 4.53);
    add(g, new T.BoxGeometry(1.6, 0.1, 0.12), white, 0, 4.85, 4.58); add(g, new T.BoxGeometry(1.6, 0.1, 0.12), white, 0, 3.55, 4.58);
    add(g, new T.BoxGeometry(7.1, 0.16, 0.12), white, 0, 5.02, 4.52);
    // cupola on the ridge
    add(g, new T.BoxGeometry(1, 1, 1), white, 0, 8.6, 0);
    add(g, new T.ConeGeometry(0.85, 0.8, 4), roof, 0, 9.5, 0).rotation.y = Math.PI / 4;
    return g;
  };

  J.silo = function () {
    var g = new T.Group(), white = mat(0xEDE8DE, { roughness: 0.6, metalness: 0.2 });
    add(g, new T.CylinderGeometry(1.7, 1.7, 9, 18), white, 0, 4.5, 0);
    add(g, new T.SphereGeometry(1.72, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xB8432F), 0, 9, 0);
    for (var i = 0; i < 6; i++) add(g, new T.TorusGeometry(1.72, 0.04, 4, 24), mat(0xB9B3A6), 0, 1.2 + i * 1.4, 0).rotation.x = Math.PI / 2;
    for (var r = 0; r < 18; r++) add(g, new T.BoxGeometry(0.5, 0.05, 0.05), mat(0x6B7280), 0, 0.5 + r * 0.48, 1.76);
    return g;
  };

  /** Windmill. g.userData.blades turns. */
  J.windmill = function () {
    var g = new T.Group(), white = mat(0xF1ECE2, { roughness: 0.8 });
    add(g, lathe([[1.4, 0], [1.25, 3], [0.95, 6.5], [0.9, 7], [0, 7]], 12), white);
    add(g, new T.ConeGeometry(1.15, 1.4, 12), mat(0xB8432F), 0, 7.65, 0);
    add(g, new T.BoxGeometry(0.6, 1, 0.08), mat(0x3B2A20), 0, 0.5, 1.37);
    var blades = new T.Group(); blades.position.set(0, 6.9, 1.05); g.add(blades);
    add(blades, new T.CylinderGeometry(0.22, 0.22, 0.4, 12), mat(0x3B2A20), 0, 0, 0).rotation.x = Math.PI / 2;
    var wood = mat(0x8B6B4E), sail = mat(0xF6EEDD, { roughness: 0.9, side: T.DoubleSide });
    for (var k = 0; k < 4; k++) {
      var arm = new T.Group(); arm.rotation.z = k * Math.PI / 2; blades.add(arm);
      add(arm, new T.BoxGeometry(0.12, 4, 0.08), wood, 0, 2.1, 0.12);
      add(arm, new T.PlaneGeometry(0.75, 3.2), sail, 0.42, 2.4, 0.14);
      for (var j = 0; j < 5; j++) add(arm, new T.BoxGeometry(0.85, 0.04, 0.04), wood, 0.42, 0.95 + j * 0.72, 0.16);
    }
    g.userData = { blades: blades };
    return g;
  };

  J.tractor = function () {
    var g = new T.Group(), red = mat(0xC0392B, { roughness: 0.5 }), dark = mat(0x1C1F23, { roughness: 0.95 }), metal = mat(0x6B7280, { metalness: 0.5, roughness: 0.4 });
    add(g, new T.BoxGeometry(1.1, 0.9, 2.2), red, 0, 1.2, 0.5);
    add(g, new T.BoxGeometry(1.3, 0.5, 1.2), red, 0, 1.0, -0.9);
    add(g, new T.BoxGeometry(0.9, 0.4, 0.1), mat(0x2B3036), 0, 1.25, 1.62);
    [[-0.6, -0.4], [0.6, -0.4], [-0.6, -1.6], [0.6, -1.6]].forEach(function (p) { add(g, new T.BoxGeometry(0.07, 1.3, 0.07), metal, p[0], 2.1, p[1]); });
    add(g, new T.BoxGeometry(1.4, 0.08, 1.4), red, 0, 2.78, -1.0);
    add(g, new T.CylinderGeometry(0.06, 0.06, 1, 8), metal, 0.35, 2.05, 1.2);
    [[0.85, -0.9, 0.78], [-0.85, -0.9, 0.78], [0.7, 1.2, 0.42], [-0.7, 1.2, 0.42]].forEach(function (w) {
      var t = add(g, new T.CylinderGeometry(w[2], w[2], w[2] * 0.6, 18), dark, w[0], w[2], w[1]); t.rotation.z = Math.PI / 2;
      var hub = add(g, new T.CylinderGeometry(w[2] * 0.5, w[2] * 0.5, w[2] * 0.62, 12), mat(0xF2C230), w[0], w[2], w[1]); hub.rotation.z = Math.PI / 2;
    });
    return g;
  };

  J.hayBale = function () {
    var g = new T.Group(), hay = mat(0xE3C26A, { roughness: 1 });
    var b = add(g, new T.CylinderGeometry(0.65, 0.65, 1.1, 16), hay, 0, 0.65, 0); b.rotation.z = Math.PI / 2;
    [0.56, -0.56].forEach(function (x) { var r = add(g, new T.CircleGeometry(0.55, 16), mat(0xC9A24E, { roughness: 1 }), x, 0.65, 0); r.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; });
    return g;
  };

  J.scarecrow = function () {
    var g = new T.Group(), wood = mat(0x8B6B4E);
    add(g, new T.BoxGeometry(0.12, 2.6, 0.12), wood, 0, 1.3, 0);
    add(g, new T.BoxGeometry(1.8, 0.1, 0.1), wood, 0, 1.9, 0);
    add(g, new T.CylinderGeometry(0.28, 0.36, 0.9, 8), mat(0x4A6FA5), 0, 1.65, 0);
    add(g, new T.SphereGeometry(0.24, 10, 8), mat(0xE3C26A), 0, 2.35, 0);
    add(g, new T.CylinderGeometry(0.5, 0.5, 0.04, 14), mat(0x6B4A2E), 0, 2.55, 0);
    add(g, new T.CylinderGeometry(0.22, 0.26, 0.3, 12), mat(0x6B4A2E), 0, 2.7, 0);
    return g;
  };

  /** Street lamp: the bulb glows at night. */
  J.lamp = function (bulbMat) {
    var g = new T.Group(), metal = mat(0x2B3036, { metalness: 0.5, roughness: 0.4 });
    add(g, new T.CylinderGeometry(0.08, 0.12, 4.4, 8), metal, 0, 2.2, 0);
    add(g, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, 4.3, 0), new T.Vector3(0, 4.8, 0), new T.Vector3(0.9, 4.7, 0)), 10, 0.05, 6), metal);
    add(g, new T.ConeGeometry(0.3, 0.3, 10, 1, true), metal, 0.95, 4.55, 0);
    add(g, new T.SphereGeometry(0.14, 10, 8), bulbMat, 0.95, 4.42, 0).castShadow = false;
    return g;
  };

  J.signpost = function (lines, opts) {
    opts = opts || {};
    var g = new T.Group(), tex = canvasTex(512, 200, function (x, w, h) {
      x.fillStyle = opts.bg || '#0F4C3A'; roundRect(x, 4, 4, w - 8, h - 8, 26); x.fill();
      x.strokeStyle = '#FFFFFF'; x.lineWidth = 6; roundRect(x, 16, 16, w - 32, h - 32, 18); x.stroke();
      x.fillStyle = '#FFFFFF'; x.textBaseline = 'middle';
      if (opts.logo) drawLogo(x, 86, h / 2, 96);
      x.font = font(48, 800); x.fillText(lines[0], opts.logo ? 150 : 40, h / 2 - 26);
      x.font = font(36, 600); x.fillText(lines[1], opts.logo ? 150 : 40, h / 2 + 30);
    });
    add(g, new T.CylinderGeometry(0.07, 0.07, 2.8, 8), mat(0x6B7280, { metalness: 0.4 }), 0, 1.4, 0);
    add(g, new T.BoxGeometry(2.4, 0.94, 0.06), mat(0xF3F4F1), 0, 2.55, -0.02);
    add(g, new T.PlaneGeometry(2.4, 0.94), new T.MeshStandardMaterial({ map: tex, roughness: 0.5 }), 0, 2.55, 0.015).castShadow = false;
    return g;
  };

  /** Round "30" sign: the speed limit and the delivery promise. */
  J.sign30 = function () {
    var g = new T.Group(), tex = canvasTex(256, 256, function (x) {
      x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
      x.strokeStyle = '#C0392B'; x.lineWidth = 26; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.stroke();
      x.fillStyle = '#111827'; x.font = font(108, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('30', 128, 136);
    });
    add(g, new T.CylinderGeometry(0.06, 0.06, 2.6, 8), mat(0x6B7280, { metalness: 0.4 }), 0, 1.3, 0);
    add(g, new T.CircleGeometry(0.5, 24), new T.MeshStandardMaterial({ map: tex, roughness: 0.5, side: T.DoubleSide }), 0, 2.6, 0.07).castShadow = false;
    return g;
  };

  J.mailbox = function () {
    var g = new T.Group();
    add(g, new T.BoxGeometry(0.1, 1.1, 0.1), mat(0x8B6B4E), 0, 0.55, 0);
    add(g, new T.BoxGeometry(0.34, 0.3, 0.55), mat(BRAND.emerald), 0, 1.2, 0);
    add(g, new T.CylinderGeometry(0.17, 0.17, 0.55, 12, 1, false, Math.PI / 2, Math.PI), mat(BRAND.emerald), 0, 1.35, 0).rotation.x = Math.PI / 2;
    add(g, new T.BoxGeometry(0.04, 0.25, 0.06), mat(0xC0392B), 0.19, 1.4, 0.15);
    return g;
  };

  /** Low-poly bird with two flapping wings (g.userData.wings). */
  J.bird = function () {
    var g = new T.Group(), m = mat(0x2B3036, { side: T.DoubleSide });
    add(g, new T.ConeGeometry(0.12, 0.6, 5), m).rotation.x = Math.PI / 2;
    var wings = [1, -1].map(function (s) {
      var w = new T.Group(); g.add(w);
      var sh = new T.Shape(); sh.moveTo(0, -0.15); sh.lineTo(s * 0.9, 0.05); sh.lineTo(0, 0.2);
      var geo = new T.ShapeGeometry(sh); geo.rotateX(Math.PI / 2);
      add(w, geo, m).castShadow = false;
      return w;
    });
    g.userData = { wings: wings };
    return g;
  };

  J.cloud = function (seed) {
    var g = new T.Group(), m = mat(0xFFFFFF, { roughness: 1, flatShading: true }), n = 4 + (seed % 3);
    for (var j = 0; j < n; j++) {
      var s = 2 + ((seed * 7 + j * 13) % 10) / 4;
      var c = add(g, new T.IcosahedronGeometry(s, 1), m, j * 2.4 - n * 1.2, ((seed + j) % 3) * 0.5, ((seed * 3 + j) % 4) * 0.6);
      c.scale.y = 0.65; c.castShadow = false;
    }
    g.userData.mat = m;
    return g;
  };
})();
