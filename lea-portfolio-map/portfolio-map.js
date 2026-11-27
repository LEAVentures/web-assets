/*! LEA Ventures portfolio map: globe/map view that reads the Webflow CMS list on the page.
 *  Needs MapLibre GL JS v5 loaded first (window.maplibregl).
 *  Configure with window.PORTFOLIO_MAP = { ... } before this script (see DEFAULTS). */
(function () {
  'use strict';

  var DEFAULTS = {
    // Element that wraps the CMS list. It is hidden while the map is shown.
    listWrapper: '.content-portfolio-list',
    // Extra elements to hide in map view (e.g. a column-header row). Optional.
    hideInMap: '[data-pmap-hide]',
    item: '.w-dyn-item',
    sel: {
      name: '.lea-logo-name',
      logo: '.lea-logo-img',
      link: 'a[href]',
      status: '[data-status]',
      sector: '[fs-list-field="sector-new"]',
      text: '.paragraph'
    },
    // Optional CMS-bound coordinates: custom attributes on the collection item.
    attrLat: 'data-lat',
    attrLng: 'data-lng',
    countries: 'countries.json', // URL or GeoJSON object (country polygons, property "name")
    brand: '#FE400C',
    active: '#0C8B00', // same green / red as the status dots in the list
    exit: '#FE400C',
    ink: '#000000',
    // Colours differ in lightness (not hue) so the map reads for colour-blind viewers:
    // ocean = mid grey, other land = light grey, countries with portfolio companies = white with a black outline.
    ocean: '#D3D3CE',
    land: '#EDEDEA',
    landFocus: '#FFFFFF',
    border: '#9A9A95',
    coast: '#3B3B3B',
    spin: true,
    clusterPx: 46,
    labels: { list: 'List', map: 'Map' }
  };

  var cfg = merge(DEFAULTS, window.PORTFOLIO_MAP || {});

  // ---------- city lookup (lng, lat); CMS attributes data-lat/data-lng override this ----------
  var CITIES = {
    'heidelberg': [8.6724, 49.3988], 'karlsruhe': [8.4037, 49.0069], 'stuttgart': [9.1829, 48.7758],
    'munich': [11.582, 48.1351], 'munchen': [11.582, 48.1351], 'berlin': [13.405, 52.52],
    'frankfurt': [8.6821, 50.1109], 'frankfurt am main': [8.6821, 50.1109], 'darmstadt': [8.6512, 49.8728],
    'eschborn': [8.5613, 50.1431], 'offenburg': [7.9449, 48.4733], 'freiburg': [7.8421, 47.999],
    'lubeck': [10.6866, 53.8655], 'hamburg': [9.9937, 53.5511], 'cologne': [6.9603, 50.9375],
    'koln': [6.9603, 50.9375], 'dusseldorf': [6.7735, 51.2277], 'dresden': [13.7373, 51.0504],
    'leipzig': [12.3731, 51.3397], 'hannover': [9.7320, 52.3759], 'bremen': [8.8017, 53.0793],
    'nuremberg': [11.0767, 49.4521], 'nurnberg': [11.0767, 49.4521], 'mannheim': [8.466, 49.4875],
    'heilbronn': [9.2205, 49.1427], 'tubingen': [9.0576, 48.5216], 'ulm': [9.9876, 48.4011],
    'aachen': [6.0839, 50.7753], 'bonn': [7.0982, 50.7374], 'munster': [7.6261, 51.9607],
    'konstanz': [9.175, 47.6779], 'augsburg': [10.8978, 48.3705], 'regensburg': [12.1016, 49.0134],
    'erlangen': [11.0, 49.5897], 'jena': [11.5899, 50.9271], 'potsdam': [13.0645, 52.3906],
    'kiel': [10.1228, 54.3233], 'rostock': [12.1405, 54.0924], 'pforzheim': [8.699, 48.8922],
    'ludwigsburg': [9.1916, 48.8975], 'kaiserslautern': [7.7689, 49.4432], 'saarbrucken': [6.9969, 49.2402],
    'zurich': [8.5417, 47.3769], 'basel': [7.5886, 47.5596], 'bern': [7.4474, 46.948],
    'geneva': [6.1432, 46.2044], 'lausanne': [6.6323, 46.5197], 'zug': [8.5155, 47.1724], 'lugano': [8.9511, 46.0037],
    'vienna': [16.3738, 48.2082], 'wien': [16.3738, 48.2082], 'leoben': [15.0977, 47.3833],
    'graz': [15.4395, 47.0707], 'linz': [14.2858, 48.3069], 'salzburg': [13.055, 47.8095], 'innsbruck': [11.4041, 47.2692],
    'london': [-0.1276, 51.5072], 'cambridge': [0.1218, 52.2053], 'oxford': [-1.2577, 51.752],
    'amsterdam': [4.9041, 52.3676], 'rotterdam': [4.4777, 51.9244], 'eindhoven': [5.4697, 51.4416], 'delft': [4.3571, 52.0116],
    'paris': [2.3522, 48.8566], 'lyon': [4.8357, 45.764], 'brussels': [4.3517, 50.8503], 'luxembourg': [6.1296, 49.6116],
    'copenhagen': [12.5683, 55.6761], 'stockholm': [18.0686, 59.3293], 'oslo': [10.7522, 59.9139], 'helsinki': [24.9384, 60.1699],
    'dublin': [-6.2603, 53.3498], 'madrid': [-3.7038, 40.4168], 'barcelona': [2.1734, 41.3851], 'lisbon': [-9.1393, 38.7223],
    'milan': [9.19, 45.4642], 'rome': [12.4964, 41.9028], 'warsaw': [21.0122, 52.2297], 'prague': [14.4378, 50.0755],
    'tallinn': [24.7536, 59.437], 'vilnius': [25.2797, 54.6872], 'riga': [24.1052, 56.9496],
    'tel aviv': [34.7818, 32.0853], 'new york': [-74.006, 40.7128], 'new york city': [-74.006, 40.7128],
    'san francisco': [-122.4194, 37.7749], 'boston': [-71.0589, 42.3601], 'austin': [-97.7431, 30.2672],
    'los angeles': [-118.2437, 34.0522], 'seattle': [-122.3321, 47.6062], 'toronto': [-79.3832, 43.6532],
    'singapore': [103.8198, 1.3521], 'tokyo': [139.6917, 35.6895], 'dubai': [55.2708, 25.2048]
  };
  var CC = { DE: 'Germany', CH: 'Switzerland', AT: 'Austria', UK: 'United Kingdom', GB: 'United Kingdom',
    US: 'United States of America', USA: 'United States of America', NL: 'Netherlands', FR: 'France',
    ES: 'Spain', IT: 'Italy', SE: 'Sweden', NO: 'Norway', DK: 'Denmark', FI: 'Finland', IE: 'Ireland',
    BE: 'Belgium', LU: 'Luxembourg', PL: 'Poland', CZ: 'Czechia', PT: 'Portugal', EE: 'Estonia',
    LT: 'Lithuania', LV: 'Latvia', IL: 'Israel', SG: 'Singapore', CA: 'Canada', AU: 'Australia',
    JP: 'Japan', AE: 'United Arab Emirates' };

  // ---------- state ----------
  var all = new Map();      // key -> company (cached on first sight, so filtered-out rows are remembered)
  var present = new Set();  // keys currently shown in the CMS list (Finsweet removes filtered rows)
  var listWrapper, listEl, toggle, wrap, mapEl, panel, stat, map, markers = [], view = 'list';
  var spinning = false, unresolved = {};

  function FOCUS(names) { return ['all', ['has', 'name'], ['in', ['get', 'name'], ['literal', names]]]; }

  // ---------- helpers ----------
  function merge(a, b) {
    var o = {}, k;
    for (k in a) o[k] = a[k];
    for (k in b) o[k] = (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) && typeof b[k] === 'object') ? merge(a[k], b[k]) : b[k];
    return o;
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').trim(); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function kmRadius(zoom) {
    var flat = map && map.getProjection && map.getProjection() && map.getProjection().type === 'mercator';
    return cfg.clusterPx * 78271.5 / Math.pow(2, zoom) / 1000 * (flat ? 0.66 : 1);
  }
  function distKm(a, b) {
    var r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLng = (b[0] - a[0]) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 12742 * Math.asin(Math.sqrt(h));
  }

  // ---------- read the CMS list ----------
  function parseItem(item) {
    var s = cfg.sel, q = function (x) { return item.querySelector(x); };
    var nameEl = q(s.name), name = nameEl ? nameEl.textContent.trim() : '';
    if (!name) return null;
    var texts = [].map.call(item.querySelectorAll(s.text), function (e) { return e.textContent.trim(); }).filter(Boolean);
    var hq = '', year = '', rest = [];
    texts.forEach(function (t) {
      if (!year && /^(19|20)\d{2}$/.test(t)) year = t;
      else if (!hq && /^[^,.]+,\s*[A-Z]{2,3}$/.test(t)) hq = t;
      else rest.push(t);
    });
    var parts = hq.split(','), city = (parts[0] || '').trim(), cc = (parts[1] || '').trim().toUpperCase();
    var ll = null, latEl = item.matches('[' + cfg.attrLat + ']') ? item : q('[' + cfg.attrLat + ']');
    if (latEl) {
      var la = parseFloat(latEl.getAttribute(cfg.attrLat)), lo = parseFloat(latEl.getAttribute(cfg.attrLng));
      if (isFinite(la) && isFinite(lo)) ll = [lo, la];
    }
    if (!ll && CITIES[norm(city)]) ll = CITIES[norm(city)];
    var linkEl = q(s.link), href = linkEl ? linkEl.getAttribute('href') : '';
    var stEl = q(s.status), secEl = q(s.sector), logoEl = q(s.logo);
    return {
      key: name + '|' + hq, name: name, mission: rest[0] || '', founders: rest[1] || '', year: year,
      city: city, cc: cc, hq: hq, ll: ll,
      status: stEl ? stEl.getAttribute('data-status') : 'Active',
      sector: secEl ? secEl.textContent.trim() : '',
      url: href && href !== '#' ? linkEl.href : '', logo: logoEl ? logoEl.currentSrc || logoEl.src : ''
    };
  }

  function scan() {
    present = new Set();
    [].forEach.call(listEl.querySelectorAll(cfg.item), function (item) {
      var hidden = item.hidden || item.style.display === 'none' || /fs-cmsfilter_hide|is-hidden/.test(item.className);
      var c = parseItem(item);
      if (!c) return;
      if (!all.has(c.key)) all.set(c.key, c);
      if (!hidden) present.add(c.key);
    });
  }

  function visible() {
    var out = [];
    all.forEach(function (c, k) {
      if (!present.has(k)) return;
      if (!c.ll) { if (!unresolved[c.hq]) { unresolved[c.hq] = 1; console.warn('[portfolio-map] no coordinates for "' + c.hq + '" (add data-lat/data-lng or extend CITIES)'); } return; }
      out.push(c);
    });
    return out;
  }

  // ---------- UI scaffolding ----------
  var CSS = [
    '.pmap-toggle{display:inline-flex;border:1px solid var(--pmap-ink);margin:0 0 1.25rem;font:inherit}',
    '.pmap-toggle button{appearance:none;background:transparent;color:var(--pmap-ink);border:0;padding:.55rem 1.1rem;font:inherit;font-size:.95rem;cursor:pointer;line-height:1}',
    '.pmap-toggle button[aria-selected="true"]{background:var(--pmap-ink);color:#fff}',
    '.pmap-toggle button:focus-visible,.pmap-ctl button:focus-visible,.pmap-m:focus-visible{outline:2px solid var(--pmap-brand);outline-offset:2px}',
    '.pmap-wrap{position:relative;width:100%;height:min(72vh,680px);min-height:420px;border:1px solid rgba(0,0,0,.14);background:#fff;overflow:hidden;font:inherit;color:var(--pmap-ink)}',
    '.pmap-wrap[hidden]{display:none}',
    '.pmap-wrap .pmap-canvas{position:absolute;inset:0;width:100%;height:100%}',
    '.pmap-wrap .maplibregl-canvas{outline:none}',
    '.pmap-m{display:flex;align-items:center;justify-content:center;border-radius:50%;border:0;padding:0;cursor:pointer;background:var(--pmap-brand);color:#fff;font:600 13px/1 inherit;font-family:inherit;box-shadow:0 0 0 4px rgba(254,64,12,.16);transition:box-shadow .15s}',
    '.maplibregl-marker-covered{pointer-events:none}',
    '.pmap-m:hover{box-shadow:0 0 0 7px rgba(254,64,12,.22)}',
    '.pmap-m.is-exit{background:#fff;color:var(--pmap-ink);box-shadow:inset 0 0 0 3px var(--pmap-brand)}',
    '.pmap-lbl{position:absolute;left:calc(100% + 8px);top:50%;transform:translateY(-50%);white-space:nowrap;font:500 12px/1 inherit;font-family:inherit;color:var(--pmap-ink);background:rgba(255,255,255,.92);padding:3px 6px;pointer-events:none;opacity:0;transition:opacity .15s}',
    '.pmap-m:hover .pmap-lbl,.pmap-m:focus-visible .pmap-lbl,.pmap-wrap.show-labels .pmap-lbl{opacity:1}',
    '.pmap-ctl{position:absolute;top:12px;left:12px;display:flex;gap:6px;z-index:2}',
    '.pmap-ctl button{appearance:none;background:#fff;color:var(--pmap-ink);border:1px solid var(--pmap-ink);padding:.45rem .7rem;font:inherit;font-size:.82rem;line-height:1;cursor:pointer}',
    '.pmap-ctl button:hover{background:var(--pmap-ink);color:#fff}',
    '.pmap-stat,.pmap-legend{position:absolute;bottom:12px;z-index:2;font-size:.82rem;line-height:1.2;background:rgba(255,255,255,.92);padding:6px 9px}',
    '.pmap-stat{left:12px}.pmap-legend{right:12px;display:flex;gap:14px}',
    '.pmap-legend i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;background:var(--pmap-brand)}',
    '.pmap-legend i.ex{background:#fff;box-shadow:inset 0 0 0 2px var(--pmap-brand)}',
    '.pmap-panel{position:absolute;z-index:3;top:12px;right:12px;bottom:52px;width:340px;max-width:calc(100% - 24px);background:#fff;border:1px solid var(--pmap-ink);display:flex;flex-direction:column}',
    '.pmap-panel[hidden]{display:none}',
    '.pmap-ph{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid rgba(0,0,0,.14);font-weight:600}',
    '.pmap-ph span{font-weight:400;opacity:.6;margin-left:8px;font-size:.85rem}',
    '.pmap-x{appearance:none;background:none;border:0;font-size:1.5rem;line-height:1;cursor:pointer;color:var(--pmap-ink);padding:0 2px}',
    '.pmap-pl{list-style:none;margin:0;padding:0;overflow:auto}',
    '.pmap-pl li{border-bottom:1px solid rgba(0,0,0,.1)}',
    '.pmap-pl li:last-child{border-bottom:0}',
    '.pmap-co{display:block;padding:12px 14px;color:inherit;text-decoration:none}',
    'a.pmap-co:hover{background:rgba(254,64,12,.06)}',
    '.pmap-top{display:flex;align-items:center;gap:10px;margin-bottom:6px}',
    '.pmap-logo{display:flex;align-items:center;flex:0 0 auto;height:22px}',
    '.pmap-logo img{display:block;height:22px;width:auto;max-width:96px;object-fit:contain}',
    '.pmap-nm{font-weight:600;font-size:.95rem}',
    '.pmap-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.pmap-st{margin-left:auto;font-size:.75rem;display:flex;align-items:center;gap:5px;white-space:nowrap}',
    '.pmap-st i{width:8px;height:8px;border-radius:50%;background:var(--pmap-active)}',
    '.pmap-st.ex i{background:var(--pmap-exit)}',
    '.pmap-ms{display:block;font-size:.85rem;line-height:1.35;margin-bottom:6px}',
    '.pmap-meta{display:block;font-size:.75rem;opacity:.6}',
    '@media (max-width:720px){.pmap-wrap{height:68vh;min-height:440px}.pmap-panel{top:auto;left:12px;right:12px;bottom:52px;width:auto;max-width:none;max-height:55%}.pmap-legend{display:none}}'
  ].join('');

  function buildUI() {
    var style = el('style'); style.textContent = CSS; document.head.appendChild(style);
    var root = document.documentElement;
    root.style.setProperty('--pmap-brand', cfg.brand); root.style.setProperty('--pmap-ink', cfg.ink);
    root.style.setProperty('--pmap-active', cfg.active); root.style.setProperty('--pmap-exit', cfg.exit);

    toggle = el('div', 'pmap-toggle'); toggle.setAttribute('role', 'tablist');
    ['list', 'map'].forEach(function (v) {
      var b = el('button', '', cfg.labels[v]); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.v = v;
      b.setAttribute('aria-selected', v === 'list' ? 'true' : 'false');
      b.addEventListener('click', function () { setView(v); });
      toggle.appendChild(b);
    });
    listWrapper.parentNode.insertBefore(toggle, listWrapper);

    wrap = el('div', 'pmap-wrap'); wrap.hidden = true;
    mapEl = el('div', 'pmap-canvas'); mapEl.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; // inline, so MapLibre's own CSS (position:relative) can't win
    var ctl = el('div', 'pmap-ctl');
    var bProj = el('button', '', 'Flat map'); bProj.type = 'button';
    bProj.addEventListener('click', function () {
      var flat = map.getProjection().type === 'mercator';
      map.setProjection({ type: flat ? 'globe' : 'mercator' });
      bProj.textContent = flat ? 'Flat map' : 'Globe';
      if (!flat) spinning = false;
      renderMarkers();
    });
    var bReset = el('button', '', 'Reset'); bReset.type = 'button';
    bReset.addEventListener('click', function () { closePanel(); map.flyTo({ center: [10, 49], zoom: startZoom(), duration: 900 }); spinning = false; });
    ctl.appendChild(bProj); ctl.appendChild(bReset);
    stat = el('div', 'pmap-stat');
    var legend = el('div', 'pmap-legend');
    legend.innerHTML = '<span><i></i>Location</span><span><i class="ex"></i>Exits only</span>';
    panel = el('aside', 'pmap-panel'); panel.hidden = true;
    wrap.appendChild(mapEl); wrap.appendChild(ctl); wrap.appendChild(stat); wrap.appendChild(legend); wrap.appendChild(panel);
    listWrapper.parentNode.insertBefore(wrap, listWrapper);
  }

  function setView(v) {
    view = v;
    [].forEach.call(toggle.children, function (b) { b.setAttribute('aria-selected', b.dataset.v === v ? 'true' : 'false'); });
    var show = v === 'map';
    listWrapper.style.display = show ? 'none' : '';
    [].forEach.call(document.querySelectorAll(cfg.hideInMap), function (e) { e.style.display = show ? 'none' : ''; });
    wrap.hidden = !show;
    if (show) { if (!map && !initMap()) { setView('list'); return; } map.resize(); renderMarkers(); }
    if (history.replaceState) history.replaceState(null, '', show ? '#map' : location.pathname + location.search);
  }

  // ---------- map ----------
  function startZoom() { var s = Math.min(wrap.clientWidth, wrap.clientHeight) || 560; return Math.max(1.2, Math.log(0.86 * s * Math.PI / 512) / Math.LN2); }

  function initMap() {
    if (!window.maplibregl) { console.warn('[portfolio-map] maplibregl not loaded'); return false; }
    try {
      var coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches;
      map = new maplibregl.Map({
        container: mapEl, center: [10, 49], zoom: startZoom(), minZoom: 1, maxZoom: 11,
        attributionControl: false, dragRotate: false, pitchWithRotate: false, cooperativeGestures: coarse,
        style: {
          version: 8, projection: { type: 'globe' },
          sources: { c: { type: 'geojson', data: cfg.countries } },
          layers: [
            { id: 'ocean', type: 'background', paint: { 'background-color': cfg.ocean } },
            { id: 'land', type: 'fill', source: 'c', filter: ['has', 'name'], paint: { 'fill-color': cfg.land } },
            { id: 'focus', type: 'fill', source: 'c', filter: FOCUS([]), paint: { 'fill-color': cfg.landFocus } },
            { id: 'borders', type: 'line', source: 'c', filter: ['==', ['get', 'kind'], 'border'], paint: { 'line-color': cfg.border, 'line-width': 0.8 } },
            { id: 'coast', type: 'line', source: 'c', filter: ['==', ['get', 'kind'], 'coast'], paint: { 'line-color': cfg.coast, 'line-width': 0.9 } },
            { id: 'focus-outline', type: 'line', source: 'c', filter: FOCUS([]), paint: { 'line-color': cfg.ink, 'line-width': 1.8 } }
          ]
        }
      });
    } catch (e) { console.warn('[portfolio-map] map could not start', e); map = null; return false; }
    map.touchZoomRotate.disableRotation();
    map.on('zoomend', renderMarkers);
    map.on('load', renderMarkers);
    ['mousedown', 'touchstart', 'wheel'].forEach(function (ev) { mapEl.addEventListener(ev, function () { spinning = false; }, { passive: true }); });
    spinning = cfg.spin && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var last = 0;
    (function frame(t) {
      requestAnimationFrame(frame);
      var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
      if (!spinning || view !== 'map' || document.hidden || !map || map.getZoom() > 3.2) return;
      var r = wrap.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      var c = map.getCenter(); map.jumpTo({ center: [c.lng + dt * 5, c.lat] });
    })(0);
    return true;
  }

  function closePanel() { panel.hidden = true; }

  function openPanel(group) {
    panel.textContent = '';
    var head = el('div', 'pmap-ph'), t = el('div', '', group.label);
    t.appendChild(el('span', '', group.companies.length + (group.companies.length === 1 ? ' company' : ' companies')));
    var x = el('button', 'pmap-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', closePanel);
    head.appendChild(t); head.appendChild(x);
    var ul = el('ul', 'pmap-pl');
    group.companies.slice().sort(function (a, b) { return (a.status === 'Exit') - (b.status === 'Exit') || a.name.localeCompare(b.name); }).forEach(function (c) {
      var li = el('li'), row = c.url ? el('a', 'pmap-co') : el('div', 'pmap-co');
      if (c.url) { row.href = c.url; row.target = '_blank'; row.rel = 'noopener'; }
      var top = el('div', 'pmap-top');
      var nm = el('span', 'pmap-nm' + (c.logo ? ' pmap-sr' : ''), c.name); // logo only; name stays for screen readers and as fallback
      if (c.logo) {
        var lg = el('span', 'pmap-logo'), im = el('img'); im.src = c.logo; im.alt = ''; im.loading = 'lazy';
        im.onerror = function () { lg.remove(); nm.classList.remove('pmap-sr'); }; lg.appendChild(im); top.appendChild(lg);
      }
      top.appendChild(nm);
      var st = el('span', 'pmap-st' + (c.status === 'Exit' ? ' ex' : '')); st.appendChild(el('i')); st.appendChild(document.createTextNode(c.status));
      top.appendChild(st); row.appendChild(top);
      if (c.mission) row.appendChild(el('span', 'pmap-ms', c.mission));
      row.appendChild(el('span', 'pmap-meta', [c.founders, c.year && 'Partnered ' + c.year, c.sector].filter(Boolean).join(' · ')));
      li.appendChild(row); ul.appendChild(li);
    });
    panel.appendChild(head); panel.appendChild(ul); panel.hidden = false;
  }

  function renderMarkers() {
    if (!map || view !== 'map') return;
    var vis = visible();
    // 1) group by city
    var byCity = {};
    vis.forEach(function (c) {
      var k = c.ll[0].toFixed(3) + ',' + c.ll[1].toFixed(3);
      (byCity[k] = byCity[k] || { ll: c.ll, label: c.city + (c.cc ? ', ' + c.cc : ''), companies: [] }).companies.push(c);
    });
    // 2) cluster cities by ground distance at the current zoom
    var rad = kmRadius(map.getZoom()), clusters = [];
    Object.keys(byCity).map(function (k) { return byCity[k]; })
      .sort(function (a, b) { return b.companies.length - a.companies.length; })
      .forEach(function (g) {
        var hit = null;
        for (var i = 0; i < clusters.length; i++) if (distKm(clusters[i].ll, g.ll) <= rad) { hit = clusters[i]; break; }
        if (!hit) { clusters.push({ ll: g.ll, groups: [g], n: g.companies.length }); return; }
        hit.groups.push(g); hit.n += g.companies.length;
        var w = 0, x = 0, y = 0;
        hit.groups.forEach(function (q) { w += q.companies.length; x += q.ll[0] * q.companies.length; y += q.ll[1] * q.companies.length; });
        hit.ll = [x / w, y / w];
      });
    // 3) draw
    markers.forEach(function (m) { m.remove(); }); markers = [];
    clusters.forEach(function (cl) {
      var allExit = cl.groups.every(function (g) { return g.companies.every(function (c) { return c.status === 'Exit'; }); });
      var size = Math.round(Math.min(52, cl.n === 1 ? 18 : 22 + 6 * Math.log(cl.n) / Math.LN2));
      var single = cl.groups.length === 1, g0 = cl.groups[0];
      var b = el('button', 'pmap-m' + (allExit ? ' is-exit' : ''), cl.n > 1 ? String(cl.n) : '');
      b.type = 'button'; b.style.width = b.style.height = size + 'px';
      b.setAttribute('aria-label', single ? g0.label + ': ' + g0.companies.map(function (c) { return c.name; }).join(', ') : cl.n + ' companies in ' + cl.groups.length + ' locations');
      b.appendChild(el('span', 'pmap-lbl', single ? g0.label : cl.groups.length <= 3
        ? cl.groups.slice().sort(function (a, c) { return c.companies.length - a.companies.length; }).map(function (g) { return g.label.split(',')[0]; }).join(' \u00b7 ')
        : cl.groups.length + ' locations'));
      b.addEventListener('click', function (e) {
        e.stopPropagation(); spinning = false;
        if (single) { openPanel(g0); map.easeTo({ center: cl.ll, duration: 600 }); return; }
        var bb = new maplibregl.LngLatBounds();
        cl.groups.forEach(function (g) { bb.extend(g.ll); });
        closePanel(); map.fitBounds(bb, { padding: 120, maxZoom: 9, duration: 900 });
      });
      markers.push(new maplibregl.Marker({ element: b, anchor: 'center', opacityWhenCovered: '0' }).setLngLat(cl.ll).addTo(map));
    });
    wrap.classList.toggle('show-labels', map.getZoom() >= 5);
    // 4) tint the countries that currently have companies
    var names = []; vis.forEach(function (c) { var n = CC[c.cc]; if (n && names.indexOf(n) < 0) names.push(n); });
    if (map.getLayer('focus')) { map.setFilter('focus', FOCUS(names)); map.setFilter('focus-outline', FOCUS(names)); }
    stat.textContent = vis.length + (vis.length === 1 ? ' company' : ' companies') + ' · ' + Object.keys(byCity).length + (Object.keys(byCity).length === 1 ? ' location' : ' locations');
  }

  // ---------- boot ----------
  function init() {
    listWrapper = document.querySelector(cfg.listWrapper);
    listEl = listWrapper && listWrapper.querySelector(cfg.item) ? listWrapper : null;
    if (!listEl) return;
    scan();
    if (!all.size) return;
    buildUI();
    var refresh = debounce(function () { scan(); closePanel(); renderMarkers(); }, 80);
    new MutationObserver(refresh).observe(listEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    if (location.hash === '#map') setView('map');
    window.PortfolioMap = { map: function () { return map; }, show: function (v) { setView(v || 'map'); }, refresh: refresh, data: function () { return Array.from(all.values()); } };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
