
// Dark mode switch; the choice is remembered on this device
const root = document.documentElement;
// Bold stock names and prices (on unless switched off; the page's class is set in <head> before it is drawn)
document.querySelectorAll('button.boldbtn').forEach(b => {
  const paint = () => b.classList.toggle('on', root.classList.contains('bold'));
  paint();
  b.addEventListener('click', () => {
    root.classList.toggle('bold');
    try { localStorage.setItem('tbot-bold', root.classList.contains('bold') ? '1' : '0'); } catch (e) {}
    paint();
  });
});
// Three looks, in this order: dark (the default), classic, light
const themeOf = () => root.classList.contains('dark') ? 'dark' : root.classList.contains('classic') ? 'classic' : 'light';
document.querySelectorAll('button.theme').forEach(b => {
  const label = () => { b.textContent = {dark: '\u263E Dark', classic: '\u25A4 Classic', light: '\u2600 Light'}[themeOf()]; };
  label();
  b.addEventListener('click', () => {
    const next = {dark: 'classic', classic: 'light', light: 'dark'}[themeOf()];
    root.classList.toggle('dark', next === 'dark');
    root.classList.toggle('classic', next === 'classic');
    try { localStorage.setItem('theme', next); } catch (e) {}
    try { if (localStorage.getItem('tbot-chart') === null) setChartType(next === 'classic' ? 'line' : 'candle'); } catch (e) {}
    document.querySelectorAll('button.theme').forEach(x => { x.textContent = b.textContent; });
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
// Lists: named groups of stocks (kept in this browser). Each stock page and chart card has a button to put the stock
// in them; the Charts page can show one list at a time
let lists = (() => { try { const v = JSON.parse(localStorage.getItem('tbot-lists') || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
const paintLists = () => document.querySelectorAll('button.lst').forEach(b =>
  b.classList.toggle('on', Object.values(lists).some(a => a.includes(b.dataset.code))));
const saveLists = () => {
  try { localStorage.setItem('tbot-lists', JSON.stringify(lists)); } catch (e) {}
  paintLists(); document.dispatchEvent(new Event('tbot-lists'));
};
document.querySelectorAll('h1 button.star, .gn button.star').forEach(s => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'lst'; b.dataset.code = s.dataset.code;
  b.title = 'Lists'; b.setAttribute('aria-label', 'Lists'); s.after(b);
});
const pop = document.createElement('div'); pop.className = 'lstpop'; pop.hidden = true; document.body.appendChild(pop);
let popFor = null;
const escH = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const drawPop = () => {
  const names = Object.keys(lists);
  pop.innerHTML = '<b>Lists</b>' + (names.length ? names.map(n => '<div class="lrow"><label><input type="checkbox" data-n="' + escH(n) + '"'
    + (lists[n].includes(popFor) ? ' checked' : '') + '> <span>' + escH(n) + '</span></label><button type="button" class="ldel" data-n="'
    + escH(n) + '" title="Delete list">&times;</button></div>').join('') : '<div class="lempty">No lists yet</div>')
    + '<form class="lnew"><input placeholder="New list" maxlength="30"><button type="submit">Add</button></form>';
};
document.addEventListener('click', e => {
  const b = e.target.closest('button.lst');
  if (b) {
    if (!pop.hidden && popFor === b.dataset.code) { pop.hidden = true; return; }
    popFor = b.dataset.code; drawPop(); pop.hidden = false;
    const r = b.getBoundingClientRect();
    pop.style.top = (r.bottom + window.scrollY + 4) + 'px';
    pop.style.left = Math.max(4, Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 4)) + 'px';
    return;
  }
  const del = e.target.closest('.lstpop .ldel');
  if (del) {
    if (confirm('Delete this list? The stocks stay.')) { delete lists[del.dataset.n]; saveLists(); drawPop(); }
    return;
  }
  if (!e.target.closest('.lstpop')) pop.hidden = true;
});
pop.addEventListener('change', e => {
  const c = e.target.closest('input[type=checkbox]'); if (!c) return;
  const a = lists[c.dataset.n] || (lists[c.dataset.n] = []), i = a.indexOf(popFor);
  if (c.checked && i < 0) a.push(popFor); if (!c.checked && i >= 0) a.splice(i, 1);
  saveLists();
});
pop.addEventListener('submit', e => {
  e.preventDefault();
  const inp = pop.querySelector('.lnew input'), n = inp.value.trim();
  if (!n || Object.prototype.hasOwnProperty.call(lists, n)) { inp.focus(); return; }
  lists[n] = [popFor]; saveLists(); drawPop(); pop.querySelector('.lnew input').focus();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') pop.hidden = true; });
paintLists();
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
// Tabs on the stock pages: one group of sections at a time; a link to a section (#forecast ...) opens the tab it is in
(() => {
  const bar = document.querySelector('.stabs');
  if (!bar) return;
  const panes = [...document.querySelectorAll('.stab')], btns = [...bar.querySelectorAll('button')];
  const show = k => {
    document.documentElement.classList.add('tabs');
    panes.forEach(p => p.classList.toggle('on', p.dataset.tab === k));
    btns.forEach(b => b.classList.toggle('on', b.dataset.tab === k));
    try { sessionStorage.setItem('tbot-tab', k); } catch (e) {}
  };
  const fromHash = () => {
    const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const p = el && el.closest('.stab');
    if (!p) return false;
    show(p.dataset.tab); el.scrollIntoView(); return true;
  };
  btns.forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
  if (!fromHash()) {
    let k = null; try { k = sessionStorage.getItem('tbot-tab'); } catch (e) {}
    show(btns.some(b => b.dataset.tab === k) ? k : btns[0].dataset.tab);
  }
  window.addEventListener('hashchange', fromHash);
})();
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
try { const ct = localStorage.getItem('tbot-chart'); if (ct === 'candle' || (ct === null && !root.classList.contains('classic'))) setChartType('candle'); } catch (e) {}  // candles unless line was chosen (the classic look starts with lines)
document.querySelectorAll('.htabs button').forEach(b => b.addEventListener('click', () => {  // heat map periods
  document.querySelectorAll('.htabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.hmap').forEach(m => m.hidden = m.dataset.h !== b.dataset.h);
}));
const showGroup = g => {  // the menu: the pages of one group in the second row
  document.querySelectorAll('nav.site .gtab').forEach(x => x.classList.toggle('on', x.dataset.g === g));
  document.querySelectorAll('nav.site .grp').forEach(x => x.classList.toggle('on', x.dataset.g === g));
};
document.querySelectorAll('nav.site .gtab').forEach(b => b.addEventListener('click', () => showGroup(b.dataset.g)));
if (!document.querySelector('nav.site .grp a.here')) {  // pages that are not in the menu: stock pages belong to Stocks, research pages to Guide
  const f = location.pathname.split('/').pop();
  const g = /^stock-/.test(f) ? 'stocks' : /^research/.test(f) ? 'guide' : '';
  if (g) showGroup(g);
}
const hereTab = document.querySelector('nav.site .grp a.here');  // phones: the tab of this page in view
if (hereTab) { const box = hereTab.closest('.sub'); box.scrollLeft = hereTab.offsetLeft - box.offsetLeft - 40; }
// Signals by day: show both kinds, only the buy or only the sell signals
document.querySelectorAll('.sgf button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.sgf button').forEach(x => x.classList.toggle('on', x === b));
  const log = document.querySelector('.sglog');
  log.classList.toggle('only-buy', b.dataset.k === 'buy'); log.classList.toggle('only-sell', b.dataset.k === 'sell');
}));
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
// The hover box on a stock chart: full, or folded to its first line (date and close) so it does not hide the chart
const tipState = {full: true};
const setTipMode = on => { tipState.full = on; document.querySelectorAll('.tipbtn').forEach(x => x.classList.toggle('on', on)); };
try { if (localStorage.getItem('tbot-tip') === 'min') setTipMode(false); } catch (e) {}
document.querySelectorAll('.tipbtn').forEach(b => b.addEventListener('click', () => {
  setTipMode(!tipState.full);
  try { localStorage.setItem('tbot-tip', tipState.full ? 'full' : 'min'); } catch (e) {}
}));
// Panels under the price (margin balance, deviation, score): each can be hidden, remembered in this browser. The chart gets shorter
// by the panel's height, the score panel moves up, and the month labels and the day line follow the new bottom.
const panelOff = {};
try { Object.assign(panelOff, JSON.parse(localStorage.getItem('tbot-panels')) || {}); } catch (e) {}
const layoutPanels = () => {
  document.querySelectorAll('.pchart').forEach(c => {
    const off = k => !!panelOff[k] || (k === 'score' && c.hasAttribute('data-noscore'));  // data-noscore: a chart with no bot score (the Nikkei 225 page)
    ['margin', 'dev', 'score'].forEach(k => c.classList.toggle('no-' + k, off(k)));
    c.querySelectorAll('.svgchart').forEach(box => {
      const sc = box.querySelector('script'), svg = box.querySelector('svg');
      if (!sc || !svg) return;
      const d = JSON.parse(sc.textContent); if (!d.pn) return;
      if (!svg.dataset.h0) svg.dataset.h0 = svg.viewBox.baseVal.height;
      const m = off('margin') ? d.pn[0] : 0, dv = off('dev') ? d.pn[1] : 0, s = off('score') ? d.pn[2] : 0, cut = m + dv + s;
      svg.setAttribute('viewBox', '0 0 ' + d.w + ' ' + (+svg.dataset.h0 - cut));
      const sp = svg.querySelector('.score-panel'); if (sp) sp.setAttribute('transform', 'translate(0,' + -(m + dv) + ')');
      const dp = svg.querySelector('.dev-panel'); if (dp) dp.setAttribute('transform', 'translate(0,' + -m + ')');
      const mv = (el, a) => { if (!el.dataset['o' + a]) el.dataset['o' + a] = el.getAttribute(a); el.setAttribute(a, +el.dataset['o' + a] - cut); };
      svg.querySelectorAll('.xaxis line').forEach(el => mv(el, 'y2'));
      svg.querySelectorAll('.xaxis text').forEach(el => mv(el, 'y'));
      svg.querySelectorAll('line.today, line.hover').forEach(el => mv(el, 'y2'));
    });
  });
  document.querySelectorAll('.pnsel button').forEach(x => x.classList.toggle('on', !panelOff[x.dataset.pn]));
};
document.querySelectorAll('.pnsel button').forEach(b => b.addEventListener('click', () => {
  panelOff[b.dataset.pn] = !panelOff[b.dataset.pn];
  try { localStorage.setItem('tbot-panels', JSON.stringify(panelOff)); } catch (e) {}
  layoutPanels();
}));
layoutPanels();
// Memos on the stock pages: written in the browser, saved as you type, never sent anywhere
const memoRead = () => { try { const v = JSON.parse(localStorage.getItem('tbot-notes') || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
document.querySelectorAll('details.memo').forEach(d => {
  const code = d.dataset.code, ta = d.querySelector('textarea'), mark = d.querySelector('.memo-s'), info = d.querySelector('.memo-m');
  const ja = () => localStorage.getItem('tbot-lang') === 'ja' || document.documentElement.classList.contains('ja');
  const paint = () => {
    const n = memoRead()[code];
    mark.textContent = n && n.t ? ' ●' : '';
    info.textContent = n && n.t ? (ja() ? '保存しました(' + (n.at || '') + ')' : 'Saved (' + (n.at || '') + ')') : '';
  };
  const n0 = memoRead()[code];
  if (n0 && n0.t) { ta.value = n0.t; d.open = true; }
  paint();
  let timer = 0;
  ta.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const all = memoRead(), text = ta.value.slice(0, 5000);
      if (text.trim()) all[code] = {t: text, at: new Date().toISOString().slice(0, 10)}; else delete all[code];
      try { localStorage.setItem('tbot-notes', JSON.stringify(all)); } catch (e) {}
      paint();
    }, 400);
  });
});
const setOverlay = o => {
  document.querySelectorAll('.pchart').forEach(c => ['per', 'pbr', 'short', 'ratio'].forEach(k => c.classList.toggle('ov-' + k, o === k)));
  document.querySelectorAll('.ovsel button[data-o]').forEach(x => x.classList.toggle('on', x.dataset.o === o));
};
try { const o = localStorage.getItem('tbot-overlay'); if (o && document.querySelector('.ovsel button[data-o="' + o + '"]')) setOverlay(o); } catch (e) {}
document.querySelectorAll('.ovsel button[data-o]').forEach(b => b.addEventListener('click', () => {
  setOverlay(b.dataset.o);
  try { localStorage.setItem('tbot-overlay', b.dataset.o); } catch (e) {}
}));
const setNikkei = on => {
  document.querySelectorAll('.pchart').forEach(c => c.classList.toggle('ov-nk', on));
  document.querySelectorAll('.ovsel button[data-nk]').forEach(x => x.classList.toggle('on', on));
};
try { if (localStorage.getItem('tbot-nk') === '1') setNikkei(true); } catch (e) {}
document.querySelectorAll('.ovsel button[data-nk]').forEach(b => b.addEventListener('click', () => {
  const on = !b.classList.contains('on');
  setNikkei(on);
  try { localStorage.setItem('tbot-nk', on ? '1' : '0'); } catch (e) {}
}));
const setForecast = on => {
  document.querySelectorAll('.pchart').forEach(c => c.classList.toggle('fc', on));
  document.querySelectorAll('.fcbtn').forEach(x => x.closest('.ovsel').querySelectorAll('button').forEach(y => y.classList.toggle('on', on)));
};
try { if (localStorage.getItem('tbot-fc') === '1') setForecast(true); } catch (e) {}
document.querySelectorAll('.fcbtn').forEach(b => b.addEventListener('click', () => {
  const on = !b.classList.contains('on');
  setForecast(on);
  try { localStorage.setItem('tbot-fc', on ? '1' : '0'); } catch (e) {}
}));
document.querySelectorAll('.ctype button').forEach(b => b.addEventListener('click', () => {
  setChartType(b.dataset.t);
  try { localStorage.setItem('tbot-chart', b.dataset.t); } catch (e) {}
}));
// Interactive line charts: hover or touch shows the values of the nearest day
// Days of a stock chart: [date, close, score, state, factor bits, signal starts, RSI, paper fills,
// open, high, low, volume]
const dayTip = (S, r) => {
  const [d, c, s, st, m, bs, rsi, ev, o, hi, lo, v, pe, mb, ms, pb, sr, atr, mx, nk, d1, d2, d3] = r;
  const f1 = x => x.toLocaleString('en', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  let h = '<b>' + d + '</b> \u00b7 close ' + f1(c);
  if (o != null && document.querySelector('.pchart.candle'))
    h += '<br>open ' + f1(o) + ' \u00b7 high ' + f1(hi) + ' \u00b7 low ' + f1(lo)
      + (v ? ' \u00b7 volume ' + v.toLocaleString('en') : '');
  const sh = x => x >= 1e6 ? (x / 1e6).toFixed(2) + 'M' : x >= 1e3 ? Math.round(x / 1e3) + 'k' : x;
  if (pe != null && document.querySelector('.pchart.ov-per')) h += '<br>PER ' + pe.toFixed(1);
  if (pb != null && document.querySelector('.pchart.ov-pbr')) h += '<br>PBR ' + pb.toFixed(2);
  if (sr != null && document.querySelector('.pchart.ov-short')) h += '<br>Short positions ' + sr.toFixed(2) + '%';
  if (mx != null && document.querySelector('.pchart.ov-ratio')) h += '<br>Whole-market margin ratio ' + mx.toFixed(2);
  if (nk != null && document.querySelector('.pchart.ov-nk')) h += '<br>Nikkei 225 ' + nk.toLocaleString('en');
  if (d1 != null && !document.querySelector('.pchart.no-dev')) {
    const sg = x => (x >= 0 ? '+' : '') + x.toFixed(1) + '%';
    h += '<br>Deviation 25d ' + sg(d1) + (d2 != null ? ' \u00b7 75d ' + sg(d2) : '') + (d3 != null ? ' \u00b7 200d ' + sg(d3) : '');
  }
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
// Lines drawn on a stock chart (horizontal lines and trend lines), kept per stock in this browser
const allDraw = (() => { try { return JSON.parse(localStorage.getItem('tbot-draw') || '{}') || {}; } catch (e) { return {}; } })();
const drawCode = (document.querySelector('h1 button.star') || {dataset: {}}).dataset.code;
const myLines = () => allDraw[drawCode] || (allDraw[drawCode] = []);
const drawState = {mode: '', first: null}, drawers = [];
const paintDraw = () => drawers.forEach(f => f());
const saveDraw = () => { try { localStorage.setItem('tbot-draw', JSON.stringify(allDraw)); } catch (e) {} paintDraw(); };
const svgEl = (tag, attrs) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e;
};
const drawHints = {h: 'Click a price to draw a horizontal line (Esc to cancel).',
  l: 'Click the first point, then the second (Esc to cancel).',
  l2: 'Now click the second point (Esc to cancel).', x: 'Click a line to delete it (Esc or Done to finish).'};
const setHint = t => document.querySelectorAll('.drawhint').forEach(h => { h.textContent = t; });
const setDrawMode = m => {
  drawState.mode = m; drawState.first = null;
  document.querySelectorAll('.drawsel button[data-d]').forEach(b => b.classList.toggle('on', b.dataset.d === m));
  document.querySelectorAll('.pchart').forEach(c => c.classList.toggle('drawing', !!m));
  setHint(m ? drawHints[m] : '');
  document.querySelectorAll('.drawdone').forEach(b => { b.hidden = !m; });
  paintDraw();
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawState.mode) setDrawMode(''); });
document.querySelectorAll('.drawsel button[data-d]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.d;
  if (k === 'off') { setDrawMode(''); return; }
  if (k === 'clear') {
    if (myLines().length && confirm('Delete all the lines drawn on this stock?')) { allDraw[drawCode] = []; saveDraw(); }
    return;
  }
  setDrawMode(drawState.mode === k ? '' : k);
}));
const addDrawer = (svg, d, S) => {
  const [PT, PB, hi, lo] = d.g, n = d.x.length;
  const dts = d.x.map((_, i) => Date.parse(S.r[d.k ? d.k[i] : d.o + i][0]) / 864e5);
  const span = (d.x[n - 1] - d.x[0]) / ((dts[n - 1] - dts[0]) || 1);
  const yOf = p => PT + (hi - p) / (hi - lo) * (PB - PT), pOf = y => hi - (y - PT) / (PB - PT) * (hi - lo);
  const xOf = t => {  // the day's x; days outside the chart continue at the same pace
    if (t <= dts[0]) return d.x[0] + (t - dts[0]) * span;
    if (t >= dts[n - 1]) return d.x[n - 1] + (t - dts[n - 1]) * span;
    let a = 0, b = n - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (dts[m] <= t) a = m; else b = m; }
    return d.x[a] + (t - dts[a]) / ((dts[b] - dts[a]) || 1) * (d.x[b] - d.x[a]);
  };
  const tOf = x => {
    let best = 0; d.x.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(d.x[best] - x)) best = i; });
    return dts[best];
  };
  const id = 'udr' + drawers.length;
  const clip = svgEl('clipPath', {id}); clip.appendChild(svgEl('rect', {x: d.x[0], y: PT, width: d.x[n - 1] - d.x[0], height: PB - PT}));
  const layer = svgEl('g', {class: 'udraw', 'clip-path': 'url(#' + id + ')'});
  svg.append(clip, layer);
  const dot = (x, y) => svgEl('circle', {cx: x, cy: y, r: 3.5, class: 'udot'});
  drawers.push(() => {
    layer.textContent = '';
    myLines().forEach(l => {
      if (l.t === 'h') {
        const y = yOf(l.p);
        layer.appendChild(svgEl('line', {x1: d.x[0], x2: d.x[n - 1], y1: y, y2: y}));
        const tx = svgEl('text', {x: d.x[n - 1] - 4, y: y - 4, 'text-anchor': 'end'});
        tx.textContent = l.p.toLocaleString('en', {maximumFractionDigits: 1}); layer.appendChild(tx);
      } else {
        const x1 = xOf(l.t1), y1 = yOf(l.p1), x2 = xOf(l.t2), y2 = yOf(l.p2);
        if (Math.abs(x2 - x1) < 1e-6) return;
        const k = (y2 - y1) / (x2 - x1);  // the line goes on across the whole chart
        layer.appendChild(svgEl('line', {x1: d.x[0], y1: y1 + k * (d.x[0] - x1), x2: d.x[n - 1], y2: y1 + k * (d.x[n - 1] - x1)}));
        layer.append(dot(x1, y1), dot(x2, y2));
      }
    });
    if (drawState.first) layer.appendChild(dot(xOf(drawState.first.t), yOf(drawState.first.p)));
  });
  svg.addEventListener('click', ev => {
    if (!drawState.mode) return;
    const r = svg.getBoundingClientRect(), sx = d.w / r.width, sy = svg.viewBox.baseVal.height / r.height;
    const x = (ev.clientX - r.left) * sx, y = (ev.clientY - r.top) * sy;
    if (y < PT || y > PB || x < d.x[0] - 12 || x > d.x[n - 1] + 12) return;  // the price panel only
    const m = drawState.mode;
    if (m === 'h') { myLines().push({t: 'h', p: pOf(y)}); setDrawMode(''); }
    else if (m === 'l') {
      if (!drawState.first) { drawState.first = {t: tOf(x), p: pOf(y)}; setHint(drawHints.l2); paintDraw(); return; }
      const a = drawState.first; drawState.first = null;
      if (a.t === tOf(x)) { paintDraw(); return; }  // the same day twice is no line
      myLines().push({t: 'l', t1: a.t, p1: a.p, t2: tOf(x), p2: pOf(y)});
      setDrawMode('');
    } else {  // erase the nearest line within about 10 pixels
      let best = -1, bd = 10 * sx;
      myLines().forEach((l, i) => {
        let dist;
        if (l.t === 'h') dist = Math.abs(y - yOf(l.p));
        else {
          const x1 = xOf(l.t1), y1 = yOf(l.p1), x2 = xOf(l.t2), y2 = yOf(l.p2), len = Math.hypot(x2 - x1, y2 - y1) || 1;
          dist = Math.abs((y2 - y1) * (x - x1) - (x2 - x1) * (y - y1)) / len;
        }
        if (dist < bd) { bd = dist; best = i; }
      });
      if (best >= 0) myLines().splice(best, 1);
    }
    saveDraw();
  });
  paintDraw();
};
const shared = {};
document.querySelectorAll('.svgchart').forEach(box => {
  if (!box.querySelector('script')) return;  // a static chart (native tooltips only)
  const svg = box.querySelector('svg'), tip = box.querySelector('.tip'), line = svg.querySelector('.hover');
  const cross = line.cloneNode();  // the horizontal half of the crosshair, following the pointer
  cross.classList.add('hline'); line.after(cross);
  const d = JSON.parse(box.querySelector('script').textContent);
  // The value under the horizontal line, on the left axis: A = [top y, bottom y, value at the top, value at the bottom, kind]
  const A = d.ax || d.g, axg = svgEl('g', {class: 'axlbl'}), axr = svgEl('rect', {rx: 2, fill: '#0969da'}), axt = svgEl('text', {'text-anchor': 'end'});
  axt.style.fill = '#fff'; axg.append(axr, axt); axg.style.display = 'none'; svg.append(axg);
  const S = d.ref && (shared[d.ref] || (shared[d.ref] = JSON.parse(document.getElementById(d.ref).textContent)));
  const tipAt = S ? (i => dayTip(S, S.r[d.k ? d.k[i] : d.o + i])) : (i => d.tips[i]);
  if (d.g && S && box.closest('.pchart')) addDrawer(svg, d, S);
  const show = ev => {
    const p = ev.touches ? ev.touches[0] : ev;
    const r = svg.getBoundingClientRect(), sx = d.w / r.width;
    const x = (p.clientX - r.left) * sx;
    const i = Math.max(0, Math.min(d.x.length - 1, Math.round((x - d.x[0]) / ((d.x.at(-1) - d.x[0]) / (d.x.length - 1 || 1)))));
    line.setAttribute('x1', d.x[i]); line.setAttribute('x2', d.x[i]); line.style.display = '';
    const y0 = +line.getAttribute('y1'), y1 = +line.getAttribute('y2'), sy = svg.viewBox.baseVal.height / r.height;
    const y = Math.max(y0, Math.min(y1, (p.clientY - r.top) * sy));
    cross.setAttribute('x1', d.x[0]); cross.setAttribute('x2', d.x.at(-1));
    cross.setAttribute('y1', y); cross.setAttribute('y2', y); cross.style.display = '';
    if (A && y >= A[0] && y <= A[1]) {
      const v = A[2] - (y - A[0]) / (A[1] - A[0]) * (A[2] - A[3]), m = Math.max(Math.abs(A[2]), Math.abs(A[3]));
      axt.textContent = A[4] === 'pct' ? (v * 100).toFixed(1) + '%' : A[4] === 'log' ? Math.exp(v).toFixed(2) + 'x' : v.toLocaleString('en', {maximumFractionDigits: m < 100 ? 2 : m < 1000 ? 1 : 0});
      axt.setAttribute('x', d.x[0] - 6); axt.setAttribute('y', y + 4);
      const b = axt.getBBox();
      axr.setAttribute('x', b.x - 4); axr.setAttribute('y', b.y - 1); axr.setAttribute('width', b.width + 8); axr.setAttribute('height', b.height + 2);
      axg.style.display = '';
    } else axg.style.display = 'none';
    let html = tipAt(i);
    if (!tipState.full && box.closest('.pchart')) html = html.split('<br>')[0];
    tip.innerHTML = html; tip.style.display = 'block';
    const px = d.x[i] / sx, w = tip.offsetWidth;
    tip.style.left = Math.min(Math.max(px + 12, 4), r.width - w - 4) + 'px'; tip.style.top = '8px';
  };
  const hide = () => { tip.style.display = 'none'; line.style.display = 'none'; cross.style.display = 'none'; axg.style.display = 'none'; };
  svg.addEventListener('mousemove', show); svg.addEventListener('touchmove', show, {passive: true});
  svg.addEventListener('touchstart', show, {passive: true});
  svg.addEventListener('mouseleave', hide);  // after a tap the values stay until you touch somewhere else
  document.addEventListener('touchstart', ev => { if (!box.contains(ev.target)) hide(); }, {passive: true});
});
document.querySelectorAll('table').forEach(t => {
  if (t.classList.contains('nosort')) return;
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

// Live price: quotes.json is refreshed every half hour or so while the market is open (about 20 minutes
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
    const yen = prev ? (p >= prev ? '+' : '-') + f(Math.abs(p - prev)) + ' ' : '';
    el.innerHTML = T('Latest price', '最新の株価') + ` <b class="${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}">${f(p)}</b> ` + (d === null ? '' :
      `<span class="${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}">${yen}(${d >= 0 ? '+' : ''}${d.toFixed(2)}%)</span> ` + T('from the previous close', '前日終値比')) +
      ` &middot; ${jst(t)} JST &middot; ` + T('about 20 minutes delayed; the chart and figures below are from the daily bars', '約20分遅れ。下のチャートや数値は日足のデータです');
    el.hidden = false;
  });
  const load = () => fetch('quotes.json?' + Math.floor(Date.now() / 60000)).then(r => r.ok ? r.json() : null).then(paint).catch(() => {});
  load(); setInterval(() => { if (!document.hidden) load(); }, 300000);
})();
// The jump bar of a long page: the chip of the section in view is lit and kept in view when the bar scrolls sideways
(() => {
  const bar = document.querySelector('nav.jump'); if (!bar) return;
  const pairs = [...bar.querySelectorAll('a[href^="#"]')]
    .map(a => [a, document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter(p => p[1]);
  if (pairs.length < 2) return;
  let cur = null;
  const update = () => {
    const limit = bar.offsetHeight + 24;
    let best = null, top = -Infinity;
    for (const [a, el] of pairs) {
      if (el.offsetParent === null) continue;
      const y = el.getBoundingClientRect().top;
      if (y <= limit && y > top) { best = a; top = y; }
    }
    if (best === cur) return;
    if (cur) cur.classList.remove('cur');
    cur = best;
    if (cur) { cur.classList.add('cur'); if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = cur.offsetLeft - 40; }
  };
  addEventListener('scroll', update, {passive: true}); update();
})();

// Notifications: a bell in the menu turns them on; signal changes of favorites and price alerts, while the site is open
(() => {
  const KEY = 'tbot-notify', SEEN = 'tbot-notify-seen', PA = 'tbot-price-alerts';
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const cfg = () => Object.assign({on: false, sig: true, price: true}, rd(KEY, {}));
  const ja = () => { try { const l = localStorage.getItem('tbot-lang'); return l === 'ja' || (!l && (navigator.language || '').startsWith('ja')); } catch (e) { return false; } };
  const T = (en, jp) => ja() ? jp : en;
  const supported = 'Notification' in window;
  const granted = () => supported && Notification.permission === 'granted';
  const fmt = p => p.toLocaleString('en', {maximumFractionDigits: p >= 1000 ? 1 : 2});
  const show = async (title, body, url, tag) => {
    const opt = {body, tag, data: {url}};
    try {
      if (navigator.serviceWorker) {
        await navigator.serviceWorker.register('sw.js');
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) { await reg.showNotification(title, opt); return; }
      }
    } catch (e) {}
    try { const n = new Notification(title, opt); n.onclick = () => { window.focus(); if (url) location.href = url; }; } catch (e) {}
  };
  const nameOf = (c, v) => c + (v && v[2] ? ' ' + v[2] : '');

  const checkSignals = () => {
    const c = cfg(); if (!(c.on && c.sig && granted())) return Promise.resolve();
    return fetch('alerts.json?' + Math.floor(Date.now() / 60000)).then(r => r.ok ? r.json() : null).then(j => {
      if (!j || !j.s) return;
      const seen = rd(SEEN, null), now = {};
      Object.entries(j.s).forEach(([k, v]) => { now[k] = v[0]; });
      if (seen && seen.asof !== j.asof) {
        const favs = rd('tbot-favs', []);
        favs.forEach(k => {
          const v = j.s[k]; if (!v || v[0] === (seen.s[k] || '') || (v[0] !== 'BUY' && v[0] !== 'EXIT')) return;
          const buy = v[0] === 'BUY';
          show(nameOf(k, v) + (buy ? T(': buy signal', ': 買いシグナル') : T(': exit signal', ': 手じまいシグナル')),
            T('Score ', 'スコア ') + (v[1] === null ? '-' : v[1].toFixed(1)) + T(' (the daily report)', '(日次レポート)'),
            'stock-' + k + '.html', 'sig-' + k);
        });
      }
      wr(SEEN, {asof: j.asof, s: now});
    }).catch(() => {});
  };
  const checkPrices = () => {
    const c = cfg(), pa = rd(PA, {});
    if (!(c.on && c.price && granted()) || !Object.keys(pa).length) return Promise.resolve();
    return fetch('quotes.json?' + Math.floor(Date.now() / 60000)).then(r => r.ok ? r.json() : null).then(q => {
      if (!q || !q.q) return;
      let changed = false;
      Object.keys(pa).forEach(k => {
        const v = q.q[k]; if (!v) return;
        pa[k] = pa[k].filter(a => {
          const hit = a.d === 'up' ? v[0] >= a.p : v[0] <= a.p;
          if (hit) {
            changed = true;
            show(k + (a.d === 'up' ? T(': reached ', ': 上がって ') : T(': fell to ', ': 下がって ')) + fmt(a.p) + (ja() ? '円に到達' : ''),
              T('Latest price ', '最新の株価 ') + fmt(v[0]) + T(' (about 20 minutes delayed)', '(約20分遅れ)'), 'stock-' + k + '.html', 'px-' + k + '-' + a.d + a.p);
          }
          return !hit;
        });
        if (!pa[k].length) delete pa[k];
      });
      if (changed) { wr(PA, pa); paintAlerts(); }
    }).catch(() => {});
  };
  const run = () => { checkSignals(); checkPrices(); };

  // The bell and its panel
  const bell = document.querySelector('button.bell'); if (!bell) return;
  const pop = document.createElement('div'); pop.className = 'ntfpop'; pop.hidden = true; document.body.appendChild(pop);
  const paintBell = () => { const on = cfg().on && granted(); bell.classList.toggle('on', on); bell.textContent = '\ud83d\udd14' + (on ? ' ' + T('On', 'オン') : ''); };
  const state = () => !supported ? T('This browser does not support notifications.', 'このブラウザは通知に対応していません。')
    : Notification.permission === 'denied' ? T('Blocked: allow notifications for this site in the browser settings.', '拒否されています。ブラウザの設定で、このサイトの通知を許可してください。')
    : Notification.permission === 'default' ? T('The browser will ask for permission when you turn this on.', 'オンにすると、ブラウザが許可を求めます。')
    : cfg().on ? T('On. Notifications appear while the site is open in a browser tab.', 'オンです。サイトをブラウザで開いている間、通知が出ます。') : T('Off.', 'オフです。');
  const drawPop = () => {
    const c = cfg();
    pop.innerHTML = '<b>' + T('Notifications', '通知') + '</b>'
      + '<label><input type="checkbox" data-k="on"' + (c.on ? ' checked' : '') + '> ' + T('Turn on notifications', '通知をオンにする') + '</label>'
      + '<label><input type="checkbox" data-k="sig"' + (c.sig ? ' checked' : '') + '> ' + T('Buy / exit signals of my favorites (the star)', 'お気に入り(星)の買い・手じまいシグナル') + '</label>'
      + '<label><input type="checkbox" data-k="price"' + (c.price ? ' checked' : '') + '> ' + T('Price alerts (set on each stock page)', '株価アラート(各銘柄のページで設定)') + '</label>'
      + '<button type="button" data-t="test">' + T('Send a test', 'テスト通知を送る') + '</button>'
      + '<p class="ntfmsg">' + state() + '</p>'
      + '<p class="ntfmsg">' + T('Notifications appear only while the browser is running with this site open (or in the background). Prices are about 20 minutes delayed. Not investment advice.',
          '通知が出るのは、ブラウザが起動していて、このサイトを開いている(またはバックグラウンドにある)間だけです。株価は約20分遅れです。投資の助言ではありません。') + '</p>';
  };
  bell.addEventListener('click', e => {
    e.stopPropagation(); if (!pop.hidden) { pop.hidden = true; return; }
    drawPop(); pop.hidden = false;
    const r = bell.getBoundingClientRect();
    pop.style.top = (r.bottom + window.scrollY + 6) + 'px';
    pop.style.left = Math.max(4, Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 4)) + 'px';
  });
  document.addEventListener('click', e => { if (!e.target.closest('.ntfpop') && !e.target.closest('button.bell')) pop.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') pop.hidden = true; });
  pop.addEventListener('change', async e => {
    const i = e.target.closest('input[data-k]'); if (!i) return;
    const c = cfg(); c[i.dataset.k] = i.checked;
    if (i.dataset.k === 'on' && i.checked) {
      if (supported && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (err) {} }
      if (!granted()) c.on = false; else { try { localStorage.removeItem(SEEN); } catch (err) {} }  // start from today's signals
    }
    wr(KEY, c); paintBell(); drawPop(); paintAlerts(); run();
  });
  pop.addEventListener('click', e => {
    if (!e.target.closest('button[data-t=test]')) return;
    if (!granted()) { pop.querySelector('.ntfmsg').textContent = state(); return; }
    show(T('tbot test', 'tbotのテスト通知'), T('Notifications work on this browser.', 'このブラウザで通知が出ます。'), location.href, 'test');
  });
  paintBell();

  // Price alerts on a stock page
  const box = document.querySelector('.palert');
  function paintAlerts() {
    if (!box) return;
    const k = box.dataset.code, mine = rd(PA, {})[k] || [], c = cfg();
    box.innerHTML = '\ud83d\udd14 ' + T('Price alert', '株価アラート') + ': '
      + mine.map((a, n) => '<span class="chip">' + (a.d === 'up' ? T('Rises to ', '上昇 ') : T('Falls to ', '下落 ')) + fmt(a.p)
        + ' <button type="button" data-n="' + n + '" aria-label="' + T('Remove', '削除') + '">&times;</button></span>').join('')
      + '<form><select><option value="up">' + T('Rises to', '上昇して') + '</option><option value="down">' + T('Falls to', '下落して') + '</option></select>'
      + '<input type="number" step="any" min="0" placeholder="' + T('price', '価格') + '" required><button type="submit">' + T('Add', '追加') + '</button></form>'
      + (c.on && granted() && c.price ? '' : ' <span class="hint">' + T('(Turn on notifications with the bell first.)', '(先に、メニューのベルで通知をオンにしてください。)') + '</span>');
  }
  if (box) {
    box.addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, p = parseFloat(f.querySelector('input').value); if (!(p > 0)) return;
      const pa = rd(PA, {}), k = box.dataset.code; (pa[k] = pa[k] || []).push({d: f.querySelector('select').value, p}); wr(PA, pa); paintAlerts(); checkPrices();
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('button[data-n]'); if (!b) return;
      const pa = rd(PA, {}), k = box.dataset.code; (pa[k] || []).splice(+b.dataset.n, 1); if (!(pa[k] || []).length) delete pa[k]; wr(PA, pa); paintAlerts();
    });
    paintAlerts();
  }
  window.tbotNotifyRun = run;
  run(); setInterval(() => { if (!document.hidden) run(); }, 300000);
})();
