// RA and RC functions for the OpenAlex authority referential.
// OpenAlex is an open catalog of academic authors and works with a free REST API.
// API doc: https://docs.openalex.org/api-entities/authors

import RA from './reference_classes_ra.js';
import RC from './reference_classes_rc.js';

// contact address sent to the OpenAlex API (its 'polite pool'), set in paprika.config.js
const openalex_mailto = () => (window.openalex_mailto ? { mailto: window.openalex_mailto } : {});


// Wrapper
window.openalex_ra_search = function(lastname, firstname, ra_profileSearchParam) {
    openalex_ra_search_main(lastname, firstname, ra_profileSearchParam);
};


window.openalex_ra_search_main = function(lastname, firstname, ra_profileSearchParam) {

    var search_id = 'ra_search_openalex_main';
    console.log(search_id + ' launched');
    ra_running_searches.push(search_id);

    var q = (firstname && firstname.trim() !== '') ? firstname + ' ' + lastname : lastname;

    $.ajax({
        type: 'GET',
        url: ra_databases_config['openalex'].api_ra_search,
        async: true,
        data: {
            search: q,
            'per-page': 25,
            ...openalex_mailto()
        },
        dataType: 'json',
        error: function(xhr, textStatus, errorThrown) {
            console.error('openalex_ra_search_main error: ' + errorThrown);
            ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
            search_display_according_results_count();
        },
        success: function(data) {
            console.log(search_id + ' success — ' + data.results.length + ' results');

            $.each(data.results, function(i, author) {
                var raw_id = author.id.split('/').pop();             // 'https://openalex.org/A2208157607' → 'A2208157607'
                var full_ra_id = ra_id_build(raw_id, 'openalex');   // 'openalexA2208157607'

                var newRA = new RA(full_ra_id, 'openalex');
                allReferences[full_ra_id] = newRA;
                allReferences[full_ra_id].searchType = 'main_search';
                allReferences_add_appellations(full_ra_id, author.display_name, '');
                allReferences[full_ra_id].appellation_categorize();
                allReferences[full_ra_id].referenceType = 'ra';
            });

            ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
            search_display_according_results_count();
        }
    });
};


// OpenAlex has no second-pass search needed — stub to satisfy the pattern
window.openalex_ra_search_background = function(lastname, firstname, ra_profileSearchParam) {
    var search_id = 'ra_search_openalex_background';
    ra_running_searches = ra_running_searches.filter(function(item) { return item !== search_id; });
    search_display_according_results_count();
};


// ---------------------------------------------------------------------------
// RC FUNCTIONS — linked works from OpenAlex
// ---------------------------------------------------------------------------

// Fetches works linked to an OpenAlex author and displays them as RC boxes.
window.openalex_rc_get_linked = function(ra_ppn, ra_db) {
    ra_db = ra_db || default_ra_database;
    if (ra_db !== 'openalex') return;   // only relevant for OpenAlex RA

    var ra_id = ra_id_build(ra_ppn, ra_db);
    var ra = allReferences[ra_id];
    if (!ra) return;

    // If works have already been retrieved, re-show them from cache
    if (ra.linkedRCs_retrieved === true || ra.linkedRCs_retrieved === 'true') {
        var cached = Object.values(allReferences).filter(function(item) {
            return item.referenceType === 'rc' && item.db === 'openalex' && item.rcranow === ra_id;
        });
        cached.forEach(function(rc) { rc.show(); });
        ra_resize(ra_id);
        rc_count_set(ra_id);
        return;
    }

    $.ajax({
        type: 'GET',
        url: 'https://api.openalex.org/works',
        async: true,
        data: { filter: 'author.id:' + ra_ppn, 'per-page': 25, ...openalex_mailto() },
        dataType: 'json',
        error: function(xhr, textStatus, errorThrown) {
            console.error('openalex_rc_get_linked error for ' + ra_ppn + ': ' + errorThrown);
        },
        success: function(data) {
            ra.linkedRCs_retrieved = true;

            $.each(data.results, function(i, work) {
                var raw_work_id = work.id.split('/').pop();   // 'https://openalex.org/W2741809807' → 'W2741809807'
                var rc_id = 'openalex' + raw_work_id;

                if (allReferences[rc_id]) {
                    $('#' + rc_id).remove();
                }

                allReferences[rc_id] = new RC(rc_id, 'openalex');
                var rc = allReferences[rc_id];

                // Store work payload for attribute loading (avoids a second API call)
                rc.openalexWork = work;

                rc.firstName = ra.firstName;
                rc.lastName = ra.lastName;
                rc.appellation = ra.appellation;
                rc.appellation_raw = ra.appellation_raw;

                rc.appellation_categorize();
                rc.referenceType = 'rc';
                rc.rcranow = ra_id;
                rc.rcrainitial = ra_id;
                rc.rcradatabase = ra_id;

                rc.show();

                rc_count_set(ra_id);
                ra_resize(ra_id);
            });
        }
    });
};


