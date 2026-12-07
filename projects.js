// Projects: click a row to open the project in a focused window.
// The window has the picture on top, a header (title + the row's hook),
// the story on the left, a side column with the stack and links, and
// Previous / Next to move between projects (also the ← → keys).
(function () {
  var dialog = document.querySelector('.pd');
  if (!dialog) return;

  var $ = function (sel) { return dialog.querySelector(sel); };
  var panel = $('.pd-panel');
  var view = $('.pd-view');
  var mediaSlot = $('.pd-media-slot');
  var metaEl = $('.pd-meta');
  var titleEl = $('#pd-title');
  var leadEl = $('.pd-lead');
  var storyEl = $('.pd-story');
  var asideEl = $('.pd-aside');
  var closeBtn = $('.pd-close');
  var prevBtn = $('.pd-prev');
  var nextBtn = $('.pd-next');
  var countEl = $('.pd-count');
  var statusEl = $('#pd-status');
  var nav = $('.pd-nav');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var articles = Array.prototype.slice.call(document.querySelectorAll('.pw'))
    .filter(function (a) { return a.querySelector('.pw-detail'); });
  var current = null; // the <article> that is open
  var openedFrom = null; // the article whose row opened the window
  var closing = false;

  function text(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function nameOf(article) {
    return text(article.querySelector('.pw-name')) || text(article.querySelector('.pw-title'));
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  // Start the panel where the row is, so it feels like it grows out of it.
  function offsetFrom(row) {
    var a = row.getBoundingClientRect();
    var b = panel.getBoundingClientRect();
    var dy = (a.top + a.height / 2) - (b.top + b.height / 2);
    return 'translateY(' + Math.max(-160, Math.min(160, dy)) + 'px) scale(0.94)';
  }

  // Build the window's contents from an article's hidden detail.
  function render(article) {
    var detail = article.querySelector('.pw-detail').cloneNode(true);

    // picture
    mediaSlot.innerHTML = '';
    var stage = detail.querySelector('.pw-stage');
    if (stage) {
      var img = stage.querySelector('img');
      if (img) img.removeAttribute('loading'); // it's on screen now
      mediaSlot.appendChild(stage);
    }
    panel.classList.toggle('no-media', !stage);

    // header
    var meta = text(article.querySelector('.pw-meta'));
    var when = text(article.querySelector('.pw-when'));
    metaEl.textContent = meta;
    if (when) {
      var whenEl = document.createElement('span');
      whenEl.className = 'pd-when';
      whenEl.textContent = (meta ? ' · ' : '') + when;
      metaEl.appendChild(whenEl);
    }
    titleEl.textContent = nameOf(article);
    leadEl.textContent = text(article.querySelector('.pw-hook'));

    // side column: stack + links
    asideEl.innerHTML = '';
    var tags = detail.querySelector('.pd-tags');
    var links = detail.querySelector('.pd-links');
    if (tags) {
      var card = document.createElement('div');
      card.className = 'pd-card';
      card.innerHTML = '<h3 class="pd-label">Built with</h3>';
      card.appendChild(tags);
      asideEl.appendChild(card);
    }
    if (links) asideEl.appendChild(links);
    asideEl.hidden = !tags && !links;

    // story: whatever is left (labels + paragraphs), grouped into sections
    storyEl.innerHTML = '';
    var section = null;
    Array.prototype.slice.call(detail.children).forEach(function (el) {
      if (el.matches('.pd-label') || !section) {
        section = document.createElement('section');
        section.className = 'pd-section';
        storyEl.appendChild(section);
      }
      section.appendChild(el);
    });

    // previous / next
    var i = articles.indexOf(article);
    var n = articles.length;
    nav.hidden = n < 2;
    if (n >= 2) {
      var prev = articles[(i - 1 + n) % n];
      var next = articles[(i + 1) % n];
      prevBtn.querySelector('.pd-step-name').textContent = nameOf(prev);
      nextBtn.querySelector('.pd-step-name').textContent = nameOf(next);
      prevBtn.setAttribute('aria-label', 'Previous project: ' + nameOf(prev));
      nextBtn.setAttribute('aria-label', 'Next project: ' + nameOf(next));
      countEl.textContent = pad(i + 1) + ' / ' + pad(n);
    }

    panel.style.setProperty('--tint', getComputedStyle(article).getPropertyValue('--tint') || '');
    current = article;
  }

  function track(article) {
    history.replaceState(null, '', '#' + article.id);
    if (typeof gtag === 'function') gtag('event', 'project_open', { project: article.id });
  }

  function open(article, opts) {
    if (!article || current) return;
    var row = article.querySelector('.pw-row');
    openedFrom = article;
    render(article);

    var bar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.setProperty('--pd-bar', bar > 0 ? bar + 'px' : '0px');
    document.documentElement.classList.add('pd-lock');
    dialog.showModal();
    panel.scrollTop = 0;
    closeBtn.focus({ preventScroll: true });

    if (opts && opts.silentHash) {
      if (typeof gtag === 'function') gtag('event', 'project_open', { project: article.id });
    } else {
      track(article);
    }

    if (reduceMotion) return;
    panel.animate(
      [{ transform: offsetFrom(row), opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
  }

  // Move to another project without closing: quick crossfade, back to the top.
  var switching = false;
  function step(dir) {
    if (!current || closing || switching || articles.length < 2) return;
    var n = articles.length;
    var target = articles[(articles.indexOf(current) + dir + n) % n];

    function swap() {
      var hadFocus = dialog.contains(document.activeElement);
      render(target);
      panel.scrollTop = 0;
      // the focused button may have been replaced; keep focus inside the window
      if (hadFocus && !dialog.contains(document.activeElement)) closeBtn.focus({ preventScroll: true });
      statusEl.textContent = 'Project ' + (articles.indexOf(target) + 1) + ' of ' + n + ': ' + nameOf(target);
      track(target);
    }

    if (reduceMotion) return swap();
    switching = true;
    var out = view.animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (dir * -16) + 'px)' }],
      { duration: 140, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }
    );
    out.onfinish = function () {
      out.cancel();
      // closed while fading out: don't bring the old project back
      if (closing || !current) { switching = false; return; }
      swap();
      var inn = view.animate(
        [{ opacity: 0, transform: 'translateX(' + (dir * 16) + 'px)' }, { opacity: 1, transform: 'none' }],
        { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
      inn.onfinish = inn.oncancel = function () { switching = false; };
    };
  }

  function close() {
    if (!current || closing) return;
    var row = current.querySelector('.pw-row');
    var moved = current !== openedFrom;

    function finish() {
      dialog.close();
      document.documentElement.classList.remove('pd-lock');
      document.documentElement.style.removeProperty('--pd-bar');
      history.replaceState(null, '', location.pathname + location.search);
      current = null;
      openedFrom = null;
      closing = false;
      if (moved) row.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      row.focus({ preventScroll: true });
    }

    if (reduceMotion) return finish();
    closing = true;
    var anim = panel.animate(
      [{ transform: 'none', opacity: 1 }, { transform: moved ? 'translateY(24px) scale(0.97)' : offsetFrom(row), opacity: 0 }],
      { duration: 220, easing: 'cubic-bezier(.4,0,.6,1)' }
    );
    anim.onfinish = finish;
  }

  articles.forEach(function (article) {
    var row = article.querySelector('.pw-row');
    if (row) row.addEventListener('click', function () { open(article); });
  });

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', function () { step(-1); });
  nextBtn.addEventListener('click', function () { step(1); });
  // click outside (only if the press started outside too, so selecting text doesn't close it)
  var downOutside = false;
  dialog.addEventListener('pointerdown', function (e) { downOutside = e.target === dialog; });
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog && downOutside) close();
    downOutside = false;
  });
  dialog.addEventListener('cancel', function (e) { e.preventDefault(); close(); });     // Esc
  // Safety net: if the browser closes the window on its own (Chrome does after
  // repeated Esc presses), tidy up so the page isn't left locked.
  dialog.addEventListener('close', function () {
    if (!current) return;
    var row = current.querySelector('.pw-row');
    document.documentElement.classList.remove('pd-lock');
    document.documentElement.style.removeProperty('--pd-bar');
    history.replaceState(null, '', location.pathname + location.search);
    current = null;
    openedFrom = null;
    closing = false;
    if (row) row.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', function (e) {
    if (!dialog.open || !current) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  // Deep links from the home page, e.g. projects.html#time-to-safety
  var id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { /* malformed hash: ignore */ }
  var target = id && document.getElementById(id);
  if (target && articles.indexOf(target) !== -1) {
    target.scrollIntoView({ block: 'center' });
    setTimeout(function () { open(target, { silentHash: true }); }, 300);
  }
})();
