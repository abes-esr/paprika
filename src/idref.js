// RA functions for the IdRef authority referential.
// Extracted from sudoc.js to separate RC (sudoc) and RA (idref) concerns.

import CONFIG from './paprika.config.js';
import RA from './reference_classes_ra.js';

"use strict";

// Tracks (lastName|firstName) pairs already searched as variants, to avoid duplicate API calls.
// Reset at each new search (see partition_clean in utilities.js).
window.variant_searches_done = new Set();



window.idref_ra_search = function(lastname, firstname, ra_profileSearchParam) {
    idref_ra_search_main(lastname, firstname, ra_profileSearchParam);
}

window.idref_ra_search_main = function(lastname, firstname, ra_profileSearchParam) {

    const search_id = 'ra_search_idref_main';
    console.log(search_id + ' launched');
    ra_running_searches.push(search_id);
    console.log(ra_running_searches);


    if (partition_ajax_call_main_search != '') {
        partition_ajax_call_main_search.abort();
    }

    if (firstname == ''){
        ra_profileSearchParam = ra_profileSearchParam.replace('ra', 'ra_noFirstName')
    }

    var data = 'firstName=' + firstname + '&lastName=' + lastname;
    if (ra_profileSearchParam != null){
        data = data + '&file=' + ra_profileSearchParam;
    }

    $.ajax({
        type: 'GET',
        url: CONFIG.wsBaseUrl + ra_databases_config['idref'].api_ra_search,
        async: true,
        data: data,
        dataType: 'json',
        beforeSend: function (xhr) {
            if (xhr && xhr.overrideMimeType) {
                xhr.overrideMimeType('application/json;charset=utf-8');
            }
            partition_ajax_call_main_search = xhr;
        },
        error: function (xhr, textStatus, errorThrown) {
            if (errorThrown == 'abort'){
                errorThrown = "vous avez interrompu votre recherche."
                return;     // a new search has been launched
            }
            if (xhr.status == "500") {
                if (xhr.responseText.includes('0 or more than 100')) {
                    errorThrown = "0 ou plus de 100 résultats"
                };
            }
            // IdRef search unavailable : the search goes on without these RAs (else the page would wait forever)
            console.log(search_id + ' error : ' + textStatus);
            ra_running_searches = ra_running_searches.filter(item => item !== search_id);
            $.toast({
                text: 'La recherche dans IdRef n\'a pas abouti (' + escape_html(errorThrown || textStatus) + ') : des autorités peuvent manquer.',
                icon: 'warning',
                position: 'mid-center',
                allowToastClose: true,
                hideAfter: 5000,
                loader: false
            });
            search_display_according_results_count();
        },
        success: function (data) {
            $('#veil').hide();

            console.log(search_id + ' success');
            ra_running_searches = ra_running_searches.filter(item => item !== search_id);
            console.log(ra_running_searches);

            var orphanbox = $('#orphanbox');
            orphanbox.show();
            orphanbox.css('opacity', '1');

            $.each(data.ids, function(i, ra) {
                const ra_id = ra.ppn;
                let firstName = (ra.firstName === null) ? '' : ra.firstName;

                const full_ra_id = ra_id_build(ra_id, 'idref');
                const newRA = new RA(full_ra_id, 'idref');
                allReferences[full_ra_id] = newRA;
                allReferences[full_ra_id].searchType = 'main_search';
                allReferences_add_appellations(full_ra_id, ra.lastName, firstName);
                allReferences[full_ra_id].appellation_categorize();
                allReferences[full_ra_id].referenceType = 'ra';
            });

            idref_ra_search_background(lastname, firstname, 'ra_full');
        }
    });
};

