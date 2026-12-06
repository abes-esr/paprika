// Characterization of the save rules (rc_save, paprika.js, 'history' mode):
// for each RC state, which history row status, message and save action are offered.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import '../load-app.js';
import { resetPartition, addRa, addRc } from '../helpers.js';

let sudocUpdateLink;
const originals = {};

beforeEach(() => {
  resetPartition();
  addRa('idrefA');
  addRa('idrefB');
  $('body').append('<table><tbody id="history_body"></tbody></table>');
  Object.assign(window, { lastname: 'Dupont', firstname: 'Marie' });
  // network calls are replaced by spies
  // this version saves nothing : the rules are tested with the Sudoc declared updatable
  for (const name of ['sudoc_update_link', 'updatable_rc_databases']) originals[name] = window[name];
  window.updatable_rc_databases = ['sudoc'];
  window.sudoc_update_link = sudocUpdateLink = vi.fn();
});

afterEach(() => {
  Object.assign(window, originals);
});

// What the history shows for an RC, and what its save button does
function history(rcId) {
  window.rc_save(rcId, 'history', window.allReferences[rcId].db);
  const row = $('#history_' + rcId);
  if (row.length === 0) return { row: false };
  const status = ['to_create_check', 'error_check', 'to_validate_check', 'done_check', 'to_update_check']
    .filter((c) => row.hasClass(c));
  const button = $('#' + rcId + '_db_save');
  let action = null;
  if (button.length) {
    button.trigger('click');
    if (sudocUpdateLink.mock.calls.length) {
      const [, from, to] = sudocUpdateLink.mock.calls[0];
      action = { updateLink: { from, to } };
    }
  }
  // the message as read on screen: icon ligatures (ex : 'save') left out, spaces collapsed
  const cell = row.children('.history_rc_useraction').clone();
  cell.find('i.material-icons').remove();
  return {
    status: status.join(' '),
    message: cell.text().replace(/\s+/g, ' ').trim(),
    action,
  };
}

describe('rc_save: what the history offers for an RC', () => {
  it.each([
    ['orphan, never placed',
      { inDatabase: 'orphanbox' },
      { status: 'to_create_check', message: 'Lien à établir', action: null }],
    ['moved from the orphanbox to an RA',
      { inDatabase: 'orphanbox', current: 'idrefB' },
      { status: 'to_update_check', message: 'Enregistrer la création du lien.',
        action: { updateLink: { from: '', to: 'idrefB' } } }],
    ['moved from one RA to another',
      { inDatabase: 'idrefA', current: 'idrefB' },
      { status: 'to_update_check', message: 'Enregistrer la modification du lien.',
        action: { updateLink: { from: 'idrefA', to: 'idrefB' } } }],
    ['moved again after a successful save',
      { inDatabase: 'idrefA', current: 'idrefB', rasaved: 'ok' },
      { status: 'to_update_check', message: '(à nouveau) Enregistrer la modification du lien.',
        action: { updateLink: { from: 'idrefA', to: 'idrefB' } } }],
    ['moved, previous save failed (retryable)',
      { inDatabase: 'idrefA', current: 'idrefB', rasaved: 'error', dberror: 'boom' },
      { status: 'error_check',
        message: "Cette notice Sudoc était en erreur : boom.Essayer à nouveau d'enregistrer la modification du lien.",
        action: { updateLink: { from: 'idrefA', to: 'idrefB' } } }],
    ['moved, previous save failed for good',
      { inDatabase: 'idrefA', current: 'idrefB', rasaved: 'error_final', dberror: 'notice STAR' },
      { status: 'error_check', message: 'notice STAR', action: null }],
    ['saved where it is now',
      { inDatabase: 'idrefB', current: 'idrefB', rasaved: 'ok' },
      { status: 'done_check', message: 'Enregistrement déjà effectué.', action: null }],
    ['saved where it is now, nothing had to change',
      { inDatabase: 'idrefB', current: 'idrefB', rasaved: 'nomodif' },
      { status: 'done_check', message: 'Enregistrement tenté mais rien à changer', action: null }],
    ['save failed where it is now',
      { inDatabase: 'idrefB', current: 'idrefB', rasaved: 'error', dberror: 'boom' },
      { status: 'error_check', message: 'boom', action: null }],
    // confirmations and contradictions were saved as traces : none in this version
    ['confirmed in place',
      { inDatabase: 'idrefA', validated: 'ok' },
      { status: 'to_validate_check', message: 'Confirmation du lien (non enregistrée).', action: null }],
    ['rejected in place',
      { inDatabase: 'idrefA', validated: 'ko' },
      { status: 'to_validate_check', message: 'Contradiction du lien (non enregistrée).', action: null }],
    ['rejected wins over moved',
      { inDatabase: 'idrefA', current: 'idrefB', validated: 'ko' },
      { status: 'to_validate_check', message: 'Contradiction du lien (non enregistrée).', action: null }],
  ])('%s', (_situation, { rasaved, dberror, ...placement }, expected) => {
    const rc = addRc({ id: 'rc1', ...placement });
    Object.assign(rc, rasaved && { rasaved }, dberror && { dberror });
    expect(history('rc1')).toEqual(expected);
  });

  it('shows nothing for an RC left untouched', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA' });
    expect(history('rc1')).toEqual({ row: false });
  });

  it('shows nothing for an RC whose database cannot be updated', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', current: 'idrefB', db: 'hal' });
    expect(history('rc1')).toEqual({ row: false });
  });

  it('refuses to save into an RA not yet created', () => {
    addRa('new1');
    $('#new1').addClass('new_ra');
    addRc({ id: 'rc1', inDatabase: 'idrefA', current: 'new1' });
    expect(history('rc1')).toEqual({
      status: 'error_check',
      message: "Enregistrement impossible : la nouvelle autorité doit d'abord être créée dans IdRef.",
      action: null,
    });
  });

  it('warns when the user disagrees with Qualinka', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', current: 'idrefB', computed: 'idrefA' });
    expect(history('rc1').message).toMatch(/^Attention, vous n'êtes pas d'accord avec Qualinka !/);
  });
});
