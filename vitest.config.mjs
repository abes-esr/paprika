import { defineConfig } from 'vitest/config';

// Characterization tests of the current (jQuery) code, run in jsdom.
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.js'],
    include: ['tests/**/*.test.js'],
  },
});