window.idref_ra_search_background = function(lastname, firstname, ra_profileSearchParam) {

    const search_id = 'ra_search_idref_background';
    console.log(search_id + ' launched');
    ra_running_searches.push(search_id);
    console.log(ra_running_searches);

    if (firstname == ''){
        ra_profileSearchParam = ra_profileSearchParam.replace('ra', 'ra_noFirstName')
    }

    var data = 'firstName=' + firstname + '&lastName=' + lastname;
    if (ra_profileSearchParam != null){
        data = data + '&file=' + ra_profileSearchParam;
    }

    $.ajax({
        type: 'GET',
        url: CONFIG.wsBaseUrl + ra_databases_config['idref'].api_ra_search,
        async: true,
        data: data,
        dataType: 'json',
        beforeSend: function (xhr) {
            if (xhr && xhr.overrideMimeType) {
                xhr.overrideMimeType('application/json;charset=utf-8');
            }
        },
        error: function (xhr, textStatus, errorThrown) {
            if (errorThrown == 'abort'){
                errorThrown = "vous avez interrompu votre recherche."
                return;     // a new search has been launched
            }
            if (xhr.status == "500") {
                if (xhr.responseText.includes('0 or more than 100')) {
                    errorThrown = "0 ou plus de 100 résultats"
                };
            }
            // IdRef search unavailable : the search goes on without these RAs (else the page would wait forever)
            console.log(search_id + ' error : ' + textStatus);
            ra_running_searches = ra_running_searches.filter(item => item !== search_id);
            $.toast({
                text: 'La recherche dans IdRef n\'a pas abouti (' + escape_html(errorThrown || textStatus) + ') : des autorités peuvent manquer.',
                icon: 'warning',
                position: 'mid-center',
                allowToastClose: true,
                hideAfter: 5000,
                loader: false
            });
            search_display_according_results_count();
        },
        success: function (data) {
            $('#veil').hide();

            console.log(search_id + ' success');
            ra_running_searches = ra_running_searches.filter(item => item !== search_id);
            console.log(ra_running_searches);

            $.each(data.ids, function(i, ra) {
                const ra_id = ra.ppn;
                const full_ra_id = ra_id_build(ra_id, 'idref');
                if (allReferences[full_ra_id] == undefined) {
                    const newRA = new RA(full_ra_id, 'idref');
                    allReferences[full_ra_id] = newRA;
                    allReferences[full_ra_id].searchType = 'background_search';
                    allReferences_add_appellations(full_ra_id, ra.lastName, ra.firstName);
                    allReferences[full_ra_id].appellation_categorize();
                    allReferences[full_ra_id].referenceType = 'ra';
                }
            });

            search_display_according_results_count();
        }
    });
};

// Like idref_ra_search_background but silent: adds RAs to allReferences without
// triggering the display logic. Used when variant forms (400 fields) of a displayed RA
// suggest additional first-name spellings worth fetching for the appellations selector.
window.idref_ra_search_background_variant = function(lastname, firstname) {
    var data = 'firstName=' + firstname + '&lastName=' + lastname + '&file=ra_full';
    $.ajax({
        type: 'GET',
        url: CONFIG.wsBaseUrl + ra_databases_config['idref'].api_ra_search,
        async: true,
        data: data,
        dataType: 'json',
        beforeSend: function (xhr) {
            if (xhr && xhr.overrideMimeType) {
                xhr.overrideMimeType('application/json;charset=utf-8');
            }
        },
        success: function (data) {
            $.each(data.ids, function(i, ra) {
                const ra_id = ra.ppn;
                const full_ra_id = ra_id_build(ra_id, 'idref');
                if (allReferences[full_ra_id] == undefined) {
                    const newRA = new RA(full_ra_id, 'idref');
                    allReferences[full_ra_id] = newRA;
                    allReferences[full_ra_id].searchType = 'background_search';
                    allReferences_add_appellations(full_ra_id, ra.lastName, ra.firstName);
                    allReferences[full_ra_id].appellation_categorize();
                    allReferences[full_ra_id].referenceType = 'ra';
                }
            });
            // No call to search_display_according_results_count: these are supplementary
            // results that will appear the next time the user opens the appellations selector.
        }
    });
};

