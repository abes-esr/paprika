**AVERTISSEMENT**
Le code de Paprika est proposé **tel quel**, en tant que projet archivé. Aucune contribution n'est possible sur ce dépôt, qui ne sera pas mis à jour.
La maintenance de Paprika ne peut pas être assurée par l'Agence bibliographique de l'enseignement supérieur.
Si une fourche est créée, elle héritera de la licence en vigueur sur Paprika ([CeCILL v2.1](LICENSE)).

**WARNING**
The Paprika code is offered **as is**, as an archived project. No contributions are allowed to this repository, which will not be updated.
The code will not be maintained by its creator, Agence bibliographique de l'enseignement supérieur.
If a fork is created, it will inherit the license in effect on Paprika ([CeCILL v2.1](LICENSE)).

**Version en lecture seule / Read-only version**
Cette version publiée ne contient pas le code qui enregistre les liens dans le Sudoc (CBS) : elle affiche les liens et le diagnostic Qualinka, sans connexion ni modification, et n'envoie ni traces ni mesure d'audience.
_This published version does not include the code that saves links in the Sudoc (CBS): it displays the links and the Qualinka diagnosis, without login or update, and sends no traces nor audience measurement._


**Services de l'Abes / Abes services**
Une partie des fonctionnalités de Paprika repose sur des services opérés par l'Abes. L'Abes ne s'engage pas à maintenir ces services, ni à les conserver tels quels après le changement de son système de gestion des métadonnées (Sudoc, IdRef) dans le cadre du [projet Orion](https://abes.fr/systemes-gestion-bibliotheque/projet-orion/). Ces fonctionnalités peuvent donc cesser de fonctionner sans préavis.
_Part of Paprika relies on services run by Abes. Abes does not commit to maintaining these services, nor to keeping them as they are after the change of its metadata management system (Sudoc, IdRef) within the [Orion project](https://abes.fr/systemes-gestion-bibliotheque/projet-orion/). These features may stop working without notice._

| Fonctionnalité / Feature | Service de l'Abes / Abes service |
| --- | --- |
| Recherche des autorités IdRef et des points d'accès Sudoc (liés et non liés), attributs des notices / _Search of the IdRef authorities and of the Sudoc access points (linked and unlinked), record attributes_ | API Qualinka (`qualinka.idref.fr`, privée / _private_) |
| Diagnostic Qualinka et clusters / _Qualinka diagnosis and clusters_ | API Qualinka (`qualinka.idref.fr/predict`) |
| Source `dataidref` et points d'accès HAL liés à une autorité / _`dataidref` source and HAL access points linked to an authority_ | Triple store data.idref.fr (SPARQL) |
| Création d'une autorité depuis Paprika / _Creating an authority from Paprika_ | Formulaire IdRef / _IdRef form_ (`www.idref.fr`) |
| Liens vers les notices IdRef et Sudoc / _Links to the IdRef and Sudoc records_ | Sites IdRef et Sudoc / _IdRef and Sudoc websites_ |
| Aide, assistance, pages légales / _Help, support, legal pages_ | Sites de l'Abes / _Abes websites_ (`documentation.abes.fr`, `assistance.stp.abes.fr`, `abes.fr`) |

Sans l'API Qualinka, aucune recherche n'aboutit : le mode démo (voir plus bas) montre Paprika avec des réponses enregistrées. La source `hal` interroge l'API de HAL (CCSD) ; seuls ses points d'accès liés à une autorité passent par data.idref.fr.
_Without the Qualinka API, no search succeeds: the demo (see below) shows Paprika with recorded answers. The `hal` source queries the HAL API (CCSD); only its access points linked to an authority go through data.idref.fr._


# Paprika : description

Paprika est une application web dédiée à la mise en qualité des données bibliographiques. Elle est dotée d'une interface graphique qui permet d'afficher les liens entre des références bibliographiques et des personnes physiques décrites dans un référentiel (IdRef).
Elle est interrogée à partir d'une appellation (Nom, Prénom ou Nom seul), de manière exacte ou floue.
Elle dépend d'une API privée de l'Abes, Qualinka, qui fournit les recherches, les attributs des notices et le diagnostic des liens existants (avec des suggestions de nouveaux liens). Qualinka n'est pas incluse dans ce dépôt de code : pour voir Paprika fonctionner sans elle, voir le mode démo plus bas.

_Purpose of Paprika_

_Paprika streamlines the process of aligning and managing bibliographic and person authority data, providing a user-friendly and extensible platform for bibliographic data curation.
Queries need a name as entry point (surname and first name or surname only) and may be exact or fuzzy.
Paprika depends on Qualinka, a private API of Abes, which provides the searches, the record attributes and the diagnosis of existing links (with suggestions of new links). Qualinka is not included in this repository: see the demo below to run Paprika without it._


# Principes de conception

* Interface unifiée : Paprika permet de chercher, visualiser et manipuler des données issues de plusieurs sources bibliographiques. Paprika distribue les différentes mentions de contributions (RC) selon les personnes physiques du référentiel IdRef (RA) et affiche également les références bibliographiques orphelines.
* Parallélisation : les requêtes sont effectuées en parallèle sur les sources sélectionnées et les résultats ne sont affichés qu'une fois toutes les recherches abouties, pour garantir la cohérence.
* Extensibilité : l'architecture permet l'intégration facilitée de nouvelles sources bibliographiques.

_Design Principles:_

* _Unified Interface: Paprika provides a single interface to search, view, and manage data from several sources. Paprika uses authority records from the IdRef registry (called RAs, representing unique contributors) and bibliographic records (called RCs, representing occurrences of contributors in resources)._
* _Asynchronous and Parallel Processing: Searches are performed in parallel across all selected sources, and results are only displayed when all searches are complete, ensuring consistency._
* _Extensibility: The architecture allows easy integration of new bibliographic sources._


# Fonctionnalités principales

* Recherche multi-sources : plusieurs bases bibliographiques peuvent être requêtées simultanément.
* Affinage des résultats : les données affichées peuvent être modifiées en utilisant le filtre de sélection, pour inclure ou non des variantes de nom ramenées par la recherche floue.
* Ergonomie : l'utilisateur peut déplacer, valider ou invalider les points d'accès à l'écran. La version de production permettait ensuite de mettre à jour les liens dans le Sudoc ; cette version publiée ne le permet pas.
* Diagnostic et suggestion de liens : l'appel au module IA Qualinka permet d'obtenir un diagnostic des liens existants selon 3 catégories (valable, douteux, faux) et de suggérer des liens à établir.

_Main Features:_

* _Multi-source Search: Search for contributors and bibliographic references can be performed across several bibliographic databases simultaneously._
* _Customized results: data displayed can be adjusted by selecting or de-selecting similar results brought by fuzzy search._
* _Seamless user experience: users can move, validate or invalidate access points on screen. The production version then saved the links in the Sudoc; this published version does not._
* _Diagnosis and enhanced links with the **Qualinka/Sudoqual** AI module: users can display a diagnosis (3 categories: accurate link, questionable link, wrong link) and see new link suggestions._

## API Qualinka

Qualinka est une API interne de l'Abes appelée par l'interface Paprika (https://paprika.idref.fr/). Elle récupère et exploite les informations contextuelles fournies par Paprika sur chaque référence bibliographique et chaque autorité (nom, prénom, dates de vie, sources, sujets, co-contributeurs, dates de publication, rôles, etc.) pour évaluer la qualité des liens existants.
Le diagnostic est visible sur l'écran de résultats sous forme de couleurs appliquées sur les points d'accès (liés ou non liés) et de connecteurs entre des points d'accès et des autorités.

_Qualinka/Sudoqual Feature_

_Paprika natively integrates the **Qualinka API**, an AI module to evaluate and suggest links between access points (RCs) and authority records (RAs). Qualinka is an internal API of Abes called by the Paprika interface (https://paprika.idref.fr/).
It uses colours and arrows to display the diagnosis in a user-friendly way._

## RC et RA

Les concepts de RC (Référence Contextuelle) et RA (Référence d'Autorité) sont au cœur du fonctionnement de Paprika.

* Définition de RA :
Une RA représente une personne physique unique telle que décrite dans un référentiel (ici, IdRef). Elle dispose d'un identifiant unique et pérenne (PID) et la notice d'autorité qui la décrit comprend des informations qui la caractérisent : nom de référence (« point d'accès autorisé »), variantes de nom, dates de vie, langues et pays associés, notes, etc.

* Définition de RC :
Une RC est l'occurrence d'une appellation telle qu'elle apparaît au sein de la source bibliographique. Les RC sont aussi appelées « points d'accès ». Elles peuvent présenter des variations même si elles désignent la même personne (par exemple : « Philippe J. Brunet », « P.J. Brunet », « Brunet P. »).

Une RC est liée à une RA lorsque l'appellation utilisée dans la source bibliographique est considérée comme faisant référence à la personne décrite dans la RA.
Au sein des bases bibliographiques, un lien existe dans les données qui renvoie vers le référentiel IdRef, et inversement.
Il existe des RC orphelines, c'est-à-dire que l'appellation utilisée dans la source bibliographique n'est liée à aucune personne du référentiel. Paprika peut aider à trouver la bonne RA pour une RC orpheline, mais il peut être nécessaire de créer une nouvelle personne dans le référentiel si elle n'est pas présente. Cette fonctionnalité est facilitée pour IdRef à l'aide d'une iframe.

_RCs and RAs_

_In Paprika, the concepts of RC (Reference in Context) and RA (Reference in Authority record) are central to how the application works:_

* _RA (Reference in Authority record): an RA represents a unique person as identified and described by an authority record in a registry (here, IdRef). It has a PID and metadata attached (name variations, date of birth and/or death, languages and/or countries associated, notes, etc.). RA serves as the canonical identity for contributors, ensuring consistency across different bibliographic sources._
* _RC (Reference in Context): an RC is an occurrence of a person as it appears in a specific bibliographic record (e.g., in a book or article metadata). Nothing is known about this person except for the information contained in this bibliographic record. RCs may vary in spelling, order, or completeness (e.g., "D. Sperber", "Sperber, Dan")._

_Linking: RCs can be linked to RAs when it is determined that the access point refers to the same entity as the authority record. Orphans: RCs that are not linked to any RA are called "orphans"; Paprika helps users find and link them to the correct RA._


# Architecture

_The sections below are technical and written in English._

Paprika is a single-page application in plain JavaScript and jQuery, bundled by webpack. There is no framework and no back end of its own: the browser calls the web services directly (Qualinka, HAL, data.idref.fr); the web server only serves the static files.

## Source files

| File | Role |
| --- | --- |
| `src/paprika.js` | Entry point and orchestration: URL parameters, search, display of RAs and RCs, drag and drop, validation, history (≈ 4 100 lines) |
| `src/utilities.js` | Shared helpers, end-of-search detection (`search_display_according_results_count()`), appellation handling |
| `src/sudoqual.js` | Qualinka: builds the partition sent to the engine and applies the diagnosis (colours, arrows) |
| `src/data.js` | Detail panels of RAs and RCs |
| `src/reference_classes_ra.js`, `src/reference_classes_rc.js` | `RA` and `RC` classes |
| `src/idref.js` | IdRef, the authority (RA) source |
| `src/sudoc.js` | Sudoc, the default bibliographic (RC) source |
| `src/hal.js`, `src/dataidref.js` | Other RC sources (see below) |
| `src/mySource.js` | Template for a new RC source |
| `src/openalex.js`, `src/orcidapi.js`, `src/orcidabes.js` | Experimental RA sources, disabled (see [known issues](docs/known-issues.md)) |
| `src/paprika.config.js` | Per-environment settings and the source configuration |
| `src/lib/` | Vendored libraries: IdRef form and its popup (`idref-formulaire`, `idref-subModal`), jquery-connections, jquery-timing |

## Global state

`window.allReferences` is the central store: an object keyed by id holding every `RA` and `RC` instance. RA ids are the raw PPN prefixed by the source name (`idref027158489`), RC ids likewise (`sudoc05117815X-1`).

Each RC tracks its state in several properties:

| Property | Meaning |
| --- | --- |
| `rcradatabase` / `rcrainitial` / `rcranow` | RA the RC is linked to in the database, RA it was displayed in at first, RA it is in now |
| `validated` | User decision: `"neutral"`, `"ok"` or `"ko"` |
| `userset` | `true` if the user moved or validated the RC |
| `rasaved` | Save result: `neutral`, `ok`, `error`, `error_final` or `nomodif` |
| `case`, `rcracomputed` | Qualinka diagnosis and the RA it suggests |

## Sources and their contract

Each bibliographic source `{db}` is a file implementing functions found by name (`window[db + '_…']`):

- `{db}_rc_search_nonlinked()`: search unlinked RCs
- `{db}_rc_get_linked()`: fetch the RCs already linked to an RA
- `get_{db}_rc_attributes()`: load the full attributes of an RC
- `{db}_update_link()`: write a link back to the database (only for updatable sources; this version has none)

Searches fire concurrently on all active sources. Each one registers in `ra_running_searches` / `rc_running_searches`, and `search_display_according_results_count()` waits until both are empty before displaying the results.

| Source | Kind | Status |
| --- | --- | --- |
| `idref` | RA | Default and only enabled authority source |
| `sudoc` | RC | Default; display only in this version (no save in the CBS) |
| `dataidref`, `hal` | RC | Display only |
| `openalex`, `orcidapi`, `orcidabes` | RA | Experimental, disabled by `enabled_ra_databases` |

## Configuration

`src/paprika.config.js` holds the global settings (`default_ra_database`, `default_rc_database`, `enabled_ra_databases`, `ra_databases_config`, `updatable_rc_databases`, `rc_database_auth_map`, `hal_api_url`, `openalex_mailto`…). The SPARQL endpoint of data.idref.fr is `ra_databases_config.idref.sparql_endpoint`. `updatable_rc_databases` is empty: no source can be updated, so there is no login. Authentication stays available for a source that would be made updatable: `rc_database_auth_map` names its system, and Paprika calls `login_{system}()` / `logout_{system}()` (example in `src/mySource.js`); `vip_logins` and `coraut_logins`, empty here, give some logins more features. This version sends no traces of the user actions and has no audience measurement. The per-environment values are injected by webpack `DefinePlugin`:

| Build | Config | `PAPRIKA_WS_BASE_URL` |
| --- | --- | --- |
| `npm run dev` | `webpack.local.js` | `https://qualinka.idref.fr` |
| `npm run build-dev` | `webpack.dev.js` | `https://qualinka-dev.idref.fr` |
| `npm run build-test` | `webpack.test.js` | `https://qualinka-test.idref.fr` |
| `npm run build-prod` | `webpack.prod.js` | `https://qualinka.idref.fr` |
| `npm run demo` | `webpack.demo.js` | empty: same origin as the page (see the demo below) |

## URL parameters

| Parameter | Purpose | Example |
| --- | --- | --- |
| `lastname`, `firstname` | Search terms | `?lastname=texier&firstname=louis` |
| `sources` | Extra RC sources, comma separated | `&sources=hal,dataidref` |
| `targets` | RA sources instead of IdRef; only those listed in `enabled_ra_databases` are accepted | `&targets=idref` |
| `ppns` | PPNs to highlight | `&ppns=027158489` |
| `save_file` | Kept in the URL, no effect in this version (the download of the Qualinka partition is disabled) | `&save_file=ok` |


# Adding a bibliographic source

To **add another bibliographic source** in Paprika, follow the example provided in `src/mySource.js`. A new source can:

- search for non-linked access points (RCs), display them, and link them to authority records (RAs);
- retrieve and display the RCs currently linked to an IdRef RA;
- fetch and display RC attributes (title, publication date, etc.);
- create or update links between RCs and RAs (after authentication). A source may also be added for display only.

Steps:

1. **Create a new JS file** in `src/`, using `mySource.js` as a template, and add it to the `index` entry of `webpack.common.js`.
2. **Set the source name** by declaring `const db = 'mysource';` in each function.
3. **Implement the functions** of the contract above, plus `login_mysource()` and related functions to authenticate.
4. **Adapt the AJAX calls** to point to your source's API endpoints.
5. To make its RCs **updatable**, add the source to `updatable_rc_databases` and map it to its authentication system in `rc_database_auth_map` (e.g. `"mysource": "mysource"`, which calls `login_mysource()`). `sudoqual2_button_default_visibility` makes the Qualinka button (a lightbulb) visible even when the user is not authenticated.
6. **Activate it** with the `sources` URL parameter:
   ```
   http://localhost:3000/?lastname=smith&firstname=john&sources=mysource
   ```


# Quick start

## Prerequisites

* Node.js ≥ 24 (see `.nvmrc`) and npm
* git

## Build

```
# install dependencies
npm install

# serve for local development at http://localhost:3000
npm run dev

# build for dev  (sourcemaps, no minification) → dist-dev/
npm run build-dev

# build for test (sourcemaps, no minification) → dist-test/
npm run build-test

# build for prod (minified, console output stripped) → dist-prod/
npm run build-prod
```

## Demo without the Abes web services

The Qualinka web services are private. To see Paprika work without them:

```
npm run demo        # builds dist-demo/ and serves it on http://localhost:3200
```

The demo answers the Qualinka calls with the responses recorded for the tests, so only the recorded searches work (the server lists them at start-up, for instance `?lastname=texier&firstname=louis`, with the Qualinka diagnosis). [docs/api.md](docs/api.md) describes these web services.

## Tests

Two test suites, both run without touching any production database.

```
# characterization tests of the rules (Vitest + jsdom)
npm test

# interface tests in Chromium (Playwright)
npx playwright install chromium     # first time only
npm run test:e2e                     # builds dist/ then runs the tests
```

The interface tests replay recorded web service responses and fail if anything is sent to the CBS. See [tests/e2e/README.md](tests/e2e/README.md).

## Production with Docker

The Docker image builds the three environments (dev, test, prod) and serves them as static files with Apache httpd. The image is not published: build it locally.

```
docker build -t abes/paprika:2.2.1 .
```

Then run it, for instance with docker compose:

```
PAPRIKA_ENV=prod docker compose up -d
```

`PAPRIKA_ENV` selects the environment served (`prod` by default, `dev` for sourcemaps and no minification). Paprika then listens on port 80: http://localhost/


# Repository layout

```
src/                 application code (see Architecture)
src/images/          logos and icons
src/lib/             vendored libraries
tests/characterization/  Vitest tests of the current rules
tests/e2e/           Playwright interface tests, recorded responses (har/)
docker/              Apache configuration and entrypoint of the Docker image
docs/                general presentation, known issues, web services (api.md)
scripts/             demo server, version helper
```


# Documentation

* [docs/general_presentation.md](docs/general_presentation.md): RCs, RAs and the search logic
* [docs/known-issues.md](docs/known-issues.md): known limitations of this version
* [docs/api.md](docs/api.md): the web services Paprika calls (Qualinka, HAL, data.idref.fr), parameters and answers


# License

[CeCILL v2.1](LICENSE), the license of the Abes applications.