// Populates RC attributes from the work data already stored on the RC object.
// Called by reference_attributes_load() → get_openalex_rc_attributes()
window.get_openalex_rc_attributes = function(rc_id) {
    var rc = allReferences[rc_id];
    if (!rc || !rc.openalexWork) {
        window.rcs_toload = window.rcs_toload - 1;
        check_if_rcs_toload_at_zero();
        return;
    }

    var work = rc.openalexWork;
    var title = work.title || 'Sans titre';
    var year = work.publication_year ? String(work.publication_year) : '';

    // Link to DOI if available, otherwise to the OpenAlex work page
    var record_url = (work.doi && work.doi !== '') ? work.doi : work.id;

    // Determine the author's position in this work (first / middle / last)
    var role = 'aut';
    var ra_raw_id = rc.rcranow.replace('openalex', '');
    if (work.authorships) {
        $.each(work.authorships, function(i, authorship) {
            if (authorship.author && authorship.author.id) {
                if (authorship.author.id.split('/').pop() === ra_raw_id) {
                    role = authorship.author_position || 'aut';
                    return false; // break
                }
            }
        });
    }

    // Journal / source name used as corpus label
    var corpus = '';
    if (work.primary_location && work.primary_location.source && work.primary_location.source.display_name) {
        corpus = work.primary_location.source.display_name;
    }

    rc.features = {
        title: title,
        citation: title,
        publicationDate: year,
        record_url: record_url,
        record_id: work.id.split('/').pop(),
        roles_fr: [role],
        appellation: rc.appellation || '',
        corpus: corpus
    };

    rc_html_display_appellation(rc_id, title, [role], 'openalex', true, corpus);

    rc.attributesLoad = true;
    window.rcs_toload = window.rcs_toload - 1;
    check_if_rcs_toload_at_zero();
};


// ---------------------------------------------------------------------------
// RA ATTRIBUTES
// ---------------------------------------------------------------------------

window.get_openalex_ra_attributes = function(ra_id_raw) {
    var ra_id = ra_id_build(ra_id_raw, 'openalex');
    var ra = $('#' + ra_id);

    $.ajax({
        type: 'GET',
        url: ra_databases_config['openalex'].api_ra_attributes + '/' + ra_id_raw,
        async: true,
        data: { ...openalex_mailto() },
        dataType: 'json',
        error: function() {
            console.error('get_openalex_ra_attributes error for ' + ra_id_raw);
            ra.remove();
        },
        success: function(author) {

            // PREFERRED FORM (display name)
            if (author.display_name) {
                ra.data('preferedform', author.display_name);
                allReferences[ra_id].preferedform = author.display_name;
            }

            // ID
            ra.data('record_id', ra_id_raw);

            // BIOGRAPHICAL NOTES — institutions
            var bioNote = [];
            if (author.last_known_institutions && author.last_known_institutions.length > 0) {
                $.each(author.last_known_institutions, function(i, inst) {
                    if (inst.display_name) {
                        bioNote.push(inst.display_name);
                    }
                });
            }
            ra.data('bioNote', bioNote);

            // GENERAL NOTES — ORCID + publication stats
            var noteGen = [];
            if (author.orcid) {
                noteGen.push('ORCID : ' + author.orcid.replace('https://orcid.org/', ''));
            }
            if (author.works_count !== undefined) {
                var stats = author.works_count + ' publication(s)';
                if (author.cited_by_count !== undefined) {
                    stats += ' · ' + author.cited_by_count + ' citation(s)';
                }
                noteGen.push(stats);
            }
            ra.data('noteGen', noteGen);

            // No birth/death/gender in OpenAlex
            ra.data('birth', '');
            ra.data('death', '');
            ra.data('variantforms', []);
            ra.data('sources', []);
            ra.data('dateCreationNotice', '');

            // Display the appellation in the RA box
            ra_html_display_appellation(ra_id);

            ra.data('load', 'true');
            allReferences[ra_id].attributesLoad = true;
            allReferences[ra_id].features = ra.data();
        }
    });
};


// openalex_rc_get_linked() is called automatically by reference_classes_ra.js:show()
// for any RA whose db === 'openalex', no manual registration needed.
