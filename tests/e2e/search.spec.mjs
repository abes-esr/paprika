import { test, expect, search, waitForResults, ra, rcsOf, contextAction } from './fixtures.mjs';

test.describe('Recherche', () => {
    test.use({ har: 'texier-louis' });

    test('par paramètres d\'URL : autorités, points d\'accès liés et orphelins', async ({ page }) => {
        await search(page, 'texier', 'louis');

        await expect(page.locator('#gobal_header_references_count'))
            .toHaveText(/^7 autorités et\s+34 points d'accès à l'écran$/);
        await expect(page.locator('#ras .ra')).toHaveCount(7);
        await expect(page.locator('#ras .rc')).toHaveCount(26);

        // Texier-Olivier, Louis : 9 access points, the count badge agrees
        await expect(ra(page, '027158489').locator('.header')).toContainText('Texier-Olivier, Louis');
        await expect(rcsOf(page, '027158489')).toHaveCount(9);
        await expect(ra(page, '027158489').locator('.count_rc')).toHaveText('9');

        // Unlinked access points go to the orphan box
        await expect(page.locator('#orphanbox .rc')).toHaveCount(8);
        await expect(page.locator('#orphanbox .count_rc')).toHaveText('8');
    });

    test('par le formulaire', async ({ page }) => {
        await page.goto('/');
        await page.locator('#search_lastname').fill('texier');
        await page.locator('#search_firstname').fill('louis');
        await page.locator('#search_go').click();
        await waitForResults(page);

        await expect(page.locator('#ras .ra')).toHaveCount(7);
        await expect(page.locator('#orphanbox .rc')).toHaveCount(8);
    });

    test('référentiels expérimentaux (targets=orcidapi,openalex) ignorés : recherche dans IdRef', async ({ page }) => {
        await search(page, 'texier', 'louis', '&targets=orcidapi,openalex');

        expect(await page.evaluate(() => nondefault_ra_databases)).toEqual([]);
        await expect(page.locator('#ras .ra')).toHaveCount(7);
        await expect(page.locator('#ras .ra.idref_ra')).toHaveCount(7);
    });

    test('recherches main et background : le sélecteur d\'appellations propose aussi les variantes', async ({ page }) => {
        await search(page, 'texier', 'louis');

        // main search (ra_light / rc_light) : displayed ; background search (ra_full / rc_full) : name variants
        const counts = await page.evaluate(() => {
            const ras = Object.values(allReferences).filter((r) => r.referenceType === 'ra');
            return ['main_search', 'background_search'].map((t) => ras.filter((r) => r.searchType === t).length);
        });
        expect(counts).toEqual([7, 6]);

        await page.locator('#appellations_selector').click();
        const groups = page.locator('#appellations_dialog .appellation_dialog');
        await expect(groups).toHaveCount(13);
        const selector = await groups.evaluateAll((divs) => divs.map((d) =>
            (d.querySelector('input').checked ? '[x] ' : '[ ] ') + d.querySelector('.appellation_string').innerText));
        expect(selector).toEqual([
            '[x] Texier, Louis', '[x] Texier, Jean-Louis', '[x] Texier, J.L.', '[x] Texier, Louis-César',
            '[x] Texier, Pierre-Louis', '[x] Texier-Olivier, Louis', '[x] Tixier, Louis',
            '[ ] Hautefeuille, Charles Louis Félicité Texier de', '[x] Le Texier, Louise', '[x] Texier-Olivier, L.',
            '[ ] Tixier-Vignancour, Jean-Louis', '[x] Tixier, Jean-Louis', '[x] Tixier, Martin-Louis',
        ]);
    });

    test('détail d\'une autorité : logo IdRef en petit', async ({ page }) => {
        await search(page, 'texier', 'louis');

        await ra(page, '027158489').locator('.ra_detail_button').click();

        const logo = page.locator('#idref027158489_detail .ra_detail_link img');
        await expect(logo).toBeVisible();
        expect((await logo.boundingBox()).width).toBeLessThanOrEqual(25);
    });

    test('détail d\'une autorité : un nom long ne recouvre pas le pense-bête', async ({ page }) => {
        await page.setViewportSize({ width: 900, height: 900 });    // narrow : the name wraps
        await search(page, 'texier', 'louis');

        await ra(page, '254167195').locator('.ra_detail_button').click();

        const name = await page.locator('#idref254167195_detail .reference_detail_appellation').boundingBox();
        const hint = await page.locator('#idref254167195_ra_hint_detail').boundingBox();
        expect(name.height).toBeGreaterThan(40);    // two lines at least
        expect(name.y + name.height).toBeLessThanOrEqual(hint.y);
    });

    test('détail d\'une autorité : informations agrégées de ses points d\'accès', async ({ page }) => {
        await search(page, 'texier', 'louis');

        await ra(page, '027158489').locator('.ra_detail_button').click();

        // Synthèse : roles and publication dates come from the 9 RCs
        await expect(page.locator('#idref027158489_reference_tabs-1 tr.roles_fr')).toBeVisible();
        await expect(page.locator('#idref027158489_reference_tabs-1 tr.publicationDate')).toBeVisible();
        // Bibliographie : one reference per RC
        await page.locator('#idref027158489_detail a', { hasText: 'Bibliographie' }).click();
        await expect(page.locator('#idref027158489_reference_tabs-2 tr.citation li')).toHaveCount(9);
    });

    test('double-clic sur un point d\'accès : détail', async ({ page }) => {
        await search(page, 'texier', 'louis');
        const rc = rcsOf(page, '027158489').first();
        const rcId = await rc.getAttribute('id');

        await rc.dblclick();

        await expect(page.locator(`#${rcId}_detail`)).toBeVisible();
    });

    test('la recherche Sudoc des points d\'accès sans lien ne répond pas : les autorités s\'affichent', async ({ page }) => {
        await page.route(/find-nonlinked-rc-sudoc/, (r) => r.fulfill({ status: 502, body: '' }));

        await search(page, 'texier', 'louis');

        // before the fix, the Sudoc search stayed 'running' and nothing was ever displayed
        expect(await page.evaluate(() => rc_running_searches)).toEqual([]);
        await expect(page.locator('#ras .ra')).toHaveCount(7);
        await expect(page.locator('#orphanbox .rc')).toHaveCount(0);
    });

    test('la recherche IdRef ne répond pas : les points d\'accès sans lien s\'affichent', async ({ page }) => {
        await page.route(/find-ra-idref/, (r) => r.fulfill({ status: 502, body: '' }));

        await search(page, 'texier', 'louis');

        // before the fix, the IdRef search stayed 'running' and nothing was ever displayed
        expect(await page.evaluate(() => ra_running_searches)).toEqual([]);
        await expect(page.locator('#orphanbox .rc')).toHaveCount(8);
    });

    test('le formulaire IdRef n\'est chargé qu\'à la création d\'une autorité', async ({ page }) => {
        // the IdRef page loads Piwik and other third parties : not before the user needs it
        const idref = [];
        page.on('request', (r) => { if (/www\.idref\.fr/.test(r.url())) idref.push(r.url()); });

        await search(page, 'texier', 'louis');
        expect(idref).toEqual([]);

        // the menu creates a provisional RA ; a click on its name opens the IdRef form
        await contextAction(page, rcsOf(page, '027158489').first(), 'Créer une nouvelle autorité');
        expect(idref).toEqual([]);
        await page.locator('.new_ra .ra_name').first().click();
        await expect.poll(() => idref.length).toBeGreaterThan(0);
        expect(idref[0]).toContain('/autorites/autorites.html');
    });

    test('flèches du clavier dans le champ de recherche', async ({ page }) => {
        await search(page, 'texier', 'louis');
        const field = page.locator('#search_lastname');

        await field.click();
        await field.press('End');
        await field.press('ArrowLeft');
        await field.press('ArrowLeft');
        await field.press('ArrowLeft');
        await field.press('ArrowRight');
        await page.keyboard.type('X');

        await expect(field).toHaveValue('texiXer');
    });
});

