/* The stamp album: one stamp per country visited. A trip to a new country adds its stamp by itself. */
const codeOf = name => COUNTRY_CODE[norm(name).trim()];
const people = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' million' : n.toLocaleString('en-US');
function album() {
  const by = new Map(); [...stops].sort((a, b) => a.date.localeCompare(b.date)).forEach(s => { const k = codeOf(s.country) || s.country; by.set(k, [...(by.get(k) || []), s]); });
  const all = [...by].reverse(), lands = new Set(all.map(([k, ss]) => COUNTRIES[k]?.[3]).filter(Boolean));
  $('stamps').innerHTML = `<h1>Stamps</h1><p class="mut">${all.length ? `${count(all.length, 'country', 'countries')} collected${lands.size ? ' in ' + [...lands].join(', ').replace(/, ([^,]*)$/, ' and $1') : ''}.` : 'Every country visited gets a stamp here.'}</p>
  <ul>${all.map(([k, ss]) => { const c = COUNTRIES[k], [, capital, langs, land, pop] = c || [], ids = [...new Set(ss.map(s => s.trip))].reverse(), [m, y] = when(ss[0].date).split(' ');
    return `<li><article class="stamp">${c ? `<img class="flag" src="vendor/flags/${k}.svg" alt="Flag of ${esc(ss[0].country)}">` : `<div class="flag noflag">${PIN}</div>`}
      <div class="who"><div><h2>${esc(ss[0].country)}</h2>${land ? `<p>${land}</p>` : ''}</div><div class="mark" role="img" aria-label="First visit: ${m} ${y}"><span>${m.slice(0, 3).toUpperCase()}</span><b>${y}</b></div></div>
      ${c ? `<dl>${capital ? `<div><dt>${capital.includes(',') ? 'Capitals' : 'Capital'}</dt><dd>${esc(capital)}</dd></div>` : ''}${pop ? `<div><dt>Population</dt><dd>${people(pop)} <small>(${POPULATION_YEAR})</small></dd></div>` : ''}${langs ? `<div><dt>${langs.includes(',') ? 'Languages' : 'Language'}</dt><dd>${esc(langs)}</dd></div>` : ''}</dl>` : ''}
      <div class="been">${ids.map(id => { const here = ss.filter(s => s.trip === id); return `<button data-go="trip" data-id="${id}"><b>${esc(trip(id).name)}</b><span>${wheres(here)}. ${span(here)}</span></button>`; }).join('')}</div></article></li>`; }).join('')}
    <li class="next">Room for the next country</li></ul>
  ${all.length ? '<p class="note">Official languages. Population: World Bank, 2025 estimates.</p>' : ''}`;
}
