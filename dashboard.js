/* The dashboard: what the trips add up to. Every number comes from the saved trips. */
const ROAD = 1.25, EARTH = 40075; /* roads bend, so a drive is about a quarter longer than a straight line */
let year = '', unit = 'mi', focus = 0, globe = null;
const mode = by => by === 'Plane' ? 'plane' : by === 'Car' ? 'car' : 'other';
const num = x => Math.round(x).toLocaleString('en-US'), far = k => num(unit === 'mi' ? k / 1.609344 : k), dist = k => far(k) + ' ' + unit;
/* every leg of a trip in order, ending with the way home when the starting city is known */
function legsOf(t) {
  const ss = stopsOf(t.id), out = []; let at = t.from;
  const add = (b, by, back) => { if (at && (at.lat !== b.lat || at.lng !== b.lng)) out.push({ a: at, b, mode: mode(by), back, km: km(at, b) * (['Car', 'Bus', 'Train'].includes(by) ? ROAD : 1) }); at = b; };
  const spot = s => ({ name: s.city, lat: s.lat, lng: s.lng }); ss.forEach(s => add(spot(s), s.by)); if (t.from) add(t.from, ss[0].by, true);
  return out;
}
const sum = (ls, m) => ls.reduce((a, l) => a + (!m || l.mode === m ? l.km : 0), 0);
const facts = () => newest().map(t => { const ss = stopsOf(t.id), legs = legsOf(t); return { id: t.id, name: t.name, ss, legs, year: ss[0].date.slice(0, 4), month: ss[0].date, plane: sum(legs, 'plane'), car: sum(legs, 'car'), other: sum(legs, 'other'), km: sum(legs),
  points: [...(t.from ? [{ name: t.from.name, country: t.from.country, lat: t.from.lat, lng: t.from.lng, start: true }] : []), ...ss.map(s => ({ name: s.city, country: s.country, lat: s.lat, lng: s.lng, start: false }))] }; });
const stopsText = t => t.points.map((p, i, a) => esc(p.name + (a[i + 1]?.country === p.country ? '' : ', ' + p.country))).join(' <span aria-label="to">→</span> ');
const how = t => { const ms = ['plane', 'car', 'other'].filter(m => t[m]); return ms.length ? `<span class="keys">${ms.map(m => `<i class="${m}"></i>`).join('')}</span>${ms.map(m => ({ plane: 'By plane', car: 'By car', other: 'Other transport' })[m]).join(', ').replace(/, By/g, ', by')}, ${dist(t.km)}` : ''; };
const sumUp = id => { const t = facts().find(f => f.id === id); return t?.km ? `<p class="mut">${stopsText(t)}</p><p class="mut">${how(t)}, estimated${t.legs.at(-1).back ? ' with the way home' : ''}</p>` : ''; };
const stack = t => ['plane', 'car', 'other'].filter(m => t[m]).map(m => `<i class="${m}" style="flex-grow:${t[m]}"></i>`).join('');
const tipText = t => ['plane', 'car', 'other'].filter(m => t[m]).map(m => `${dist(t[m])}|${MODES[m].name}`).join('||');

