// Builds the minimal partition the application functions expect: RA boxes in #ras,
// RC boxes inside them, RC objects in window.allReferences.
import RC from '../src/reference_classes_rc.js';

const CORE_COLOURS = ['green', 'orange', 'red', 'black', 'sudoc', 'blue'];

export function resetPartition() {
  window.allReferences = {};
  globalThis.connectionsCalls.length = 0;
  globalThis.dialogs.length = 0;
  globalThis.sortable.commands.length = 0;
  document.body.innerHTML = '<div id="console"><samp></samp></div><div id="ras"></div>';
  addRa('orphanbox');
}

export function addRa(raId) {
  $('#ras').append(
    `<div id="${raId}_wrap" class="ra_wrap"><div id="${raId}_target" class="ra_target"></div>` +
    `<div class="ra" id="${raId}"><div class="rcs" id="${raId}_rcs"></div></div></div>`
  );
}

// placement: where the RC is in the database / in the page; diag: Qualinka results
export function addRc({
  id, inDatabase = 'orphanbox', initial = inDatabase, current = inDatabase,
  computed = '', qualinkaCase = '', suggested = [], impossible = [],
  userset = false, validated = 'neutral', db = 'sudoc', appellation = 'Dupont, Marie',
}) {
  const rc = new RC(id, db);
  Object.assign(rc, {
    referenceType: 'rc',
    rcradatabase: inDatabase, rcrainitial: initial, rcranow: current,
    rcracomputed: computed, case: qualinkaCase,
    suggestedLinks: suggested, impossibleLinks: impossible,
    userset, validated,
    features: { appellation, title: 'Titre ' + id },
  });
  window.allReferences[id] = rc;
  $('#' + current + '_rcs').append(window.rc_content_build(id, current, current, db, 'rc'));
  return rc;
}

// The RA box the RC sits in, as shown on the page
export function raOnPage(rcId) {
  return $('#' + rcId).closest('.ra').attr('id');
}

// Answers the last dialog opened ('Oui' / 'Non')
export function answerDialog(button) {
  const dialog = globalThis.dialogs.at(-1);
  dialog.options.buttons[button].call(dialog.element[0]);
}

// Drags an RC box from its RA to another one, through the jQuery UI sortable callbacks
export function dragRc(rcId, toRaId) {
  window.rc_sortable();
  const { start, stop } = globalThis.sortable.options;
  const item = $('#' + rcId);
  start.call(item.parent()[0], {}, { item, helper: item });
  $('#' + toRaId + '_rcs').append(item);
  stop.call($('#' + toRaId + '_rcs')[0], {}, { item });
}

// What the user sees for an RC: core colour, '?' marker, arrows drawn from it
export function look(rcId) {
  const el = $('#' + rcId);
  const colours = CORE_COLOURS.filter((c) => el.hasClass(c + '_core'));
  const arrows = globalThis.connectionsCalls
    .filter((call) => call.arg && call.arg.from === '#' + rcId)
    .map((call) => call.arg.to.replace(/^#/, '').replace(/_target$/, ''));
  return {
    colour: colours.length === 1 ? colours[0] : colours,
    probableMarker: $('#' + rcId + '_validation_marker').length > 0,
    arrows,
  };
}
