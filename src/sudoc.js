// Dedicated config for Paprika
import CONFIG from './paprika.config.js';

//import {RC, RA } from './reference_classes.js';
import RA from './reference_classes_ra.js';
import RC from './reference_classes_rc.js';

"use strict";



// idref_ra_search* and get_idref_ra_attributes have been moved to idref.js


// search of non linked RCs
// main or background profile
// rc_profileSearchParam param to fix the search type (more or less strict, with or without firstname)
window.sudoc_rc_search_nonlinked = function(lastname, firstname, main_or_background, rc_profileSearchParam) {
    //console.log('FUNCTION sudoc_rc_search_nonlinked() avec rc_profileSearch : '+rc_profileSearchParam);

    const db = 'sudoc';
    const corpus = db;          // in sudoc db, only sudoc corpus

    let search_state = '' ;     // values : 'success' or blank

    // Adds the search to the list of running searches
    const search_id = 'rc_search_' + db + '_' + main_or_background;
    console.log('sudoc_rc_search_nonlinked() launched')
    rc_running_searches.push(search_id); // adds the search to the list of RC running searches
    console.log(rc_running_searches);

    // Other search profile param if no first name
    if (firstname == ''){
        //console.log('firstname  : ' + firstname)
        rc_profileSearchParam = rc_profileSearchParam.replace('rc', 'rc_noFirstName')
    }

    var data = 'firstName=' + firstname + '&lastName=' + lastname;
    if (rc_profileSearchParam != null){
        data = data + '&file=' + rc_profileSearchParam;
    }
    //
    $.ajax({
        type: 'GET',
        //url : 'https://qualinka-dev.idref.fr/data/find-nonlinked-rc-sudoc/api/v2/req', => pb cors
        //url : 'https://qualinka.idref.fr/find-nonlinked-rc-sudoc/api/v2/req', // => en attednant pb au-dessus résolu
        url : CONFIG.wsBaseUrl + '/data/find-nonlinked-rc-sudoc/api/v2/req',
        async: true,
        data: data,
        beforeSend: function (xhr) {
            partition_ajax_call = xhr; // sets xhr in global variable to be able to abort it if new search launched
        },
        error: function (xhr, textStatus, errorThrown) {
            // @todo quelles sont les différents types d'erreur du serveur Partition Initiale ? Notamment 502 statusCode
            //console.log('error_text : '+errorThrown);
            //
            if (errorThrown == 'abort'){
                errorThrown = "vous avez interrompu votre recherche."
                return;     // a new search has been launched
            }
            // Sudoc search unavailable : the search goes on without these RCs (else the page would wait forever)
            console.log(search_id + ' error : ' + textStatus);
            rc_running_searches = rc_running_searches.filter(item => item !== search_id);
            $.toast({
                text: 'La recherche dans le Sudoc ne répond pas : les points d\'accès sans lien ne sont pas affichés.',
                icon: 'warning',
                position: 'mid-center',
                allowToastClose: true,
                hideAfter: 5000,
                loader: false
            });
            search_display_according_results_count();
        },
        success: function (data) {
            //$.toast().reset('all');
            $('#veil').hide();

            search_state = 'success';   //

            console.log(search_id + ' success');
            rc_running_searches = rc_running_searches.filter(item => item !== search_id); // removes the search from the list of RC running searches
            console.log(rc_running_searches);

            let rcs_array = [];
            // LOOP ON RCS OF THE RESULT
            $.each(data.ids, function (i, rc_in_response) {
                rcs_array.push(rc_in_response);

            });
            rcs_array = [...new Set(rcs_array)];        // dedup rcs_array

            $.each(rcs_array, function (i, rc_in_response) {
                //console.log('-- RC : ' + rc_id);

                const rc_id = db + rc_in_response.ppn;

                // creates the RC in the global allReferences object
                //let newRC = new RC(db + rc_id, db);
                allReferences[rc_id] = new RC(rc_id, db);
                const rc = allReferences[rc_id];

                let firstName_in_response = '';         //pour régler le pb de sudoc136767680-1 (trop d'espaces dans Paul Eleuthère')
                if (rc_in_response.firstName != null){
                    firstName_in_response = rc_in_response.firstName.trim()
                }
                else {
                    firstName_in_response = ''
                }
                console.log(firstName_in_response)
                const lastName_in_response = rc_in_response.lastName;
                console.log(lastName_in_response)
                allReferences_add_appellations(rc_id, lastName_in_response, firstName_in_response);

                rc.searchType = 'main_search';
                rc.appellation_categorize();
                rc.referenceType = 'rc';
                rc.rcranow = 'orphanbox';
                rc.rcrainitial = 'orphanbox';
                rc.rcradatabase = 'orphanbox';

            });

            // calls background research
            // if it is the main search and it is successful, calls the background search
            // if it is the background search, and it is successful, launches the function that decides whether to display the references or the appellations selector
            if (main_or_background == 'main'){
                if (search_state == 'success') {
                    sudoc_rc_search_nonlinked(lastname, firstname, 'background', 'rc_full');
                }
            }
            else if (main_or_background == 'background') {
                if (search_state == 'success'){
                    search_display_according_results_count();
                }

            }
            //sudoc_rc_search_nonlinked_background(lastname, firstname, 'rc_full');
        }
    })

}


