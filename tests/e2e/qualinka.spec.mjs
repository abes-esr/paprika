import { test, expect, search, rcsOf, contextAction } from './fixtures.mjs';

const OLIVIER = '027158489';
const diagnosed = '.rc.green_core, .rc.orange_core, .rc.red_core';

test.describe('Diagnostic Qualinka', () => {
    test('colore les points d\'accès', async ({ page }) => {
        await search(page, 'texier', 'louis');
        await expect(page.locator(diagnosed)).toHaveCount(0);

        await page.locator('#sudoqual2_button').click();

        await expect(page.locator(diagnosed).first()).toBeVisible({ timeout: 60000 });
        expect(await page.evaluate(() => sudoqual_done)).toBe('true');
        // every RC in an RA is coloured
        await expect(page.locator('#ras .rc.sudoc_core')).toHaveCount(0);
    });

    test('reçoit les validations et invalidations de l\'utilisateur', async ({ page }) => {
        await search(page, 'texier', 'louis');
        const validatedId = await rcsOf(page, OLIVIER).nth(0).getAttribute('id');
        const unvalidatedId = await rcsOf(page, OLIVIER).nth(1).getAttribute('id');
        await contextAction(page, page.locator(`#${validatedId}`), 'Ce point d\'accès est à sa place');
        await contextAction(page, page.locator(`#${unvalidatedId}`), 'Ce point d\'accès n\'est pas à sa place');

        const request = page.waitForRequest(/\/predict\/light/);
        await page.locator('#sudoqual2_button').click();
        const partition = JSON.parse((await request).postData());

        const safe = JSON.stringify(partition.safeLinks);
        expect(safe).toContain(validatedId.split('-')[0].replace('sudoc', ''));
        expect(safe).toContain(unvalidatedId.split('-')[0].replace('sudoc', ''));
        await expect(page.locator(diagnosed).first()).toBeVisible({ timeout: 60000 });
    });
});
