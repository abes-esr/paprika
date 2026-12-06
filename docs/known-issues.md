# Known issues

This is the last version of this code base. The issues below are known and will not be fixed here.

## What this published version leaves out

This version is read-only and sends nothing to Abes:

- **no save in the Sudoc**: the code that logged in to the CBS and saved links (the JCbs client, `sudoc_update_link()`) is not included. On right click, an RC the user has moved or validated says that the Sudoc update is disabled;
- **no traces** of the user actions, **no audience measurement** (Piwik), **no topic extraction** (TextRazor), **no write into data.idref.fr**;
- the **IdRef authority form** (`www.idref.fr`) is only loaded when the user opens it, from a provisional RA. That page, which belongs to IdRef, loads its own audience measurement.

What it means on screen:

- the user can still move, confirm or contest access points and run the Qualinka diagnosis, but nothing is saved: in the history, a confirmation or a contradiction shows as « non enregistrée », without a save button;
- in the history statistics, « liens validés » / « invalidés » count the decisions made on screen (an RC confirmed where it is, an RC contested); « liens corrigés » / « créés » count saved links and stay at 0.

Searches, attributes and the diagnosis come from **Qualinka, a private API of Abes**: see [api.md](api.md), and the demo (`npm run demo`) to run Paprika without it. Abes does not commit to maintaining Qualinka and its other services (data.idref.fr, the IdRef form) as they are after the [Orion project](https://abes.fr/systemes-gestion-bibliotheque/projet-orion/): the README lists the features that depend on them.

## Fixed in 2.2

Defects found by a review of the code and by an exploratory tour of the interface, most of them pinned by a test:

- user validations and invalidations are sent to Qualinka;
- the history no longer stops on the first orphan RC;
- dropping an RC back on its initial RA is recognised;
- declining an invalidation or a right-click validation no longer throws;
- a source that cannot list linked RCs no longer breaks the display of an RA;
- the "nothing to change" save status and the Qualinka "impossible links" case work;
- texts from the sources (titles, names, server messages) are escaped before going into the page: a record containing HTML can no longer run script;
- a search whose web service fails (IdRef, Sudoc, HAL) no longer leaves the page waiting forever: the other results are shown, with a warning;
- the HAL source works again, and its access points linked to an authority load without freezing the browser;
- the detail of an authority shows its aggregated information again (bibliography, roles, subjects…), with a small IdRef logo;
- the arrow keys work again in the search field and to scroll the page.

## Experimental authority sources (disabled)

`src/openalex.js`, `src/orcidapi.js` and `src/orcidabes.js` let Paprika search ORCID or OpenAlex instead of IdRef. They are incomplete:

- Qualinka only understands IdRef authorities (`idref:` keys and `http://www.idref.fr/{id}/id` URIs are built in `sudoqual.js`), so the diagnosis fails with these sources;
- these sources can search and read, but none can write a link;
- `orcidabes` returns no result;
- they are not covered by tests.

They are disabled: `enabled_ra_databases` in `src/paprika.config.js` only lists `idref` and the `targets` URL parameter ignores any other value. Do not enable them before Qualinka handles them.

## Bibliographic sources

- The source contract is a naming convention (`window[db + '_…']`): a misnamed function is silently ignored.
- The `dataidref` source searches the data.idref.fr triple store; its other functions are empty shells.

## Behaviour to know

- **Global state.** About 400 functions hang on `window`, and the end of a search is detected by global counters: Paprika cannot be embedded in another page.
- **State in the DOM.** The current RA of an RC is sometimes read from the DOM rather than from `rc.rcranow`, and the Qualinka partition is built from the visible RCs: a display filter changes what is sent to the engine.
- **IdRef form messages.** `src/lib/idref-formulaire/formulaire.js` builds its messages to the IdRef form with `eval()`, from the names and titles of the records.
- **Contradiction with impossible links.** No warning is shown when the user moves an RC to an RA that Qualinka marked as impossible.
- **HAL appellations.** The appellation stored for a HAL RC is the searched name, not the name found in the record.
- **Unmaintained libraries.** jquery-connections and jquery-timing date from 2013.

The `TODO` comments left in the code mark most of these places.
