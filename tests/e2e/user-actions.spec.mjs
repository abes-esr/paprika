import { test, expect, search, ra, rcsOf, consoleText, contextAction, dragRc } from './fixtures.mjs';

// Texier-Olivier, Louis (1764-1849) has 9 access points, Texier, Louis (18..-.... ; médecin) has 6
const OLIVIER = '027158489';
const MEDECIN = '142647152';

test.describe('Actions sur un point d\'accès', () => {
    test.use({ har: 'texier-louis' });

    test.beforeEach(async ({ page }) => {
        await search(page, 'texier', 'louis');
    });

    test('clic droit « à sa place » : validé', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();

        await contextAction(page, rc, 'Ce point d\'accès est à sa place');

        await expect(rc).toHaveClass(/black_core/);
        await expect(rc.locator('.move_marker')).toHaveText('✓');
        await expect(rc.locator('.tosave')).toHaveCount(0);    // nothing to save in this version
        await expect(consoleText(page)).toHaveText('> Selon vous, ce point d\'accès est bien placé');
        await expect(rcsOf(page, OLIVIER)).toHaveCount(9);
    });

    test('clic droit « pas à sa place » : invalidé', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();

        await contextAction(page, rc, 'Ce point d\'accès n\'est pas à sa place');

        await expect(rc).toHaveClass(/black_core/);
        await expect(rc.locator('.move_marker')).toHaveText('x');
        await expect(consoleText(page)).toHaveText('> Selon vous, ce point d\'accès est mal placé');
    });

    test('clic droit sur un orphelin : ni validation ni invalidation', async ({ page }) => {
        await page.locator('#orphanbox .rc').first().click({ button: 'right' });

        await expect(page.locator('.contextMenu')).toBeVisible();
        await expect(page.locator('#rc_validate')).toBeHidden();
        await expect(page.locator('#rc_unvalidate')).toBeHidden();
    });

    test('glisser vers une autre autorité : déplacé, compteurs à jour', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();
        const rcId = await rc.getAttribute('id');

        await dragRc(page, rc, ra(page, MEDECIN).locator('.rcs'));

        const moved = page.locator(`#idref${MEDECIN} #${rcId}`);
        await expect(moved).toBeVisible();
        await expect(moved.locator('.move_marker')).toHaveText('↘');
        await expect(moved.locator('.tosave')).toHaveCount(0);
        await expect(rcsOf(page, OLIVIER)).toHaveCount(8);
        await expect(ra(page, OLIVIER).locator('.count_rc')).toHaveText('8');
        await expect(rcsOf(page, MEDECIN)).toHaveCount(7);
        await expect(ra(page, MEDECIN).locator('.count_rc')).toHaveText('7');
        await expect(consoleText(page)).toHaveText('> Vous avez déplacé ce point d\'accès vers une autre autorité');
    });

    test('glisser puis ramener sur l\'autorité d\'origine : retour à l\'état initial', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();
        const rcId = await rc.getAttribute('id');

        await dragRc(page, rc, ra(page, MEDECIN).locator('.rcs'));
        await expect(page.locator(`#idref${MEDECIN} #${rcId}`)).toBeVisible();
        await dragRc(page, page.locator(`#${rcId}`), ra(page, OLIVIER).locator('.rcs'));

        const back = page.locator(`#idref${OLIVIER} #${rcId}`);
        await expect(back).toBeVisible();
        await expect(back.locator('.move_marker')).toHaveCount(0);
        await expect(back.locator('.tosave')).toHaveCount(0);
        await expect(rcsOf(page, OLIVIER)).toHaveCount(9);
        await expect(rcsOf(page, MEDECIN)).toHaveCount(6);
        expect(await page.evaluate((id) => allReferences[id].userset, rcId)).toBe(false);
    });

    test('glisser dans les orphelins : déplacement annulé', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();
        const rcId = await rc.getAttribute('id');

        await dragRc(page, rc, page.locator('#orphanbox_rcs'));

        await expect(page.locator(`#idref${OLIVIER} #${rcId}`)).toBeVisible();
        await expect(page.locator('#orphanbox .rc')).toHaveCount(8);
        await expect(rcsOf(page, OLIVIER)).toHaveCount(9);
    });

    test('« Ramener à son état initial » après un déplacement', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();
        const rcId = await rc.getAttribute('id');
        await dragRc(page, rc, ra(page, MEDECIN).locator('.rcs'));
        await expect(page.locator(`#idref${MEDECIN} #${rcId}`)).toBeVisible();

        await contextAction(page, page.locator(`#${rcId}`), 'Ramener ce point d\'accès à son état initial');

        await expect(page.locator(`#idref${OLIVIER} #${rcId}`)).toBeVisible();
        await expect(rcsOf(page, OLIVIER)).toHaveCount(9);
        await expect(rcsOf(page, MEDECIN)).toHaveCount(6);
    });
});
