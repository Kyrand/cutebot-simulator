// Development only: mirrors the browser console, errors and WebGL events to the Vite server,
// which appends them to logs/browser.log. Injected by vite.config.js in `vite dev`.
(function () {
  var queue = [];
  var flushTimer = null;
  function send() {
    flushTimer = null;
    if (!queue.length) return;
    var body = queue.join('\n') + '\n';
    queue = [];
    try { fetch('/__log', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: body, keepalive: true }); } catch (e) {}
  }
  function fmt(a) {
    if (a instanceof Error) return (a.stack || a.message);
    if (typeof a === 'string') return a;
    try { return JSON.stringify(a); } catch (e) { return String(a); }
  }
  function log(level, args) {
    var t = new Date().toISOString().slice(11, 23);
    queue.push(t + ' [' + level + '] ' + Array.prototype.map.call(args, fmt).join(' '));
    if (!flushTimer) flushTimer = setTimeout(send, 250);
  }
  ['log', 'info', 'warn', 'error', 'debug'].forEach(function (level) {
    var orig = console[level].bind(console);
    console[level] = function () { log(level, arguments); orig.apply(console, arguments); };
  });
  window.addEventListener('error', function (e) {
    if (e.message) log('uncaught', [e.message + ' (' + e.filename + ':' + e.lineno + ':' + e.colno + ')', e.error && e.error.stack]);
    else if (e.target && (e.target.src || e.target.href)) log('resource', ['failed to load ' + (e.target.src || e.target.href)]);
  }, true);
  window.addEventListener('unhandledrejection', function (e) { log('unhandledrejection', [e.reason && (e.reason.stack || e.reason.message) || String(e.reason)]); });
  window.addEventListener('securitypolicyviolation', function (e) { log('csp', [e.violatedDirective, e.blockedURI, e.sourceFile + ':' + e.lineNumber]); });
  document.addEventListener('webglcontextlost', function (e) { log('webgl', ['context lost on', e.target && e.target.id]); }, true);
  document.addEventListener('webglcontextrestored', function (e) { log('webgl', ['context restored on', e.target && e.target.id]); }, true);
  window.addEventListener('pagehide', send);
  log('session', ['page loaded', navigator.userAgent, 'dpr=' + window.devicePixelRatio, window.innerWidth + 'x' + window.innerHeight, 'cores=' + navigator.hardwareConcurrency, 'mem=' + (navigator.deviceMemory || '?') + 'GB']);
})();
