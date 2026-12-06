// RA and RC functions for the ORCID authority referential.
// Uses the ORCID public REST API v3.0 — CORS-enabled, no authentication required.
// API doc: https://pub.orcid.org/v3.0/
//
// Raw ORCID ID  : 0000-0003-0885-7933
// Paprika RA ID : orcidapi0000-0003-0885-7933

import RA from './reference_classes_ra.js';
import RC from './reference_classes_rc.js';

var ORCID_API = 'https://pub.orcid.org/v3.0';


// ---------------------------------------------------------------------------
// RA SEARCH
// ---------------------------------------------------------------------------

window.orcidapi_ra_search = function(lastname, firstname, ra_profileSearchParam) {
    orcidapi_ra_search_main(lastname, firstname, ra_profileSearchParam);
};


window.orcidapi_ra_search_main = function(lastname, firstname, ra_profileSearchParam) {
    var search_id = 'ra_search_orcidapi_main';
    console.log(search_id + ' launched');
    ra_running_searches.push(search_id);

    // ORCID search uses Solr query syntax
    var q = 'family-name:' + lastname;
    if (firstname && firstname.trim() !== '') {
        q += ' AND given-names:' + firstname;
    }

    $.ajax({
        type: 'GET',
        url: ORCID_API + '/search/',
        async: true,
        headers: { 'Accept': 'application/json' },
        data: { q: q, rows: 25 },
        dataType: 'json',
        error: function(xhr, textStatus, errorThrown) {
            console.error('orcidapi_ra_search_main error: ' + errorThrown);
            ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
            search_display_according_results_count();
        },
        success: function(data) {
            var results = data.result || [];
            console.log(search_id + ' success — ' + results.length + ' results');

            $.each(results, function(i, item) {
                var raw_id = item['orcid-identifier'].path;        // '0000-0003-0885-7933'
                var full_ra_id = ra_id_build(raw_id, 'orcidapi'); // 'orcidapi0000-0003-0885-7933'

                if (allReferences[full_ra_id]) return;

                var newRA = new RA(full_ra_id, 'orcidapi');
                allReferences[full_ra_id] = newRA;
                allReferences[full_ra_id].searchType = 'main_search';
                // Use search terms as placeholder — real name loaded in get_orcidapi_ra_attributes
                allReferences_add_appellations(full_ra_id, lastname, firstname);
                allReferences[full_ra_id].appellation_categorize();
                allReferences[full_ra_id].referenceType = 'ra';
            });

            ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
            search_display_according_results_count();
        }
    });
};


// ORCID API has no second-pass search — stub to satisfy the pattern
window.orcidapi_ra_search_background = function(lastname, firstname, ra_profileSearchParam) {
    var search_id = 'ra_search_orcidapi_background';
    ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
    search_display_according_results_count();
};


// ---------------------------------------------------------------------------
// RA ATTRIBUTES — fetches person data from the ORCID API
// ---------------------------------------------------------------------------

