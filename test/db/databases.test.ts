import { describe, expect, it } from 'vitest';
import { selectedDatabase } from '../../src/db/databases.js';

describe('selectedDatabase', () => {
  it('uses production when BILLY_DB is unset or empty', () => {
    expect(selectedDatabase({})).toEqual({ name: 'production', path: 'billy-issue-tracking.db' });
    expect(selectedDatabase({ BILLY_DB: '' }).name).toBe('production');
  });

  it('uses the testing database when asked', () => {
    expect(selectedDatabase({ BILLY_DB: 'testing' })).toEqual({
      name: 'testing',
      path: 'billy-issue-tracking.testing.db',
    });
  });

  it('rejects an unknown name', () => {
    expect(() => selectedDatabase({ BILLY_DB: 'staging' })).toThrow(/Unknown BILLY_DB "staging"/);
    expect(() => selectedDatabase({ BILLY_DB: 'toString' })).toThrow(/Unknown BILLY_DB/);
  });
});
