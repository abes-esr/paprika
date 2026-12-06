# Web services used by Paprika

Paprika has no back end of its own. Most of its data come from **Qualinka**, a private API of Abes, called on `CONFIG.wsBaseUrl` (see `webpack.*.js`): `https://qualinka.idref.fr` in production. This page describes what Paprika sends and expects, so that the application can be pointed at another implementation. Real responses are recorded in `tests/e2e/har/` (HAR files, readable as JSON); `npm run demo` serves them (see the README).

All responses are JSON. Identifiers are raw: a PPN for IdRef authorities (`027158489`), a PPN followed by the access point number for Sudoc access points (`05117815X-1`).

## Search

### `GET /data/find-ra-idref/api/v2/req`

Authorities (RA) matching a name. Called twice per search (see "main and background searches" below).

| Parameter | Value |
| --- | --- |
| `firstName`, `lastName` | the searched name (`firstName` may be empty) |
| `file` | search profile: `ra_light` (exact name), `ra_full` (fuzzy, name variants); `ra_noFirstName_light` / `ra_noFirstName_full` when there is no first name |

```json
{ "service": "…", "ra_database": "idref", "count": 7,
  "query": { "firstName": "louis", "lastName": "texier" },
  "referenceType": "ra", "entityType": "…", "queries": "…",
  "ids": [ { "ppn": "027158489", "firstName": "Louis", "lastName": "Texier-Olivier" } ] }
```

### `GET /data/find-nonlinked-rc-sudoc/api/v2/req`

Sudoc access points (RC) with this name that are linked to no authority (the orphans). Same parameters, with the profiles `rc_light` / `rc_full` (and `rc_noFirstName_…`). Same answer, with `"rc_database": "sudoc"` and `ids: [{ "ppn", "firstName", "lastName" }]`.

**Main and background searches.** Paprika first calls the `…_light` profile (exact name): these references are displayed. When it succeeds, it calls the `…_full` profile: the extra references are not displayed but offered as name variants in the appellations selector.

## Links

### `GET /data/linked-rc-idref-sudoc/api/v2/req?ra_id={ppn}`

Sudoc access points linked to an authority.

```json
{ "service": "…", "rc_database": "sudoc", "ra_database": "idref", "type": "…", "query": "…",
  "firstName": "…", "lastName": "…", "count": 9,
  "ids": [ { "id": "05117815X-1" } ] }
```

## Attributes

### `GET /data/attrra/api/v2/req?ra_id={ppn}`

Attributes of an authority, shown in its detail and sent to the diagnosis.

```json
{ "id": "142647152", "dateCreationNotice": "19…", "preferedform": [ { "script": "ba", "value": "Texier, Louis (18..-.... ; médecin)" } ],
  "birth": "…", "death": "…", "gender": "…", "country": "…", "bioNote": [ "…" ], "source": [ "…" ], "variantform": [ "…" ] }
```

`script: "ba"` is the Latin script form, the one Paprika uses.

### `GET /data/attrrc/api/v2/req?rc_id={ppn}-{n}`

Attributes of an access point.

```json
{ "id": "05117815X-1", "dateCreationNotice": "20000712", "ppnAut": "027158489",
  "citation": "Statistique générale de la France … / Paris : Res Universis , 2000",
  "appellation": [ { "script": "ba", "value": "Texier-Olivier, Louis" } ],
  "title": [ { "script": "ba", "value": "…" } ],
  "role": [ { "en": "Author", "fr": "Auteur", "code": "070" } ],
  "publicationDate": "2000", "originalPublicationDate": "1808",
  "rameau": [ "…" ], "subject607": [ "…" ], "domain": [ { "code": "510", "lib": "Mathématiques" } ],
  "docLang": [ "fre" ], "publisher": [ "…" ], "publisherPlace": [ "…" ], "otherIdDoc": [ "…" ], "location": true }
```

`location` tells whether the document has holdings in the Sudoc (otherwise the access point is greyed).

## Errors

A search that gets an error (any HTTP error) is shown without the references of that source, with a warning; the page does not wait for it. An answer 500 whose body contains `0 or more than 100` means that the search found nothing or too much.

## Diagnosis (Qualinka)

### `POST /predict/light`

Body: the current partition of the page, built by `sudoqual2_partition()` (`src/sudoqual.js`).

```json
{ "scenario": "sudoc-rc-ra", "supports": "sources",
  "initialLinks": [ { "source": "sudoc:sudoc05117815X-1", "target": "idref:idref027158489", "type": "sameAs" } ],
  "safeLinks": [ { "source": "…", "target": "…", "type": "sameAs" } ],
  "targets": [ "idref:idref027158489" ],
  "sources": [ "sudoc:sudoc05117815X-1" ],
  "features": { "idref:idref027158489": { "personName": [ { "last_name": "Texier-Olivier", "first_name": "Louis" } ], "birth": "1764", "…": "…" } } }
```

`safeLinks` carries the user decisions (`sameAs` for a confirmed link, `diffFrom` for a contested one). Identifiers keep the `sudoc` / `idref` prefix of Paprika, Qualinka treats them as opaque.

The answer is asynchronous: `202 Accepted` with `Location: ./jobs/{id}`. Paprika then polls:

- `GET /predict/jobs/{id}`: `303 See Other` with `Location: ../results/{id}` once the job is done;
- `GET /predict/results/{id}`: the diagnosis.

```json
{ "metadata": { "scenario": "sudoc-rc-ra", "version-framework": "…", "version-scenario": "…" },
  "diagnostic": [ { "source": "sudoc:sudoc284079308-1", "case": 11, "status": "missingLink",
                    "initialLink": "idref:idref…", "computedLink": { "target": "idref:idref…", "why": { … } },
                    "suggestedLinks": [ … ], "impossibleLinks": [ … ] } ] }
```

`case` and `status` give the colour of the access point (for instance 1 `validatedLink`, 6 `almostValidatedLink`, 7 `doubtfulLink`, 11 `missingLink`); `computedLink`, `suggestedLinks` and `impossibleLinks` give the arrows, and `computedLink.why` the information Qualinka used (see `sudoqual2_add_to_ui()`).

### `POST /predict/cluster`

Same flow, used by the "clusters" feature, only offered to the logins listed in `vip_logins`.

## Other services

These are called directly, not through Qualinka:

| Service | Used for | Setting |
| --- | --- | --- |
| HAL search API (`api.archives-ouvertes.fr`) | `hal` source | `hal_api_url` |
| data.idref.fr SPARQL | HAL access points linked to an authority, `dataidref` source | `ra_databases_config.idref.sparql_endpoint` |
| IdRef authority form (`www.idref.fr`) | creating an authority | `src/lib/idref-formulaire/` |
