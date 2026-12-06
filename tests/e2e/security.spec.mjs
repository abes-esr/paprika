import fs from 'node:fs';
import path from 'node:path';
import { test, expect, search, ra } from './fixtures.mjs';

// A record whose title, appellation, publisher... contain HTML : Paprika must show it as text,
// never run it. The attributes of one RC are taken from the HAR and booby-trapped.
const OLIVIER = '027158489';
const RC = '05117815X-1';
const PAYLOAD = '<img src=x onerror="window.__xss=(window.__xss||0)+1">';

function trappedAttributes() {
    const har = JSON.parse(fs.readFileSync(path.join('tests', 'e2e', 'har', 'texier-louis.har'), 'utf8'));
    const entry = har.log.entries.find((e) => e.request.url.includes('attrrc') && e.request.url.includes(RC));
    const rc = JSON.parse(entry.response.content.text);
    rc.citation = 'Statistique ' + PAYLOAD + ' / Paris : Res Universis , 2000';
    rc.title = [{ script: 'ba', value: 'Statistique ' + PAYLOAD }];
    rc.appellation = [{ script: 'ba', value: 'Texier-Olivier, Louis' + PAYLOAD }];
    rc.publisher = ['Res ' + PAYLOAD];
    return JSON.stringify(rc);
}

test.describe('Sécurité', () => {
    test.use({ har: 'texier-louis' });

    test('du HTML dans une notice est affiché comme du texte, jamais exécuté', async ({ page }) => {
        await page.route(new RegExp('attrrc.*' + RC.replace('-', '\\-')), (r) =>
            r.fulfill({ status: 200, contentType: 'application/json', body: trappedAttributes() }));
        const ran = () => page.evaluate(() => window.__xss || 0);

        await search(page, 'texier', 'louis');
        const rc = page.locator(`#sudoc${RC}`);
        await expect(rc.locator('.rc_title_string')).toContainText('<img');

        // the RC, its detail, the detail of its RA (Synthèse, Bibliographie)
        await rc.dblclick();
        await expect(page.locator(`#sudoc${RC}_detail`)).toContainText('<img');
        expect(await ran()).toBe(0);

        await search(page, 'texier', 'louis');
        await ra(page, OLIVIER).locator('.ra_detail_button').click();
        await page.locator(`#idref${OLIVIER}_detail a`, { hasText: 'Bibliographie' }).click();
        await expect(page.locator(`#idref${OLIVIER}_reference_tabs-2`)).toContainText('<img');

        await page.waitForTimeout(500);    // an onerror would fire after the failed image load
        expect(await ran()).toBe(0);
    });
});
