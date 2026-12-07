// Loaded in <head> on every page. Kept as a file (not inline) so the
// Content-Security-Policy can forbid inline scripts.

// Lets CSS know JavaScript is running (used for reveal-on-scroll).
document.documentElement.classList.add('js');

// Light/dark theme: apply the visitor's saved choice before the page paints,
// so there's no flash. No saved choice = follow the device (CSS handles it).
try {
  var savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }
} catch (err) { /* storage blocked: just follow the device */ }

// Google Analytics (gtag.js is loaded separately from googletagmanager.com)
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'G-XKRBLCZBWV');