test.describe('Sources supplémentaires', () => {
    test.use({ har: 'sources-supplementaires-hal-ses-points-d-acces-s-affichent-avec-ceux-du-sudoc' });

    test('HAL : ses points d\'accès s\'affichent avec ceux du Sudoc', async ({ page }) => {
        // the HAL RCs linked to an RA come from data.idref.fr through a synchronous call, which
        // cannot be replayed from a HAR : blocked here, the unlinked HAL RCs are enough
        await page.route(/data\.idref\.fr/, (r) => r.abort());
        await search(page, 'sperber', 'dan', '&sources=hal');

        await expect(page.locator('#gobal_header_references_count')).toContainText('autorité');
        await expect(page.locator('.rc[id^="hal"]').first()).toBeVisible();
        await expect(page.locator('.rc[id^="hal"] .rc_title_string').first()).not.toBeEmpty();
    });

    test('HAL : un point d\'accès lié à l\'autorité (data.idref.fr) s\'affiche dans l\'autorité', async ({ page }) => {
        // data.idref.fr links no HAL record to Dan Sperber today : its SPARQL answer is simulated
        await page.route(/data\.idref\.fr\/sparql/, (r) => r.fulfill({
            status: 200, contentType: 'application/json',
            body: JSON.stringify({ results: { bindings: [{ uri: { type: 'uri', value: 'https://hal.archives-ouvertes.fr/ijn_00000368#id' } }] } }),
        }));

        await search(page, 'sperber', 'dan', '&sources=hal');

        await expect(page.locator('#idref027146030 #halijn_00000368')).toBeVisible();
        await expect(page.locator('#orphanbox #halijn_00000368')).toHaveCount(0);
    });

    test('HAL ne répond pas : la recherche s\'affiche sans ses points d\'accès', async ({ page }) => {
        await page.route(/data\.idref\.fr/, (r) => r.abort());
        await page.route(/api\.archives-ouvertes\.fr\/search\/\?q=authFullName_t/, (r) => r.fulfill({ status: 503, body: '' }));

        await search(page, 'sperber', 'dan', '&sources=hal');

        // before the fix, the HAL search stayed 'running' and nothing was ever displayed
        expect(await page.evaluate(() => rc_running_searches)).toEqual([]);
        await expect(page.locator('.rc[id^="sudoc"]').first()).toBeVisible();
        await expect(page.locator('.rc[id^="hal"]')).toHaveCount(0);
    });
});
