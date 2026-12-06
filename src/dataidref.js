/*
Ce fichier permet d'intégrer data.idref.fr comme une nouvelle source bibliographique dans Paprika.
Le nom de la source est déclaré dans chaque fonction : const db = 'dataidref';

Pour activer cette source, ajoutez "dataidref" au paramètre "sources" dans l'URL.
Exemple : https://paprika.idref.fr/?lastname=sperber&firstname=dan&sources=dataidref

Cela affichera les points d'accès (RC) provenant de cette source.

La recherche de RC non liés est effectuée par la fonction dataidref_rc_search_nonlinked().
Les autres fonctions (get_linked, get_attributes) sont des coquilles vides ; cette version n'écrit rien dans data.idref.fr,
car l'objectif principal ici est de démontrer la recherche et l'affichage de données
provenant d'un triple store. Les attributs sont chargés dynamiquement au premier affichage du RC.
*/

// Dépendances et configuration
import CONFIG from './paprika.config.js';
import RA from './reference_classes_ra.js';
import RC from './reference_classes_rc.js';

"use strict";

/**
 * Crée une partie d'identifiant sûre pour le HTML/CSS à partir d'une URI.
 * Remplace les caractères potentiellement problématiques (., /, :) par des tirets.
 * @param {string} uri - L'URI à convertir.
 * @returns {string} - Une chaîne de caractères sûre pour être utilisée dans un ID.
 */
function createSafeIdPartFromURI(uri) {
    if (!uri) {
        return '';
    }
    // Extrait la partie de l'URI après "://"
    const path = uri.split('//')[1] || uri;
    return path.replace(/[\.\/:]/g, '-');
}

/**
 * Recherche des points d'accès (RC) non liés dans le triple store de data.idref.fr.
 * Affiche les résultats dans la section des "orphelins".
 *
 * @param {string} lastname - Le nom de famille à rechercher.
 * @param {string} firstname - Le prénom à rechercher.
 */
window.dataidref_rc_search_nonlinked = function(lastname, firstname) {
    console.log('FUNCTION dataidref_rc_search_nonlinked()');

    const db = 'dataidref';
    const corpus = db;

    const search_id = 'rc_search_' + db;
    console.log(`${search_id} launched`);
    rc_running_searches.push(search_id);

    // Construction de la requête SPARQL
    const sparqlEndpoint = ra_databases_config['idref'].sparql_endpoint;
    const graphURI = 'http://data.idref.fr/sansidref';

    // La requête SPARQL récupère les personnes correspondant au nom et prénom.
    // On utilise LCASE() pour une recherche insensible à la casse.
    let sparqlQuery = `
        SELECT ?person ?givenName ?familyName
        FROM <${graphURI}>
        WHERE {
            ?person foaf:givenName ?givenName ;
                    foaf:familyName ?familyName .
            FILTER(CONTAINS(LCASE(STR(?familyName)), LCASE("${lastname}")))
            FILTER(CONTAINS(LCASE(STR(?givenName)), LCASE("${firstname}")))
        }
        LIMIT 50
    `;
    // Supprime les blancs et retours chariot inutiles
    sparqlQuery = sparqlQuery.replace(/\s+/g, ' ').trim();
    const url = `${sparqlEndpoint}?query=${encodeURIComponent(sparqlQuery)}&format=json`;
    console.log(url);

    $.ajax({
        type: 'GET',
        url: url,
        async: true,
        dataType: 'json',
        error: function (xhr, textStatus, errorThrown) {
            console.error(`Error during ${search_id}: ${textStatus}`, errorThrown);
            rc_running_searches = rc_running_searches.filter(item => item !== search_id);
        },
        success: function (data) {
            console.log(`${search_id} success`);
            rc_running_searches = rc_running_searches.filter(item => item !== search_id);

            const results = data.results.bindings;

            results.forEach(item => {
                const personURI = item.person.value;
                // Extrait l'identifiant unique (PPN) de l'URI pour créer un ID simple et valide en HTML.
                // Crée un ID simple et valide en HTML à partir de l'URI de la personne.
                const rc_id = db + createSafeIdPartFromURI(personURI);
 
                // Crée l'objet RC dans allReferences
                allReferences[rc_id] = new RC(rc_id, db);
                const rc = allReferences[rc_id];

                // Stocke l'URI de la personne pour la requête d'attributs ultérieure
                rc.personURI = personURI;

                const lastName_in_response = item.familyName.value;
                const firstName_in_response = item.givenName.value;

                allReferences_add_appellations(rc_id, lastName_in_response, firstName_in_response);

                rc.searchType = 'main_search';
                rc.referenceType = 'rc';
                rc.rcranow = 'orphanbox';
                rc.rcrainitial = 'orphanbox';
                rc.rcradatabase = 'orphanbox';
                rc.appellation_categorize();
            });

            // Affiche les résultats ou le sélecteur d'appellations
            search_display_according_results_count();
        }
    });
};

