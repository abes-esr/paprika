import { describe, it, expect } from 'vitest';
import './load-app.js';

describe('loading the application files', () => {
  it('registers the global functions', () => {
    expect(typeof window.initial_vs_computed).toBe('function');
    expect(typeof window.rc_save).toBe('function');
    expect(typeof window.sudoqual2_partition).toBe('function');
  });
});