window.get_idref_ra_attributes = function(ra_id_raw) {
    const ra_id = ra_id_build(ra_id_raw, 'idref');
    var ra = $('#'+ra_id);
    $.ajax({
        type: 'GET',
        url: CONFIG.wsBaseUrl + ra_databases_config['idref'].api_ra_attributes + '?ra_id=' + ra_id_raw,
        async: true,
        beforeSend: function (xhr) {
            if (xhr && xhr.overrideMimeType) {
                xhr.overrideMimeType('application/json;charset=utf-8');
            }
        },
        dataType: 'json',
        error: function () {
            ra.remove();
        },
        success: function (ra_data) {

            // APPELLATION
            if (ra_data.preferedform != undefined ){
                const preferedform = ra_data.preferedform.find( item => item.script === 'ba').value;
                ra.data( 'preferedform', preferedform );
                allReferences[ra_id].preferedform = preferedform;
            }
            else {
                ra.data( 'preferedform', '');
            }

            // ID
            if (ra_data.id != undefined ){
                ra.data( 'record_id', ra_data.id);
            }
            else {
                ra.data( 'record_id', '');
                ra.data('record_url', '');
            }

            // Biographical Notes
            if ( ra_data.bioNote != undefined ) {
                ra.data( 'bioNote', ra_data.bioNote);
            }
            else {
                ra.data( 'bioNote', []);
            }
            // General Notes
            if ( ra_data.noteGen != undefined ) {
                ra.data( 'noteGen', ra_data.noteGen);
            }
            else {
                ra.data( 'noteGen', []);
            }

            // Sources
            if ( ra_data.source != undefined ) {
                ra.data( 'sources', ra_data.source);
            }
            else {
                ra.data( 'sources', []);
            }
            var ra_sources = ra.data('sources');
            var ra_sources_string = '';
            $(ra_sources).each(function(index, source) {
                ra_sources_string = ra_sources_string + '\n . ' + source;
            });
            $('#'+ra_id+'_ra_name').children('a').attr('title', 'Source(s) : '+ra_sources_string);

            // DATE OF THE BIBLIOGRAPHIC RECORD
            if ( allReferences[ra_id].features != undefined ) {
                ra.data( 'dateCreationNotice', allReferences[ra_id].features.dateCreationNotice);
            }
            else if ( ra_data.dateCreationNotice != undefined ) {
                ra.data( 'dateCreationNotice', ra_data.dateCreationNotice);
            }
            else {
                ra.data( 'dateCreationNotice', '');
            }

            // BIRTH
            if ( ra_data.birth != undefined ) {
                ra.data( 'birth', ra_data.birth);
            }
            else {
                ra.data( 'birth', '');
            }
            // DEATH
            if ( ra_data.death != undefined ) {
                ra.data( 'death', ra_data.death);
            }
            else {
                ra.data( 'death', '');
            }

            // GENDER
            if ( ra_data.gender != undefined ) {
                ra.data( 'gender', ra_data.gender);
            }
            else {
                ra.data( 'gender', '');
            }

            // FORMES REJETEES
            if ( ra_data.variantform != undefined ) {
                ra.data( 'variantforms', ra_data.variantform);

                // For each variant form with the same last name but a different first name,
                // trigger a silent background search so the appellations selector can offer
                // those alternative spellings (e.g. "Josef" when searching "Joseph", or vice versa).
                const raLastNameRaw = removeDiacritics(allReferences[ra_id].lastName.toLowerCase().trim());
                ra_data.variantform.forEach(function(variantform) {
                    const variantLastName = variantform.split(',')[0].trim();
                    const variantFirstName = appellation_firstname_get(variantform);
                    const variantLastNameRaw = removeDiacritics(variantLastName.toLowerCase().trim());
                    if (variantLastNameRaw === raLastNameRaw && variantFirstName !== '') {
                        const searchKey = (variantLastName + '|' + variantFirstName).toLowerCase();
                        if (!variant_searches_done.has(searchKey)) {
                            variant_searches_done.add(searchKey);
                            idref_ra_search_background_variant(variantLastName, variantFirstName);
                        }
                    }
                });
            }
            else {
                ra.data( 'variantforms', []);
            }

            ra_html_display_appellation(ra_id);

            ra.data("load", "true");
            allReferences[ra_id].attributesLoad = true;

            allReferences[ra_id].features = ra.data();
        }
    });
}