// Get and display the RCs linked to a RA
// if the RA has not already been displayed and then loaded, call the web service
// else get the list of linked RC from the object allReferences.
window.sudoc_rc_get_linked = function(ra_ppn, ra_db) {
    //console.log('FUNCTION sudoc_rc_get_linked() avec ra_id : ' + ra_ppn);
    ra_db = ra_db || default_ra_database;
    const ra_id = ra_id_build(ra_ppn, ra_db);
    const ra = allReferences[ra_id];

    const db = 'sudoc';
    const corpus = db;          // in sudoc db, only sudoc corpus

    if (allReferences[ra_id].linkedRCs_retrieved == false || allReferences[ra_id].linkedRCs_retrieved == "false") {
        // Skip if no Sudoc-linked-RC web service configured for this RA database
        // (e.g. orcid, orcidapi, openalex — they use their own SPARQL/API approach)
        if (!ra_databases_config[ra_db] || !ra_databases_config[ra_db].api_linked_rc_sudoc) {
            return;
        }
        $.ajax({
            type: 'GET',
            url: CONFIG.wsBaseUrl + ra_databases_config[ra_db].api_linked_rc_sudoc,
            //url : 'https://qualinka.idref.fr/linked-rc-idref-sudoc/api/v2/req',
            async: true,
            data: 'ra_id=' + ra_ppn,
            beforeSend: function (xhr) {
                //console.log('before : '+ppn)
                partition_ajax_call = xhr; // sets xhr in global variable to be able to abort it if new search launched
            },
            error: function (xhr, textStatus, errorThrown) {
                // @todo quelles sont les différents types d'erreur du serveur Partition Initiale ? Notamment 502 statusCode
                //console.log('error_text : '+errorThrown);
                //
                if (errorThrown == 'abort') {
                    errorThrown = "vous avez interrompu votre recherche."
                }
                // The web service Partition should send more precise error messages
                if (xhr.status == "500") {
                    if (xhr.responseText.includes('0 or more than 100')) {
                        errorThrown = "0 ou plus de 100 résultats"
                    }
                    ;
                }

            },
            success: function (data) {
                $.toast().reset('all');
                //console.log(data.count);
                $('#veil').hide();

                //
                allReferences[ra_id].linkedRCs_retrieved = true;

                let rcs_array = [];
                // LOOP ON RCS OF THE RESULT
                $.each(data.ids, function (i, rc_in_response) {
                    rcs_array.push(rc_in_response);

                });
                rcs_array = [...new Set(rcs_array)];        // dedup rcs_array

                // for each RC (if any)
                $.each(rcs_array.slice(0, 5000), function (i, rc_in_response) {
                    // Adds this rc_id to the list of already encountered rc_id
                    const rc_id = db + rc_in_response.id;
                    //console.log('-- RC rc_id : ' + rc_id);

                    allReferences[rc_id] = new RC(rc_id, db);
                    const rc = allReferences[rc_id];

                    rc.firstName = ra.firstName;
                    rc.lastName = ra.lastName;
                    rc.appellation = ra.appellation;
                    rc.appellation_raw = ra.appellation_raw;

                    rc.appellation_categorize();

                    rc.referenceType = 'rc';

                    rc.rcranow = ra_id;
                    rc.rcrainitial = ra_id;
                    rc.rcradatabase = ra_id;
                    //
                    rc.show(); // SHOW RC

                    // How many RC for the RA ? Displays it in span.count_rc
                    rc_count_set(ra_id);

                    // Changing the RA div size according to the number of its RC.
                    // At the partition loading, but also (cf further) after drag/drop of RC (cf sortable)
                    ra_resize(ra_id);

                });

            }

        })
    }
    else {
        //alert(ra_id)
        const allReferences_list = Object.values(allReferences);
        // initial RA is not "orphanbox"
        const linked_rcs_id = allReferences_list.filter(item => item.referenceType === "rc").filter(item => item.db === "sudoc").filter(item => item.rcranow === ra_id).map(item => item.id);
            //console.log(linked_rcs_id)
        linked_rcs_id.forEach((rc_id, index) => {
            //console.log(rc_id);
            allReferences[rc_id].show();
        })
        ra_resize(ra_id);
    }
}

