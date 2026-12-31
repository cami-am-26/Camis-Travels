/* A globe drawn on a canvas. It shows each trip as a connected route, turns with a drag and zooms in on one trip. */
const MODES = { plane: { name: 'Plane', glow: '#8ff0e4' }, car: { name: 'Car', glow: '#ff8a9b' }, other: { name: 'Other', glow: '#f2b85e' } };
function makeGlobe(cv, onPick) {
  const x = cv.getContext('2d'), proj = d3.geoOrthographic().clipAngle(90).precision(.5), path = d3.geoPath(proj, x), all = WORLD.objects.countries;
  const land = topojson.merge(WORLD, all.geometries), edges = topojson.mesh(WORLD, all, (a, b) => a !== b), grid = d3.geoGraticule().step([30, 30])();
  const still = matchMedia('(prefers-reduced-motion:reduce)'), stars = Array.from({ length: 90 }, (_, i) => [(i * 0.61803) % 1, (i * 0.75487) % 1, .5 + (i * 7 % 10) / 12]);
  let w = 0, h = 0, now = { c: [-60, 12], k: 1 }, trips = [], focus = 0, frame = 0, hits = [], ready = false;
  const base = () => Math.min(w * .45, h * .42), mid = () => [w / 2, h * .47];
  const at = p => [p.lng, p.lat], shown = () => focus ? trips.filter(t => t.id === focus) : trips;
  function aim() {
    const ps = shown().flatMap(t => t.points.map(at)); if (!ps.length) return { c: [-60, 12], k: 1 };
    const c = d3.geoCentroid({ type: 'MultiPoint', coordinates: ps }), far = Math.max(...ps.map(p => d3.geoDistance(c, p)));
    return isNaN(c[0]) ? now : { c: [c[0], Math.max(-55, Math.min(60, c[1]))], k: focus ? Math.max(1, Math.min(22, .3 * Math.min(w, h) / (base() * Math.max(.004, Math.sin(Math.min(far, 1.5)))))) : 1 };
  }
  function draw() {
    if (!w) return; const [cx, cy] = mid(), R = base() * now.k, dpr = cv.width / w; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    proj.translate([cx, cy]).scale(R).rotate([-now.c[0], -now.c[1]]).clipExtent([[-20, -20], [w + 20, h + 20]]);
    x.fillStyle = '#ffffff'; stars.forEach(([a, b, s]) => { x.globalAlpha = s * .5; x.fillRect(a * w, b * h, s * 1.6, s * 1.6); }); x.globalAlpha = 1;
    if (now.k < 3) { const g = x.createRadialGradient(cx, cy, R * .96, cx, cy, R * 1.11); g.addColorStop(0, '#7fd8cf66'); g.addColorStop(1, '#7fd8cf00'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 1.11, 0, 7); x.fill(); }
    const sea = x.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R); sea.addColorStop(0, '#17595b'); sea.addColorStop(1, '#0a2b30');
    x.beginPath(); path({ type: 'Sphere' }); x.fillStyle = sea; x.fill();
    x.beginPath(); path(grid); x.strokeStyle = '#ffffff12'; x.lineWidth = 1; x.stroke();
    x.beginPath(); path(land); x.fillStyle = '#4fa79e'; x.fill();
    x.beginPath(); path(edges); x.strokeStyle = '#17595b'; x.lineWidth = Math.min(1.4, .6 + now.k * .1); x.stroke();
    x.lineCap = 'round'; hits = [];
    const on = shown();
    [true, false].forEach(back => on.forEach(t => t.legs.forEach(l => { if (!!l.back !== back || back && t.legs.length < 3) return; const s = { type: 'LineString', coordinates: [at(l.a), at(l.b)] };
      if (!back) { x.beginPath(); path(s); x.strokeStyle = '#16070c'; x.lineWidth = 6; x.setLineDash([]); x.stroke(); } x.beginPath(); path(s); x.strokeStyle = MODES[l.mode].glow; x.lineWidth = 2.5; x.setLineDash(l.back ? [2, 7] : []); x.stroke(); x.setLineDash([]); })));
    const front = p => d3.geoDistance(at(p), now.c) < Math.PI / 2 - .02, seen = new Set(), dots = [];
    on.forEach(t => t.points.forEach(p => { const id = p.name + p.lat; if (seen.has(id) || !front(p)) return; seen.add(id); const q = proj(at(p)); if (q[0] < -10 || q[0] > w + 10 || q[1] < -10 || q[1] > h + 10) return; dots.push({ p, q, t }); }));
    dots.sort((a, b) => a.p.start - b.p.start).slice().reverse().forEach(({ p, q, t }) => { x.beginPath(); x.arc(q[0], q[1], p.start ? 4.5 : 6, 0, 7); x.fillStyle = p.start ? '#16070c' : '#fffdfa'; x.fill(); x.lineWidth = p.start ? 2.5 : 3; x.strokeStyle = p.start ? '#fffdfa' : '#9b2247'; x.stroke(); if (!p.start) hits.push({ q, t }); });
    /* names: to the right, or to the left when there is no room; skipped when they would touch another one */
    x.font = '700 14px Figtree,sans-serif'; x.textBaseline = 'middle'; const boxes = dots.map(d => [d.q[0] - 7, d.q[1] - 7, d.q[0] + 7, d.q[1] + 7]);
    dots.forEach(({ p, q }) => { const tw = x.measureText(p.name).width;
      for (const [lx, ly] of [[q[0] + 13, q[1]], [q[0] - 13 - tw, q[1]], [q[0] - tw / 2, q[1] + 20], [q[0] - tw / 2, q[1] - 20]]) { const b = [lx - 3, ly - 10, lx + tw + 3, ly + 10];
        if (b[0] < 6 || b[2] > w - 6 || b[1] < 6 || b[3] > h - 6 || boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
        boxes.push(b); x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = '#16070ccc'; x.strokeText(p.name, lx, ly); x.fillStyle = '#fffdfa'; x.fillText(p.name, lx, ly); break; } });
  }
  const paint = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };
  function fly(to) {
    cancelAnimationFrame(frame); if (still.matches || !w) { now = to; return paint(); }
    const from = { ...now }, turn = d3.geoInterpolate(from.c, to.c), t0 = performance.now(), long = 1100;
    const step = t => { const u = Math.min(1, Math.max(0, (t - t0) / long)), e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2; now = { c: turn(e), k: from.k * (to.k / from.k) ** e }; draw(); if (u < 1) frame = requestAnimationFrame(step); }; frame = requestAnimationFrame(step);
  }
  new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (!r.width || (r.width === w && r.height === h)) return; w = r.width; h = r.height; const d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; now = ready ? aim() : now; draw(); }).observe(cv);
  let grab = null;
  cv.addEventListener('pointerdown', e => { grab = { x: e.clientX, y: e.clientY, c: [...now.c], moved: 0 }; cv.setPointerCapture(e.pointerId); cancelAnimationFrame(frame); });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); if (!grab) { cv.style.cursor = near(e, r) ? 'pointer' : 'grab'; return; } const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.moved = Math.max(grab.moved, Math.hypot(dx, dy)); if (grab.moved < 4) return; const s = 57.3 / (base() * now.k); now = { ...now, c: [grab.c[0] - dx * s, Math.max(-85, Math.min(85, grab.c[1] + dy * s))] }; cv.style.cursor = 'grabbing'; paint(); });
  const near = (e, r) => hits.map(v => ({ t: v.t, d: Math.hypot(v.q[0] - (e.clientX - r.left), v.q[1] - (e.clientY - r.top)) })).filter(v => v.d < 24).sort((a, b) => a.d - b.d)[0];
  cv.addEventListener('pointerup', e => { const g = grab; grab = null; if (g && g.moved < 6) { const v = near(e, cv.getBoundingClientRect()); if (v) onPick(v.t.id); } });
  cv.addEventListener('pointercancel', () => grab = null);
  document.fonts?.ready.then(paint);
  return { set(list, id) { trips = list; focus = id; const to = aim(); if (!ready) { ready = true; now = { c: [to.c[0] - 70, to.c[1]], k: .92 }; } fly(to); } };
}
