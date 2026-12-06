// Texts from the sources go into HTML through escape_html().
import { describe, it, expect } from 'vitest';
import '../load-app.js';

describe('escape_html', () => {
  it('escapes the HTML special characters', () => {
    expect(window.escape_html('<img src=x onerror="alert(1)">')).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    expect(window.escape_html("Tom & Jerry's")).toBe('Tom &amp; Jerry&#39;s');
  });

  it('keeps ordinary text and accepts missing values', () => {
    expect(window.escape_html('Texier-Olivier, Louis (1764-1849)')).toBe('Texier-Olivier, Louis (1764-1849)');
    expect(window.escape_html(undefined)).toBe('');
    expect(window.escape_html(1808)).toBe('1808');
  });
});