window.sudoc_rc_search = function(lastname, firstname, rc_profileSearch) {
    //console.log('FUNCTION sudoc_rc_search');

    sudoc_rc_search_nonlinked(lastname, firstname, 'main', rc_profileSearch); //strict search as main search prefered by user


}

// get_idref_ra_attributes moved to src/idref.js

window.get_sudoc_rc_attributes = function(rc_id) {
    //console.log('FUNCTION get_rc_attributes()');
    //console.log('.. '+rc_id);
    const rc = $('#'+rc_id);
    const ppn = rc_id.replace('sudoc', '');
    //check_if_rcs_toload_at_zero();
    $.ajax({
        type: 'GET',
        //url: CONFIG.wsBaseUrl + '/ws/qualinca/attr?servicekey=qualinca_attr_rc&ppn='+ppn+'&format=text%2Fjson',
        url: CONFIG.wsBaseUrl + '/data/attrrc/api/v2/req?rc_id='+ppn,  // => pb CORS
        //url : 'https://qualinka.idref.fr/attrrc/api/v2/req?rc_id='+ppn ,
        async: true,
        beforeSend: function (xhr) {
            if (xhr && xhr.overrideMimeType) {
                xhr.overrideMimeType('application/json;charset=utf-8');
            }
        },
        error: function () {
            //console.log('* '+rc_id+' > failed attributes loading');
            // @todo si erreur, on supprime l'élément. Bonne idée ?
            // removes the rc
            rc.remove();
            //
            //console.log('(before update) at '+rc_id+' in error rcs_toload = '+window.rcs_toload)
            window.rcs_toload = window.rcs_toload - 1
            //console.log('(after update) at '+rc_id+' in error rcs_toload = '+window.rcs_toload)
            //  check if window.rcs_toload == 0;
            check_if_rcs_toload_at_zero();
        },
        success: function (rc_data) {

            if(IsValidJSONString(JSON.stringify(rc_data))==false){
                //console.log(rc_id+ ' valide ? : '+ IsValidJSONString(JSON.stringify(rc_data)));
            }

            // @todo remplacer tout ce qui suit par :
            allReferences[rc_id].features = rc_data;

            var docRoot = jQuery(rc_data.root);
            var rc_domains = [];
            var rc_domains_code = [];
            var rc_meshs = [];
            var rc_deweys = [];

            var rc_cocontribs = [];

            var rc_corporateBodies = [];


            // APPELLATION
            if (rc_data.appellation != undefined ){              // @todo prendre valeur ba
                rc.data( 'appellation', rc_data.appellation.find( item => item.script === 'ba').value );
            }
            else {
                rc.data( 'appellation', '');
            }
            // ID
            if (rc_data.id != undefined ){
                rc.data( 'id', rc_data.id);
            }
            else {
                rc.data( 'id', undefined); // @todo ou bien '' ?
            }
            if (rc_data.id != undefined ){
                const raw_rc_id = rc_data.id.substring(0, 9);
                rc.data( 'record_id', raw_rc_id);
                rc.data('record_url','http://www.sudoc.fr/'+raw_rc_id);
            }
            else {
                rc.data( 'record_id', '');
                rc.data('record_url', '');
            }
            // OTHER ID DOC
            if ( rc_data.otherIdDoc != undefined  ) {           //@todo loop sur array d'ids
                rc_data.otherIdDoc.forEach((id) => {
                    if (id.substring(0,4) == 'STAR'){
                        rc.data( 'record_id_star', id);
                    }
                    else {
                        rc.data( 'record_id_star', '');
                    }
                });
            }
            else {
                rc.data( 'record_id_star', '');
            }
            // DATE OF THE BIBLIOGRAPHIC RECORD
            if ( rc_data.dateCreationNotice != undefined ) {
                rc.data( 'dateCreationNotice', rc_data.dateCreationNotice);
            }
            else {
                rc.data( 'dateCreationNotice', '');
            }
            // CITATION
            let citation = '';      // to use as param in rc_html_display_appellation()
            if ( rc_data.citation != undefined ) {
                rc.data( 'citation', rc_data.citation);
                citation = rc_data.citation;
            }
            else {
                rc.data( 'citation', '');
                citation = "";
            }
            // TITLE
            if ( rc_data.title != undefined ) {
                let title2 = rc_data.title.find( item => item.script === 'ba').value    // latin title only
                //console.log('title : '+title.trim())
                title2 = title2.replace('', '').replace('', '');
                title2 = title2.trim();
                rc.data( 'title', title2);
            }
            else {
                rc.data( 'title', '');
            }
            // NOTE DE THESE
            if ( rc_data.thesisNote != undefined ) {
                rc.data('thesisNote', rc_data.thesisNote);
            }
            else {
                rc.data('thesisNote', '');
            }
            let location
            // Catalog item : true or false
            if ( rc_data.location != undefined ) {
                rc.data('location', rc_data.location);
                location = rc_data.location
            }
            /*
            else {
                rc.data('location', '');
            }
            */
            // PUBLICATION DATE
            if ( rc_data.publicationDate != undefined ) {
                rc.data( 'publicationDate', rc_data.publicationDate);
            }
            else {
                rc.data( 'publicationDate', '');
            }
            // ORIGINAL PUBLICATION DATE
            if ( rc_data.originalPublicationDate != undefined ) {
                rc.data( 'originalPublicationDate', rc_data.originalPublicationDate);
            }
            else {
                rc.data( 'originalPublicationDate', '');
            }
            // LANGUE
            if ( rc_data.docLang != undefined ) {
                rc.data( 'docLang', rc_data.docLang);
            }
            else {
                rc.data( 'docLang', []);
            }
            // ORIGINAL LANGUAGE
            if ( rc_data.originalDocLang != undefined ) {
                rc.data( 'originalDocLang', rc_data.originalDocLang);
            }
            else {
                rc.data( 'originalDocLang', []);
            }
            // PUBLISHER & PLACE
            var rc_publishers = [];
            if ( rc_data.publisher != undefined ) {
                rc_data.publisher.forEach((publisher) => {
                    if (publisher.toLowerCase().includes("inconnu") ) {            // publisher name does not contain 'inconnu'
                        //
                    }
                    else {
                        rc_publishers.push(publisher)
                    }
                });
                rc.data( 'publisher', rc_publishers);
            }
            else {
                rc.data( 'publisher', rc_publishers);
            }
            //
            if ( rc_data.publisherPlace != undefined ) {            // array
                rc.data( 'publisherPlace', rc_data.publisherPlace);
            }
            else {
                rc.data( 'publisherPlace', []);
            }
            // RAMEAU, KEYWORD
            // SUBJECTS = union of rameau and keyword
            var rc_subjects = [];
            var rc_rameaus = [];
            var rc_keywords = [];
            if ( rc_data.rameau != undefined ) {        // array
                rc_data.rameau.forEach((rameau) => {
                    rc_subjects.push(rameau);
                    rc_rameaus.push(rameau);
                });
            }
            if ( rc_data.keyword != undefined ) {
                rc_data.keyword.forEach((kw) => {
                    //console.log(kw);
                    if ( kw.includes('/') ) {
                        // Split if '/' in subject : https://www.sudoc.fr/041506677
                        kw.split('/').forEach((split_kw) => {
                            rc_subjects.push(split_kw);
                            rc_keywords.push(split_kw);
                        });
                    }
                    else {
                        rc_subjects.push(kw);
                        rc_keywords.push(kw);
                    }
                });
            }
            rc.data( 'subjects', rc_subjects)
            rc.data( 'rameaus', rc_rameaus);
            rc.data( 'keywords', rc_keywords);
            ;

            // ROLES
            // So role_fr populates both the specific 'roles_fr' attribute and the generic 'roles' attribute
            var rc_roles = [];
            var rc_roles_en = [];
            var rc_roles_fr = [];
            var rc_roles_code = [];
            if ( rc_data.role != undefined ) {
                rc_data.role.forEach((role) => {
                    rc_roles.push(role.fr);
                    rc_roles_fr.push(role.fr);
                    rc_roles_en.push(role.en.replace(/ /g, '_')); // replace blanks by "_"
                    rc_roles_code.push(role.code);
                });
            }
            rc.data( 'roles', rc_roles_fr);
            rc.data( 'roles_fr', rc_roles_fr);
            rc.data( 'roles_en', rc_roles_en);
            rc.data( 'roles_code', rc_roles_code);

            // DOMAINES "RAMEAU"
            var rc_domains = [];
            var rc_domains_code = [];
            if ( rc_data.domain != undefined ) {
                rc_data.domain.forEach((domain) => {
                    rc_domains.push(domain.lib);
                    rc_domains_code.push(domain.code);
                });
            }
            rc.data( 'domains', rc_domains);
            rc.data( 'domains_code', rc_domains_code);

            // DEWEY
            if ( rc_data.dewey != undefined ) {            // array
                rc.data( 'deweys', rc_data.dewey);
            }
            else {
                rc.data( 'deweys', []);
            }

            // MESH Subject
            // MeSH attributes not clean => cleaning in js
            // if the MeSH entry is complex (subdivisions), one takes only the main entry (without its ID)
            // else on takes the whole string
            var rc_meshs = [];
            if ( rc_data.mesh != undefined ) {
                rc_data.mesh.forEach((mesh) => {
                    if ( mesh.includes(', ') ) {
                        rc_meshs.push(mesh.split(', ')[1]);
                    }
                    else {
                        rc_meshs.push(mesh);
                    }
                });
            }
            rc.data( 'meshs', rc_meshs);


            // COCONTRIBUTOR
            if ( rc_data.cocontributor != undefined ) {            // array
                rc.data( 'cocontribs', rc_data.cocontributor);
            }
            else {
                rc.data( 'cocontribs', []);
            }

            // CORPORATE BODIES
            if ( rc_data.corporateBody != undefined ) {            // array
                rc.data( 'corporateBodies', rc_data.corporateBody);
            }
            else {
                rc.data( 'corporateBodies', []);
            }

            // corpus as a RC feature
            const corpus = "sudoc"
            allReferences[rc_id].features.corpus = corpus;

            // displays appellation in the rc html div
            rc_html_display_appellation(rc_id, citation, rc_roles_fr, 'sudoc', location, corpus);

            //console.log("rc_id : "+rc_id);
            allReferences[rc_id].attributesLoad = true;     // mettre allReferences[rc_id] en variable !
            allReferences[rc_id].features = rc.data();
            //console.log('******');
            // removes the id from the list rcs_toload
            window.rcs_toload = window.rcs_toload - 1;
            //console.log('rcs_toload in get_rc_attributes() : '+window.rcs_toload);
            //  check if window.rcs_toload == 0;
            check_if_rcs_toload_at_zero();

            // RC without appellation are deleted
            //var appellation = rc.data('appellation')
            const appellation = allReferences[rc_id].features.appellation
            if (  typeof appellation == 'undefined' || appellation == '' ){
                rc.remove();
                delete allReferences[rc_id]     // deletes from allReferences
                // updates the count of RC
                references_count_display();
            }

            //console.log (JSON.stringify(rc.data()));
        }
    });
}


