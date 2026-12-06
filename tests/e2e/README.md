# Tests de l'interface (Playwright)

Ces tests ouvrent Paprika dans un vrai navigateur (Chromium) et rejouent les gestes des
catalogueurs : recherche, clic droit, glisser-déposer, historique, diagnostic Qualinka. Cette
version est en lecture seule : les tests vérifient aussi que la modification du Sudoc est
désactivée.

```bash
npm run test:e2e          # construit dist/ (config locale) puis lance les tests
npx playwright test       # relance les tests sur le dist/ existant
npx playwright show-report tests/e2e/report
```

La première fois : `npx playwright install chromium`.

Avant une mise en production, relancer aussi les tests sur le build de prod (minifié, sans
`console.log`) :

```bash
npm run build-prod
PAPRIKA_E2E_DIST=dist-prod npx playwright test      # bash
$env:PAPRIKA_E2E_DIST='dist-prod'; npx playwright test   # PowerShell
```

## Rien ne sort du navigateur

- **Web services de données** (Qualinka, HAL…) : les réponses sont rejouées depuis les
  fichiers `har/`. Les tests ne dépendent donc ni du réseau ni de l'état des bases.
- **CBS** : cette version ne l'appelle jamais. Un appel au CBS fait échouer le test.
- **Traces** : interceptées, jamais envoyées.
- **Formulaire IdRef** : bloqué.

Un test échoue aussi dès qu'une erreur JavaScript survient dans la page.

## Réenregistrer les réponses

Quand un web service change de format, ou pour un nouveau test, on réenregistre les
réponses réelles de qualinka.idref.fr. Même dans ce mode, les traces restent interceptées.

```bash
PAPRIKA_E2E_RECORD=1 npx playwright test qualinka      # bash
$env:PAPRIKA_E2E_RECORD=1; npx playwright test qualinka   # PowerShell
```

Par défaut, chaque test a son propre fichier HAR. Les tests qui font la même recherche le
partagent avec `test.use({ har: 'texier-louis' })`.