// Wrapper pour l'appel principal
window.dataidref_rc_search = function(lastname, firstname, rc_profileSearch) {
    dataidref_rc_search_nonlinked(lastname, firstname);
};

// --- Fonctions non implémentées pour cette démo ---

/**
 * Récupère les attributs détaillés d'un RC (personne) depuis data.idref.fr.
 * @param {string} rc_id - L'identifiant du RC (ex: dataidref123456789).
 */
window.get_dataidref_rc_attributes = function(rc_id) {
    console.log(`FUNCTION get_dataidref_rc_attributes() for ${rc_id}`);

    const rc = allReferences[rc_id];
    if (!rc || !rc.personURI) {
        console.error(`RC ${rc_id} ou son URI de personne est introuvable.`);
        window.rcs_toload = window.rcs_toload - 1;
        check_if_rcs_toload_at_zero();
        return;
    }

    const sparqlEndpoint = ra_databases_config['idref'].sparql_endpoint;
    let sparqlQuery = '';

    if (rc.rcranow === 'orphanbox') {
        const personURI = rc.personURI;
        // Requête SPARQL pour récupérer le rôle et le titre du document lié (modèle sansidref)
        sparqlQuery = `
            PREFIX vivo: <http://vivoweb.org/ontology/core#>
            PREFIX v:    <http://www.w3.org/2006/vcard/ns#>
            PREFIX dct: <http://purl.org/dc/terms/>
            SELECT DISTINCT ?role ?title ?publicationDate str(?corpusURI) AS ?corpus
            WHERE {
                GRAPH <http://data.idref.fr/sansidref> {
                    ?contribution vivo:relates <${personURI}> ;
                                  v:hasRole ?role ; dcterms:isPartOf ?corpusURI.
                    ?document vivo:relatedBy ?contribution ;
                              dct:title ?title . OPTIONAL { ?document dct:created ?publicationDate }
                }
            }
        `;
    } else {
        const documentURI = rc.personURI;
        const ra_db_now = (rc.rcranow && allReferences[rc.rcranow] && allReferences[rc.rcranow].db) ? allReferences[rc.rcranow].db : default_ra_database;
        const ra_ppn = ra_id_strip(rc.rcranow, ra_db_now);
        const raURI = ra_databases_config[ra_db_now].uri_pattern.replace('{raw_id}', ra_ppn);
        // Requête SPARQL pour récupérer le rôle et le titre du document lié (modèle standard)
        sparqlQuery = `
            PREFIX dcterms: <http://purl.org/dc/terms/>
            SELECT ?role ?title ?publicationDate str(?corpusURI) AS ?corpus
            WHERE { GRAPH ?corpusURI {
                <${documentURI}> dcterms:bibliographicCitation ?title ;
                                 ?role <${raURI}> .
                OPTIONAL { <${documentURI}> dcterms:created ?publicationDate }
            }}
        `;
    }

    // Supprime les blancs et retours chariot inutiles
    sparqlQuery = sparqlQuery.replace(/\s+/g, ' ').trim();
    // supprime les points d'interrogation

    const url = `${sparqlEndpoint}?query=${encodeURIComponent(sparqlQuery)}&format=json`;
    console.log(url);


    $.ajax({
        type: 'GET',
        url: url,
        dataType: 'json',
        error: function (xhr, textStatus, errorThrown) {
            console.error(`* ${rc_id} > failed attributes loading: ${textStatus}`, errorThrown);
            $('#' + rc_id).remove();
            window.rcs_toload = window.rcs_toload - 1;
            check_if_rcs_toload_at_zero();
        },
        success: function (data) {
            const results = data.results.bindings[0] || {};

            const role = results.role ? results.role.value.split('/').pop() : 'contributeur';
            const title = results.title ? results.title.value : 'Titre non trouvé';
            const publicationDate = results.publicationDate ? results.publicationDate.value : '';

            // Récupération du corpus
            // Ex : "http://data.idref.fr/canalu" => "canalu"
            let corpus  = '';
            corpus = results.corpus ? results.corpus.value : '';
            // replace "http://data.idref.fr/" by ""
            // replace "/" by "-"
            corpus = corpus.split('.fr/').pop().replace('/', '-');

            // Préparation des "features" pour l'affichage
            rc.features = {
                appellation: rc.appellation,
                title: title,
                citation: title,
                publicationDate: publicationDate,
                record_id: rc.personURI,
                record_url: rc.personURI,
                roles_fr: [role],
                corpus: corpus
            };

            // Mise à jour de l'affichage du RC avec les nouvelles informations
            rc_html_display_appellation(rc_id, title, [role], 'dataidref', true, corpus);

            rc.attributesLoad = true;

            // Décrémente le compteur de RCs à charger
            window.rcs_toload = window.rcs_toload - 1;
            check_if_rcs_toload_at_zero();
        }
    });
};


