// RA and RC functions for the ORCID authority referential.
// Uses the idrefplus SPARQL endpoint which mirrors the ORCID public data dump.
// API: https://idrefplus.idref.fr/sparql
//
// Person URI pattern : https://orcid.org/{orcid_id}
// Raw ORCID ID       : 0000-0003-0885-7933
// Paprika RA ID      : orcidabes0000-0003-0885-7933

import RA from './reference_classes_ra.js';
import RC from './reference_classes_rc.js';

var ORCIDABES_SPARQL = 'https://idrefplus.idref.fr/sparql';


// ---------------------------------------------------------------------------
// Utility: create a safe HTML id from an arbitrary URI
// (replaces scheme, dots, slashes, colons, hashes with dashes)
// ---------------------------------------------------------------------------
function orcidabes_safe_id(uri) {
    return uri.replace(/https?:\/\//, '').replace(/[./:?#]/g, '-');
}


// ---------------------------------------------------------------------------
// RA SEARCH — queries idrefplus by familyName / givenName
// ---------------------------------------------------------------------------

window.orcidabes_ra_search = function(lastname, firstname, ra_profileSearchParam) {
    orcidabes_ra_search_main(lastname, firstname, ra_profileSearchParam);
};

window.orcidabes_ra_search_main = function(lastname, firstname, ra_profileSearchParam) {

    var search_id = 'ra_search_orcidabes_main';
    console.log(search_id + ' launched');
    ra_running_searches.push(search_id);

    // Basic escaping for SPARQL string literals
    var safe_lastname  = lastname.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    var safe_firstname = firstname ? firstname.replace(/\\/g, '\\\\').replace(/"/g, '\\"') : '';

    var triples = [
        'PREFIX foaf: <http://xmlns.com/foaf/0.1/>',
        'PREFIX dcterms: <http://purl.org/dc/terms/>',
        'SELECT DISTINCT ?aut ?nom ?prenom',
        'WHERE {',
        '  ?aut foaf:givenName "' + safe_firstname + '" .',
        '  ?aut foaf:familyName "' + safe_lastname + '" .',
        '  OPTIONAL { ?aut foaf:familyName ?nom . }',
        '  OPTIONAL { ?aut foaf:givenName ?prenom . }',
        '} LIMIT 25'
    ];
    if (safe_firstname === '') {
        triples.splice(4, 1); // remove the exact givenName match triple
    }
    var query = triples.join(' ');

    $.ajax({
        type: 'GET',
        url: ORCIDABES_SPARQL,
        async: true,
        data: { query: query, format: 'json' },
        dataType: 'json',
        error: function(xhr, textStatus, errorThrown) {
            console.error('orcidabes_ra_search_main error: ' + errorThrown);
            ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
            search_display_according_results_count();
        },
        success: function(data) {
            var bindings = data.results.bindings;
            console.log(search_id + ' success — ' + bindings.length + ' results');

            $.each(bindings, function(i, row) {
                // 'http(s)://orcid.org/0000-0003-0885-7933' → '0000-0003-0885-7933'
                var aut_uri = row.aut.value;
                var raw_id  = aut_uri.replace(/https?:\/\/orcid\.org\//, '').replace('#person', '');
                var full_ra_id = ra_id_build(raw_id, 'orcidabes');   // 'orcidabes0000-0003-0885-7933'

                if (allReferences[full_ra_id]) return; // already known, skip

                var nom    = row.nom    ? row.nom.value    : '';
                var prenom = row.prenom ? row.prenom.value : '';

                var newRA = new RA(full_ra_id, 'orcidabes');
                allReferences[full_ra_id] = newRA;
                allReferences[full_ra_id].searchType = 'main_search';
                allReferences_add_appellations(full_ra_id, nom, prenom);
                allReferences[full_ra_id].appellation_categorize();
                allReferences[full_ra_id].referenceType = 'ra';
            });

            ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
            search_display_according_results_count();
        }
    });
};

// No second-pass search — stub to satisfy the pattern
window.orcidabes_ra_search_background = function(lastname, firstname, ra_profileSearchParam) {
    var search_id = 'ra_search_orcidabes_background';
    ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
    search_display_according_results_count();
};


// ---------------------------------------------------------------------------
// RA ATTRIBUTES — fetches all triples for the person URI
// ---------------------------------------------------------------------------

window.get_orcidabes_ra_attributes = function(ra_id_raw) {
    var ra_id      = ra_id_build(ra_id_raw, 'orcidabes');
    var ra_jq      = $('#' + ra_id);
    var person_uri = 'https://orcid.org/' + ra_id_raw;

    var query = 'SELECT ?p ?o WHERE { <' + person_uri + '> ?p ?o . } LIMIT 100';

    $.ajax({
        type: 'GET',
        url: ORCIDABES_SPARQL,
        async: true,
        data: { query: query, format: 'json' },
        dataType: 'json',
        error: function() {
            console.error('get_orcidabes_ra_attributes error for ' + ra_id_raw);
            ra_jq.remove();
        },
        success: function(data) {
            var bindings = data.results.bindings;
            var nom = '', prenom = '', affiliation = '';

            $.each(bindings, function(i, row) {
                var p = row.p.value;
                var o = row.o.value;
                if      (p === 'http://xmlns.com/foaf/0.1/familyName')              nom         = o;
                else if (p === 'http://xmlns.com/foaf/0.1/givenName')               prenom      = o;
                else if (p === 'http://www.w3.org/2006/vcard/ns#organization-name') affiliation = o;
            });

            var preferedform = (prenom || nom)
                ? ((nom ? nom : '') + (prenom && nom ? ', ' : '') + (prenom ? prenom : ''))
                : ra_id_raw;

            ra_jq.data('preferedform', preferedform);
            allReferences[ra_id].preferedform = preferedform;
            ra_jq.data('record_id', ra_id_raw);
            ra_jq.data('bioNote',   affiliation ? [affiliation] : []);
            ra_jq.data('noteGen',   ['ORCID : ' + ra_id_raw]);
            ra_jq.data('birth',     '');
            ra_jq.data('death',     '');
            ra_jq.data('variantforms',       []);
            ra_jq.data('sources',            []);
            ra_jq.data('dateCreationNotice', '');

            ra_html_display_appellation(ra_id);

            ra_jq.data('load', 'true');
            allReferences[ra_id].attributesLoad = true;
            allReferences[ra_id].features = ra_jq.data();
        }
    });
};


// ---------------------------------------------------------------------------
// RC FUNCTIONS — linked works from idrefplus
// ---------------------------------------------------------------------------

window.orcidabes_rc_get_linked = function(ra_ppn, ra_db) {
    ra_db = ra_db || default_ra_database;
    if (ra_db !== 'orcidabes') return;

    var ra_id = ra_id_build(ra_ppn, ra_db);
    var ra    = allReferences[ra_id];
    if (!ra) return;

    // Re-show cached RC if already retrieved
    if (ra.linkedRCs_retrieved === true || ra.linkedRCs_retrieved === 'true') {
        var cached = Object.values(allReferences).filter(function(item) {
            return item.referenceType === 'rc' && item.db === 'orcidabes' && item.rcranow === ra_id;
        });
        cached.forEach(function(rc) { rc.show(); });
        ra_resize(ra_id);
        rc_count_set(ra_id);
        return;
    }

    var person_uri = 'https://orcid.org/' + ra_ppn;
    var query = [
        'PREFIX dcterms: <http://purl.org/dc/terms/>',
        'PREFIX bibo:    <http://purl.org/ontology/bibo/>',
        'SELECT DISTINCT ?doc ?relation ?titre ?date ?doi',
        'WHERE {',
        '  ?doc ?relation <' + person_uri + '> ;',
        '       dcterms:title ?titre .',
        '  OPTIONAL { ?doc dcterms:issued ?date . }',
        '  OPTIONAL { ?doc bibo:doi ?doi . }',
        '} LIMIT 25'
    ].join(' ');

    $.ajax({
        type: 'GET',
        url: ORCIDABES_SPARQL,
        async: true,
        data: { query: query, format: 'json' },
        dataType: 'json',
        error: function(xhr, textStatus, errorThrown) {
            console.error('orcidabes_rc_get_linked error for ' + ra_ppn + ': ' + errorThrown);
        },
        success: function(data) {
            ra.linkedRCs_retrieved = true;
            var bindings = data.results.bindings;

            $.each(bindings, function(i, row) {
                var doc_uri = row.doc.value;
                var rc_id   = 'orcidabes' + orcidabes_safe_id(doc_uri);

                if (allReferences[rc_id]) {
                    $('#' + rc_id).remove();
                }

                allReferences[rc_id] = new RC(rc_id, 'orcidabes');
                var rc = allReferences[rc_id];

                rc.orcidabesWork = {
                    doc_uri:  doc_uri,
                    titre:    row.titre    ? row.titre.value    : 'Sans titre',
                    date:     row.date     ? row.date.value     : '',
                    doi:      row.doi      ? row.doi.value      : '',
                    relation: row.relation ? row.relation.value : ''
                };

                rc.firstName       = ra.firstName;
                rc.lastName        = ra.lastName;
                rc.appellation     = ra.appellation;
                rc.appellation_raw = ra.appellation_raw;

                rc.appellation_categorize();
                rc.referenceType = 'rc';
                rc.rcranow       = ra_id;
                rc.rcrainitial   = ra_id;
                rc.rcradatabase  = ra_id;

                rc.show();

                rc_count_set(ra_id);
                ra_resize(ra_id);
            });
        }
    });
};


// Populates RC attributes from the work data stored on the RC object.
// Called by reference_attributes_load() → get_orcidabes_rc_attributes()
window.get_orcidabes_rc_attributes = function(rc_id) {
    var rc = allReferences[rc_id];
    if (!rc || !rc.orcidabesWork) {
        window.rcs_toload = window.rcs_toload - 1;
        check_if_rcs_toload_at_zero();
        return;
    }

    var work       = rc.orcidabesWork;
    var title      = work.titre || 'Sans titre';
    var year       = work.date  ? work.date.substring(0, 4) : '';
    var record_url = work.doi   ? work.doi : work.doc_uri;

    // Extract local name from relation URI (e.g. 'dcterms:contributor' → 'contributor')
    var role = work.relation ? work.relation.replace(/.*[/#]/, '') : 'aut';

    rc.features = {
        title:           title,
        citation:        title,
        publicationDate: year,
        record_url:      record_url,
        record_id:       work.doc_uri,
        roles_fr:        [role],
        appellation:     rc.appellation || '',
        corpus:          'orcidabes'
    };

    rc_html_display_appellation(rc_id, title, [role], 'orcidabes', true, 'orcidabes');

    rc.attributesLoad = true;
    window.rcs_toload = window.rcs_toload - 1;
    check_if_rcs_toload_at_zero();
};


// orcidabes_rc_get_linked() is called automatically by reference_classes_ra.js:show()
// for any RA whose db === 'orcidabes', no manual registration needed.
