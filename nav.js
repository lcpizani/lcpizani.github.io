(function () {
  var burger = document.querySelector('.nav-burger');
  var nav = document.querySelector('nav');
  if (!burger || !nav) return;

  burger.addEventListener('click', function () {
    var open = nav.classList.toggle('nav-open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.addEventListener('click', function (e) {
    if (nav.classList.contains('nav-open') && !nav.contains(e.target)) {
      nav.classList.remove('nav-open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });

  document.querySelectorAll('.nav-links a').forEach(function (link) {
    link.addEventListener('click', function () {
      nav.classList.remove('nav-open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });
})();

// Google Analytics: send a named event for every link marked with data-track
(function () {
  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-track]');
    if (!link || typeof gtag !== 'function') return;
    gtag('event', 'cta_click', {
      cta_name: link.getAttribute('data-track'),
      link_url: link.href || '',
      page_path: location.pathname
    });
  });
})();

// Light/dark theme switch. The choice is remembered on this device.
(function () {
  var btn = document.querySelector('.theme-toggle');
  if (!btn) return;
  var root = document.documentElement;
  var deviceDark = window.matchMedia('(prefers-color-scheme: dark)');

  function isDark() {
    var t = root.getAttribute('data-theme');
    return t ? t === 'dark' : deviceDark.matches;
  }
  function label() {
    btn.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
  }

  btn.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    root.classList.add('theme-switching');
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (err) { /* not saved, still switches */ }
    label();
    setTimeout(function () { root.classList.remove('theme-switching'); }, 350);
  });

  if (deviceDark.addEventListener) deviceDark.addEventListener('change', label);
  label();
})();
