// Loaded in <head> on every page. Kept as a file (not inline) so the
// Content-Security-Policy can forbid inline scripts.

// Lets CSS know JavaScript is running (used for reveal-on-scroll).
document.documentElement.classList.add('js');

// Google Analytics (gtag.js is loaded separately from googletagmanager.com)
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'G-XKRBLCZBWV');
