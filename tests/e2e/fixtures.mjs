// Shared set-up for the interface tests.
//
// - Data web services (Qualinka, HAL...) are replayed from a HAR file per test, found in
//   tests/e2e/har/. With PAPRIKA_E2E_RECORD=1 they are called for real and the HAR is rewritten.
// - This version writes nothing in the Sudoc : any call to the CBS fails the test. The IdRef form is blocked.
// - Any JavaScript error in the page fails the test.
import { test as base, expect } from '@playwright/test';
import path from 'node:path';

const record = !!process.env.PAPRIKA_E2E_RECORD;

// Replayed (or recorded) from the HAR
const harUrls = /qualinka\.idref\.fr|api\.archives-ouvertes\.fr/;
// Never sent
const cbsUrl = /paprika\.idref\.fr\/ws\/CbsWebServices/;
// Blocked
const blockedUrls = /www\.idref\.fr/;

// One HAR per test, unless tests share one with test.use({ har: 'name' })
function harName(har, testInfo) {
    const slug = har || testInfo.titlePath.slice(1).join(' ').toLowerCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return path.join('tests', 'e2e', 'har', slug + '.har');
}

export const test = base.extend({
    har: [null, { option: true }],
    cbsCalls: async ({}, use) => { await use([]); },
    pageErrors: async ({}, use) => { await use([]); },
    dialogs: async ({}, use) => { await use([]); },

    page: async ({ page, har, cbsCalls, pageErrors, dialogs }, use, testInfo) => {
        page.on('pageerror', (e) => pageErrors.push(e.message));
        // Native alert/confirm : kept and accepted
        page.on('dialog', (d) => { dialogs.push(d.message()); d.accept(); });

        await page.route(blockedUrls, (r) => r.abort());
        await page.route(cbsUrl, (r) => {
            cbsCalls.push(r.request().url());
            r.abort();
        });
        await page.routeFromHAR(harName(har, testInfo), {
            url: harUrls,
            update: record,
            updateContent: 'embed',
            notFound: 'abort',
        });

        await use(page);

        expect(pageErrors, 'JavaScript errors in the page').toEqual([]);
        expect(cbsCalls, 'calls to the CBS').toEqual([]);
    },
});

export { expect };

// Opens Paprika on a search and waits until the authorities and their access points are shown
export async function search(page, lastname, firstname, extraParams = '') {
    const params = new URLSearchParams({ lastname, firstname });
    await page.goto('/?' + params.toString() + extraParams);
    await waitForResults(page);
}

export async function waitForResults(page) {
    await expect(page.locator('#gobal_header_references_count')).toContainText(/autorités? et/);
    await page.waitForLoadState('networkidle');
    // attributes are loaded RC by RC : wait until every visible RC has its title
    await expect(page.locator('.rc_title_string', { hasText: /^titre : / })).toHaveCount(0);
}

// The RA (authority) box of a PPN, and its access points
export const ra = (page, ppn) => page.locator(`#idref${ppn}`);
export const rcsOf = (page, ppn) => page.locator(`#idref${ppn} .rc`);
export const consoleText = (page) => page.locator('#console samp');

// Right click on an RC, then a context menu entry
export async function contextAction(page, rc, label) {
    await rc.click({ button: 'right' });
    await page.locator('.contextMenu a', { hasText: label }).click();
}

// jQuery UI sortable needs real, progressive mouse moves
export async function dragRc(page, rc, target) {
    const from = await rc.locator('.rc_title').boundingBox();
    const to = await target.boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 10, from.y + from.height / 2 + 10, { steps: 5 });
    await page.mouse.move(to.x + to.width / 2, to.y + Math.min(to.height / 2, 60), { steps: 20 });
    await page.mouse.up();
}
