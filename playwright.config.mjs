// Interface tests (Playwright) — see tests/e2e/README.md
import { defineConfig } from '@playwright/test';

const port = 3100;

export default defineConfig({
    testDir: 'tests/e2e',
    // Recording rewrites one HAR file per test : keep it sequential
    workers: process.env.PAPRIKA_E2E_RECORD ? 1 : undefined,
    timeout: 60000,
    expect: { timeout: 15000 },
    reporter: [['list'], ['html', { open: 'never', outputFolder: 'tests/e2e/report' }]],
    outputDir: 'tests/e2e/results',
    use: {
        baseURL: `http://localhost:${port}`,
        viewport: { width: 1600, height: 1000 },
        trace: 'retain-on-failure',
    },
    webServer: {
        command: `node tests/e2e/serve.mjs ${port}`,
        url: `http://localhost:${port}`,
        reuseExistingServer: !process.env.CI,
    },
});
