import { test, expect, search, ra, rcsOf, contextAction, dragRc } from './fixtures.mjs';

// This version cannot save links in the Sudoc : no login, and the right click says why.
// Every test also checks that nothing is sent to the CBS (see fixtures.mjs).
const OLIVIER = '027158489';
const MEDECIN = '142647152';
const disabled = 'La modification dans le Sudoc est désactivée dans cette version de Paprika.';

test.describe('Lecture seule', () => {
    test.use({ har: 'texier-louis' });

    test.beforeEach(async ({ page }) => {
        await search(page, 'texier', 'louis');
    });

    test('pas de bouton de connexion', async ({ page }) => {
        await expect(page.locator('#global_buttons_login')).toBeHidden();
    });

    test('clic droit sur un point d\'accès déplacé : modification désactivée', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();
        const rcId = await rc.getAttribute('id');
        await dragRc(page, rc, ra(page, MEDECIN).locator('.rcs'));
        const moved = page.locator(`#idref${MEDECIN} #${rcId}`);
        await expect(moved).toBeVisible();

        await moved.click({ button: 'right' });

        await expect(page.locator('#rc_save_rclick_info')).toHaveText(disabled);
    });

    test('clic droit sur un point d\'accès validé : modification désactivée', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();
        await contextAction(page, rc, 'Ce point d\'accès est à sa place');

        await rc.click({ button: 'right' });

        await expect(page.locator('#rc_save_rclick_info')).toHaveText(disabled);
    });

    test('clic droit sur un point d\'accès non modifié : pas de message', async ({ page }) => {
        await rcsOf(page, OLIVIER).first().click({ button: 'right' });

        await expect(page.locator('.contextMenu')).toBeVisible();
        await expect(page.locator('#rc_save_rclick_info')).toHaveText('');
    });

    test('historique : aucun enregistrement proposé', async ({ page }) => {
        const rc = rcsOf(page, OLIVIER).first();
        await dragRc(page, rc, ra(page, MEDECIN).locator('.rcs'));

        await page.locator('#history_call').click();

        await expect(page.locator('[id$="_db_save"]')).toHaveCount(0);
    });

    test('bilan : une confirmation sur place compte comme lien validé, un déplacement non', async ({ page }) => {
        await dragRc(page, rcsOf(page, OLIVIER).first(), ra(page, MEDECIN).locator('.rcs'));
        await contextAction(page, rcsOf(page, OLIVIER).first(), 'Ce point d\'accès est à sa place');

        await page.locator('#history_call').click();

        await expect(page.locator('#validated_links_count .history_stats_links_count')).toHaveText('1');
    });
});
