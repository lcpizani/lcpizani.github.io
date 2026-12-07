// About page, two separate jobs:
// 1. Reveal: a section's content fades in (first time only) as soon as a
//    bit of it has scrolled into view, so it keeps up as you scroll.
// 2. Side dots: the dot lights up for whichever section is in the middle
//    of the screen.
(function () {
  var slides = document.querySelectorAll('.slide');
  var dots = document.querySelectorAll('.dots a');

  // Timelines reveal oldest-first: number each stop from the bottom up.
  document.querySelectorAll('.tl').forEach(function (tl) {
    var items = tl.querySelectorAll('.tl-item');
    items.forEach(function (li, i) { li.style.setProperty('--k', items.length - 1 - i); });
  });
  document.documentElement.classList.add('tl-ready');

  function reveal(slide) { slide.classList.add('in'); }

  function light(slide) {
    dots.forEach(function (d) {
      var on = d.getAttribute('href') === '#' + slide.id;
      d.classList.toggle('on', on);
      if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
  }

  if (!('IntersectionObserver' in window)) {
    slides.forEach(reveal);
    return;
  }

  var revealer = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { reveal(e.target); revealer.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -15% 0px', threshold: 0 });

  var lighter = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) light(e.target); });
  }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });

  slides.forEach(function (s) { revealer.observe(s); lighter.observe(s); });

  // Arriving with a #section link: show that section right away.
  var id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { /* malformed hash: ignore */ }
  var target = id && document.getElementById(id);
  if (target && target.classList.contains('slide')) { reveal(target); light(target); }
})();

