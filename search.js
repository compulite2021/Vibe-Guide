// Search of the Vibe Manual. Works without internet: everything it needs is in this file and in search-data.js,
// which "Gap check/tools/make_search.py" makes after every build.
(function () {
'use strict';

// ---------- Words. Add a line to teach the search new words ----------
// Words in one line find each other. The word that was typed always counts more.
var SAME = [
  'copy duplicate', 'delete remove erase', 'store save record', 'create make build add new', 'store create make',
  'change edit modify', 'edit update', 'replace swap exchange substitute', 'fixture light lamp spot head luminaire projector',
  'intensity dimmer brightness level', 'blackout dark black', 'fader slider', 'backup redundancy failover slave',
  'monitor screen display', 'usb stick', 'password lock unlock pin', 'name rename text label title', 'speed rate tempo bpm',
  'qlist cuelist sequence stack', 'library preset palette', 'controller executor playback', 'topo plot 2d',
  'visualizer 3d wysiwyg capture', 'key button', 'trigger start run play launch', 'release stop off', 'free empty unload', 'assign load put',
  'troubleshooting problem error wrong broken fail working help fix', 'console desk board', 'merge combine join', 'undo revert back',
  'report print paper', 'follow link auto automatic', 'blind preview', 'cleanup unused', 'sync synchronize synchronise',
  'resolution fine precise', 'device personality profile fixturetype', 'gobo image pattern', 'shutter strobe flash', 'blade shape shutter frame',
  'rotate rotation spin', 'missing find search', 'export import', 'invert reverse flip', 'number renumber', 'license licence activation dongle',
  'version update upgrade', 'timecode smpte ltc mtc', 'music audio sound song', 'exit quit close shutdown', 'thumbnail preview',
  'fan spread', 'home default', 'layout workspace', 'network ethernet lan', 'effect fx', 'video media', 'external second extra additional',
  'order sort', 'submaster inhibitive', 'highlight solo', 'color colour', 'grey gray', 'center centre', 'patch address channel'
];
var STOP = 'a an the how do does did i my me you your we can could to of in on at for from is are be it its this that these with and or by as if what where which when why who want need would should please there into without show_me about get got have has was were not no dont doesnt cant way use using one any some another other'.split(' ');
// What the empty search box offers
var TASKS = [
  ['Patch fixtures', 'patch.html#Create-and-Patch'], ['Select fixtures', 'program.html#Selection'], ['Create a group', 'program.html#Groups'],
  ['Store a library', 'library.html#operations'], ['Build an effect', 'library.html#Effects'], ['Store a cue', 'cue.html#store'],
  ['Set cue times', 'cue.html#cue-time'], ['Assign objects to controllers', 'playback.html#Controller-Keys'], ['Save the show', 'show.html#save-show'],
  ['Send DMX over the network', 'patch.html#network-protocols'], ['Use TimeCode', 'connect.html#TimeCode'], ['All key sequences', 'key-sequences.html#key-sequences']
];

// ---------- Engine ----------
var KEEP = {settings: 'setting', setting: 'setting', string: 'string', during: 'during', process: 'process', news: 'news', address: 'address', addresses: 'address', axis: 'axis', iris: 'iris', bus: 'bus', focus: 'focus', status: 'status', press: 'press', canvas: 'canvas', building: 'build', chaser: 'chas', chasers: 'chas', speed: 'speed', need: 'need', feed: 'feed', led: 'led'};
function stem(w) {
  if (KEEP[w]) return KEEP[w];
  if (/\d/.test(w)) return w;
  if (w.length > 4 && /ies$/.test(w)) w = w.slice(0, -3) + 'y';
  else if (w.length > 4 && /(ss|x|ch|sh)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && /[^s]s$/.test(w)) w = w.slice(0, -1);
  var m = /^(.{2,}?)(ing|ed)$/.exec(w);
  if (m && m[1].length > 2 && /[aeiouy]/.test(m[1])) { w = m[1]; if (/([bdgklmnprt])\1$/.test(w)) w = w.slice(0, -1); }
  if (w.length > 3 && /e$/.test(w)) w = w.slice(0, -1);
  return w;
}
function words(s) {
  return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/\bart-net\b/g, 'artnet')
    .replace(/\b(clean|back|time|multi|key|black)[ -](up|code|user|board|out)\b/g, '$1$2').match(/[a-z0-9]+(?:\.[0-9]+)*/g) || [];
}
function terms(s) { return words(s).map(stem); }
function dist(a, b, max) {                                       // typing mistakes between two words; swapped letters count as one
  if (Math.abs(a.length - b.length) > max) return 9;
  var p2, p = [], c, i, j;
  for (j = 0; j <= b.length; j++) p[j] = j;
  for (i = 1; i <= a.length; i++) {
    c = [i];
    for (j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
    }
    p2 = p; p = c;
  }
  return p[b.length];
}
function rx(w) {                                                  // finds these words, not parts of longer words
  w = w.filter(function (x) { return x.length > 1 || /\d/.test(x) || w.length === 1; }); if (!w.length) return null;
  return new RegExp('(^|[^A-Za-z0-9])(' + w.sort(function (a, b) { return b.length - a.length; }).map(function (x) {
    return x.replace(/\./g, '\\.').replace(/^(clean|back|time|multi|key|black)(up|code|user|board|out)/, '$1[ -]?$2').replace(/^artnet/, 'art-?net');
  }).join('|') + ')(?![A-Za-z0-9])', 'gi');
}
function hits(text, R) {                                          // places in a text, each a list of [from, to]
  function all(r, l, at) { var m, a = []; r.lastIndex = 0; while ((m = r.exec(l))) { a.push([at + m.index + m[1].length, at + m.index + m[0].length]); if (!m[0].length) r.lastIndex++; } return a; }
  if (R.length === 1) return all(R[0], text, 0).map(function (x) { return [x]; });
  var out = [], at = 0;
  text.split('\n').forEach(function (l) {
    var g = R.map(function (r) { return all(r, l, at); });
    if (g.every(function (x) { return x.length; })) out.push([].concat.apply([], g));
    at += l.length + 1;
  });
  return out;
}
function Engine(data) {
  var docs = [], df = {}, forms = {}, same = {}, W = {t: 5, p: 1.6, b: 2, x: 1};
  function put(d, f, s) { words(s).forEach(function (w) { var t = stem(w); (forms[t] = forms[t] || {})[w] = (forms[t][w] || 0) + 1; d.tf[t] = (d.tf[t] || 0) + W[f]; d.n += W[f]; }); }
  data.s.forEach(function (r) {
    var d = {k: 0, u: r[0], n: r[1], t: r[2], p: r[3], b: r[4], x: r[5], tf: {}, n0: 0};
    d.no = r[1]; d.n = 0; put(d, 't', r[2]); put(d, 'p', r[3]); put(d, 'b', r[4]); put(d, 'x', r[5]); d.tt = terms(r[2]); docs.push(d);
  });
  data.k.forEach(function (r) { var d = {k: 1, u: r[0], s: r[1], x: r[2], p: r[3], tf: {}, n: 0}; put(d, 't', r[2]); put(d, 'b', r[3]); put(d, 'x', r[1]); d.tt = []; docs.push(d); });
  docs.forEach(function (d) { for (var t in d.tf) df[t] = (df[t] || 0) + 1; });
  var N = docs.length, avg = [0, 1].map(function (k) { var q = docs.filter(function (d) { return d.k === k; }); return q.reduce(function (a, d) { return a + d.n; }, 0) / (q.length || 1); });
  SAME.forEach(function (l) { var g = terms(l); g.forEach(function (a) { g.forEach(function (b) { if (a !== b) (same[a] = same[a] || {})[b] = 1; }); }); });
  var vocab = Object.keys(df);
  function idf(t) { return Math.sqrt(Math.log(1 + (N - df[t] + .5) / (df[t] + .5))); }   // softer: one rare word must not decide alone

  function understand(q) {
    var raw = words(q), w = raw.filter(function (x) { return STOP.indexOf(x) < 0; }), fixed = [], out = [];
    if (!w.length) w = raw;
    var open = !/\s$/.test(q);                                    // the last word may still be half typed
    w.forEach(function (x, i) {
      var t = stem(x), e = {}, y;
      if (df[t]) e[t] = 1;
      if (open && i === w.length - 1 && x.length > 1) vocab.forEach(function (v) { if (v !== t && v.indexOf(x) === 0) e[v] = Math.max(e[v] || 0, df[t] ? .35 : .8); });
      if (!Object.keys(e).length && !same[t]) {                   // unknown word: joined words, then typing mistakes
        for (y = 3; y < x.length - 2; y++) if (df[stem(x.slice(0, y))] && df[stem(x.slice(y))]) { w.push(x.slice(0, y), x.slice(y)); return; }
        var max = x.length > 7 ? 2 : x.length > 3 ? 1 : 0, best = max + 1, hit = [];
        if (max) for (var f in forms) for (var g in forms[f]) { var k = dist(x, g, max); if (k < best) { best = k; hit = [[f, g]]; } else if (k === best && k <= max) hit.push([f, g]); }
        if (max) for (var s in same) { if (!df[s] && dist(t, s, 1) === 1 && best > 1) { best = 1; hit = [[s, s]]; } }
        hit.sort(function (a, b) { return (df[b[0]] || 0) - (df[a[0]] || 0); });
        if (hit.length) { t = hit[0][0]; if (df[t]) e[t] = .9; fixed.push([x, hit[0][1]]); }
      }
      for (var z in same[t] || {}) if (df[z]) e[z] = Math.max(e[z] || 0, .55);
      out.push({w: x, t: t, e: e, v: Object.keys(e).reduce(function (m, k) { return Math.max(m, idf(k) * (e[k] >= .8 ? 1 : .8)); }, 0) || 3});
    });
    return {terms: out, fixed: fixed, raw: raw};
  }
  function search(q) {
    var u = understand(q), T = u.terms, total = T.reduce(function (a, t) { return a + t.v; }, 0), S = [], K = [];
    var no = /^\s*(\d+(?:\.\d+)+)\.?\s*$/.exec(q);              // a section number, such as 8.4
    if (no) { docs.forEach(function (d) { if (d.no === no[1] || (d.no || '').indexOf(no[1] + '.') === 0) S.push({d: d, s: 1}); }); if (S.length) return {sections: S.slice(0, 20), keys: K, fixed: [], words: []}; }
    if (!T.length) return {sections: S, keys: K, fixed: [], words: []};
    var phrase = ' ' + T.map(function (t) { return t.t; }).join(' ') + ' ';
    docs.forEach(function (d) {
      var s = 0, c = 0, norm = d.k ? .7 + .3 * d.n / avg[1] : .55 + .45 * d.n / avg[0], full = 0;
      T.forEach(function (t) {
        var m = 0, mc = 0;
        for (var k in t.e) if (d.tf[k]) { var x = t.e[k] * idf(k) * d.tf[k] * 2.2 / (d.tf[k] + 1.2 * norm); if (x > m) m = x; mc = Math.max(mc, t.e[k] >= .8 ? 1 : .75); }
        s += m; c += mc * t.v; if (mc) full++;
      });
      if (!s) return;
      c /= total; s *= .45 + .55 * c * c;
      if (d.k) { if (full === T.length && c > .8) K.push({d: d, s: s}); return; }
      if (d.tt.length) {                                          // the title itself is (part of) the question
        var inT = d.tt.filter(function (x) { return T.some(function (t) { return t.e[x] >= .8 || (t.e[x] && .5); }); }).length / d.tt.length;
        var strong = d.tt.every(function (x) { return T.some(function (t) { return t.e[x] >= .8; }); });
        var all = d.tt.every(function (x) { return T.some(function (t) { return t.e[x]; }); });
        s *= 1 + .35 * inT * c + (strong ? 1.1 : all ? .8 : 0);
        if ((' ' + d.tt.join(' ') + ' ') === phrase) s *= 1.5;
      }
      var pt = d.pt = d.pt || terms(d.p);                         // the chapter names the object: Copy & Paste in the chapter Cue
      if (T.some(function (t) { return pt.some(function (x) { return t.e[x] >= .8; }); }) && T.some(function (t) { return d.tt.some(function (x) { return t.e[x] >= .8 && pt.indexOf(x) < 0; }); })) s *= 1.35;
      if (T.length > 1 && (' ' + (d.ph = d.ph || terms(d.x).join(' ')) + ' ').indexOf(phrase) >= 0) s *= 1.2;
      if (d.u.indexOf('releases.html') === 0) s *= .3;            // old release notes come last
      if (d.u.indexOf('key-sequences.html') === 0) s *= .5;       // their rows are shown as keys
      if (d.x.length < 60) s *= .6;
      S.push({d: d, s: s});
    });
    function by(a, b) { return b.s - a.s; }
    S.sort(by); K.sort(by);
    if (S.length) S = S.filter(function (r) { return r.s > S[0].s * .22; });
    if (K.length) K = K.filter(function (r) { return r.s > K[0].s * .6; });
    var hl = {}; T.forEach(function (t) { var own = Object.keys(t.e).some(function (k) { return t.e[k] >= .8; }); for (var k in t.e) if (!own || t.e[k] >= .8) for (var f in forms[k]) hl[f] = 1; });   // mark the typed words; similar words only if the guide doesn't know the typed one
    return {sections: S.slice(0, 20), keys: K.slice(0, 3), fixed: u.fixed, words: Object.keys(hl)};
  }
  // Every place in the guide, in reading order: one word - each time it appears; more words - each line that has all of them.
  // If no line has them all, the places are the found sections.
  function places(q) {
    var u = understand(q), R = u.terms.map(function (t) {
      var k = Object.keys(t.e), own = k.filter(function (x) { return t.e[x] >= .8; }), f = [];
      (own.length ? own : k).forEach(function (x) { f = f.concat(Object.keys(forms[x])); }); return rx(f);
    }).filter(Boolean), P = [];
    if (!R.length) return {R: R, P: P, lines: true};
    docs.forEach(function (d) { if (!d.k) hits(d.t + '\n' + d.x, R).forEach(function (h, i) { P.push({u: d.u, i: i}); }); });
    if (P.length) return {R: R, P: P, lines: true};
    return {R: R, P: search(q).sections.map(function (r) { return {u: r.d.u, i: -1}; }), lines: false};
  }
  function title(u) { for (var i = 0; i < docs.length; i++) if (!docs[i].k && docs[i].u === u) return docs[i].no + ' ' + docs[i].t; return ''; }
  return {search: search, places: places, title: title};
}
if (typeof module !== 'undefined' && module.exports) { module.exports = Engine; return; }

// ---------- Page ----------
var engine = null, loading = false, box, input, list, cur = -1, before, HL = [], me = document.currentScript && document.currentScript.src || 'search.js';
function esc(s) { return s.replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
function mark(s, w) { var r = rx(w); s = esc(s); return r ? s.replace(r, '$1<mark>$2</mark>') : s; }
function snippet(x, w) {                                          // the lines with most of the words
  var r = rx(w), L = x.split('\n').filter(function (l) { return l.length > 3 && !/^[^|]*\| What it does$/.test(l); }), best = 0, bs = -1;
  L.forEach(function (l, i) { var u = {}; (l.toLowerCase().match(r) || []).forEach(function (m) { u[m.replace(/^[^a-z0-9]/, '')] = 1; }); var n = Object.keys(u).length - i * .01; if (n > bs) { bs = n; best = i; } });
  var s = L[best] || '', i = best;
  while (s.length < 130 && L[++i]) s += ' · ' + L[i];
  if (s.length > 210) { var m = r && s.search(r); if (m > 150) s = '… ' + s.slice(s.indexOf(' ', m - 70) + 1); if (s.length > 210) s = s.slice(0, 210).replace(/\s\S*$/, '') + ' …'; }
  return s;
}
var waiting = [];
function load(done) {
  if (engine) return done();
  if (window.VIBE_SEARCH) { engine = Engine(window.VIBE_SEARCH); return done(); }
  waiting.push(done); if (loading) return; loading = true;
  var s = document.createElement('script'); s.src = me.replace('search.js', 'search-data.js');
  s.onload = function () { engine = Engine(window.VIBE_SEARCH); loading = false; waiting.splice(0).forEach(function (f) { f(); }); };
  s.onerror = function () { loading = false; waiting = []; if (list) list.innerHTML = '<p class="vs-none">The search could not be loaded. Reload the page and try again.</p>'; };
  document.head.appendChild(s);
}
function row(u, inner, c) { return '<a class="vs-row ' + (c || '') + '" role="option" href="' + esc(u) + '">' + inner + '</a>'; }
function show() {
  var q = input.value, h = '';
  cur = -1; input.removeAttribute('aria-activedescendant');
  try { sessionStorage.setItem('vibeQuery', q); } catch (e) {}
  if (!q.trim()) {
    HL = [];
    h = '<h3>Common tasks</h3><div class="vs-tasks">' + TASKS.map(function (t) { return row(t[1], esc(t[0]), 'vs-task'); }).join('') + '</div>';
  } else {
    if (!engine) { list.innerHTML = ''; return load(show); }
    var r = engine.search(q); HL = r.words;
    if (r.fixed.length) h += '<p class="vs-fixed">Showing results for ' + r.fixed.map(function (f) { return '<b>' + esc(f[1]) + '</b>'; }).join(', ') + '</p>';
    if (r.keys.length) h += '<h3>Keys</h3>' + r.keys.map(function (k) { return row(k.d.u, '<span class="vs-seq">' + esc(k.d.s) + '</span><span class="vs-what">' + esc(k.d.x) + '</span>', 'vs-key'); }).join('');
    if (r.sections.length) h += '<h3>Sections</h3>' + r.sections.map(function (k) {
      var d = k.d; return row(d.u, '<span class="vs-title"><i>' + esc(d.no) + '</i> ' + mark(d.t, HL) + '</span>' + (d.p ? '<span class="vs-path">' + esc(d.p) + '</span>' : '') + '<span class="vs-text">' + mark(snippet(d.x, HL), HL) + '</span>');
    }).join('');
    if (!r.keys.length && !r.sections.length) h = '<p class="vs-none">Nothing found for <b>' + esc(q.trim()) + '</b>.<br>Try fewer words, or another word for the same thing.</p>';
  }
  list.innerHTML = h; list.scrollTop = 0;
  Array.prototype.forEach.call(list.querySelectorAll('.vs-row'), function (a, i) { a.id = 'vs-r' + i; a.setAttribute('aria-selected', 'false'); });
  box.querySelector('.vs-count').textContent = q.trim() ? found(q) : '';
}
function found(q) {
  if (!engine) return ''; var p = engine.places(q), n = p.P.length, c = {}; if (!n) return '';
  p.P.forEach(function (x) { c[x.u.split('#')[0]] = 1; }); c = Object.keys(c).length;
  return (p.lines ? 'Found ' + n + (n === 1 ? ' time' : ' times') : n + (n === 1 ? ' section' : ' sections')) + ' in ' + c + (c === 1 ? ' chapter' : ' chapters');
}
function move(n) {
  var a = list.querySelectorAll('.vs-row'); if (!a.length) return;
  if (a[cur]) { a[cur].classList.remove('vs-on'); a[cur].setAttribute('aria-selected', 'false'); }
  cur = (cur + n + a.length + (cur < 0 && n < 0 ? 1 : 0)) % a.length;
  a[cur].classList.add('vs-on'); a[cur].setAttribute('aria-selected', 'true'); a[cur].scrollIntoView({block: 'nearest'}); input.setAttribute('aria-activedescendant', a[cur].id);
}
function open() {
  if (!box) make();
  if (!box.hidden) return;
  before = document.activeElement; box.hidden = false;
  try { input.value = sessionStorage.getItem('vibeQuery') || ''; } catch (e) {}
  show(); load(function () {}); input.focus(); input.select();
}
function close() { if (!box || box.hidden) return; box.hidden = true; if (before && before.focus) before.focus(); }
function go(a) { var u = a.getAttribute('href'), q = input.value.trim(); close(); if (q) find(q, u); else location.href = u; }
function make() {
  box = el('<div class="vs-back" hidden><div class="vs-box" role="dialog" aria-modal="true" aria-label="Search the manual"><div class="vs-top"><i class="fa fa-search" aria-hidden="true"></i><input type="text" enterkeyhint="search" placeholder="What do you want to do?" aria-label="Search the manual" role="combobox" aria-expanded="true" aria-controls="vs-list" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" class="vs-x" aria-label="Close the search">Close</button></div><div class="vs-list" id="vs-list" role="listbox" aria-label="Results"></div><div class="vs-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> choose &nbsp; <kbd>Enter</kbd> open &nbsp; <kbd>Esc</kbd> close</span><span class="vs-count" aria-live="polite"></span></div></div></div>');
  document.body.appendChild(box); input = box.querySelector('input'); list = box.querySelector('.vs-list');
  var t; input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(show, 90); });
  box.addEventListener('mousedown', function (e) { if (e.target === box) close(); });
  box.querySelector('.vs-x').addEventListener('click', close);
  list.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(a); } });
  box.addEventListener('keydown', function (e) {
    e.stopPropagation();                                          // the page has its own keys
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter' && e.target === input) { e.preventDefault(); clearTimeout(t); var o = cur; if (o < 0) show(); var a = list.querySelectorAll('.vs-row')[Math.max(o, 0)]; if (a) a.click(); }
    else if (e.key === 'Tab') { var f = box.querySelectorAll('input,button,a'), i = Array.prototype.indexOf.call(f, document.activeElement); if (e.shiftKey ? i === 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
  });
}

// ---------- Find bar: stays open and goes from one finding to the next, over all chapters, until it is closed ----------
var F = null, bar;                                                // F: q words, n place now (-1: none), at section, P places
function page() { return location.pathname.split('/').pop() || 'index.html'; }
function save(jump) { try { sessionStorage.setItem('vibeFind', JSON.stringify({q: F.q, n: F.n, at: F.at, jump: !!jump})); } catch (e) {} }
function find(q, u) {
  load(function () {
    F = engine.places(q); F.q = q; F.at = u; F.n = -1;
    F.P.some(function (p, i) { if (p.u === u) { F.n = i; return true; } });
    visit();
  });
}
function visit() {                                                // shows place n, on this page or another one
  var bk = document.querySelector('.book'); if (bk && window.innerWidth <= 600) bk.classList.remove('with-summary');   // phone: the menu covers the page
  if (F.at.split('#')[0] === page()) { save(); if (decodeURIComponent(location.hash.slice(1)) !== F.at.split('#')[1]) history.pushState(null, '', '#' + F.at.split('#')[1]); paint(); show1(); }
  else { save(true); location.href = F.at; }
}
function step(d) {
  var N = F.P.length, n = F.n; if (!N) return;
  if (F.P[n] && F.P[n].u.split('#')[0] !== page() || n < 0) {     // the reader went elsewhere: go on from here
    var before = -1, here = -1, order = {}, k = 0, i;
    document.querySelectorAll('.book-summary li.chapter[data-path]').forEach(function (l) { var f = l.getAttribute('data-path'); if (!(f in order)) order[f] = k++; });
    var now = order[page()], secs = [].map.call(document.querySelectorAll('.page-inner .section'), function (x) { return page() + '#' + x.id; }), cs = n < 0 ? secs.indexOf(F.at) : 0;
    for (i = 0; i < N; i++) { var f = F.P[i].u.split('#')[0], o = order[f]; if (o < now || o === now && secs.indexOf(F.P[i].u) < cs) before = i; else if (here < 0) here = i; }
    n = d > 0 ? (here < 0 ? 0 : here) : (before < 0 ? N - 1 : before);
  } else n = (n + d + N) % N;
  F.n = n; F.at = F.P[n].u; visit();
}
function stop() { F = null; try { sessionStorage.removeItem('vibeFind'); } catch (e) {} clearMarks(); if (bar) bar.hidden = true; document.querySelectorAll('.vs-n').forEach(function (x) { x.remove(); }); }
function clearMarks() { document.querySelectorAll('mark.vs-mark').forEach(function (m) { var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); }); }
function own(sec) {                                               // the text of a section without its sub-sections, the way make_search.py reads it
  var T = {s: '', n: []}, cells = 0;
  (function walk(e) {
    for (var c = e.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { T.n.push([c, T.s.length]); T.s += c.data.replace(/\n/g, ' '); continue; }
      if (c.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(c.tagName) || c.classList.contains('section') || c.classList.contains('header-section-number') || c.classList.contains('anchor-section')) continue;
      if (c.tagName === 'TR') cells = 0;
      if (/^T[DH]$/.test(c.tagName)) T.s += cells++ ? '|' : '\n'; else if (/^(P|LI|BR|PRE)$/.test(c.tagName)) T.s += '\n';
      walk(c); if (/^H[1-6]$/.test(c.tagName)) T.s += '\n';
    }
  })(sec);
  if (sec.classList.contains('level1')) T.s = T.s.split('Chapter index:')[0];
  return T;
}
function paint() {                                                // marks the findings of this page
  clearMarks();
  var ms = [];
  document.querySelectorAll('.page-inner .section').forEach(function (sec) {
    var T = own(sec), u = page() + '#' + sec.id, h = hits(T.s, F.R), base = -1, by = [];
    if (F.lines) F.P.some(function (p, i) { if (p.u === u) { base = i; return true; } });
    if (!h.length && u === F.at) F.R.forEach(function (r) { h = h.concat(hits(T.s, [r])); });   // opened from the list: mark the single words
    h.forEach(function (x, i) { x.forEach(function (sp) { T.n.forEach(function (n) { var a = Math.max(sp[0], n[1]), b = Math.min(sp[1], n[1] + n[0].data.length); if (a < b) by.push([n[0], a - n[1], b - n[1], base < 0 ? -1 : base + i]); }); }); });
    ms = ms.concat(by);
  });
  ms.sort(function (a, b) { return b[1] - a[1]; });               // from the end of each text, so the positions stay right
  ms.forEach(function (m) { var t = m[0].splitText(m[1]); t.splitText(m[2] - m[1]); var k = document.createElement('mark'); k.className = 'vs-mark'; k.setAttribute('data-p', m[3]); t.parentNode.insertBefore(k, t); k.appendChild(t); });
}
function show1() {
  document.querySelectorAll('mark.vs-cur').forEach(function (m) { m.classList.remove('vs-cur'); });
  var c = F.n < 0 || !F.lines ? [] : document.querySelectorAll('mark[data-p="' + F.n + '"]'), sec = document.getElementById(decodeURIComponent(F.at.split('#')[1] || ''));
  [].forEach.call(c, function (m) { m.classList.add('vs-cur'); });
  if (c.length) c[0].scrollIntoView({block: 'center'}); else if (sec) sec.scrollIntoView();
  drawBar();
}
function drawBar() {
  if (!bar) {
    bar = el('<div class="vs-bar" role="search" aria-label="Findings"><button type="button" class="vs-q" title="Back to the list"></button><span class="vs-pos" aria-live="polite"></span><button type="button" class="vs-up" title="Previous (Shift+F3)" aria-label="Previous finding"><i class="fa fa-chevron-up"></i></button><button type="button" class="vs-dn" title="Next (F3)" aria-label="Next finding"><i class="fa fa-chevron-down"></i></button><button type="button" class="vs-end" title="End the search (Esc)" aria-label="End the search"><i class="fa fa-times"></i></button><div class="vs-where"></div></div>');
    document.body.appendChild(bar);
    bar.querySelector('.vs-q').addEventListener('click', open); bar.querySelector('.vs-up').addEventListener('click', function () { step(-1); });
    bar.querySelector('.vs-dn').addEventListener('click', function () { step(1); }); bar.querySelector('.vs-end').addEventListener('click', stop);
  }
  bar.hidden = false; var N = F.P.length;
  bar.querySelector('.vs-q').textContent = F.q; bar.querySelector('.vs-pos').textContent = (F.n < 0 ? '–' : F.n + 1) + ' of ' + N;
  bar.querySelector('.vs-where').textContent = engine.title(F.at);
  document.querySelectorAll('.vs-n').forEach(function (x) { x.remove(); });
  var by = {}; F.P.forEach(function (p) { var f = p.u.split('#')[0]; by[f] = (by[f] || 0) + 1; });
  document.querySelectorAll('.book-summary ul.summary > li.chapter[data-path]').forEach(function (l) { var f = l.getAttribute('data-path'), a = l.querySelector('a'); if (by[f] && a) { a.appendChild(el('<span class="vs-n">' + by[f] + '</span>')); delete by[f]; } });
}
function arrive() {                                               // a page was opened while the find bar is on
  var m; try { m = JSON.parse(sessionStorage.getItem('vibeFind')); } catch (e) {}
  if (!m || !m.q) return;
  load(function () {
    F = engine.places(m.q); F.q = m.q; F.n = m.n; F.at = m.at; save(); paint();
    if (m.jump) show1(); else drawBar();
  });
}
function start() {
  var side = document.querySelector('.book-summary ul.summary'), first = side && side.querySelector('li.chapter');
  if (first) { var b = el('<button type="button" class="vs-side"><i class="fa fa-search" aria-hidden="true"></i> Search the manual</button>'); b.addEventListener('click', open); var li = document.createElement('li'); li.appendChild(b); side.insertBefore(li, first); }
  function button() {                                             // the magnifier in the toolbar, next to the menu button
    var h = document.querySelector('.book-header'); if (!h || h.querySelector('.vs-open')) return !!h;
    var a = el('<a class="btn pull-left vs-open" href="#" title="Search" aria-label="Search"><i class="fa fa-search"></i></a>'), first = h.querySelector('.btn');
    a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(); });
    h.insertBefore(a, first ? first.nextSibling : h.firstChild); return true;
  }
  var n = 0, i = setInterval(function () { if (button() && n > 5 || ++n > 40) clearInterval(i); }, 100);
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || !typing && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === '/' || e.key === 'f')) { e.preventDefault(); open(); }
    else if (e.key === 'F3' && F) { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
    else if (e.key === 'Escape' && F) stop();
  });
  if (document.readyState === 'complete') setTimeout(arrive, 100); else window.addEventListener('load', function () { setTimeout(arrive, 100); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
