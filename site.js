
// Dark mode switch; the choice is remembered on this device
const root = document.documentElement;
document.querySelectorAll('button.theme').forEach(b => {
  const label = () => { b.textContent = root.classList.contains('dark') ? '\u2600 Light' : '\u263E Dark'; };
  label();
  b.addEventListener('click', () => {
    root.classList.toggle('dark');
    try { localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch (e) {}
    label();
  });
});
// Favorites: a star next to each stock (kept in this browser); the index lists them at the top and the
// filters' "Favorites" choice shows only them
const favs = (() => { try { return new Set(JSON.parse(localStorage.getItem('tbot-favs') || '[]')); } catch (e) { return new Set(); } })();
const paintStars = () => document.querySelectorAll('button.star').forEach(b => {
  const on = favs.has(b.dataset.code);
  b.classList.toggle('on', on); b.title = on ? 'Remove from favorites' : 'Add to favorites';
  b.setAttribute('aria-pressed', on);
});
const buildFavs = () => {
  const sec = document.getElementById('favorites'), src = document.getElementById('t-ranking');
  if (!sec || !src) return;
  const rows = [...src.rows].slice(1).filter(r => { const b = r.querySelector('button.star'); return b && favs.has(b.dataset.code); });
  sec.hidden = !rows.length;
  document.querySelectorAll('a[href="#favorites"]').forEach(a => { a.hidden = !rows.length; });
  const t = src.cloneNode(false); t.removeAttribute('id');
  t.appendChild(src.rows[0].cloneNode(true)); rows.forEach(r => t.appendChild(r.cloneNode(true)));
  const box = sec.querySelector('.favbox'); box.innerHTML = '<div class="tw"></div>'; box.firstChild.appendChild(t);
};
document.querySelectorAll('td:first-child > a[href^="stock-"], .gn > a[href^="stock-"]').forEach(a => {
  const code = decodeURIComponent(a.getAttribute('href').slice(6, -5));
  const b = document.createElement('button'); b.type = 'button'; b.className = 'star'; b.dataset.code = code;
  a.before(b);
});
document.addEventListener('click', e => {
  const b = e.target.closest('button.star'); if (!b) return;
  const c = b.dataset.code; favs.has(c) ? favs.delete(c) : favs.add(c);
  try { localStorage.setItem('tbot-favs', JSON.stringify([...favs])); } catch (err) {}
  paintStars(); buildFavs(); paintStars();
  document.querySelectorAll('.filter select.kind, select.gkind').forEach(s => { if (s.value === 'fav') s.dispatchEvent(new Event('input')); });
});
paintStars(); buildFavs(); paintStars();
// Stock search in the menu: pick a suggestion or press Enter to open the stock's page; "/" focuses it
document.querySelectorAll('form.search').forEach(f => {
  const inp = f.querySelector('input'), opts = [...f.querySelectorAll('option')].map(o => o.value);
  const go = () => {
    const t = inp.value.trim().toLowerCase(); if (!t) return false;
    const hit = opts.find(v => v.toLowerCase() === t) || opts.find(v => v.split(' ')[0].toLowerCase() === t)
      || opts.find(v => v.toLowerCase().includes(t));
    if (hit) location.href = 'stock-' + encodeURIComponent(hit.split(' ')[0]) + '.html';
    return !!hit;
  };
  f.addEventListener('submit', e => { e.preventDefault(); if (!go()) inp.select(); });
  inp.addEventListener('change', () => { if (opts.includes(inp.value)) go(); });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.target.closest('input, select, textarea')) { e.preventDefault(); inp.focus(); }
  });
});
const topBtn = document.getElementById('top');
const onScroll = () => topBtn.classList.toggle('show', window.scrollY > 600);
window.addEventListener('scroll', onScroll, {passive: true}); onScroll();
topBtn.addEventListener('click', e => { e.preventDefault(); window.scrollTo({top: 0, behavior: 'smooth'}); });
document.querySelectorAll('a.share').forEach(a => {
  const url = location.href.split('#')[0].split('?')[0];
  a.href = 'https://bsky.app/intent/compose?text=' + encodeURIComponent(a.dataset.text + '\n' + url);
});
document.querySelectorAll('a[href="#ranking"]').forEach(a => a.addEventListener('click', () => {
  const d = document.getElementById('ranking'); if (d) d.open = true;
}));
// Filters: text (code or name), kind (buy / held / traded / watch) and sector
document.querySelectorAll('.filter').forEach(f => {
  const t = document.getElementById(f.dataset.table); if (!t) return;
  const rows = [...t.rows].slice(1);
  const heads = [...t.rows[0].cells].map(c => c.textContent.trim());
  const sigCol = heads.indexOf('Signal'), secCol = heads.indexOf('Sector');
  // The English texts, kept before the page may be shown in Japanese
  rows.forEach(r => { r._sig = sigCol >= 0 ? r.cells[sigCol].textContent.trim() : '';
                      r._sec = secCol >= 0 ? r.cells[secCol].textContent.trim() : ''; });
  const [q, kind, sec] = [f.querySelector('input'), f.querySelector('select.kind'), f.querySelector('select.sector')];
  if (sec && secCol >= 0) {
    [...new Set(rows.map(r => r._sec).filter(Boolean))].sort()
      .forEach(s => sec.add(new Option(s, s)));
  }
  const count = f.querySelector('.count');
  const apply = () => {
    const text = q.value.trim().toLowerCase();
    let n = 0;
    rows.forEach(r => {
      const k = kind ? kind.value : '';
      const ok = (!text || r.cells[0].textContent.toLowerCase().includes(text))
        && (!k || (k === 'buy' ? r._sig === 'BUY'
                 : k === 'held' ? !!r.querySelector('.tag-held')
                 : k === 'fav' ? !!r.querySelector('.star.on')
                 : k === 'watch' ? !!r.querySelector('.tag-watch') : !r.querySelector('.tag-watch')))
        && (!sec || !sec.value || r._sec === sec.value);
      r.style.display = ok ? '' : 'none'; n += ok;
    });
    count.textContent = n + ' of ' + rows.length + ' shown';
    const d = t.closest('details'); if (d && (text || (kind && kind.value) || (sec && sec.value))) d.open = true;
  };
  [q, kind, sec].forEach(el => el && el.addEventListener('input', apply)); apply();
});
// Chart period buttons on the stock pages
document.querySelectorAll('.pchart').forEach(c => c.querySelectorAll('.periods button[data-p]').forEach(b =>
  b.addEventListener('click', () => {
    c.querySelectorAll('.periods button[data-p]').forEach(x => x.classList.toggle('on', x === b));
    c.querySelectorAll('.period').forEach(p => { p.hidden = p.dataset.p !== b.dataset.p; });
  })));
