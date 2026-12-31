/* Cami's Travels */
const KINDS = ['Do', 'See', 'Eat', 'Buy'], BY = ['Plane', 'Train', 'Bus', 'Car', 'Boat'];
let tables = null, trips = [], stops = [], meals = [], view = { n: 'home' }, form = null, kind = 'All', err = '', busy = false, armed = false;

/* ---------- data ---------- */
async function load() {
  tables = await loadAll();
  const by = (rows, k) => rows.reduce((m, r) => (m[r[k]] ??= []).push(r) && m, {}), pos = (a, b) => a.position - b.position;
  const city = Object.fromEntries(tables.cities.map(c => [c.id, c])), tips = by(tables.tips, 'place_id'), pics = by(tables.photos, 'place_id'), rpics = by(tables.photos, 'review_id');
  trips = tables.trips.map(t => ({ id: t.id, name: t.name, from: city[t.start_city_id] || null }));
  stops = tables.places.map(p => { const c = city[p.city_id];
    return { id: p.id, trip: p.trip_id, cityId: c.id, city: c.name, country: c.country, lat: c.lat, lng: c.lng, date: p.month.slice(0, 7), position: p.position, by: p.arrived_by || '', summary: p.summary,
      tips: (tips[p.id] || []).sort(pos).map(t => ({ k: t.kind, n: t.name, t: t.advice })), photos: (pics[p.id] || []).sort(pos) }; });
  const rest = Object.fromEntries(tables.restaurants.map(r => [r.id, r]));
  meals = tables.reviews.map(r => ({ id: r.id, name: rest[r.restaurant_id].name, cityId: rest[r.restaurant_id].city_id, rating: r.rating, date: r.month, photo: (rpics[r.id] || []).sort(pos)[0] })).sort((a, b) => b.rating - a.rating || b.date.localeCompare(a.date));
  $('add').hidden = !owner;
}
const stop = id => stops.find(s => s.id === id), trip = id => trips.find(t => t.id === id);
const stopsOf = t => stops.filter(s => s.trip === t).sort((a, b) => a.date.localeCompare(b.date) || a.position - b.position);
const same = (a, b) => a.cityId === b.cityId;
const span = ss => { const a = when(ss[0].date), b = when(ss.at(-1).date); return a === b ? a : a + ' to ' + b; };
/* straight-line distance of every leg made by plane, plus the flight home when the trip began with one */
const km = (a, b) => { const q = Math.PI / 180, h = Math.sin((b.lat - a.lat) * q / 2) ** 2 + Math.cos(a.lat * q) * Math.cos(b.lat * q) * Math.sin((b.lng - a.lng) * q / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const flown = () => trips.reduce((sum, t) => { const ss = stopsOf(t.id), h = t.from; let at = h; for (const s of ss) { if (at && s.by === 'Plane') sum += km(at, s); at = s; } return sum + (h && ss[0]?.by === 'Plane' ? km(at, h) : 0); }, 0);
const newest = () => trips.filter(t => stopsOf(t.id).length).sort((a, b) => stopsOf(b.id)[0].date.localeCompare(stopsOf(a.id)[0].date) || b.id - a.id);
const countries = () => [...new Set(stops.map(s => s.country))].sort();

/* ---------- map ---------- */
const wide = () => innerWidth >= 760;
const map = baseMap('map');
if (wide()) L.control.zoom({ position: 'bottomright' }).addTo(map);
/* on a phone the map fills only the part above the panel */
const size = () => { const h = wide() ? '0px' : Math.max(0, Math.min($('panel').offsetHeight, innerHeight * .62) - 22) + 'px'; if ($('map').style.bottom !== h) $('map').style.bottom = h; map.invalidateSize({ pan: false }); };
size(); new ResizeObserver(size).observe($('panel')); addEventListener('resize', size);
/* country names, only where the country is wide enough on screen */
const names = geo.features.map(f => { const ps = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; let best = null;
  for (const p of ps) { let a = 0, x = 0, y = 0; const r = p[0]; for (let i = 0; i < r.length - 1; i++) { const c = r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; a += c; x += (r[i][0] + r[i + 1][0]) * c; y += (r[i][1] + r[i + 1][1]) * c; }
    const xs = r.map(q => q[0]); if (a && (!best || Math.abs(a) > best.a)) best = { a: Math.abs(a), lat: y / (3 * a), lng: x / (3 * a), w: Math.max(...xs) - Math.min(...xs) }; }
  return best && { ...best, name: f.properties.name }; }).filter(Boolean);
const nameLayer = L.layerGroup().addTo(map), pins = L.layerGroup().addTo(map);
let line = null, ghost = null;
const label = () => { nameLayer.clearLayers(); const z = map.getZoom(), px = 256 * 2 ** z / 360, b = map.getBounds().pad(.2); $('map').classList.toggle('near', z >= 4.5); if (z >= STREETS) return;
  names.forEach(c => { if (c.w * px > c.name.length * 7.5 + 14 && b.contains([c.lat, c.lng])) L.marker([c.lat, c.lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'ctry', html: esc(c.name), iconSize: null }) }).addTo(nameLayer); }); };
