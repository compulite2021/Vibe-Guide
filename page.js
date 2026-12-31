/* Vibe manual, small screens: wide tables scroll sideways, and the page keeps its place when the phone is turned or the page is loaded again. */
(function () {
'use strict';
var ITEMS = '.page-inner h1,.page-inner h2,.page-inner h3,.page-inner h4,.page-inner h5,.page-inner h6,.page-inner p,.page-inner li,.page-inner tr,.page-inner pre';
var items, inner, width, place = null, hold = false, timers = [], saving;

function tables() {
  document.querySelectorAll('.page-inner table').forEach(function (t) {
    if (t.parentNode.closest('table,.table-scroll')) return;
    var d = document.createElement('div'); d.className = 'table-scroll';
    t.parentNode.insertBefore(d, t); d.appendChild(t);
    d.addEventListener('scroll', function () { edge(d); }, {passive: true});
  });
  edges();
}
function edge(d) {                                                // fades the side where the table goes on
  var more = d.scrollWidth - d.clientWidth;
  d.classList.toggle('more-right', more - d.scrollLeft > 2); d.classList.toggle('more-left', more > 2 && d.scrollLeft > 2);
  if (more > 2) d.tabIndex = 0; else d.removeAttribute('tabindex');   // also with the arrow keys
}
function edges() { document.querySelectorAll('.table-scroll').forEach(edge); }

function scroller() {                                             // bookdown scrolls another element on wide screens
  var a = document.querySelector('.book-body'), b = document.querySelector('.body-inner');
  return b.scrollHeight > b.clientHeight + 1 && getComputedStyle(b).position !== 'static' ? b : a;
}
function line() { var h = document.querySelector('.book-header'); return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0; }
function look() {                                                 // the first text under the toolbar, and how much of it is already above
  if (hold || inner.clientWidth !== width) return;
  var y = line() + 1, i, r;
  for (i = 0; i < items.length; i++) {
    r = items[i].getBoundingClientRect();
    if (r.height && r.bottom > y) { place = {i: i, part: r.top < y ? (y - r.top) / r.height : 0, gap: r.top < y ? 0 : r.top - y, top: scroller().scrollTop < 2}; break; }
  }
  if (place) try { sessionStorage.setItem('vibePlace:' + location.pathname, JSON.stringify(place)); } catch (e) {}
}
function back() {
  var e = place && items[place.i]; if (!e) return;
  var s = scroller(); if (place.top) { s.scrollTop = 0; return; }
  var r = e.getBoundingClientRect(), d = r.top + place.part * r.height - place.gap - line() - 1;
  if (Math.abs(d) > 1) s.scrollTop += d;
}
function keep() {                                                 // again after a moment: phones turn the page in several steps
  free(); hold = true; back();
  timers = [60, 200, 500, 900].map(function (t) { return setTimeout(back, t); });
  timers.push(setTimeout(function () { hold = false; }, 1200));
}
function free() { timers.forEach(clearTimeout); timers = []; hold = false; }

function start() {
  inner = document.querySelector('.page-inner'); if (!inner || !document.querySelector('.book-body')) return;
  tables(); items = document.querySelectorAll(ITEMS); width = inner.clientWidth;
  document.addEventListener('scroll', function (e) {
    if (e.target.className && /table-scroll/.test(e.target.className)) return;
    if (!saving) { look(); saving = setTimeout(function () { saving = 0; look(); }, 100); }   // also while scrolling: the phone may be turned at any moment
  }, {capture: true, passive: true});
  ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (n) { document.addEventListener(n, function () { if (hold) free(); }, {capture: true, passive: true}); });
  function turned() { if (inner.clientWidth === width) return; width = inner.clientWidth; edges(); if (place) keep(); }
  if (window.ResizeObserver) new ResizeObserver(turned).observe(inner); else window.addEventListener('resize', turned);
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && (nav.type === 'reload' || nav.type === 'back_forward')) {
    try { place = JSON.parse(sessionStorage.getItem('vibePlace:' + location.pathname)); } catch (e) {}
    if (place) { keep(); window.addEventListener('load', function () { if (hold) keep(); edges(); }); return; }
  }
  window.addEventListener('load', function () { edges(); look(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
