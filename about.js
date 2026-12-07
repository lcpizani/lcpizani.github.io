// About page: the section crossing the middle of the screen is "in".
// That reveals its content (first time only) and lights up its side dot.
(function () {
  var slides = document.querySelectorAll('.slide');
  var dots = document.querySelectorAll('.dots a');

  function activate(slide) {
    slide.classList.add('in');
    dots.forEach(function (d) {
      var on = d.getAttribute('href') === '#' + slide.id;
      d.classList.toggle('on', on);
      if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
  }

  if (!('IntersectionObserver' in window)) {
    slides.forEach(function (s) { s.classList.add('in'); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) activate(e.target); });
  }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
  slides.forEach(function (s) { io.observe(s); });

  // Arriving with a #section link: show that section right away.
  var id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { /* malformed hash: ignore */ }
  var target = id && document.getElementById(id);
  if (target && target.classList.contains('slide')) activate(target);
})();