const PIN = '<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 38.5C12 31 2 24 2 14.5a13 13 0 0 1 26 0C28 24 18 31 15 38.5z"/><circle cx="15" cy="14.5" r="5"/></svg>';
const icon = (name, c = '', k = 0) => L.divIcon({ className: 'pin ' + c, html: (k ? PIN.replace(/<circle.*?>/, `<text x="15" y="20">${k}</text>`) : PIN) + `<span>${esc(name)}</span>`, iconSize: [30, 40], iconAnchor: [15, 39] });
function drawPins() {
  pins.clearLayers(); line?.remove(); line = null; ghost?.remove(); ghost = null;
  const on = view.n === 'place' ? stop(view.id) : null, t = view.n === 'trip' ? view.id : on?.trip, route = t ? stopsOf(t) : [], seen = new Set(), groups = [], px = s => map.project([s.lat, s.lng]);
  [...stops].sort((a, b) => b.date.localeCompare(a.date)).forEach(s => {
    if (seen.has(s.cityId)) return; seen.add(s.cityId);
    const here = !!on && same(on, s), solo = here || route.some(r => same(r, s)), far = g => px(g.ss[0]).distanceTo(px(s)), g = !solo && groups.filter(g => !g.solo && far(g) < 32).sort((a, b) => far(a) - far(b))[0];
    g ? g.ss.push(s) : groups.push({ ss: [s], solo, here }); });
  groups.forEach(({ ss, solo, here }) => { const s = ss[0], many = ss.length > 1;
    const m = L.marker(many ? L.latLngBounds(ss.map(x => [x.lat, x.lng])).getCenter() : [s.lat, s.lng], { icon: many ? icon(ss.map(x => x.city).join(', '), '', ss.length) : icon(s.city, here ? 'on' : solo ? 'leg' : ''), zIndexOffset: here ? 1000 : 0, riseOnHover: true }).addTo(pins);
    m.getElement().setAttribute('aria-label', many ? count(ss.length, 'place') + ': ' + ss.map(x => x.city).join(', ') : s.city + ', ' + s.country);
    m.on('click keypress', e => { if (e.type !== 'click' && e.originalEvent.key !== 'Enter') return; if (view.n === 'form') return; many ? fit(ss, 12) : go({ n: 'place', id: s.id }); }); });
  if (route.length > 1) line = L.polyline(route.map(s => [s.lat, s.lng]), { color: css('--ink'), weight: 3, dashArray: '2 9', lineCap: 'round', interactive: false }).addTo(map);
  if (view.n === 'form' && form.lat != null) ghost = L.marker([form.lat, form.lng], { icon: icon(form.city || 'New place', 'on'), zIndexOffset: 2000, interactive: false }).addTo(map);
}
/* keep the target clear of the panel */
const pad = () => wide() ? { paddingTopLeft: [470, 60], paddingBottomRight: [60, 60] } : { paddingTopLeft: [28, 110], paddingBottomRight: [28, 46] };
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Leaflet ignores a move that starts during a zoom, so the last one waits its turn */
let waiting = null;
const fit = (ss, z = 6) => { if (!ss.length) return; if (map._animatingZoom) { waiting = [ss, z]; return; } map.fitBounds(L.latLngBounds(ss.map(s => [s.lat, s.lng])), { ...pad(), maxZoom: z, animate: !still }); };
map.on('zoomend', () => setTimeout(() => { if (waiting) { const w = waiting; waiting = null; fit(...w); } }));
map.on('zoomend moveend', label); map.on('zoomend', drawPins);
map.on('click', e => { if (view.n !== 'form' || busy) return; form.lat = +e.latlng.lat.toFixed(5); form.lng = +e.latlng.lng.toFixed(5); err = ''; render(true); });