/**
 * Récupère et affiche les RCs de data.idref.fr qui sont liés à une autorité IdRef donnée.
 * @param {string} ra_ppn - Le PPN de l'autorité IdRef.
 */
window.dataidref_rc_get_linked = function(ra_ppn, ra_db) {
    console.log(`FUNCTION dataidref_rc_get_linked() for RA PPN: ${ra_ppn}`);
    ra_db = ra_db || default_ra_database;
    const cfg = ra_databases_config[ra_db];
    if (!(cfg && cfg.sparql_endpoint)) return; // RA database not supported via SPARQL

    const db = 'dataidref';
    const corpus = db;
    const ra_id = ra_id_build(ra_ppn, ra_db);
    const ra = allReferences[ra_id];

    if (!ra) {
        console.error(`RA with id ${ra_id} not found in allReferences.`);
        return;
    }

    // Si les RCs liés n'ont pas encore été récupérés pour cette RA
    if (ra.linkedRCs_retrieved === false || ra.linkedRCs_retrieved === "false") {
        const sparqlEndpoint = cfg.sparql_endpoint;
        const ra_uri = cfg.uri_pattern.replace('{raw_id}', ra_ppn);

        // Requête pour trouver les personnes dans le graphe 'sansidref' qui sont owl:sameAs l'autorité IdRef
        let sparqlQuery = `
            PREFIX owl: <http://www.w3.org/2002/07/owl#>
            PREFIX dct: <http://purl.org/dc/terms/>
            SELECT DISTINCT ?document
            WHERE {
                    ?document ?relator <${ra_uri}> ; 
                    dcterms:bibliographicCitation ?titre .
                    FILTER (!STRSTARTS(STR(?document), "http://www.sudoc.fr/"))
            }
            LIMIT 50
        `;
        sparqlQuery = sparqlQuery.replace(/\s+/g, ' ').trim();
        const url = `${sparqlEndpoint}?query=${encodeURIComponent(sparqlQuery)}&format=json`;

        $.ajax({
            type: 'GET',
            url: url,
            async: true,
            dataType: 'json',
            error: function (xhr, textStatus, errorThrown) {
                console.error(`Error during dataidref_rc_get_linked for RA ${ra_ppn}: ${textStatus}`, errorThrown);
            },
            success: function (data) {
                ra.linkedRCs_retrieved = true;
                const results = data.results.bindings;

                results.forEach(item => {
                    const documentURI = item.document.value;
                    console.log("documentURI : " + documentURI)
                    const appellationSlug = ra.appellation.replace(/\W+/g, '-');
                    const rc_id = db + createSafeIdPartFromURI(documentURI).replace('#', '') + '-' + ra_id;
                    console.log("rc_id : " + rc_id)


                    if (allReferences[rc_id]) {
                        $('#' + rc_id).remove();
                    }

                    allReferences[rc_id] = new RC(rc_id, db);
                    const rc = allReferences[rc_id];
                    rc.personURI = documentURI;


                    rc.firstName = ra.firstName;
                    rc.lastName = ra.lastName;
                    rc.appellation = ra.appellation;
                    rc.appellation_raw = ra.appellation_raw;

                    rc.appellation_categorize();
                    rc.referenceType = 'rc';
                    rc.rcranow = ra_id;
                    rc.rcrainitial = ra_id;
                    rc.rcradatabase = ra_id;
                    
                    rc.show(); // ce qui appelle les attributs si non encore chargés

                    rc_count_set(ra_id);
                    ra_resize(ra_id);
                });
            }
        });
    } else {
        // Si les RCs ont déjà été chargés, on les affiche depuis le cache
        const allReferences_list = Object.values(allReferences);
        const linked_rcs_id = allReferences_list
            .filter(item => item.referenceType === "rc" && item.db === db && item.rcranow === ra_id)
            .map(item => item.id);
        
        linked_rcs_id.forEach(rc_id => {
            if (allReferences[rc_id]) {
                allReferences[rc_id].show();
            }
        });
        ra_resize(ra_id);
        rc_count_set(ra_id);
    }
};

/**
 * Simule la mise à jour d'un lien pour la source dataidref.
 * Affiche une alerte et met à jour l'interface pour refléter le succès de l'opération.
 * @param {string} rc_id - L'identifiant du RC.
 * @param {string} rc_ranow - L'identifiant de la nouvelle autorité liée.
 */