function dashboard() {
  const every = facts(), years = [...new Set(every.map(t => t.year))]; if (!years.includes(year)) year = '';
  const ts = every.filter(t => !year || t.year === year), stopsIn = ts.flatMap(t => t.ss), uniq = f => new Set(stopsIn.map(f)).size, tally = k => stopsIn.reduce((a, s) => a + s.tips.filter(t => t.k === k).length, 0);
  const tot = { km: 0, plane: 0, car: 0, other: 0 }; ts.forEach(t => Object.keys(tot).forEach(k => tot[k] += t[k]));
  if (!ts.some(t => t.id === focus)) focus = 0;
  $('years').innerHTML = years.length ? ['', ...years].map(y => `<button data-year="${y}" aria-pressed="${y === year}">${y || 'All'}</button>`).join('') : '';
  caption(ts); globe ??= makeGlobe($('globe'), id => look(id)); globe.set(ts, focus);
  $('globe').setAttribute('aria-label', 'Globe with ' + (ts.map(t => t.name + ': ' + t.points.map(p => p.name).join(' to ')).join('. ') || 'no trips yet'));
  if (!every.length) { $('metrics').innerHTML = `<h2>The first trip is on its way</h2><p class="mut">Soon you’ll find the distance traveled, the places visited and every trip here.</p>${ownerBox(tables)}`; return; }
  const ranked = ts.filter(t => t.km).sort((a, b) => b.km - a.km), long = ranked[0], top = ranked.slice(0, 8), away = ts.flatMap(t => t.points[0]?.start ? t.ss.map(s => ({ t, s, d: km(t.points[0], s) })) : []).sort((a, b) => b.d - a.d)[0];
  const first = +years.at(-1), byYear = Array.from({ length: +years[0] - first + 1 }, (_, i) => { const y = String(first + i), o = { y, plane: 0, car: 0, other: 0, km: 0, n: 0 }; every.filter(t => t.year === y).forEach(t => { o.n++; ['plane', 'car', 'other', 'km'].forEach(k => o[k] += t[k]); }); return o; }), peak = Math.max(...byYear.map(o => o.km), 1);
  const modes = ['plane', 'car', ...(tot.other ? ['other'] : [])], share = m => tot.km ? Math.round(tot[m] / tot.km * 100) : 0, round = tot.km / EARTH;
  const other = k => unit === 'mi' ? num(k) + ' km' : num(k / 1.609344) + ' mi';
  $('metrics').innerHTML = `<section class="total"><div class="head"><h2>Distance traveled</h2><div class="seg" role="group" aria-label="Units"><button data-unit="mi" aria-pressed="${unit === 'mi'}" aria-label="Miles">mi</button><button data-unit="km" aria-pressed="${unit === 'km'}" aria-label="Kilometers">km</button></div></div>
    <p class="hero"><b>${far(tot.km)}</b> ${unit === 'mi' ? 'miles' : 'km'}<span class="mut">${other(tot.km)}</span></p>
    ${tot.km ? `<div class="split" aria-hidden="true">${modes.filter(m => tot[m]).map(m => `<i class="${m}" style="flex-grow:${tot[m]}" data-tip="${dist(tot[m])}|${MODES[m].name}">${share(m) >= 12 ? share(m) + '%' : ''}</i>`).join('')}</div>` : ''}
    <dl class="modes">${modes.map(m => `<div><dt><i class="${m}"></i>${{ plane: 'By plane', car: 'By car', other: 'Train, bus and boat' }[m]}</dt><dd>${dist(tot[m])}</dd></div>`).join('')}<div class="all"><dt>Total</dt><dd>${dist(tot.km)}</dd></div></dl>
    ${tot.km ? `<div class="earth"><p>${round >= 1 ? `<b>${round.toFixed(1)} times</b> around the Earth` : `<b>${(round * 100).toFixed(round < .1 ? 1 : 0)}%</b> of the way around the Earth`}</p><div class="meter" aria-hidden="true"><i style="width:${Math.max(1, (round >= 1 ? round % 1 : round) * 100)}%"></i></div></div>` : ''}</section>
  <section class="counts" aria-label="Totals">${[[ts.length, 'trip', 'trips'], [uniq(s => COUNTRIES[codeOf(s.country)]?.[3] || s.country), 'continent', 'continents'], [uniq(s => s.country), 'country', 'countries'], [uniq(s => s.cityId), 'city', 'cities'], [tally('Do'), 'activity', 'activities'], [tally('Eat'), 'food spot', 'food spots']].map(([v, a, b]) => `<div><b>${v}</b><span>${v === 1 ? a : b}</span></div>`).join('')}</section>
  <div class="charts">${top.length ? `<section><h2>Distance by trip</h2><div class="bars">${top.map(t => `<button data-go="trip" data-id="${t.id}" data-tip="${esc(tipText(t))}"><span>${esc(t.name)}</span><b>${dist(t.km)}</b><span class="track"><span class="bar" style="width:${Math.max(1.5, t.km / long.km * 100)}%">${stack(t)}</span></span></button>`).join('')}</div></section>` : ''}
    ${!year && byYear.length > 1 && tot.km ? `<section><h2>Distance by year</h2><div class="cols" role="group" aria-label="Distance by year">${byYear.slice(-10).map(o => `<button data-year="${o.n ? o.y : ''}" ${o.n ? '' : 'disabled'} aria-label="${o.y}: ${dist(o.km)}, ${count(o.n, 'trip')}" ${o.km ? `data-tip="${esc(tipText(o))}"` : ''}><b>${o.km ? far(o.km) : ''}</b><span class="col" style="height:${o.km / peak * 130}px">${stack(o)}</span><span>${byYear.length > 6 ? '’' + o.y.slice(2) : o.y}</span></button>`).join('')}</div></section>` : ''}</div>
  ${long ? `<section><h2>Records</h2><dl class="facts"><div><dt>Longest trip</dt><dd>${esc(long.name)}<span>${dist(long.km)}</span></dd></div>${away ? `<div><dt>Farthest from the start</dt><dd>${where(away.s)}<span>${dist(away.d)} from ${esc(away.t.points[0].name)}, straight line</span></dd></div>` : ''}<div><dt>Average per trip</dt><dd>${dist(tot.km / ts.length)}<span>${count(ts.length, 'trip')}</span></dd></div></dl></section>` : ''}
  <section class="time"><h2>Timeline</h2>${timeline(ts)}</section>
  <details><summary>See the numbers in a table</summary><div class="scroll"><table><thead><tr><th>Trip</th><th>Date</th><th>Plane</th><th>Car</th>${tot.other ? '<th>Other</th>' : ''}<th>Total ${unit}</th></tr></thead><tbody>${ts.map(t => `<tr><th>${esc(t.name)}</th><td>${when(t.month).replace(/^(\w{3})\w*/, '$1')}</td><td>${far(t.plane)}</td><td>${far(t.car)}</td>${tot.other ? `<td>${far(t.other)}</td>` : ''}<td>${far(t.km)}</td></tr>`).join('')}</tbody></table></div></details>
  <p class="note">Distances are estimates and include the way home. Flights and boats are straight lines between cities. Drives, trains and buses add 25%, because roads and tracks aren’t straight.</p>${ownerBox(tables)}`;
}
function timeline(ts) {
  let y = '', m = '';
  return ts.map(t => { const s = t.ss.find(s => s.photos[0]), mo = when(t.month).split(' ')[0]; let head = ''; if (t.year !== y) { y = t.year; m = ''; head += `<div class="yr"><h3>${y}</h3><span>${count(ts.filter(o => o.year === y).length, 'trip')}</span></div>`; } if (mo !== m) { m = mo; head += `<p class="mo">${mo}</p>`; }
    return `${head}<button class="trip" data-go="trip" data-id="${t.id}">${cover(s)}<span><h3>${esc(t.name)}</h3><span class="mut">${stopsText(t)}</span><span class="mut how">${how(t)}</span></span></button>`; }).join('');
}
/* the strip under the globe steps through the trips */
function caption(ts) {
  const i = ts.findIndex(t => t.id === focus), t = ts[i], n = ts.length;
  $('caption').hidden = !n; if (!n) return;
  $('caption').innerHTML = `<button data-step="-1" aria-label="Previous trip"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div aria-live="polite">${t ? `<b>${esc(t.name)}</b><span>${stopsText(t)}</span><button class="read" data-go="trip" data-id="${t.id}">Read this trip</button>` : `<b>${year ? 'Trips in ' + year : 'All trips'}</b><span>${count(n, 'trip')}. Tap a pin or use the arrows.</span>`}</div><button data-step="1" aria-label="Next trip"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
}
const inYear = () => facts().filter(t => !year || t.year === year);
function look(id) { focus = id; const ts = inYear(); caption(ts); globe.set(ts, focus); }
$('dash').addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d || !tables) return;
  if (d.year != null) { year = d.year === year ? '' : d.year; focus = 0; dashboard(); if (e.target.closest('.cols')) $('dash').scrollTo({ top: 0 }); } else if (d.unit) { unit = d.unit; dashboard(); document.querySelector(`[data-unit=${unit}]`).focus(); }
  else if (d.step) { const ids = [0, ...inYear().map(t => t.id)]; look(ids[(ids.indexOf(focus) + +d.step + ids.length) % ids.length]); document.querySelector(`[data-step="${d.step}"]`).focus(); } });
/* one small box shows the exact numbers of the bar under the pointer or the keyboard focus */
const hint = e => { const b = e.target.closest?.('[data-tip]'), t = $('tip'); if (!b || e.type === 'pointerout') { t.hidden = true; return; } t.replaceChildren(...b.dataset.tip.split('||').map(l => { const [v, n] = l.split('|'), p = document.createElement('p'), s = document.createElement('b'); s.textContent = v; p.append(s, ' ' + n); return p; })); t.hidden = false;
  const r = b.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2; t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, x - t.offsetWidth / 2)) + 'px'; t.style.top = Math.max(8, r.top - t.offsetHeight - 6) + 'px'; };
['pointermove', 'pointerout', 'focusin', 'focusout'].forEach(n => $('metrics').addEventListener(n, n === 'focusout' ? () => $('tip').hidden = true : hint));
$('dash').addEventListener('scroll', () => $('tip').hidden = true, { passive: true });