// About page, one section at a time (bigger screens only).
// A scroll gesture blurs the current section out and the next one in, so
// you're never halfway between two. The page doesn't scroll on its own here
// (html.paged hides the scrollbar); every movement goes through this code,
// so a trackpad's coasting can't sneak in and leave you between sections.
// If a section is ever taller than the screen (say, after opening "More
// detail"), you scroll through it first, and the next gesture moves on.
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  if (!slides.length) return;

  var root = document.documentElement;
  var big = window.matchMedia('(min-width: 761px) and (min-height: 641px)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var OUT = 300, IN = 600;  // ms: blur out, then blur in (match the CSS)
  var GAP = 300;            // ms of quiet that ends a gesture

  var busy = false;         // a transition is running
  var used = false;         // this gesture already moved us (or stopped at an edge)
  var inside = false;       // this gesture is scrolling within a tall section
  var lastWheel = 0, lastAbs = 0;

  function paged() { return big.matches; }
  function sync() {
    root.classList.toggle('paged', paged());
    if (paged()) align();
  }

  function top(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function tall(el) { return el.offsetHeight > window.innerHeight + 2; }
  function current() {
    var mid = window.scrollY + window.innerHeight / 2;
    for (var i = slides.length - 1; i >= 0; i--) if (top(slides[i]) <= mid) return i;
    return 0;
  }
  function room(el, dir) {
    if (!tall(el)) return 0;
    var r = el.getBoundingClientRect();
    return Math.max(0, dir > 0 ? r.bottom - window.innerHeight : -r.top);
  }
  function jump(y) { window.scrollTo({ top: Math.max(0, y), behavior: 'instant' }); }
  function align() {
    var el = slides[current()];
    if (!tall(el)) jump(top(el));
  }

  function show(i, dir) {
    if (i < 0 || i >= slides.length || i === current()) return;
    var from = slides[current()], to = slides[i];
    var y = dir < 0 && tall(to) ? top(to) + to.offsetHeight - window.innerHeight : top(to);
    if (still.matches) { jump(y); return; }
    busy = true;
    from.style.setProperty('--dir', dir);
    to.style.setProperty('--dir', dir);
    from.classList.add('leaving');
    setTimeout(function () {
      to.classList.add('entering');
      jump(y);
      from.classList.remove('leaving');
      void to.offsetWidth;            // start blurred, then clear
      to.classList.remove('entering');
      setTimeout(function () { busy = false; }, IN);
    }, OUT);
  }

  // One step of input: move within a tall section, or go to the next one.
  function step(dir, px, fresh) {
    if (fresh) { used = false; inside = false; }
    if (busy || used) return;
    var left = room(slides[current()], dir);
    if (left > 2) { inside = true; jump(window.scrollY + dir * Math.min(px, left)); return; }
    used = true;
    // A flick through a tall section stops at its edge; the next one moves on.
    if (!inside) show(current() + dir, dir);
  }

  window.addEventListener('wheel', function (e) {
    if (!paged() || e.ctrlKey) return;   // ctrl+wheel is pinch-zoom
    e.preventDefault();
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    var now = performance.now(), abs = Math.abs(e.deltaY);
    // A new gesture: a pause, or a fresh push while the last one was coasting
    // (coasting only ever slows down).
    var fresh = now - lastWheel > GAP || (!busy && used && abs > lastAbs + 4 && abs > 8);
    lastWheel = now; lastAbs = abs;
    if (abs < 1) return;
    var px = e.deltaMode === 1 ? abs * 16 : e.deltaMode === 2 ? window.innerHeight : abs;
    step(e.deltaY > 0 ? 1 : -1, px, fresh);
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (!paged() || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var k = e.key, line = 80, page = window.innerHeight * 0.85;
    if (k === ' ' && t && t.tagName === 'BUTTON') return;
    var map = { ArrowDown: [1, line], ArrowUp: [-1, line], PageDown: [1, page], PageUp: [-1, page], ' ': [e.shiftKey ? -1 : 1, page] };
    if (k === 'Home' || k === 'End') {
      e.preventDefault();
      if (!busy) show(k === 'Home' ? 0 : slides.length - 1, k === 'Home' ? -1 : 1);
      return;
    }
    if (!map[k]) return;
    e.preventDefault();
    step(map[k][0], map[k][1], true);
  });

  // Touch (tablets): one swipe, one section; drag through tall ones.
  var touchY = null, touchFresh = false;
  window.addEventListener('touchstart', function (e) {
    touchY = e.touches.length === 1 ? e.touches[0].clientY : null;
    touchFresh = true;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (!paged() || touchY === null) return;
    e.preventDefault();
    var y = e.touches[0].clientY, dy = touchY - y;
    var dir = dy > 0 ? 1 : -1;
    if (room(slides[current()], dir) > 2) { touchY = y; step(dir, Math.abs(dy), touchFresh); touchFresh = false; return; }
    if (Math.abs(dy) < 30) return;
    step(dir, Math.abs(dy), touchFresh);
    touchFresh = false;
  }, { passive: false });

  // Side dots and #links: blur over to the section instead of scrolling.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || !paged()) return;
    var el = document.getElementById(a.getAttribute('href').slice(1));
    var i = slides.indexOf(el);
    if (i < 0) return;
    e.preventDefault();
    if (!busy) show(i, i < current() ? -1 : 1);
    history.replaceState(null, '', '#' + el.id);
  });

  // Tabbing to a link in another section: the browser scrolls it into view,
  // which can leave you between two sections. Settle on the right one.
  document.addEventListener('focusin', function (e) {
    if (!paged() || busy) return;
    var slide = e.target.closest && e.target.closest('.slide');
    if (!slide) return;
    requestAnimationFrame(function () {
      var r = slide.getBoundingClientRect();
      if (tall(slide)) {
        var er = e.target.getBoundingClientRect();
        if (er.top < 0 || er.bottom > window.innerHeight) jump(window.scrollY + er.top - window.innerHeight / 3);
        var nr = slide.getBoundingClientRect();
        if (nr.top > 0) jump(top(slide));
        else if (nr.bottom < window.innerHeight) jump(top(slide) + slide.offsetHeight - window.innerHeight);
      } else if (Math.abs(r.top) > 1) {
        jump(top(slide));
      }
    });
  });

  // Opening or closing "More detail" changes a section's height; stay lined up.
  document.addEventListener('toggle', function () {
    if (!paged() || busy) return;
    var el = slides[current()];
    if (!tall(el)) { jump(top(el)); return; }
    var r = el.getBoundingClientRect();
    if (r.bottom < window.innerHeight) jump(top(el) + el.offsetHeight - window.innerHeight);
  }, true);

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(sync, 150);
  });
  if (big.addEventListener) big.addEventListener('change', sync);
  sync();
})();
