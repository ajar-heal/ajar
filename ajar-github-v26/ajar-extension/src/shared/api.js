/*
 * One name for the extension API everywhere.
 * Chrome exposes `chrome`, Firefox and Safari expose `browser`. Both return
 * promises in Manifest V3, so the rest of the code only uses promise calls.
 */
(function () {
  const A = (self.Ajar = self.Ajar || {});
  A.api = globalThis.browser ?? globalThis.chrome;
})();
