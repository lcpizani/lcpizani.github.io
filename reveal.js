// Page-opening animation, shared by every page.
// 1. The page's main heading ([data-letters]) appears letter by letter,
//    or with data-letters="type", gets typed out with a blinking caret.
// 2. Everything marked .rv fades in the first time its section ([data-reveal])
//    reaches the screen, the same gentle fade as the About page. Content that is
//    on screen at load waits for the heading to finish first.
(function () {
  // Tells the CSS this script is running; without it, hidden content is
  // shown anyway after a moment (see .rv in style.css).
  document.documentElement.classList.add('reveal-ready');

  var STEP = 40;      // ms between letters
  var LETTER = 450;   // ms each letter takes to settle

  var start = performance.now();
  var headingDone = 0; // ms after load when the heading has (nearly) finished

  function splitLetters(el) {
    var i = 0;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 1) { walk(child); return; }
        if (child.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          // Keep each word together so lines only break between words.
          var word = document.createElement('span');
          word.className = 'w';
          Array.from(part).forEach(function (ch) {
            var c = document.createElement('span');
            c.className = 'ch';
            c.textContent = ch;
            c.style.setProperty('--i', i++);
            word.appendChild(c);
          });
          frag.appendChild(word);
        });
        node.replaceChild(frag, child);
      });
    }

    var label = el.textContent.replace(/\s+/g, ' ').trim();
    var visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    while (el.firstChild) visual.appendChild(el.firstChild);
    walk(visual);

    // Screen readers get the plain sentence, not one letter at a time.
    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = label;
    el.appendChild(sr);
    el.appendChild(visual);
    el.classList.add('lettered');
    return i;
  }

  // data-letters="type": typed out like someone at a keyboard, with a caret.
  // Uneven gaps between keys, a little hesitation after commas and spaces.
  function typeOut(el) {
    var chars = el.querySelectorAll('.ch');
    if (!chars.length) return 0;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      chars.forEach(function (c) { c.classList.add('typed'); });
      return 0;
    }

    var caret = document.createElement('span');
    caret.className = 'caret';
    var first = chars[0];
    first.parentNode.insertBefore(caret, first);

    var t = 450; // caret blinks for a moment before the first key
    var times = [];
    chars.forEach(function (c) {
      times.push(t);
      var ch = c.textContent;
      var next = c.nextSibling ? 0 : 1; // last letter of a word: the space comes next
      t += 55 + Math.random() * 75;
      if (next) t += 40 + Math.random() * 60;
      if (/[,.]/.test(ch)) t += 160;
    });

    chars.forEach(function (c, k) {
      setTimeout(function () {
        c.classList.add('typed');
        c.parentNode.insertBefore(caret, c.nextSibling);
        caret.classList.add('busy');      // solid while typing
        clearTimeout(caret._idle);
        caret._idle = setTimeout(function () { caret.classList.remove('busy'); }, 260);
      }, times[k]);
    });

    // Done typing: blink a few more times, then fade away.
    var end = times[times.length - 1];
    setTimeout(function () { caret.classList.add('gone'); }, end + 2600);
    return end;
  }

  var heading = document.querySelector('[data-letters]');
  if (heading) {
    var count = splitLetters(heading);
    if (heading.getAttribute('data-letters') === 'type') {
      headingDone = typeOut(heading) + 150;
    } else {
      // Let the rest of the opening content start as the last letters land.
      headingDone = Math.max(0, (count - 1) * STEP + LETTER - 250);
    }
    var group = heading.closest('[data-reveal], .slide');
    if (group) group.style.setProperty('--after', headingDone + 'ms');
  }

  var sections = document.querySelectorAll('[data-reveal]');
  function show(section) {
    if (section.classList.contains('in')) return;
    var wait = headingDone - (performance.now() - start);
    if (wait > 0 && !section.style.getPropertyValue('--after')) {
      section.style.setProperty('--after', Math.round(wait) + 'ms');
    }
    section.classList.add('in');
  }

  if (!('IntersectionObserver' in window)) {
    sections.forEach(show);
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
  sections.forEach(function (s) { io.observe(s); });
})();
