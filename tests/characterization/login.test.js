// Login types : no login list in this version, any login is 'basic' unless listed in the config.
import { describe, it, expect, afterEach } from 'vitest';
import '../load-app.js';

describe('login_check: type of a login', () => {
  afterEach(() => {
    window.vip_logins = [];
    window.coraut_logins = [];
  });

  it('no list in this version : every login is basic', () => {
    expect(window.vip_logins).toEqual([]);
    expect(window.coraut_logins).toEqual([]);
    expect(window.login_check('anyone')).toBe('basic');
  });

  it('uses the lists of the config', () => {
    window.vip_logins = ['boss'];
    window.coraut_logins = ['boss', 'cat'];
    expect(window.login_check('boss')).toBe('vip');
    expect(window.login_check('cat')).toBe('coraut');
    expect(window.login_check('other')).toBe('basic');
  });
});
