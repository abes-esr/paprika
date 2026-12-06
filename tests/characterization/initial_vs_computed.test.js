// Characterization of the RC colour rules (initial_vs_computed, paprika.js).
// These tests pin the CURRENT behaviour, so that the lot 2 rules table (assess)
// can be checked against it. The "rule" column refers to the target table V1-V9.
import { describe, it, expect, beforeEach } from 'vitest';
import '../load-app.js';
import { resetPartition, addRa, addRc, look } from '../helpers.js';

beforeEach(() => {
  resetPartition();
  addRa('idrefA');
  addRa('idrefB');
});

describe('initial_vs_computed: colour of an RC', () => {
  it.each([
    // rule, situation, rc, expected look
    ['V9', 'linked, before Qualinka',
      { inDatabase: 'idrefA' },
      { colour: 'black', probableMarker: false, arrows: [] }],
    ['V4', 'linked, Qualinka computes the same RA',
      { inDatabase: 'idrefA', computed: 'idrefA', qualinkaCase: '1' },
      { colour: 'green', probableMarker: false, arrows: [] }],
    ['V5', 'linked, Qualinka computes another RA',
      { inDatabase: 'idrefA', computed: 'idrefB', qualinkaCase: '2' },
      { colour: 'red', probableMarker: false, arrows: ['idrefB'] }],
    ['V5', 'computed link wins over impossible / suggested lists',
      { inDatabase: 'idrefA', computed: 'idrefB', qualinkaCase: '2', suggested: ['idrefA'] },
      { colour: 'red', probableMarker: false, arrows: ['idrefB'] }],
    ['V6', 'linked, current RA is impossible (case 5)',
      { inDatabase: 'idrefA', qualinkaCase: '5', impossible: ['idrefA'] },
      { colour: 'red', probableMarker: false, arrows: [] }],
    ['V7', 'linked, current RA is suggested (case 6)',
      { inDatabase: 'idrefA', qualinkaCase: '6', suggested: ['idrefA', 'idrefB'] },
      { colour: 'green', probableMarker: true, arrows: [] }],
    ['V8', 'linked, other RAs suggested (case 8)',
      { inDatabase: 'idrefA', qualinkaCase: '8', suggested: ['idrefB'] },
      { colour: 'orange', probableMarker: false, arrows: [] }],
    ['V8', 'linked, diagnosed, nothing suggested (case 7)',
      { inDatabase: 'idrefA', qualinkaCase: '7' },
      { colour: 'orange', probableMarker: false, arrows: [] }],
    ['V6', 'impossible is checked before suggested',
      { inDatabase: 'idrefA', qualinkaCase: '5', impossible: ['idrefA'], suggested: ['idrefA'] },
      { colour: 'red', probableMarker: false, arrows: [] }],
    ['V3', 'orphan, nothing computed',
      { inDatabase: 'orphanbox' },
      { colour: 'sudoc', probableMarker: false, arrows: [] }],
    ['V2', 'orphan, Qualinka computes an RA',
      { inDatabase: 'orphanbox', computed: 'idrefB', qualinkaCase: '3' },
      { colour: 'sudoc', probableMarker: false, arrows: ['idrefB'] }],
  ])('%s %s', (_rule, _situation, rc, expected) => {
    addRc({ id: 'rc1', ...rc });
    window.initial_vs_computed('rc1');
    expect(look('rc1')).toEqual(expected);
  });

  it('V1 leaves an RC set by the user untouched', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefB', userset: true });
    $('#rc1').addClass('black_core');
    window.initial_vs_computed('rc1');
    expect(look('rc1')).toEqual({ colour: 'black', probableMarker: false, arrows: [] });
  });

  it('reads the current RA from the page, not from rc.rcranow', () => {
    // database link to A, model says A, but the box sits in B, where Qualinka puts it
    const rc = addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefB', qualinkaCase: '2' });
    $('#idrefB_rcs').append($('#rc1'));
    window.initial_vs_computed('rc1');
    expect(rc.rcranow).toBe('idrefA');
    expect(look('rc1').colour).toBe('green');
  });

  it('removes the previous colour and arrow before recomputing', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA', computed: 'idrefB', qualinkaCase: '2' });
    window.initial_vs_computed('rc1');
    window.allReferences.rc1.rcracomputed = 'idrefA';
    window.initial_vs_computed('rc1');
    expect(look('rc1').colour).toBe('green');
    expect(globalThis.connectionsCalls.some((c) => c.arg === 'remove')).toBe(true);
  });
});