/* ---------- screens ---------- */
const blank = '<div class="blank" aria-hidden="true"><svg width="30" height="40" viewBox="0 0 30 40"><path fill="currentColor" d="M15 38.5C12 31 2 24 2 14.5a13 13 0 0 1 26 0C28 24 18 31 15 38.5z"/></svg></div>';
const cover = s => s?.photos[0] ? `<img src="${esc(thumbUrl(s.photos[0]))}" alt="" loading="lazy">` : blank;
const tripRow = t => { const ss = stopsOf(t.id); return `<button class="trip" data-go="${ss.length > 1 ? 'trip' : 'place'}" data-id="${ss.length > 1 ? t.id : ss[0].id}">${cover(ss.find(s => s.photos[0]))}<span><h3>${esc(t.name)}</h3><span class="mut">${ss.length > 1 ? count(ss.length, 'place') + ', ' : ''}${span(ss)}</span></span></button>`; };
const tipRow = (t, s) => `<${s ? `button data-go="place" data-id="${s.id}"` : 'div'} class="tip"><b>${t.k}</b><span><h3>${esc(t.n)}</h3><span class="mut">${s ? esc(s.city) + '. ' : ''}${esc(t.t)}</span></span></${s ? 'button' : 'div'}>`;
const routeList = (ss, cur) => `<ol class="route">${ss.map(s => `<li><button data-go="place" data-id="${s.id}" ${s.id === cur ? 'aria-current="true"' : ''}><i></i><span><h3>${esc(s.city)}</h3><span class="mut">${esc(s.country)}, ${when(s.date)}</span></span></button></li>`).join('')}</ol>`;
const mealRow = m => { const inner = `${m.photo ? `<img src="${esc(thumbUrl(m.photo))}" alt="" loading="lazy">` : blank}<span><h3>${esc(m.name)}</h3><span class="mut">${when(m.date)}</span></span><span class="rate" aria-label="${m.rating} out of 7">${m.rating}<small>/7</small></span>`;
  return CONFIG.foodUrl ? `<a class="trip food" style="color:inherit;text-decoration:none" href="${esc(CONFIG.foodUrl)}#/review/${m.id}">${inner}</a>` : `<div class="trip food">${inner}</div>`; };
