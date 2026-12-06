// Recreates, in jsdom, what webpack and index.html provide in the browser,
// so that the application files can be imported as they are.
import $ from 'jquery';

// Constants injected by webpack DefinePlugin (see webpack.*.js)
globalThis.PAPRIKA_ENV = 'test';
globalThis.PAPRIKA_WS_BASE_URL = 'http://ws.test';

// Globals assigned without declaration in the application files. Webpack runs those
// files in sloppy mode, where this creates them; Vitest runs them as strict modules,
// where it throws. Declaring them here keeps the application files untouched.
for (const name of IMPLICIT_GLOBALS()) {
  if (!(name in globalThis)) globalThis[name] = undefined;
}
function IMPLICIT_GLOBALS() {
  return ['sudoqual2_button_default_visibility'];
}

// jQuery is loaded by a <script> tag in index.html
globalThis.$ = globalThis.jQuery = window.$ = window.jQuery = $;
// The page start-up handler ($(document).ready in paprika.js) is not run: tests call
// the functions directly, on a DOM they build themselves.
$.holdReady(true);

// jsdom computes no layout, so jQuery's :visible would match nothing. Here an element
// is visible unless it or an ancestor is display:none, which is what the code relies on.
$.expr.pseudos.visible = (el) => {
  for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
    if (window.getComputedStyle(node).display === 'none') return false;
  }
  return el.isConnected;
};
$.expr.pseudos.hidden = (el) => !$.expr.pseudos.visible(el);

// jQuery UI and plugins loaded by index.html: recorded instead of executed
globalThis.connectionsCalls = [];
$.fn.connections = function (arg) {
  globalThis.connectionsCalls.push({ target: this.selector, arg });
  return this;
};
$.fn.disableSelection = function () { return this; };
// dialogs opened (with their buttons) and sortable commands, kept for the tests to inspect or trigger
globalThis.dialogs = [];
$.fn.dialog = function (arg) {
  if (arg && typeof arg === 'object') globalThis.dialogs.push({ element: this, options: arg });
  return this;
};
$.fn.tooltip = function () { return this; };
globalThis.sortable = { options: null, commands: [] };
$.fn.sortable = function (arg) {
  if (arg && typeof arg === 'object') globalThis.sortable.options = arg;
  else globalThis.sortable.commands.push(arg);
  return this;
};
$.fn.selectmenu = function () { return this; };
$.toast = function () { return { reset() {} }; };
$.repeat = function () {
  const chain = { add: () => chain, each: () => chain, connections: () => chain, wait: () => chain };
  return chain;
};

// Matomo tracker