window.get_orcidapi_ra_attributes = function(ra_id_raw) {
    var ra_id = ra_id_build(ra_id_raw, 'orcidapi');
    var ra_jq = $('#' + ra_id);

    $.ajax({
        type: 'GET',
        url: ORCID_API + '/' + ra_id_raw + '/person',
        async: true,
        headers: { 'Accept': 'application/json' },
        dataType: 'json',
        error: function() {
            console.error('get_orcidapi_ra_attributes error for ' + ra_id_raw);
            ra_jq.remove();
        },
        success: function(data) {
            var name        = data.name || {};
            var familyName  = (name['family-name']  && name['family-name'].value)  ? name['family-name'].value  : '';
            var givenNames  = (name['given-names']   && name['given-names'].value)  ? name['given-names'].value  : '';
            var creditName  = (name['credit-name']   && name['credit-name'].value)  ? name['credit-name'].value  : '';

            var preferedform = creditName
                || ((familyName ? familyName : '') + (familyName && givenNames ? ', ' : '') + (givenNames ? givenNames : ''))
                || ra_id_raw;

            ra_jq.data('preferedform', preferedform);
            allReferences[ra_id].preferedform = preferedform;
            ra_jq.data('record_id', ra_id_raw);
            ra_jq.data('bioNote',   []);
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
// RC FUNCTIONS — linked works from the ORCID API
// ---------------------------------------------------------------------------

window.orcidapi_rc_get_linked = function(ra_ppn, ra_db) {
    ra_db = ra_db || default_ra_database;
    if (ra_db !== 'orcidapi') return;

    var ra_id = ra_id_build(ra_ppn, ra_db);
    var ra    = allReferences[ra_id];
    if (!ra) return;

    // Re-show cached RCs if already retrieved
    if (ra.linkedRCs_retrieved === true || ra.linkedRCs_retrieved === 'true') {
        var cached = Object.values(allReferences).filter(function(item) {
            return item.referenceType === 'rc' && item.db === 'orcidapi' && item.rcranow === ra_id;
        });
        cached.forEach(function(rc) { rc.show(); });
        ra_resize(ra_id);
        rc_count_set(ra_id);
        return;
    }

    $.ajax({
        type: 'GET',
        url: ORCID_API + '/' + ra_ppn + '/works',
        async: true,
        headers: { 'Accept': 'application/json' },
        dataType: 'json',
        error: function(xhr, textStatus, errorThrown) {
            console.error('orcidapi_rc_get_linked error for ' + ra_ppn + ': ' + errorThrown);
        },
        success: function(data) {
            ra.linkedRCs_retrieved = true;
            var groups = data.group || [];

            $.each(groups, function(i, group) {
                var summaries = group['work-summary'] || [];
                if (summaries.length === 0) return;
                var work = summaries[0]; // first summary is the preferred one

                var put_code = work['put-code'];
                var rc_id    = 'orcidapi' + ra_ppn.replace(/-/g, '') + '-' + put_code;

                if (allReferences[rc_id]) {
                    $('#' + rc_id).remove();
                }

                allReferences[rc_id] = new RC(rc_id, 'orcidapi');
                var rc = allReferences[rc_id];

                rc.orcidapiWork    = work;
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
// Called by reference_attributes_load() → get_orcidapi_rc_attributes()
window.get_orcidapi_rc_attributes = function(rc_id) {
    var rc = allReferences[rc_id];
    if (!rc || !rc.orcidapiWork) {
        window.rcs_toload = window.rcs_toload - 1;
        check_if_rcs_toload_at_zero();
        return;
    }

    var work = rc.orcidapiWork;

    // Title
    var title = (work.title && work.title.title && work.title.title.value)
        ? work.title.title.value
        : 'Sans titre';

    // Year
    var year = '';
    if (work['publication-date'] && work['publication-date'].year && work['publication-date'].year.value) {
        year = work['publication-date'].year.value;
    }

    // URL: prefer DOI, fall back to work URL
    var record_url = (work.url && work.url.value) ? work.url.value : '';
    var ext_ids = (work['external-ids'] && work['external-ids']['external-id'])
        ? work['external-ids']['external-id'] : [];
    $.each(ext_ids, function(i, eid) {
        if (eid['external-id-type'] === 'doi') {
            record_url = (eid['external-id-url'] && eid['external-id-url'].value)
                ? eid['external-id-url'].value
                : 'https://doi.org/' + eid['external-id-value'];
            return false; // break
        }
    });

    var corpus = work.type || 'orcid';

    rc.features = {
        title:           title,
        citation:        title,
        publicationDate: year,
        record_url:      record_url,
        record_id:       String(work['put-code']),
        roles_fr:        ['aut'],
        appellation:     rc.appellation || '',
        corpus:          corpus
    };

    rc_html_display_appellation(rc_id, title, ['aut'], 'orcidapi', true, corpus);

    rc.attributesLoad = true;
    window.rcs_toload = window.rcs_toload - 1;
    check_if_rcs_toload_at_zero();
};


// orcidapi_rc_get_linked() is called automatically by reference_classes_ra.js:show()
// for any RA whose db === 'orcidapi', no manual registration needed.
