// Characterization of the partitions sent to Qualinka (sudoqual.js).
// Note: RA ids already carry the 'idref' prefix, so Qualinka receives 'idref:idref<PPN>'
// and 'http://www.idref.fr/idref<PPN>/id'. It works because Qualinka treats ids as opaque,
// and sudoqual_add_to_ui() cuts them back with substring(20, 34) (14 = 'idref' + 9 digits).
import { describe, it, expect, beforeEach } from 'vitest';
import '../load-app.js';
import { resetPartition, addRa, addRc } from '../helpers.js';

function addRaWithFeatures(id) {
  addRa(id);
  window.allReferences[id] = {
    id, referenceType: 'ra',
    features: { preferedform: 'Dupont, Marie (1971-....)', variantforms: [], sources: [] },
  };
}

beforeEach(() => {
  resetPartition();
  addRaWithFeatures('idrefA');
  addRaWithFeatures('idrefB');
});

describe('Qualinka 2 partition (sudoqual2_partition, scenario sudoc-rc-ra)', () => {
  const partition = () => JSON.parse(window.sudoqual2_partition('sudoc-rc-ra'));

  it('targets the visible RAs with features, sources the visible RCs', () => {
    addRc({ id: 'rc1', inDatabase: 'idrefA' });
    const p = partition();
    expect(p.targets).toEqual(['idref:idrefA', 'idref:idrefB']);
    expect(p.sources).toEqual(['sudoc:rc1']);
  });

  it('sends database links as initialLinks and user decisions as safeLinks', () => {
    addRc({ id: 'rcConfirmed', inDatabase: 'idrefA', validated: 'ok' });
    addRc({ id: 'rcRejected', inDatabase: 'idrefB', validated: 'ko' });
    addRc({ id: 'rcOrphan', inDatabase: 'orphanbox' });
    const p = partition();
    expect(p.initialLinks).toEqual([
      { source: 'sudoc:rcConfirmed', target: 'idref:idrefA', type: 'sameAs' },
      { source: 'sudoc:rcRejected', target: 'idref:idrefB', type: 'sameAs' },
    ]);
    expect(p.safeLinks).toEqual([
      { type: 'sameAs', source: 'sudoc:rcConfirmed', target: 'idref:idrefA' },
      { type: 'diffFrom', source: 'sudoc:rcRejected', target: 'idref:idrefB' },
    ]);
  });

  it('prefixes every RC with sudoc:, whatever its database', () => {
    addRc({ id: 'halX', inDatabase: 'idrefA', db: 'hal' });
    expect(partition().sources).toEqual(['sudoc:halX']);
  });
});
