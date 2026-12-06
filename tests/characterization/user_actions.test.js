// Characterization of the user actions on an RC (paprika.js): validate (right click),
// invalidate, drag and drop between RAs, and when Paprika asks "go against Qualinka?".
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import '../load-app.js';
import { resetPartition, addRa, addRc, raOnPage, answerDialog, dragRc } from '../helpers.js';

const updatable = window.updatable_rc_databases;

beforeEach(() => {
  // this version saves nothing : the rules are tested with the Sudoc declared updatable
  window.updatable_rc_databases = ['sudoc'];
  resetPartition();
  addRa('idrefA');
  addRa('idrefB');
  addRa('idrefC');
});

afterEach(() => {
  window.updatable_rc_databases = updatable;
});

// The RC state that matters for the user actions
function state(rcId) {
  const rc = window.allReferences[rcId];
  return {
    validated: rc.validated, userset: rc.userset, rcranow: rc.rcranow,
    onPage: raOnPage(rcId), toSave: $('#' + rcId + '_tosave').length > 0,
  };
}

describe('rc_validate: the user confirms the RC where it is (right click)', () => {
  it('confirms at once when Qualinka agrees', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefA' });
    window.rc_validate('rc1', '', 'rightclick');
    expect(globalThis.dialogs).toHaveLength(0);
    expect(state('rc1')).toEqual(
      { validated: 'ok', userset: true, rcranow: 'idrefA', onPage: 'idrefA', toSave: true });
  });

  it('confirms at once when Qualinka has not run', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA' });
    window.rc_validate('rc1', '', 'rightclick');
    expect(globalThis.dialogs).toHaveLength(0);
    expect(state('rc1').validated).toBe('ok');
  });

  it('asks first when Qualinka computes another RA; "Oui" confirms', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefB' });
    window.rc_validate('rc1', '', 'rightclick');
    expect(globalThis.dialogs).toHaveLength(1);
    expect(state('rc1').validated).toBe('neutral');
    answerDialog('Oui');
    expect(state('rc1').validated).toBe('ok');
  });

  it('asks first when Qualinka computes another RA; "Non" changes nothing', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefB' });
    window.rc_validate('rc1', '', 'rightclick');
    answerDialog('Non');
    expect(state('rc1')).toEqual(
      { validated: 'neutral', userset: false, rcranow: 'idrefA', onPage: 'idrefA', toSave: false });
  });

  it('asks first when the RA is impossible for Qualinka; "Oui" confirms', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', qualinkaCase: '5', impossible: ['idrefA'] });
    window.rc_validate('rc1', '', 'rightclick');
    expect(globalThis.dialogs).toHaveLength(1);
    expect(state('rc1').validated).toBe('neutral');
    answerDialog('Oui');
    expect(state('rc1').validated).toBe('ok');
  });

  it('asks first when the RA is impossible for Qualinka; "Non" changes nothing', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', qualinkaCase: '5', impossible: ['idrefA'] });
    window.rc_validate('rc1', '', 'rightclick');
    answerDialog('Non');
    expect(state('rc1').validated).toBe('neutral');
  });

  it('does not ask when another RA is impossible', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', qualinkaCase: '5', impossible: ['idrefB'] });
    window.rc_validate('rc1', '', 'rightclick');
    expect(globalThis.dialogs).toHaveLength(0);
    expect(state('rc1').validated).toBe('ok');
  });

  it('does not offer to save an RC from a database that cannot be updated', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', db: 'hal' });
    window.rc_validate('rc1', '', 'rightclick');
    expect(state('rc1').toSave).toBe(false);
  });
});

describe('rc_unvalidate: the user rejects the RC where it is', () => {
  it('rejects at once when Qualinka computes another RA', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefB' });
    window.rc_unvalidate('rc1');
    expect(globalThis.dialogs).toHaveLength(0);
    expect(state('rc1').validated).toBe('ko');
  });

  it('rejects at once when Qualinka has not run', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA' });
    window.rc_unvalidate('rc1');
    expect(state('rc1').validated).toBe('ko');
  });

  it('asks first when Qualinka agrees with the current RA; "Oui" rejects', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefA' });
    window.rc_unvalidate('rc1');
    expect(globalThis.dialogs).toHaveLength(1);
    answerDialog('Oui');
    expect(state('rc1').validated).toBe('ko');
  });

  it('asks first when Qualinka agrees with the current RA; "Non" changes nothing', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefA' });
    window.rc_unvalidate('rc1');
    answerDialog('Non');
    expect(state('rc1').validated).toBe('neutral');
  });
});

describe('rc_sortable: the user drags an RC to another RA', () => {
  it('moves and confirms the RC (ordinary case)', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA' });
    dragRc('rc1', 'idrefB');
    expect(state('rc1')).toEqual(
      { validated: 'ok', userset: true, rcranow: 'idrefB', onPage: 'idrefB', toSave: true });
  });

  it('asks first when Qualinka computes another RA; "Non" puts the RC back', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefA' });
    dragRc('rc1', 'idrefB');
    expect(globalThis.dialogs).toHaveLength(1);
    answerDialog('Non');
    expect(state('rc1')).toEqual(
      { validated: 'neutral', userset: false, rcranow: 'idrefA', onPage: 'idrefA', toSave: false });
  });

  it('moved then dropped back on its initial RA: back to the initial state', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA' });
    dragRc('rc1', 'idrefB');
    dragRc('rc1', 'idrefA');
    expect(state('rc1')).toEqual(
      { validated: 'neutral', userset: false, rcranow: 'idrefA', onPage: 'idrefA', toSave: false });
  });

  it('dropped back on the RA it was saved to: confirmed, nothing more to save', () => {
    // initially in A, moved and saved to B, then moved to C, now dragged back to B
    addRc({ id: 'rc1', initial: 'idrefA', inDatabase: 'idrefB', current: 'idrefC' });
    dragRc('rc1', 'idrefB');
    expect(state('rc1')).toEqual(
      { validated: 'ok', userset: true, rcranow: 'idrefB', onPage: 'idrefB', toSave: false });
  });

  it('dropped in the orphanbox: the move is cancelled', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA' });
    dragRc('rc1', 'orphanbox');
    expect(globalThis.sortable.commands).toContain('cancel');
    expect(window.allReferences.rc1.rcranow).toBe('idrefA');
  });
});
