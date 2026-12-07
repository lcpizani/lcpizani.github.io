// Projects: click a row to open the project in a focused window
// (with its picture, when it has one).
(function () {
  var dialog = document.querySelector('.pd');
  if (!dialog) return;

  var panel = dialog.querySelector('.pd-panel');
  var mediaSlot = dialog.querySelector('.pd-media-slot');
  var metaEl = dialog.querySelector('.pd-meta');
  var titleEl = dialog.querySelector('#pd-title');
  var contentEl = dialog.querySelector('.pd-content');
  var closeBtn = dialog.querySelector('.pd-close');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var current = null; // the <article> that is open
  var closing = false;

  // Start the panel slightly below/above, where the row is, so it feels like it grows out of it.
  function offsetFrom(row) {
    var a = row.getBoundingClientRect();
    var b = panel.getBoundingClientRect();
    var dy = (a.top + a.height / 2) - (b.top + b.height / 2);
    return 'translateY(' + Math.max(-160, Math.min(160, dy)) + 'px) scale(0.94)';
  }

  function text(el) { return el ? el.textContent.trim() : ''; }

  function open(article, opts) {
    if (!article || current) return;
    var row = article.querySelector('.pw-row');
    current = article;

    // body content (everything in the hidden detail), then move the picture to the top slot
    contentEl.innerHTML = article.querySelector('.pw-detail').innerHTML;
    mediaSlot.innerHTML = '';
    var stage = contentEl.querySelector('.pw-stage');
    if (stage) mediaSlot.appendChild(stage);
    panel.classList.toggle('no-media', !stage);

    var meta = text(article.querySelector('.pw-meta'));
    var when = text(article.querySelector('.pw-when'));
    metaEl.textContent = when ? meta + ' · ' + when : meta;
    titleEl.textContent = text(article.querySelector('.pw-name')) || text(article.querySelector('.pw-title'));

    document.documentElement.classList.add('pd-lock');
    dialog.showModal();
    panel.scrollTop = 0;
    closeBtn.focus({ preventScroll: true });

    if (!opts || !opts.silentHash) history.replaceState(null, '', '#' + article.id);
    if (typeof gtag === 'function') gtag('event', 'project_open', { project: article.id });

    if (reduceMotion) return;
    panel.animate(
      [{ transform: offsetFrom(row), opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
  }

  function close() {
    if (!current || closing) return;
    var row = current.querySelector('.pw-row');

    function finish() {
      dialog.close();
      document.documentElement.classList.remove('pd-lock');
      history.replaceState(null, '', location.pathname + location.search);
      current = null;
      closing = false;
      row.focus({ preventScroll: true });
    }

    if (reduceMotion) return finish();
    closing = true;
    var anim = panel.animate(
      [{ transform: 'none', opacity: 1 }, { transform: offsetFrom(row), opacity: 0 }],
      { duration: 220, easing: 'cubic-bezier(.4,0,.6,1)' }
    );
    anim.onfinish = finish;
  }

  document.querySelectorAll('.pw').forEach(function (article) {
    var row = article.querySelector('.pw-row');
    if (row) row.addEventListener('click', function () { open(article); });
  });

  closeBtn.addEventListener('click', close);
  dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); }); // click outside
  dialog.addEventListener('cancel', function (e) { e.preventDefault(); close(); });     // Esc

  // Deep links from the home page, e.g. projects.html#time-to-safety
  var id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { /* malformed hash: ignore */ }
  var target = id && document.getElementById(id);
  if (target && target.classList.contains('pw')) {
    target.scrollIntoView({ block: 'center' });
    setTimeout(function () { open(target, { silentHash: true }); }, 300);
  }
})();