// Line / candlestick switch, remembered in this browser
const setChartType = t => {
  document.querySelectorAll('.pchart, .gallery').forEach(c => c.classList.toggle('candle', t === 'candle'));
  document.querySelectorAll('.ctype button').forEach(x => x.classList.toggle('on', x.dataset.t === t));
};
try { if (localStorage.getItem('tbot-chart') !== 'line') setChartType('candle'); } catch (e) {}  // candles unless chosen
document.querySelectorAll('.htabs button').forEach(b => b.addEventListener('click', () => {  // heat map periods
  document.querySelectorAll('.htabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.hmap').forEach(m => m.hidden = m.dataset.h !== b.dataset.h);
}));
const hereTab = document.querySelector('nav.site .links a.here');  // phones: the tab of this page in view
if (hereTab) hereTab.parentNode.scrollLeft = hereTab.offsetLeft - hereTab.parentNode.offsetLeft - 40;
// Volume-by-price bars on the stock charts: shown unless switched off, remembered in this browser
const setProfile = on => {
  document.querySelectorAll('.pchart').forEach(c => c.classList.toggle('vp-off', !on));
  document.querySelectorAll('.vpbtn').forEach(x => x.classList.toggle('on', on));
};
try { if (localStorage.getItem('tbot-vp') === 'off') setProfile(false); } catch (e) {}
document.querySelectorAll('.vpbtn').forEach(b => b.addEventListener('click', () => {
  const on = !b.classList.contains('on');
  setProfile(on);
  try { localStorage.setItem('tbot-vp', on ? 'on' : 'off'); } catch (e) {}
}));
const setOverlay = o => {
  document.querySelectorAll('.pchart').forEach(c => ['per', 'pbr', 'short'].forEach(k => c.classList.toggle('ov-' + k, o === k)));
  document.querySelectorAll('.ovsel button').forEach(x => x.classList.toggle('on', x.dataset.o === o));
};
try { const o = localStorage.getItem('tbot-overlay'); if (o && document.querySelector('.ovsel button[data-o="' + o + '"]')) setOverlay(o); } catch (e) {}
document.querySelectorAll('.ovsel button').forEach(b => b.addEventListener('click', () => {
  setOverlay(b.dataset.o);
  try { localStorage.setItem('tbot-overlay', b.dataset.o); } catch (e) {}
}));
document.querySelectorAll('.ctype button').forEach(b => b.addEventListener('click', () => {
  setChartType(b.dataset.t);
  try { localStorage.setItem('tbot-chart', b.dataset.t); } catch (e) {}
}));
// Interactive line charts: hover or touch shows the values of the nearest day
// Days of a stock chart: [date, close, score, state, factor bits, signal starts, RSI, paper fills,
// open, high, low, volume]
const dayTip = (S, r) => {
  const [d, c, s, st, m, bs, rsi, ev, o, hi, lo, v, pe, mb, ms, pb, sr, atr] = r;
  const f1 = x => x.toLocaleString('en', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  let h = '<b>' + d + '</b> \u00b7 close ' + f1(c);
  if (o != null && document.querySelector('.pchart.candle'))
    h += '<br>open ' + f1(o) + ' \u00b7 high ' + f1(hi) + ' \u00b7 low ' + f1(lo)
      + (v ? ' \u00b7 volume ' + v.toLocaleString('en') : '');
  const sh = x => x >= 1e6 ? (x / 1e6).toFixed(2) + 'M' : x >= 1e3 ? Math.round(x / 1e3) + 'k' : x;
  if (pe != null && document.querySelector('.pchart.ov-per')) h += '<br>PER ' + pe.toFixed(1);
  if (pb != null && document.querySelector('.pchart.ov-pbr')) h += '<br>PBR ' + pb.toFixed(2);
  if (sr != null && document.querySelector('.pchart.ov-short')) h += '<br>Short positions ' + sr.toFixed(2) + '%';
  if (mb != null) h += '<br>Margin buy ' + sh(mb) + ' \u00b7 sell ' + sh(ms)
    + (ms > 0 ? ' \u00b7 ratio ' + (mb / ms).toFixed(2) : '');
  if (atr > 0) {  // the stop-loss and take-profit of a trade opened at this day's close
    const k = S.sm * atr, t = S.rr * k, lv = x => x > 0 ? f1(x) : '-';
    h += '<br>ATR ' + f1(atr)
      + '<br>Bought at this close: stop ' + lv(c - k) + ' \u00b7 take ' + lv(c + t)
      + '<br>Sold short at this close: stop ' + lv(c + k) + ' \u00b7 take ' + lv(c - t);
  }
  if (s === null) return h + '<br>No score (not enough history)';
  h += '<br>Score <b>' + s.toFixed(1) + '</b> \u00b7 ' + ['No signal', 'BUY signal', 'Exit signal'][st]
    + (rsi !== null ? ' \u00b7 RSI ' + rsi : '');
  if (bs & 1) h += '<br><span class="tb">\u25B2 buy signal started</span>';
  if (bs & 2) h += '<br><span class="tx">\u25BD exit signal started</span>';
  if (ev) h += '<br><span class="tp">' + ev + '</span>';
  const on = S.f.filter((_, j) => (m >> j) & 1);
  for (let j = 0; j < on.length; j += 4) h += '<br>' + on.slice(j, j + 4).join(', ');
  return h;
};
const shared = {};
document.querySelectorAll('.svgchart').forEach(box => {
  if (!box.querySelector('script')) return;  // a static chart (native tooltips only)
  const svg = box.querySelector('svg'), tip = box.querySelector('.tip'), line = svg.querySelector('.hover');
  const d = JSON.parse(box.querySelector('script').textContent);
  const S = d.ref && (shared[d.ref] || (shared[d.ref] = JSON.parse(document.getElementById(d.ref).textContent)));
  const tipAt = S ? (i => dayTip(S, S.r[d.k ? d.k[i] : d.o + i])) : (i => d.tips[i]);
  const show = ev => {
    const p = ev.touches ? ev.touches[0] : ev;
    const r = svg.getBoundingClientRect(), sx = d.w / r.width;
    const x = (p.clientX - r.left) * sx;
    const i = Math.max(0, Math.min(d.x.length - 1, Math.round((x - d.x[0]) / ((d.x.at(-1) - d.x[0]) / (d.x.length - 1 || 1)))));
    line.setAttribute('x1', d.x[i]); line.setAttribute('x2', d.x[i]); line.style.display = '';
    tip.innerHTML = tipAt(i); tip.style.display = 'block';
    const px = d.x[i] / sx, w = tip.offsetWidth;
    tip.style.left = Math.min(Math.max(px + 12, 4), r.width - w - 4) + 'px'; tip.style.top = '8px';
  };
  const hide = () => { tip.style.display = 'none'; line.style.display = 'none'; };
  svg.addEventListener('mousemove', show); svg.addEventListener('touchmove', show, {passive: true});
  svg.addEventListener('touchstart', show, {passive: true});
  svg.addEventListener('mouseleave', hide);  // after a tap the values stay until you touch somewhere else
  document.addEventListener('touchstart', ev => { if (!box.contains(ev.target)) hide(); }, {passive: true});
});
document.querySelectorAll('table').forEach(t => {
  const head = t.rows[0];
  const num = s => /^[+-]?\d[\d,]*(\.\d+)?%?$/.test(s) ? parseFloat(s.replace(/[,%+]/g, '')) : null;
  [...head.cells].forEach((th, i) => {
    if (!th.textContent.trim()) return;
    th.classList.add('sortable');
    th.title = 'Sort';
    th.addEventListener('click', () => {
      const rows = [...t.rows].slice(1);
      const cell = r => { const c = r.cells[i]; if (!c) return ''; const v = c.querySelector('[data-v]');
        return v ? v.dataset.v : c.textContent.trim(); };
      const numeric = rows.some(r => num(cell(r)) !== null);
      const dir = th.dataset.dir ? (th.dataset.dir === 'asc' ? 'desc' : 'asc') : (numeric ? 'desc' : 'asc');
      [...head.cells].forEach(c => delete c.dataset.dir);
      th.dataset.dir = dir;
      const sign = dir === 'asc' ? 1 : -1;
      rows.sort((a, b) => {
        const x = cell(a), y = cell(b);
        const ex = x === '' || x === '-', ey = y === '' || y === '-';
        if (ex || ey) return ex - ey;
        const nx = num(x), ny = num(y);
        if (nx !== null && ny !== null) return sign * (nx - ny);
        return sign * x.localeCompare(y, undefined, {numeric: true});
      });
      rows.forEach(r => r.parentNode.appendChild(r));
    });
  });
});

// Live price: quotes.json is refreshed every ten minutes or so while the market is open (about 20 minutes
// behind); a stock page shows the latest price next to the daily bar it was built from
(() => {
  const els = document.querySelectorAll('[data-live]');
  if (!els.length) return;
  const T = (en, ja) => `<span class="en">${en}</span><span class="ja">${ja}</span>`;
  const jst = s => { const d = new Date((s + 9 * 3600) * 1000); const p = n => String(n).padStart(2, '0');
    return `${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };
  const paint = q => els.forEach(el => {
    const v = q && q.q && q.q[el.dataset.live];
    if (!v) { el.hidden = true; return; }
    const [p, prev, t] = v, d = prev ? (p / prev - 1) * 100 : null;
    const dec = p >= 1000 ? 1 : p >= 10 ? 2 : 3, f = x => x.toLocaleString('en', {minimumFractionDigits: dec, maximumFractionDigits: dec});
    el.innerHTML = T('Latest price', '最新の株価') + ` <b>${f(p)}</b> ` + (d === null ? '' :
      `<span class="${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}">${d >= 0 ? '+' : ''}${d.toFixed(2)}%</span> ` + T('from the previous close', '前日終値比')) +
      ` &middot; ${jst(t)} JST &middot; ` + T('about 20 minutes delayed; the chart and figures below are from the daily bars', '約20分遅れ。下のチャートや数値は日足のデータです');
    el.hidden = false;
  });
  const load = () => fetch('quotes.json?' + Math.floor(Date.now() / 60000)).then(r => r.ok ? r.json() : null).then(paint).catch(() => {});
  load(); setInterval(() => { if (!document.hidden) load(); }, 300000);
})();