const found = key => form.found?.key === key ? `<ul class="found">${form.found.list.map((x, i) => `<li><button type="button" data-a="pick" data-i="${i}">${esc(x.label)}</button></li>`).join('')}</ul>${form.found.list.length ? '<p class="mut">Search by OpenStreetMap</p>' : '<p class="mut">Nothing found. Check the spelling, or add the country.</p>'}` : '';
const V = {
  home: () => { const k = flown(), mi = k / 1.609344, num = x => Math.round(x).toLocaleString('en-US'), moon = k / 384400 * 100;
    const cities = new Set(stops.map(s => s.cityId)).size, tally = kind => stops.reduce((a, s) => a + s.tips.filter(t => t.k === kind).length, 0);
    return `<h1>Cami’s Travels</h1><div class="stats">${[[countries().length, 'country', 'countries'], [cities, 'city', 'cities'], [newest().length, 'trip', 'trips'], [tally('Do'), 'activity', 'activities'], [tally('Eat'), 'food spot', 'food spots']].map(([v, a, b]) => `<div><b>${v}</b><span>${v === 1 ? a : b}</span></div>`).join('')}</div>
    ${k ? `<section class="fly" aria-label="Distance flown"><div><b>${num(mi)} miles</b>flown, or ${num(k)} km</div><p>That’s ${k >= 4008 ? `${(k / 40075).toFixed(1)} times around the world, and ` : ''}${moon < 100 ? `${moon < 1 ? moon.toFixed(1) : Math.round(moon)}% of the way to the Moon` : `${(moon / 100).toFixed(1)} times the distance to the Moon`}.</p>
    <div class="moon" aria-hidden="true"><svg width="36" height="36" viewBox="0 0 36 36"><circle cx="18" cy="18" r="17" fill="#7fd8cf"/><path fill="#fdf5ea" d="M8 8q7-5 11 0t-3 8-8 3-5-3 5-8zM21 19q8-3 10 2t-7 10-6-5 3-7z"/></svg><i><i style="width:${Math.min(100, moon)}%"></i></i><svg width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="13" fill="#e8e6dc"/><g fill="#c4c2b6"><circle cx="10" cy="10" r="3"/><circle cx="18" cy="17" r="4"/><circle cx="9" cy="19" r="2"/></g></svg></div></section>` : ''}
    ${stops.length ? `<h2>Trips</h2>${newest().map(tripRow).join('')}` : '<div class="empty"><h2>The first trip is on its way</h2><p class="mut">Soon you’ll find photos, stories and tips here.</p></div>'}
    ${k ? '<p class="note">Distances are estimates: straight lines between cities, counting only flights.</p>' : ''}${ownerBox(tables)}`; },
  place: () => { const s = stop(view.id), ss = stopsOf(s.trip), others = stops.filter(o => o !== s && same(o, s)), ks = KINDS.filter(k => s.tips.some(t => t.k === k)), ate = meals.filter(m => m.cityId === s.cityId); if (kind !== 'All' && !ks.includes(kind)) kind = 'All';
    return `<button class="back" data-go="home">Home</button><h1>${esc(s.city)}</h1><p class="mut">${esc(s.country)}, ${when(s.date)}</p>
    ${s.photos.length ? `<div class="pics" tabindex="0" aria-label="Photos">${s.photos.map((p, i) => `<img src="${esc(photoUrl(p.path))}" alt="${esc(p.alt || `${s.city}, photo ${i + 1}`)}" ${i ? 'loading="lazy"' : ''}>`).join('')}</div>${s.photos.length > 1 ? `<p class="mut" style="margin:-6px 0 12px">${s.photos.length} photos. Swipe to see more.</p>` : ''}` : ''}
    <p style="margin-top:12px">${esc(s.summary).replace(/\n/g, '<br>')}</p>
    ${s.tips.length ? `<h2>My tips</h2>${ks.length > 1 ? `<div class="chips">${['All', ...ks].map(k => `<button data-k="${k}" aria-pressed="${k === kind}">${k}</button>`).join('')}</div>` : ''}${s.tips.filter(t => kind === 'All' || t.k === kind).map(t => tipRow(t)).join('')}` : ''}
    ${ate.length ? `<h2>Where I ate</h2>${ate.map(mealRow).join('')}` : ''}
    ${ss.length > 1 ? `<h2>Same trip: ${esc(trip(s.trip).name)}</h2>${routeList(ss, s.id)}` : ''}
    ${others.length ? `<h2>Also visited</h2><div class="acts" style="margin:0">${others.map(o => `<button class="btn" data-go="place" data-id="${o.id}">${when(o.date)}, ${esc(trip(o.trip).name)}</button>`).join('')}</div>` : ''}
    ${owner ? `<div class="acts"><button class="btn" data-a="edit">Edit place</button><button class="btn danger" data-a="del">${armed ? 'Tap again to delete for good' : 'Delete'}</button></div>` : ''}`; },
  trip: () => { const t = trip(view.id), ss = stopsOf(t.id), pics = ss.filter(s => s.photos[0]); return `<button class="back" data-go="home">Home</button><h1>${esc(t.name)}</h1><p class="mut">${count(ss.length, 'place')}, ${span(ss)}</p>${pics.length ? `<div class="pics" tabindex="0" aria-label="Photos">${pics.map(s => `<img src="${esc(photoUrl(s.photos[0].path))}" alt="${esc(s.photos[0].alt || s.city)}">`).join('')}</div>` : ''}${routeList(ss)}${owner ? '<div class="acts"><button class="btn" data-a="add">Add a place to this trip</button></div>' : ''}`; },
  search: () => { const q = norm(view.q), m = x => norm(x).includes(q), at = s => m(s.city) || m(s.country), ps = stops.filter(s => at(s) || m(trip(s.trip).name)).sort((a, b) => at(b) - at(a)), ts = stops.filter(s => !ps.includes(s)).flatMap(s => s.tips.filter(t => m(t.n) || m(t.t) || norm(t.k) === q).map(t => [t, s]));
    return ps.length + ts.length ? `${ps.length ? `<h2>Places</h2>${ps.map(s => `<button class="trip" data-go="place" data-id="${s.id}">${cover(s)}<span><h3>${esc(s.city)}</h3><span class="mut">${esc(s.country)}, ${when(s.date)}</span></span></button>`).join('')}` : ''}${ts.length ? `<h2>Tips</h2>${ts.map(([t, s]) => tipRow(t, s)).join('')}` : ''}`
      : `<h1>Nothing for “${esc(view.q)}” yet</h1>${stops.length ? `<p class="mut">Try one of these countries.</p><div class="chips" style="margin-top:16px">${countries().map(c => `<button data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}`; },
  login: () => loginForm(err),
  form: () => `<button class="back" data-a="cancel">Cancel</button><h1>${form.id ? 'Edit place' : 'Add a place'}</h1><form id="f" novalidate>
    <label for="city">City or town</label><div class="find"><input id="city" data-f="city" value="${esc(form.city)}" placeholder="Rome" autocomplete="off"><button type="button" class="btn" data-a="find" data-i="city">Find</button></div>${found('city')}
    <label for="country">Country</label><input id="country" data-f="country" value="${esc(form.country)}">
    <p class="mut" style="margin-top:8px">${form.lat == null ? 'Tap Find to place the pin, or tap the map.' : 'The pin is on the map. Tap somewhere else to move it.'}</p>
    <label for="trip">Trip</label><select id="trip" data-f="trip"><option value="">New trip</option>${newest().map(t => `<option value="${t.id}" ${t.id === +form.trip ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
    ${form.trip ? '' : `<label for="tname">Trip name</label><input id="tname" data-f="tname" value="${esc(form.tname)}" placeholder="Same as the city if left blank">`}
    <label for="from">Trip started in <span class="mut">Optional</span></label><div class="find"><input id="from" data-f="from" value="${esc(form.from)}" placeholder="New York" autocomplete="off"><button type="button" class="btn" data-a="find" data-i="from">Find</button></div>${found('from')}<p class="mut" style="margin-top:6px">${form.start ? `Set to ${esc(form.start.name)}, ${esc(form.start.country)}. ` : ''}Used to add up the miles you flew.</p>
    <div class="two"><div><label for="date">Month and year</label><input id="date" type="month" data-f="date" value="${esc(form.date)}" placeholder="2025-04"></div><div><label for="by">Got there by</label><select id="by" data-f="by"><option value="">Not set</option>${BY.map(b => `<option ${b === form.by ? 'selected' : ''}>${b}</option>`).join('')}</select></div></div>
    <label for="summary">What did you do?</label><textarea id="summary" rows="5" maxlength="5000" data-f="summary">${esc(form.summary)}</textarea>
    <fieldset><legend>Tips</legend>${form.tips.map((t, i) => `<div class="tr"><select id="k${i}" aria-label="Tip ${i + 1} type" data-t="k" data-i="${i}">${KINDS.map(k => `<option ${k === t.k ? 'selected' : ''}>${k}</option>`).join('')}</select><input id="n${i}" aria-label="Tip ${i + 1} name" placeholder="Name" maxlength="160" data-t="n" data-i="${i}" value="${esc(t.n)}"><button type="button" class="x" data-a="deltip" data-i="${i}" aria-label="Remove tip ${i + 1}">×</button><textarea id="t${i}" rows="2" maxlength="600" aria-label="Tip ${i + 1} advice" placeholder="Your advice" data-t="t" data-i="${i}">${esc(t.t)}</textarea></div>`).join('')}</fieldset>
    <button type="button" class="back" data-a="addtip">Add a tip</button>
    <label for="photos">Photos</label><p class="mut" style="margin-bottom:8px">Up to 10. The outlined one is the cover; tap another to change it.</p><div class="th">${form.photos.map((p, i) => `<div><button type="button" data-a="coverpic" data-i="${i}" aria-label="Use photo ${i + 1} as the cover"><img class="${i ? '' : 'cov'}" src="${esc(thumbUrl(p))}" alt="Photo ${i + 1}"></button><button type="button" class="x" data-a="delpic" data-i="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`).join('')}</div><input id="photos" type="file" accept="image/*" multiple>
    <p class="err" role="alert">${esc(err)}</p><div class="acts"><button class="btn go" ${busy ? 'disabled' : ''}>${busy ? 'Saving…' : 'Save place'}</button></div></form>` };
function render(keep) { const b = $('body'), y = b.scrollTop; b.innerHTML = V[view.n](); b.scrollTop = keep ? y : 0; drawPins(); }

/* ---------- moving around: each place and trip has its own link ---------- */
const hash = v => v.n === 'place' || v.n === 'trip' ? `#/${v.n}/${v.id}` : v.n === 'login' ? '#/login' : '#/';
const parse = () => { const [, n, id] = location.hash.split('/'); if (n === 'place' && stop(+id)) return { n, id: +id }; if (n === 'trip' && trip(+id) && stopsOf(+id).length) return { n, id: +id }; return { n: n === 'login' && !owner ? 'login' : 'home' }; };
function show(v) {
  view = v; err = ''; kind = 'All'; armed = false; if (v.n !== 'form') form = null;
  if (v.n !== 'search') { $('q').value = ''; $('clear').hidden = true; }
  $('panel').className = v.n === 'login' ? 'full' : ''; $('add').hidden = !owner || v.n === 'form'; size(); render();
  document.title = (v.n === 'place' ? stop(v.id).city + ' · ' : v.n === 'trip' ? trip(v.id).name + ' · ' : '') + 'Cami’s Travels';
  if (v.n === 'place') fit([stop(v.id)], 8); else if (v.n === 'trip') fit(stopsOf(v.id), 8.5); else if (v.n === 'home') fit(stops, 5);
}
function go(v) { if (!['form', 'search'].includes(v.n) && (location.hash || '#/') !== hash(v)) history.pushState(null, '', hash(v)); show(v); }
addEventListener('popstate', () => tables && show(parse())); addEventListener('hashchange', () => tables && show(parse()));

/* ---------- owner actions ---------- */
function openForm(s, t = '') {
  const start = s ? trip(s.trip).from : t ? trip(t).from : null, from = view;
  form = { ...(s ? { ...s, tips: s.tips.map(x => ({ ...x })), photos: [...s.photos] } : { city: '', country: '', lat: null, lng: null, trip: t, date: '', by: '', summary: '', tips: [{ k: 'Do', n: '', t: '' }], photos: [] }), tname: '', start, from: start?.name || '', before: s ? s.photos : [] };
  show({ n: 'form', from });
}
const place = f => ({ name: f.city.trim(), country: f.country.trim(), lat: f.lat, lng: f.lng });
async function submit() {
  const f = form; if (busy) return;
  err = !f.city.trim() ? 'Add the city.' : f.lat == null ? 'Tap Find or tap the map to place the pin.' : !f.country.trim() ? 'Add the country.' : !goodMonth(f.date) ? 'Add the month and year, such as 2025-04.' : f.from.trim() && !f.start ? 'Tap Find next to the starting city, or leave it blank.' : '';
  if (!err) {
    busy = true; render(true);
    try {
      const id = await saveWithPhotos(f.photos, f.before, 'travels', async photos => ok(await db.rpc('save_place', { p: { id: f.id ?? null, trip_id: +f.trip || null, trip_name: f.tname, start_city: f.start && { name: f.start.name, country: f.start.country, lat: f.start.lat, lng: f.start.lng }, city: place(f), month: f.date + '-01', arrived_by: f.by || null, summary: f.summary.trim(), tips: f.tips.filter(t => t.n.trim()).map(t => ({ kind: t.k, name: t.n.trim(), advice: t.t.trim() })), photos } })));
      busy = false; await load(); go({ n: 'place', id }); toast('Place saved'); return;
    } catch (e) { busy = false; err = explain(e); }
  }
  render(true); document.querySelector('.err').scrollIntoView({ block: 'nearest' });
}
const A = {
  add() { openForm(null, view.n === 'trip' ? view.id : ''); }, edit() { openForm(stop(view.id)); }, home() { go({ n: 'home' }); }, login() { go({ n: 'login' }); },
  cancel() { const v = view.from; go(v && !['form', 'search'].includes(v.n) ? v : { n: 'home' }); },
  async logout() { await db.auth.signOut(); await load(); go({ n: 'home' }); toast('Logged out'); }, download() { downloadData(tables); },
  async del() { if (busy) return; if (!armed) { armed = true; render(true); return; } const s = stop(view.id); busy = true; try { ok(await db.rpc('delete_place', { pid: s.id })); removeFiles(s.photos).catch(() => {}); await load(); go({ n: 'home' }); toast(s.city + ' deleted'); } catch (e) { armed = false; render(true); toast(explain(e)); } busy = false; },
  async find(key) { const f = form, q = key === 'city' ? [f.city, f.country].filter(x => x.trim()).join(', ') : f.from; if (!q.trim() || busy) return; err = ''; try { const list = await findPlaces(q); if (form !== f) return; f.found = { key, list }; } catch (e) { err = explain(e); } render(true); },
  pick(i) { const { key, list } = form.found, x = list[i]; if (key === 'city') { Object.assign(form, { city: x.place, country: x.country, lat: x.lat, lng: x.lng }); } else { form.start = { name: x.place, country: x.country, lat: x.lat, lng: x.lng }; form.from = x.place; } form.found = null; render(true); if (key === 'city') fit([form], 9); },
  addtip() { form.tips.push({ k: 'Do', n: '', t: '' }); render(true); $('n' + (form.tips.length - 1)).focus(); }, deltip(i) { form.tips.splice(i, 1); render(true); },
  coverpic(i) { form.photos.unshift(form.photos.splice(i, 1)[0]); render(true); }, delpic(i) { form.photos.splice(i, 1); render(true); } };
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !tables) return; const d = b.dataset;
  if (d.go) go({ n: d.go, id: +d.id }); else if (d.k) { kind = d.k; render(true); } else if (d.q) { $('q').value = d.q; search(); } else if (d.a) A[d.a](d.i); });
document.addEventListener('submit', async e => { e.preventDefault(); if (e.target.id === 'f') return submit(); const email = $('email').value.trim(), pass = $('pass').value; if (!email || !pass) return;
  try { await login(email, pass); await load(); go({ n: 'home' }); toast('You’re logged in'); } catch (x) { err = explain(x); render(true); $('email').value = email; } });
$('body').addEventListener('input', e => { const d = e.target.dataset, v = e.target.value; if (!form) return;
  if (d.t) form.tips[d.i][d.t] = v; else if (d.f) { form[d.f] = v; if (d.f === 'from') form.start = null; if (d.f === 'trip') { form.start = v ? trip(+v).from : null; form.from = form.start?.name || ''; render(true); } } });
$('body').addEventListener('change', async e => { if (e.target.id !== 'photos') return; const f = form; err = '';
  for (const file of e.target.files) { if (f.photos.length >= 10) { err = 'Ten photos is the maximum, so I kept the first ten.'; break; } try { f.photos.push(await preparePhoto(file)); } catch (x) { err = explain(x); } }
  if (form === f) render(true); });
function search() { const q = $('q').value; if (!tables) return; $('clear').hidden = !q; if (!q.trim()) return go({ n: 'home' }); show({ n: 'search', q: q.trim() }); }
$('q').addEventListener('input', search); $('q').addEventListener('focus', () => { if (view.n === 'form') $('q').blur(); });
$('clear').onclick = () => { go({ n: 'home' }); $('q').focus(); };
$('grab').onclick = () => { const p = $('panel'); p.className = { '': 'full', full: 'low', low: '' }[p.className]; };

(async () => { try { await load(); show(parse()); label(); } catch (e) { $('body').innerHTML = `<h1>Cami’s Travels</h1><p class="err" role="alert">${esc(explain(e))}</p><button class="btn" onclick="location.reload()">Try again</button>`; } })();
