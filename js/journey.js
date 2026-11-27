/* Olive & Oat Market - the scroll-driven 3D journey in "How it works" (home page).
   The section is tall; its stage sticks to the screen while the step cards scroll over it.
   Scroll progress drives the camera along a path through a low-poly valley:
   farm -> our store -> the road -> your door, while the van makes the delivery.
   three.js (js/vendor) and the models (js/journey-models.js) only load when the section
   gets close, so the hero stays fast. Without WebGL or JavaScript the cards still read
   over a painted backdrop. Tap the floating food to add it to the basket. */
(function () {
  'use strict';
  var OO = window.OO;
  var section = document.querySelector('[data-journey]');
  if (!section || !OO) return;

  var canvas = section.querySelector('.journey-canvas');
  var loader = section.querySelector('.journey-loader');
  var pctEl = section.querySelector('[data-journey-pct]');
  var loadBar = section.querySelector('[data-journey-load]');
  var railSpans = OO.$$('[data-journey-rail] span', section);
  var etaEl = section.querySelector('[data-journey-eta]');
  var etaBar = section.querySelector('[data-journey-bar]');
  var root = document.documentElement;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  /** 0 at the top of the section, 1 when its end reaches the bottom of the screen. */
  function progress() {
    var r = section.getBoundingClientRect();
    return { p: clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1), top: r.top, bottom: r.bottom };
  }

  /* ---------- the cards: current stop and the delivery ETA (no WebGL needed) ---------- */
  var lastStop = -2, lastMin = -1;
  function updateCards(p) {
    var stop = p < 0.12 ? -1 : p < 0.36 ? 0 : p < 0.61 ? 1 : p < 0.86 ? 2 : 3;
    if (stop !== lastStop) {
      railSpans.forEach(function (s, i) { s.classList.toggle('is-current', i === stop); });
      lastStop = stop;
    }
    var k = smooth(0.62, 0.97, p), min = Math.round(12 * (1 - k));
    if (min !== lastMin) {
      etaEl.textContent = min ? 'Arriving in ' + min + ' minute' + (min > 1 ? 's' : '') : 'At your door';
      lastMin = min;
    }
    etaBar.style.transform = 'scaleX(' + (0.2 + 0.8 * k).toFixed(3) + ')';
  }
  var cardsQueued = false, sceneRunning = false;
  window.addEventListener('scroll', function () {
    if (sceneRunning || cardsQueued) return;
    cardsQueued = true;
    requestAnimationFrame(function () { cardsQueued = false; updateCards(progress().p); });
  }, { passive: true });
  updateCards(progress().p);

  /* ---------- loader: counts up while three.js and the models arrive ---------- */
  var shown = 0, goal = 0, loaderLast = 0;
  function setGoal(v) { goal = Math.max(goal, v); }
  function loaderTick(now) {
    var dt = loaderLast ? Math.min(0.1, (now - loaderLast) / 1000) : 0.016; loaderLast = now;
    shown += (goal - shown) * (1 - Math.exp(-dt * 7));
    if (goal - shown < (goal === 100 ? 2 : 0.5)) shown = goal;
    pctEl.textContent = Math.round(shown) + '%';
    loadBar.style.transform = 'scaleX(' + (shown / 100).toFixed(3) + ')';
    if (shown >= 100) {
      loader.classList.add('is-done');
      setTimeout(function () { loader.classList.add('is-hidden'); }, OO.reduced() ? 0 : 450);
      return;
    }
    requestAnimationFrame(loaderTick);
  }
  function fail() { loader.classList.add('is-hidden'); section.classList.add('is-flat'); }
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.body.appendChild(s);
    });
  }
  var started = false;
  function start() {
    if (started) return;
    started = true;
    setGoal(12);
    requestAnimationFrame(loaderTick);
    var creep = setInterval(function () { if (goal < 62) setGoal(goal + 3); }, 120);
    (window.THREE ? Promise.resolve() : loadScript('js/vendor/three.min.js'))
      .then(function () { return OO.journeyModels ? null : loadScript('js/journey-models.js'); })
      .then(function () { clearInterval(creep); setGoal(72); setTimeout(build, 40); })
      .catch(function () { clearInterval(creep); fail(); });
  }
  if ('IntersectionObserver' in window) {
    var nearIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { nearIO.disconnect(); start(); }
    }, { rootMargin: '1200px 0px' });
    nearIO.observe(section);
  } else {
    start();
  }

  /* =========================================================
     THE SCENE
     ========================================================= */
  function build() {
    var T = window.THREE, J = OO.journeyModels, gl;
    if (!T || !J) { fail(); return; }
    try { gl = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail(); return; }
    var small = window.innerWidth < 700, reduce = OO.reduced();
    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
    gl.shadowMap.enabled = !small;
    gl.shadowMap.type = T.PCFSoftShadowMap;

    var scene = new T.Scene();
    scene.fog = new T.Fog(0xffffff, 90, 320);
    var camera = new T.PerspectiveCamera(40, 1, 0.5, 1200);
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function place(obj, x, y, z, ry) { obj.position.set(x, y, z); obj.rotation.y = ry || 0; scene.add(obj); return obj; }
    function std(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o || {})); }
    function curve(list) { return new T.CatmullRomCurve3(list.map(function (p) { return new T.Vector3(p[0], 0, p[1]); })); }
    function css(name, fallback) {
      var v = getComputedStyle(root).getPropertyValue(name).trim();
      return /^#[0-9a-f]{3,8}$/i.test(v) ? v : fallback;
    }
    var dummy = new T.Object3D(), tmpColor = new T.Color();

    /* ---------- paths: road, stream, camera ---------- */
    var road = curve([[-34, -2], [-24, -20], [-6, -40], [6, -60], [13, -82], [12, -98], [7, -110]]);
    var stream = curve([[-110, -50], [-50, -44], [-18, -31], [4, -22], [30, -16], [70, -4], [130, 8]]);
    // the van waits at the store's loading bay, joins the road, and stops by the customer's house
    var vanRoute = curve([[11.5, -42.6], [5.5, -44], [2, -49], [6, -60], [13, -82], [12, -98], [7, -110]]);
    function path3(list) { return new T.CatmullRomCurve3(list.map(function (a) { return new T.Vector3(a[0], a[1], a[2]); })); }
    // one camera keyframe per stop (intro, farm, store, road, door) and the point it looks at.
    // Wide screens keep each subject clear of the side card; tall phones frame it above the bottom card.
    var camWide = path3([[44, 30, 64], [-4, 13, 16], [17, 6.5, -31], [3, 5.5, -62], [22, 3, -97]]);
    var lookWide = path3([[-6, 6, -55], [-38, 2, -8], [19, 2, -51], [12, 1, -80], [17, 1.6, -112]]);
    var camTall = path3([[44, 34, 70], [-2, 16, 20], [19, 9.5, -27], [4, 7.5, -58], [23, 5, -93]]);
    var lookTall = path3([[-6, 3, -55], [-40, -1, -14], [15, 0, -50], [11, -1.5, -80], [17, -0.6, -112]]);
    var camPath = camWide, lookPath = lookWide;

    var roadPts = road.getSpacedPoints(160), streamPts = stream.getSpacedPoints(200), camPts = camWide.getSpacedPoints(80).concat(camTall.getSpacedPoints(80));
    var camLow = camPts.filter(function (pt) { return pt.y < 16; });   // where the camera flies low, keep trees and posts out of its face
    var CAM_CLEAR = [[-4, 16, 24], [17, -31, 12], [3, -62, 12], [22, -97, 9]];   // open ground around each stop's camera
    function distTo(pts, x, z) { var m = 1e9; for (var i = 0; i < pts.length; i++) { var d = (pts[i].x - x) * (pts[i].x - x) + (pts[i].z - z) * (pts[i].z - z); if (d < m) m = d; } return Math.sqrt(m); }
    // flat places that hills must leave alone (x, z, radius)
    var zones = [[-36, -12, 18], [15, -48, 14], [16, -118, 24], [3, -10, 10]];
    var HOUSES = [[29, -117, 0xE9D6B0, 0x4D6A2C, -0.3], [31, -103, 0xF3EBDB, 0x9A4A35, -0.6], [3, -124, 0xE7C9A0, 0x5B3A2C, 0.2], [26, -131, 0xF6EEDD, 0x6E3F2E, 0], [-7, -116, 0xEAD9BD, 0x2F6B52, 0.4], [-10, -131, 0xF1E4CC, 0x7A4A36, 0.1], [40, -121, 0xE7C9A0, 0x9A4A35, -0.4], [14, -136, 0xF3EBDB, 0x2F6B52, 0.1]];
    // places trees must not grow: farm buildings, fields, orchard, store, houses
    var keepOut = [[-46, -19, 9], [15, -46, 12], [-30, -27, 5], [-16, -8, 9], [-48, -2, 9], [-50, -30, 8], [-21, 7, 7], [3, -10, 8], [-37, -8, 5], [17, -114, 9]]
      .concat(HOUSES.map(function (h) { return [h[0], h[1], 6]; }));
    function flatDist(x, z) {
      var d = Math.min(distTo(roadPts, x, z), distTo(streamPts, x, z) + 2, distTo(camPts, x, z) - 6);
      zones.forEach(function (zn) { d = Math.min(d, Math.hypot(x - zn[0], z - zn[1]) - zn[2]); });
      return d;
    }
    function heightAt(x, z, fd) {
      var f = smooth(14, 58, fd === undefined ? flatDist(x, z) : fd);
      if (f <= 0) return 0;
      var n = Math.sin(x * 0.034) * Math.cos(z * 0.029) * 0.5 + 0.5 + Math.sin(x * 0.081 + z * 0.057) * 0.25;
      var far = smooth(220, 420, Math.hypot(x, z + 50)) * 34;
      return f * (5 + 11 * n) + far;
    }

    /* ---------- sky dome, sun and moon ---------- */
    var skyU = { top: { value: new T.Color() }, bottom: { value: new T.Color() } };
    var sky = new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({
      uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ gl_FragColor = vec4(mix(bottom, top, smoothstep(-0.02, 0.5, h)), 1.0); }'
    }));
    sky.renderOrder = -1;
    scene.add(sky);
    var discMat = new T.MeshBasicMaterial({ color: 0xFFF2C6, fog: false });
    var haloMat = new T.MeshBasicMaterial({ color: 0xFFF2C6, fog: false, transparent: true, opacity: 0.25, depthWrite: false });
    var disc = new T.Group();
    disc.add(new T.Mesh(new T.CircleGeometry(16, 40), discMat));
    var halo = new T.Mesh(new T.CircleGeometry(30, 40), haloMat); halo.position.z = -0.5; disc.add(halo);
    scene.add(disc);
    var starPos = [];
    for (var s = 0; s < 600; s++) { var a = rnd() * Math.PI * 2, e = 0.06 + rnd() * 1.4, r = 560; starPos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    var starGeo = new T.BufferGeometry(); starGeo.setAttribute('position', new T.Float32BufferAttribute(starPos, 3));
    var stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xFFF4DD, size: 1.6, sizeAttenuation: false, fog: false }));
    scene.add(stars);

    /* ---------- lights ---------- */
    var hemi = new T.HemisphereLight(0xffffff, 0x7a9a6a, 0.7);
    var sun = new T.DirectionalLight(0xffffff, 0.85);
    sun.position.set(60, 90, 35); sun.target.position.set(0, 0, -55);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -105, right: 105, top: 105, bottom: -105, near: 1, far: 360 });
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005;
    scene.add(hemi, sun, sun.target);
    var nightLights = [];
    function lamp(x, y, z, power, dist) { var l = new T.PointLight(0xFFC27A, 0, dist, 2); l.position.set(x, y, z); l.userData.power = power; scene.add(l); nightLights.push(l); return l; }

    /* ---------- terrain: flat valley, low-poly hills around it ---------- */
    var groundGeo = new T.PlaneGeometry(900, 900, small ? 70 : 110, small ? 70 : 110);
    groundGeo.rotateX(-Math.PI / 2);
    var gp = groundGeo.attributes.position, gcol = [];
    var greens = [new T.Color(0x8DBF6A), new T.Color(0xA4CC78), new T.Color(0x77AD5C)], hillDark = new T.Color(0x5E8F4C), sand = new T.Color(0xDCCB9C);
    for (var i = 0; i < gp.count; i++) {
      var x = gp.getX(i), z = gp.getZ(i), fd = flatDist(x, z), h = heightAt(x, z, fd);
      gp.setY(i, h);
      var n = (Math.sin(x * 0.21) * Math.cos(z * 0.17) + 1) / 2;
      tmpColor.copy(greens[0]).lerp(greens[n > 0.66 ? 1 : 2], Math.abs(n - 0.5) * 1.4).lerp(hillDark, clamp(h / 26, 0, 0.7));
      if (distTo(streamPts, x, z) < 3.6 && h < 0.5) tmpColor.lerp(sand, 0.8);
      gcol.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    groundGeo.setAttribute('color', new T.Float32BufferAttribute(gcol, 3));
    groundGeo.computeVertexNormals();
    var groundMat = std(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.95 });
    var ground = new T.Mesh(groundGeo, groundMat); ground.receiveShadow = true; scene.add(ground);

    /* ---------- ribbons: road, kerbs, lines, stream ---------- */
    /** A flat strip along a curve, between lateral offsets a and b (b > a), at height y. */
    function ribbon(c, a, b, y, seg, material) {
      var pos = [], idx = [], p = new T.Vector3(), t = new T.Vector3();
      for (var i = 0; i <= seg; i++) {
        c.getPointAt(i / seg, p); c.getTangentAt(i / seg, t);
        var nx = -t.z, nz = t.x, len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;
        pos.push(p.x + nx * b, y, p.z + nz * b, p.x + nx * a, y, p.z + nz * a);
        if (i < seg) { var k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      }
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      var m = new T.Mesh(geo, material); m.receiveShadow = true; scene.add(m);
      return m;
    }
    var asphalt = std(0x2A323C, { roughness: 0.9, side: T.DoubleSide });
    var kerb = std(0x9CA3AF, { roughness: 0.9, side: T.DoubleSide });
    var paint = std(0xF8F7F4, { roughness: 0.6, side: T.DoubleSide });
    var verge = std(0xC9B98F, { roughness: 1, side: T.DoubleSide });
    ribbon(road, -4.1, 4.1, 0.06, 240, verge);
    ribbon(road, -3.6, -3.1, 0.13, 240, kerb); ribbon(road, 3.1, 3.6, 0.13, 240, kerb);
    ribbon(road, -3.1, 3.1, 0.12, 240, asphalt);
    ribbon(road, -2.8, -2.65, 0.135, 240, paint); ribbon(road, 2.65, 2.8, 0.135, 240, paint);
    // dashed centre line
    var dashes = new T.InstancedMesh(new T.BoxGeometry(0.16, 0.02, 1.4), paint, 46), dp = new T.Vector3(), dt = new T.Vector3();
    for (var d = 0; d < 46; d++) {
      road.getPointAt((d + 0.5) / 46, dp); road.getTangentAt((d + 0.5) / 46, dt);
      dummy.position.set(dp.x, 0.14, dp.z); dummy.rotation.set(0, Math.atan2(dt.x, dt.z), 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); dashes.setMatrixAt(d, dummy.matrix);
    }
    dashes.receiveShadow = true; scene.add(dashes);
    var water = std(0x6FB3D2, { roughness: 0.15, metalness: 0.25, side: T.DoubleSide });
    ribbon(stream, -1.8, 1.8, 0.05, 260, water);

    /* ---------- bridge where the road crosses the stream ---------- */
    var best = { d: 1e9 };
    road.getSpacedPoints(300).forEach(function (pt, i) { var dd = distTo(streamPts, pt.x, pt.z); if (dd < best.d) best = { d: dd, u: i / 300 }; });
    (function () {
      var c = road.getPointAt(best.u), tg = road.getTangentAt(best.u), bridge = new T.Group();
      place(bridge, c.x, 0, c.z, Math.atan2(tg.x, tg.z));
      var stone = std(0xB9B3A6, { roughness: 0.9 }), wood = std(0x8B6B4E);
      [-3.9, 3.9].forEach(function (x) {
        for (var k = 0; k < 6; k++) { var post = new T.Mesh(new T.BoxGeometry(0.25, 1.1, 0.25), stone); post.position.set(x, 0.55, -4 + k * 1.6); post.castShadow = true; bridge.add(post); }
        [0.55, 0.95].forEach(function (y) { var rail = new T.Mesh(new T.BoxGeometry(0.14, 0.14, 8.4), wood); rail.position.set(x, y, 0); rail.castShadow = true; bridge.add(rail); });
      });
      [-3.5, 3.5].forEach(function (z) { var wall = new T.Mesh(new T.BoxGeometry(9, 0.5, 0.6), stone); wall.position.set(0, -0.1, z * 1.25); bridge.add(wall); });
    })();

    /* ---------- fields around the farm ---------- */
    function stripes(c1, c2, rows) {
      return J.canvasTex(32, 256, function (x, w, h) {
        for (var r = 0; r < rows; r++) { x.fillStyle = r % 2 ? c2 : c1; x.fillRect(0, (h / rows) * r, w, h / rows + 1); }
      });
    }
    var fieldMats = [];
    [[-16, -8, 12, 10, 0.25, '#7B5A3A', '#5E8C2F', 18], [-48, -2, 14, 10, 0.1, '#E7C76A', '#D2AE4E', 20], [-50, -30, 12, 12, -0.2, '#8A6A46', '#6E5236', 16], [-22, 8, 10, 7, 0.4, '#7B5A3A', '#6E8B3D', 10]].forEach(function (f) {
      var m = new T.MeshStandardMaterial({ map: stripes(f[5], f[6], f[7]), roughness: 1 });
      fieldMats.push(m);
      var plane = new T.Mesh(new T.PlaneGeometry(f[2], f[3]), m);
      plane.rotation.set(-Math.PI / 2, 0, f[4]); plane.position.set(f[0], 0.04, f[1]); plane.receiveShadow = true; scene.add(plane);
    });
    // lettuce rows and pumpkins
    var lettuce = new T.InstancedMesh(new T.IcosahedronGeometry(0.42, 0), std(0xffffff, { flatShading: true }), 90), li = 0;
    for (var row = 0; row < 9; row++) for (var col = 0; col < 10; col++) {
      var lx = -25 + col * 1.1, lz = -12.5 + row * 1.0, cs = Math.cos(0.25), sn = Math.sin(0.25), ox = lx + 20, oz = lz + 8;
      dummy.position.set(-16 + ox * cs + oz * sn, 0.3, -8 - ox * sn + oz * cs); dummy.rotation.set(rnd(), rnd() * 6, 0); dummy.scale.set(1, 0.7, 1); dummy.updateMatrix();
      lettuce.setMatrixAt(li, dummy.matrix); lettuce.setColorAt(li++, tmpColor.setHex(rnd() < 0.5 ? 0x6DAE3F : 0x8CC152));
    }
    lettuce.castShadow = lettuce.receiveShadow = true; scene.add(lettuce);
    var pumpkins = new T.InstancedMesh(new T.SphereGeometry(0.55, 12, 8), std(0xE9852A, { roughness: 0.6 }), 16);
    for (var pk = 0; pk < 16; pk++) { dummy.position.set(-26 + (pk % 8) * 1.5 + rnd() * 0.4, 0.38, 6 + Math.floor(pk / 8) * 2.4); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.set(1, 0.72, 1); dummy.updateMatrix(); pumpkins.setMatrixAt(pk, dummy.matrix); }
    pumpkins.castShadow = true; scene.add(pumpkins);

    /* ---------- the farm ---------- */
    place(J.barn(), -40, 0, -16, 0.6);
    place(J.silo(), -47, 0, -21, 0);
    var mill = place(J.windmill(), -30, 0, -27, 0.9);
    place(J.tractor(), -37.5, 0, -7, 1.9);
    [[-35.6, -11.4], [-34.4, -13.2], [-36.8, -13.6]].forEach(function (b, k) { place(J.hayBale(), b[0], 0, b[1], k * 0.8); });
    place(J.scarecrow(), -14, 0, -6, 0.4);
    place(J.signpost(['Hillside Orchard', 'Apples picked this week']), -26.6, 0, -4.6, 0.9);
    // fence around the lettuce field
    (function () {
      var corners = [[-8.6, -4.35], [-11.3, -14.8], [-23.6, -11.6], [-20.9, -1.15], [-8.6, -4.35]], posts = [], rails = [];
      for (var c = 0; c < 4; c++) {
        var ax = corners[c][0], az = corners[c][1], bx = corners[c + 1][0], bz = corners[c + 1][1], len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 2);
        for (var k = 0; k < n; k++) posts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
        rails.push([(ax + bx) / 2, (az + bz) / 2, len, Math.atan2(bx - ax, bz - az)]);
      }
      var wood = std(0xA9773F), postMesh = new T.InstancedMesh(new T.BoxGeometry(0.14, 1.1, 0.14), wood, posts.length), railMesh = new T.InstancedMesh(new T.BoxGeometry(0.08, 0.1, 1), wood, rails.length * 2);
      posts.forEach(function (p, k) { dummy.position.set(p[0], 0.55, p[1]); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); postMesh.setMatrixAt(k, dummy.matrix); });
      rails.forEach(function (r, k) { [0.45, 0.85].forEach(function (y, j) { dummy.position.set(r[0], y, r[1]); dummy.rotation.set(0, r[3], 0); dummy.scale.set(1, 1, r[2]); dummy.updateMatrix(); railMesh.setMatrixAt(k * 2 + j, dummy.matrix); }); });
      postMesh.castShadow = railMesh.castShadow = true; scene.add(postMesh, railMesh);
    })();
    lamp(-38.5, 4, -10.5, 1.2, 16);

    /* ---------- trees: woods, orchard with apples, bushes, flowers, rocks ---------- */
    var crownGeo = new T.IcosahedronGeometry(1.5, 1), cp = crownGeo.attributes.position;
    // lumpy crowns: the jitter depends on the vertex position, so shared corners stay joined
    for (var v = 0; v < cp.count; v++) { var X = cp.getX(v), Y = cp.getY(v), Z = cp.getZ(v), n0 = Math.sin(X * 12.9 + Y * 78.2 + Z * 37.7) * 43758.5453, jitter = 0.85 + (n0 - Math.floor(n0)) * 0.3; cp.setXYZ(v, X * jitter, Y * jitter, Z * jitter); }
    crownGeo.computeVertexNormals();
    var pineGeo = new T.ConeGeometry(1.3, 3.6, 7);
    var trees = [], pines = [];
    var treeTotal = small ? 160 : 300;
    for (var tries = 0; tries < treeTotal * 6 && trees.length + pines.length < treeTotal; tries++) {
      var tx = -170 + rnd() * 340, tz = -230 + rnd() * 310;
      if (distTo(roadPts, tx, tz) < 6.5 || distTo(streamPts, tx, tz) < 4.5 || distTo(camLow, tx, tz) < 15) continue;
      if (CAM_CLEAR.some(function (k) { return Math.hypot(tx - k[0], tz - k[1]) < k[2]; })) continue;
      if (keepOut.some(function (k) { return Math.hypot(tx - k[0], tz - k[1]) < k[2]; })) continue;
      var th = heightAt(tx, tz);
      (th > 6 && rnd() < 0.6 ? pines : trees).push([tx, th, tz, 0.75 + rnd() * 0.8, rnd()]);
    }
    var palette = [0x2F6B52, 0x4A8A6C, 0x5E9A4A, 0x77AD5C, 0x3D8B5E, 0xC8892B];
    var trunkMat = std(0x8B6B4E), crownMat = std(0xffffff, { flatShading: true, roughness: 0.8 });
    var trunks = new T.InstancedMesh(new T.CylinderGeometry(0.2, 0.3, 1.8, 6), trunkMat, trees.length + pines.length);
    var crowns = new T.InstancedMesh(crownGeo, crownMat, trees.length), pineMesh = new T.InstancedMesh(pineGeo, crownMat, pines.length * 2);
    trees.forEach(function (t, k) {
      dummy.position.set(t[0], t[1] + 0.9 * t[3], t[2]); dummy.rotation.set(0, t[4] * 6, 0); dummy.scale.setScalar(t[3]); dummy.updateMatrix(); trunks.setMatrixAt(k, dummy.matrix);
      dummy.position.y = t[1] + 2.9 * t[3]; dummy.scale.set(t[3], t[3] * (1 + t[4] * 0.35), t[3]); dummy.updateMatrix(); crowns.setMatrixAt(k, dummy.matrix);
      crowns.setColorAt(k, tmpColor.setHex(palette[t[4] < 0.05 ? 5 : Math.floor(t[4] * 5)]));
    });
    pines.forEach(function (t, k) {
      dummy.position.set(t[0], t[1] + 0.9 * t[3], t[2]); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(t[3]); dummy.updateMatrix(); trunks.setMatrixAt(trees.length + k, dummy.matrix);
      [2.6, 4.1].forEach(function (y, j) { dummy.position.y = t[1] + y * t[3]; dummy.scale.setScalar(t[3] * (1 - j * 0.25)); dummy.updateMatrix(); pineMesh.setMatrixAt(k * 2 + j, dummy.matrix); pineMesh.setColorAt(k * 2 + j, tmpColor.setHex(j ? 0x3B7A5E : 0x2A5E48)); });
    });
    [trunks, crowns, pineMesh].forEach(function (m) { m.castShadow = m.receiveShadow = true; scene.add(m); });
    // orchard: tidy rows of apple trees with red fruit
    var orchard = [], apples = [];
    for (var oa = 0; oa < 3; oa++) for (var ob = 0; ob < 4; ob++) orchard.push([-2 + ob * 3.4, -6 - oa * 3.6]);
    var oTrunks = new T.InstancedMesh(new T.CylinderGeometry(0.15, 0.22, 1.4, 6), trunkMat, orchard.length), oCrowns = new T.InstancedMesh(crownGeo, crownMat, orchard.length);
    orchard.forEach(function (o, k) {
      dummy.position.set(o[0], 0.7, o[1]); dummy.rotation.set(0, k, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); oTrunks.setMatrixAt(k, dummy.matrix);
      dummy.position.y = 2.2; dummy.scale.setScalar(0.8); dummy.updateMatrix(); oCrowns.setMatrixAt(k, dummy.matrix); oCrowns.setColorAt(k, tmpColor.setHex(0x4F8F3A));
      for (var f = 0; f < 9; f++) { var fa = f * 2.4 + k, fe = -0.3 + (f % 3) * 0.45; apples.push([o[0] + Math.cos(fa) * Math.cos(fe) * 1.22, 2.2 + Math.sin(fe) * 1.1, o[1] + Math.sin(fa) * Math.cos(fe) * 1.22]); }
    });
    var appleDots = new T.InstancedMesh(new T.SphereGeometry(0.16, 8, 6), std(0xD63E27, { roughness: 0.4 }), apples.length);
    apples.forEach(function (ap, k) { dummy.position.set(ap[0], ap[1], ap[2]); dummy.scale.setScalar(1); dummy.updateMatrix(); appleDots.setMatrixAt(k, dummy.matrix); });
    [oTrunks, oCrowns, appleDots].forEach(function (m) { m.castShadow = m.receiveShadow = true; scene.add(m); });
    // bushes along the road, flowers in the meadows, a few rocks
    var bushes = new T.InstancedMesh(new T.IcosahedronGeometry(0.7, 0), crownMat, 70), flowers = new T.InstancedMesh(new T.SphereGeometry(0.13, 6, 5), std(0xffffff, { roughness: 0.6 }), small ? 260 : 600);
    var bp = new T.Vector3(), bt = new T.Vector3(), flowerCols = [0xFFFFFF, 0xF4D35E, 0xF29CB6, 0xB79CED, 0xF08A24];
    for (var bi = 0; bi < 70; bi++) {
      var bu = rnd(); road.getPointAt(bu, bp); road.getTangentAt(bu, bt);
      var side = rnd() < 0.5 ? -1 : 1, off = 5.2 + rnd() * 2;
      var nb = new T.Vector3(-bt.z, 0, bt.x).normalize();
      if (distTo(camLow, bp.x + nb.x * off * side, bp.z + nb.z * off * side) < 13) { dummy.scale.setScalar(0.0001); dummy.updateMatrix(); bushes.setMatrixAt(bi, dummy.matrix); continue; }
      dummy.position.set(bp.x + nb.x * off * side, 0.35, bp.z + nb.z * off * side); dummy.rotation.set(rnd(), rnd() * 6, 0); dummy.scale.set(1 + rnd(), 0.7 + rnd() * 0.5, 1 + rnd()); dummy.updateMatrix();
      bushes.setMatrixAt(bi, dummy.matrix); bushes.setColorAt(bi, tmpColor.setHex(rnd() < 0.5 ? 0x4A8A6C : 0x5E9A4A));
    }
    for (var fi = 0; fi < flowers.count; fi++) {
      var fx, fz, ok = false;
      for (var tr = 0; tr < 8 && !ok; tr++) { fx = -60 + rnd() * 110; fz = -135 + rnd() * 160; ok = distTo(roadPts, fx, fz) > 4.6 && distTo(streamPts, fx, fz) > 2.6 && heightAt(fx, fz) < 0.3; }
      dummy.position.set(fx, 0.12, fz); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(ok ? 0.7 + rnd() * 0.6 : 0.0001); dummy.updateMatrix();
      flowers.setMatrixAt(fi, dummy.matrix); flowers.setColorAt(fi, tmpColor.setHex(flowerCols[Math.floor(rnd() * flowerCols.length)]));
    }
    scene.add(bushes, flowers);
    var rocks = new T.InstancedMesh(new T.DodecahedronGeometry(0.8, 0), std(0x9AA1A8, { flatShading: true }), 30);
    for (var ri = 0; ri < 30; ri++) {
      var rp = streamPts[Math.floor(rnd() * streamPts.length)];
      dummy.position.set(rp.x + (rnd() - 0.5) * 7, 0.15, rp.z + (rnd() < 0.5 ? -2.4 : 2.4)); dummy.rotation.set(rnd(), rnd(), rnd()); dummy.scale.set(0.5 + rnd(), 0.4 + rnd() * 0.4, 0.5 + rnd()); dummy.updateMatrix(); rocks.setMatrixAt(ri, dummy.matrix);
    }
    rocks.castShadow = true; scene.add(rocks);

    /* ---------- ducks on the stream ---------- */
    var ducks = [0, 1, 2].map(function (k) {
      var g = new T.Group(), body = std(k ? 0xF6EEDD : 0x6B4A2E, { roughness: 0.6 });
      var b = new T.Mesh(new T.SphereGeometry(0.35, 12, 8), body); b.scale.set(1, 0.7, 1.4); g.add(b);
      var head = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), std(k ? 0xF6EEDD : 0x2F6B52)); head.position.set(0, 0.32, 0.38); g.add(head);
      var beak = new T.Mesh(new T.ConeGeometry(0.06, 0.18, 6), std(0xF2A33A)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.3, 0.6); g.add(beak);
      scene.add(g); g.userData.u = 0.36 + k * 0.025;
      return g;
    });

    /* ---------- our store, parking, people ---------- */
    place(J.store(), 15, 0, -51, 0);
    var lotMat = std(0x6B7280, { roughness: 0.9 });
    var lot = new T.Mesh(new T.PlaneGeometry(15, 7), lotMat); lot.rotation.x = -Math.PI / 2; lot.position.set(15.5, 0.08, -43.3); lot.receiveShadow = true; scene.add(lot);
    var drive = new T.Mesh(new T.PlaneGeometry(7, 4.6), lotMat); drive.rotation.set(-Math.PI / 2, 0, -0.35); drive.position.set(4.6, 0.085, -45); drive.receiveShadow = true; scene.add(drive);
    [14.6, 17.6, 23].forEach(function (x) { var line = new T.Mesh(new T.PlaneGeometry(0.12, 4.2), paint); line.rotation.x = -Math.PI / 2; line.position.set(x, 0.09, -42.4); scene.add(line); });
    place(J.van(), 21, 0.08, -42.2, Math.PI).scale.setScalar(0.92);
    place(J.person(0xF3F4F1, { apron: 0x0F4C3A, hair: 0x2B1D14 }), 8.8, 0, -45.4, 0.5);
    var shopper = place(J.person(0xC8892B, { hair: 0x6B4A2E, pants: 0x3E4C66 }), 18.4, 0, -44.8, -0.6);
    var basket = new T.Mesh(new T.BoxGeometry(0.45, 0.3, 0.3), std(0xA9773F)); basket.position.set(0.32, 0.72, 0.1); shopper.add(basket);
    lamp(15, 4, -44.5, 2.2, 26);
    place(J.signpost(['Olive & Oat Market', 'Fresh in 30 min'], { logo: true }), -28, 0, -22, 1.1);

    /* ---------- the village and the customer's house ---------- */
    function glowMat(day, night, rough) { var m = new T.MeshStandardMaterial({ color: day, roughness: rough || 0.15, emissive: 0x000000 }); m.userData.night = night; J.glowMats.push(m); return m; }
    var villageWindow = glowMat(0xA9CBD8, 0xFFB65C), windowGlow = glowMat(0xA9CBD8, 0xFFC46B);
    HOUSES.forEach(function (h) { place(J.house(h[2], h[3], { windowMat: villageWindow }), h[0], 0, h[1], h[4]); });
    var inside = new T.MeshStandardMaterial({ color: 0x3B2A20, emissive: 0x000000, roughness: 0.8 }); inside.userData.night = 0xC98A4A; J.glowMats.push(inside);
    var porch = new T.MeshStandardMaterial({ color: 0xF3E7C4, emissive: 0x000000 }); porch.userData.night = 0xFFD38A; J.glowMats.push(porch);
    var home = place(J.house(0xF1E4CC, 0x7A4A36, { door: 0xB8432F, windowMat: windowGlow, insideMat: inside, lampMat: porch }), 17, 0, -115, 0);
    place(J.mailbox(), 20.6, 0, -110.6, -0.3);
    var homeLight = lamp(17.9, 2.6, -110.5, 1.6, 14);
    // picket fence and a garden in front of the house
    (function () {
      var white = std(0xF7F5EF), pickets = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.9, 0.06), white, 26), k = 0;
      for (var i = 0; i < 13; i++) {
        [13.4 + i * 0.25, 18.9 + i * 0.25].forEach(function (x) { dummy.position.set(x, 0.45, -109.6); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); pickets.setMatrixAt(k++, dummy.matrix); });
      }
      pickets.castShadow = true; scene.add(pickets);
      [[14.3, 0.62], [19.8, 0.62]].forEach(function (r) { var rail = new T.Mesh(new T.BoxGeometry(3.3, 0.08, 0.05), white); rail.position.set(r[0] + 0.25, r[1], -109.62); scene.add(rail); });
      var path = new T.Mesh(new T.PlaneGeometry(1.4, 2.4), std(0xC9C2B4)); path.rotation.x = -Math.PI / 2; path.position.set(17, 0.07, -110.6); scene.add(path);
      [[14, -111.2], [15.2, -111.4], [19, -111.3], [20.2, -111]].forEach(function (b, i) { var bush = new T.Mesh(new T.IcosahedronGeometry(0.55, 1), std(i % 2 ? 0x4A8A6C : 0x5E9A4A, { flatShading: true })); bush.position.set(b[0], 0.45, b[1]); bush.castShadow = true; scene.add(bush); });
    })();
    // chimney steam: "before the kettle boils"
    var chimney = home.userData.chimney.clone().add(home.position), puffs = [];
    for (var pf = 0; pf < 8; pf++) {
      var puff = new T.Mesh(new T.IcosahedronGeometry(0.35, 1), new T.MeshStandardMaterial({ color: 0xF3F4F1, transparent: true, opacity: 0.8, roughness: 1, flatShading: true, depthWrite: false }));
      puff.userData.phase = pf / 8; scene.add(puff); puffs.push(puff);
    }

    /* ---------- street furniture along the road ---------- */
    var bulb = new T.MeshStandardMaterial({ color: 0xF3E7C4, emissive: 0x000000 }); bulb.userData.night = 0xFFD38A; J.glowMats.push(bulb);
    var poolTex = J.canvasTex(128, 128, function (x) { var gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,120,0.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); });
    var poolMat = new T.MeshBasicMaterial({ map: poolTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    var pools = new T.Group(); scene.add(pools);
    var lp = new T.Vector3(), lt = new T.Vector3();
    for (var u = 0.12; u < 0.96; u += 0.075) {
      road.getPointAt(u, lp); road.getTangentAt(u, lt);
      var nrm = new T.Vector3(-lt.z, 0, lt.x).normalize(), sideSign = Math.round(u * 40) % 2 ? 1 : -1;
      if (distTo(camLow, lp.x + nrm.x * 4.3 * sideSign, lp.z + nrm.z * 4.3 * sideSign) < 7) continue;
      var post = J.lamp(bulb);
      place(post, lp.x + nrm.x * 4.3 * sideSign, 0, lp.z + nrm.z * 4.3 * sideSign, Math.atan2(nrm.z * sideSign, -nrm.x * sideSign));
      var pool = new T.Mesh(new T.PlaneGeometry(7, 7), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(lp.x + nrm.x * 3.3 * sideSign, 0.16, lp.z + nrm.z * 3.3 * sideSign); pools.add(pool);
    }
    var s30u = 0.84, s30 = road.getPointAt(s30u), s30t = road.getTangentAt(s30u);
    place(J.sign30(), s30.x - s30t.z * 4.6, 0, s30.z + s30t.x * 4.6, Math.atan2(-s30t.x, -s30t.z));

    /* ---------- the delivery van, its driver and the courier ---------- */
    var van = J.van(); scene.add(van);
    var beamMat = new T.MeshBasicMaterial({ color: 0xFFE9B0, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    var beams = new T.Group(); van.add(beams);
    [-0.72, 0.72].forEach(function (x) { var cone = new T.Mesh(new T.ConeGeometry(1.4, 7, 16, 1, true), beamMat); cone.rotation.x = -Math.PI / 2 - 0.08; cone.position.set(x, 0.7, 5.9); beams.add(cone); });
    var vanLight = lamp(0, 1.2, 0, 1.8, 18);
    var courier = J.person(0x0F4C3A, { cap: 0x0F4C3A, hair: 0x2B1D14 }); scene.add(courier);
    var carried = J.bag(); carried.scale.setScalar(0.55); carried.position.set(0, 0.62, 0.34); courier.add(carried);
    courier.userData.arms.forEach(function (a) { a.rotation.x = -0.9; });
    var customer = place(J.person(0xB79CED, { hair: 0x6B4A2E, pants: 0x3E4C66 }), 17, 0.3, -111.85, 0);
    customer.visible = false;
    var doorstep = new T.Vector3(17.4, 0.08, -110.75);

    /* ---------- sky life: clouds and a flock of birds ---------- */
    var clouds = [];
    for (var c = 0; c < 12; c++) { var cl = J.cloud(c); cl.position.set(-150 + rnd() * 300, 42 + rnd() * 22, -200 + rnd() * 240); cl.scale.setScalar(1 + rnd()); scene.add(cl); clouds.push(cl); }
    var birds = [];
    for (var bd = 0; bd < 7; bd++) { var bird = J.bird(); bird.userData.off = bd; scene.add(bird); birds.push(bird); }

    /* ---------- floating food over the first view (tap to add to the basket) ---------- */
    var food = [
      ['apples', 'apple', 0.18, 0.4, 16], ['oranges', 'orange', 0.5, 0.6, 21], ['lemons', 'lemon', 0.8, 0.3, 18],
      ['carrots', 'carrot', 0.33, -0.05, 14], ['avocado', 'avocado', 0.63, -0.3, 16], ['croissants', 'croissant', 0.14, -0.55, 17],
      ['milk', 'milk', 0.86, -0.6, 20], ['grapes', 'grapes', 0.38, 0.72, 24], ['strawberries', 'strawberry', 0.93, 0.68, 22],
      ['bananas', 'bananas', 0.02, 0.16, 19], ['cheddar', 'cheese', 0.45, -0.7, 18], ['sourdough', 'sourdough', 0.72, 0.06, 23], ['tomatoes', 'tomato', -0.16, 0.66, 25]
    ];
    var foodTall = { apples: [-0.6, -0.5, 17], oranges: [0.1, -0.42, 22], strawberries: [0.65, -0.55, 18], carrots: [-0.25, -0.82, 16], avocado: [0.5, -0.88, 18], croissants: [-0.75, -0.9, 19] };
    var floaters = food.map(function (f, i) {
      var g = J[f[1]](); g.scale.setScalar(1.5);
      g.userData = { id: f[0], spot: f.slice(2), phase: i * 1.7, spin: 0, base: new T.Vector3() };
      scene.add(g);
      return g;
    });
    function placeFloaters() {
      var c0 = camPath.getPoint(0), l0 = lookPath.getPoint(0);
      var fwd = l0.clone().sub(c0).normalize(), right = new T.Vector3().crossVectors(fwd, new T.Vector3(0, 1, 0)).normalize(), up = new T.Vector3().crossVectors(right, fwd);
      var th = Math.tan(T.MathUtils.degToRad(camera.fov / 2)), tall = camera.aspect < 1;
      floaters.forEach(function (g) {
        var spot = tall ? foodTall[g.userData.id] : g.userData.spot;
        g.visible = !!spot;
        if (!spot) return;
        g.userData.base.copy(c0).addScaledVector(fwd, spot[2]).addScaledVector(right, spot[0] * spot[2] * th * camera.aspect).addScaledVector(up, spot[1] * spot[2] * th);
        g.position.copy(g.userData.base);
      });
    }

    /* ---------- day and night (follows the site's theme switch) ---------- */
    var THEMES = {
      light: { skyTop: '#D9E9F0', skyBottom: '#F2F7F5', disc: 0xFFF2C6, discPos: [60, 90, 35], hs: 0xFFF7E8, hg: 0x7A9A6A, hi: 0.68, sun: 0.85, sc: 0xFFE7C2, ground: 0xffffff, field: 0xffffff, crown: 0xffffff, water: 0x6FB3D2, road: '#2A323C', kerb: '#9CA3AF', line: '#F8F7F4', cloud: 0xFFFFFF, night: false },
      dark: { skyTop: '#0E1A2B', skyBottom: '#1B2B36', disc: 0xE9E6D8, discPos: [-70, 80, -20], hs: 0x5A6A9A, hg: 0x1A2420, hi: 0.42, sun: 0.28, sc: 0xA9B6E0, ground: 0x4A5A66, field: 0x55606A, crown: 0x5A6A70, water: 0x1D3B55, road: '#111519', kerb: '#4B5563', line: '#6B7280', cloud: 0x2B3946, night: true }
    };
    var isNight = false, themeKey = null;
    function applyTheme() {
      var key = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      if (key === themeKey) return;
      themeKey = key;
      var P = THEMES[key];
      // colours from the design tokens in css/style.css (they already follow data-theme)
      var skyBottom = css('--art-sky-bottom', P.skyBottom);
      skyU.top.value.set(css('--art-sky-top', P.skyTop)); skyU.bottom.value.set(skyBottom); scene.fog.color.set(skyBottom);
      discMat.color.setHex(P.disc); haloMat.color.setHex(P.disc); haloMat.opacity = P.night ? 0.12 : 0.25;
      sun.position.set(P.discPos[0], P.discPos[1], P.discPos[2]); sun.intensity = P.sun; sun.color.setHex(P.sc);
      hemi.color.setHex(P.hs); hemi.groundColor.setHex(P.hg); hemi.intensity = P.hi;
      groundMat.color.setHex(P.ground); crownMat.color.setHex(P.crown); fieldMats.forEach(function (m) { m.color.setHex(P.field); });
      water.color.setHex(P.water); asphalt.color.set(css('--art-road', P.road)); kerb.color.set(css('--art-road-edge', P.kerb)); paint.color.set(css('--art-road-line', P.line));
      clouds.forEach(function (cl) { cl.userData.mat.color.setHex(P.cloud); });
      J.glowMats.forEach(function (m) { m.emissive.setHex(P.night ? m.userData.night : 0x000000); });
      nightLights.forEach(function (l) { l.intensity = P.night ? l.userData.power : 0; });
      stars.visible = P.night; pools.visible = P.night; beams.visible = P.night;
      isNight = P.night;
    }
    new MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    /* ---------- size ---------- */
    function resize() {
      var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      gl.setSize(w, h, false);
      camera.aspect = w / h; camera.fov = w < 700 ? 58 : 40; camera.updateProjectionMatrix();
      var tall = camera.aspect < 0.8; camPath = tall ? camTall : camWide; lookPath = tall ? lookTall : lookWide;
      placeFloaters();
    }
    window.addEventListener('resize', resize);
    resize(); applyTheme();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { J.repaint.forEach(function (paintTex) { paintTex(); }); });

    /* ---------- tap the floating food ---------- */
    var ray = new T.Raycaster(), ndc = new T.Vector2(), mouse = { x: 0, y: 0 }, cur = 0;
    function hit(e) {
      var r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var h = ray.intersectObjects(floaters.filter(function (f) { return f.visible; }), true)[0];
      if (!h) return null;
      var o = h.object; while (o.parent && !o.userData.id) o = o.parent;
      return o.userData.id ? o : null;
    }
    canvas.addEventListener('pointermove', function (e) {
      mouse.x = e.clientX / window.innerWidth - 0.5; mouse.y = e.clientY / window.innerHeight - 0.5;
      canvas.style.cursor = cur < 0.2 && hit(e) ? 'pointer' : '';
    });
    canvas.addEventListener('click', function (e) {
      if (cur > 0.2) return;
      var o = hit(e);
      if (o && OO.cart) { o.userData.spin = 16; OO.cart.add(o.userData.id, 1, null); }
    });

    /* ---------- the loop ---------- */
    var vA = new T.Vector3(), vB = new T.Vector3(), vanPrev = new T.Vector3(), courierFrom = new T.Vector3(), lastU = 0, lastSpeed = 0;
    var last = performance.now(), time = 0, mx = 0, my = 0, firstFrame = true;
    sceneRunning = true;
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var adt = reduce ? 0 : dt;   // ambient motion stops when the visitor prefers reduced motion
      var pr = progress();
      updateCards(pr.p);
      if (pr.top > window.innerHeight || pr.bottom < 0) return;   // off screen: skip the work
      time += reduce ? 0 : dt;
      var target = reduce ? Math.round(pr.p * 4) / 4 : pr.p;
      cur += reduce ? target - cur : (target - cur) * (1 - Math.exp(-dt * 4.5));

      // camera along its path, with a little mouse parallax
      mx += (mouse.x - mx) * 0.05; my += (mouse.y - my) * 0.05;
      camPath.getPoint(cur, vA); lookPath.getPoint(cur, vB);
      camera.position.copy(vA);
      if (!reduce) { camera.position.x += mx * 1.6; camera.position.y -= my; }
      camera.lookAt(vB);
      sky.position.copy(camera.position);
      disc.position.copy(sun.position).normalize().multiplyScalar(520).add(camera.position); disc.lookAt(camera.position);

      // van: parked at the store, then along the road to the house
      var u = smooth(0.42, 0.97, cur);
      vanRoute.getPointAt(Math.min(u, 0.999), vA); vanRoute.getPointAt(Math.min(u + 0.002, 1), vB);
      var speed = (u - lastU) / Math.max(dt, 0.001);
      van.position.set(vA.x, 0.08 + (u > 0.001 && u < 0.999 && !reduce ? Math.abs(Math.sin(time * 14)) * 0.03 : 0), vA.z);
      van.lookAt(vB.x, van.position.y, vB.z);
      var moved = van.position.distanceTo(vanPrev); vanPrev.copy(van.position);
      van.userData.wheels.forEach(function (w) { w.rotation.x += moved / van.userData.radius; });
      var braking = lastSpeed - speed > 0.002 ? 1 : 0; lastSpeed = speed; lastU = u;
      van.userData.tail.emissive.setHex(isNight || braking ? 0xFF3B30 : 0x000000);
      van.localToWorld(vanLight.position.set(0, 1.2, 3.4));

      // courier walks the bag to the door, the door opens
      var walk = smooth(0.88, 0.985, cur);
      courier.visible = cur > 0.87;
      van.localToWorld(courierFrom.set(-1.6, 0, 0.6));
      courier.position.lerpVectors(courierFrom, doorstep, walk); courier.position.y = 0.08;
      courier.lookAt(doorstep.x, courier.position.y, doorstep.z);
      var stride = walk > 0 && walk < 1 && !reduce ? Math.sin(time * 9) * 0.5 : 0;
      courier.userData.legs[0].rotation.x = stride; courier.userData.legs[1].rotation.x = -stride;
      var open = smooth(0.95, 1, cur);
      home.userData.door.rotation.y = -1.25 * open;
      customer.visible = open > 0.4;

      // floating food, windmill, clouds, birds, ducks, steam
      floaters.forEach(function (g) {
        var d = g.userData; d.spin *= 0.94;
        g.rotation.y += adt * 0.45 + dt * d.spin;
        g.rotation.x = Math.sin(time * 0.7 + d.phase) * 0.3;
        g.position.y = d.base.y + Math.sin(time * 1.2 + d.phase) * 0.45;
      });
      mill.userData.blades.rotation.z -= adt * 0.8;
      clouds.forEach(function (cl, i) { cl.position.x += adt * (0.6 + i * 0.05); if (cl.position.x > 170) cl.position.x = -170; });
      birds.forEach(function (b) {
        var k = b.userData.off, ang = time * 0.12 + k * 0.09, rad = 60 + (k % 3) * 3;
        b.position.set(Math.cos(ang) * rad - 10, 34 + Math.sin(time + k) * 0.8 + (k % 2) * 1.5, Math.sin(ang) * rad - 50);
        b.rotation.y = -ang;
        var flap = Math.sin(time * 8 + k) * 0.6;
        b.userData.wings[0].rotation.z = flap; b.userData.wings[1].rotation.z = -flap;
      });
      ducks.forEach(function (dk, i) {
        var du = (dk.userData.u + time * 0.0016) % 1;
        stream.getPointAt(du, vA); stream.getPointAt(Math.min(du + 0.002, 1), vB);
        dk.position.set(vA.x + (i - 1) * 0.6, 0.12 + Math.sin(time * 2 + i) * 0.03, vA.z); dk.lookAt(vB.x + (i - 1) * 0.6, dk.position.y, vB.z);
      });
      puffs.forEach(function (pf) {
        var t = (pf.userData.phase + time * 0.18) % 1;
        pf.position.set(chimney.x + Math.sin(t * 6 + pf.userData.phase * 9) * 0.3, chimney.y + t * 3.4, chimney.z - t * 0.8);
        pf.scale.setScalar(0.5 + t * 1.6); pf.material.opacity = (1 - t) * 0.75;
        pf.visible = !reduce;
      });

      gl.render(scene, camera);
      if (firstFrame) { firstFrame = false; setGoal(100); }
    }
    setGoal(90);
    requestAnimationFrame(frame);
  }
})();
