// Dedicated config for Paprika
import CONFIG from './paprika.config.js';

"use strict";

/* **************************************
 SUDOQUAL
 ****************************************/

window.sudoqual2_call = function() {
    console.log('FUNCTION sudoqual2_call()');

    $('.ui-tooltip').remove();

    // returns the current partition in JSON, built out of the ui
    var current_partition_json = sudoqual2_partition('sudoc-rc-ra');


    // if 200, result data json
    // if 202, loop fetch header.location (with delay) until 303 and 200
    // if 500, @todo message to process
    fetch(CONFIG.wsBaseUrl + '/predict/light',
        {
            mode: 'cors',
            method: 'POST',
            headers: {
                //'Accept': 'text/json',
                //'Content-Type': 'text/json',
                'Access-Control-Request-Headers': 'Location',
                //'Access-Control-Expose-Headers': 'Location'
                //'Access-Control-Allow-Methods': 'POST'
            },
            body: current_partition_json
        }
    )
        .then(function(response) {
            if ( response.status == '200' ) {
                //console.log('HTTP 200');
                response.json().then( function(data) {
                    //console.log('computed partition Sqal2 : ' + JSON.stringify(data, null, 1));
                    // convert from new json response to old one (provisional solution) @todo
                    var sudoqual1_data = sudoqual2_to_1_convert(data);
                    sudoqual_add_to_ui(sudoqual1_data);
                    colours_proportion();
                    sudoqual_done = 'true'; // global variable
                    // analyses the RC attributes coming from the sudoqual diagnostic and adds colors
                    $('.rc').each(function() {
                        //console.log('******');
                        var rc_id = $(this).attr('id');
                        initial_vs_computed(rc_id);
                    });
                    // make RA unresizable if it is a source or target of a sudoqual connector
                    $('.ra').each(function() {
                        var ra_id = $(this).attr('id');
                        resizable_check(ra_id);
                    });
                    //
                    rc_sort_bycolour();
                    //
                    $.toast().reset('all');
                    sudoqual2_button_activates();   // reactivates the button
                    //
                    // adds sudoqual_why to RC with computedLink
                    sudoqual_why(data);
                });
            }
            if ( response.status == '202' ) {
                console.log('HTTP 202');
                console.log(response.headers)
                window.jobid = response.headers.get('Location');
                console.log(window.jobid);
                jobid = jobid.replace('.', '');
                //$('#console').children('samp').text(CONFIG.wsBaseUrl + '/ws/qualinka' + location);
                sudoqual2_interval_id = setInterval(function() {
                    sudoqual2_call_job(jobid);
                }, 2000);
            }
            if ( response.status == '500' ) {
                //alert('HTTP 500');
                $.toast().reset('all');
                sudoqual2_button_activates();
            }
        }).catch(function(error) {
        //console.log('Request failed', error)
        //console.log(response.status);
        alert(error)
        $.toast().reset('all');
        sudoqual2_button_activates();
    });

    $.toast({
        text: 'Calcul du diagnostic Qualinka en cours... (<a id="stop_sudoqual2_call" href="#">STOP</a>)',
        icon: 'info',
        position: 'mid-center',
        allowToastClose: false,
        loader: false,
        hideAfter: false
    });
    $("#stop_sudoqual2_call").click(function () {
        window.clearInterval(sudoqual2_interval_id);
        // deletes the job
        if (jobid.includes('/jobs/')) {
            console.log('job');
            fetch(CONFIG.wsBaseUrl + '/predict' + jobid,
                {
                    mode: 'cors',
                    method: 'DELETE',
                    headers: {
                        //'Accept': 'text/json',
                        //'Content-Type': 'text/json',
                        'Access-Control-Request-Headers': '*',
                        'Access-Control-Allow-Methods': 'DELETE'
                    }
                }
            ).then(function(response) {
                console.log('XX')
                //console.log(response.status)
            }).catch(function(error) {
                //console.log('Request failed' + error);
                console.log(response.status);

            })
        }
        else {
            console.log('no_job')
        }
        // Adresse : http://<adresse_du_serveur>[/<chemin_racine_de_l_application>]/jobs/<jobId> @todo
        $.toast().reset('all');
        sudoqual2_button_activates();   // reactivates the button
    });

}

window.sudoqual2_call_job = function(jobid) {
    //console.log('FUNCTION sudoqual2_call_job()');
    fetch(CONFIG.wsBaseUrl + '/predict' + jobid,
        {
            mode: 'cors',
            method: 'GET',
            headers: {
                //'Accept': 'text/json',
                //'Content-Type': 'text/json',
                'Access-Control-Request-Headers': 'Location'
                //'Access-Control-Allow-Methods': 'POST'
            }
        }
    )
        .then(function(response) {
            //response.json().then( function(data) {
            //console.log(JSON.stringify(data));
            // si réponse = {"status":"IN_PROGRESS"} sudoqual2_call_job() encore !
            response.json().then( function(data) {
                //console.log('computed partition Sqal2 : ' + JSON.stringify(data, null, 1));
                if ( /*response.status != '200' || */ data.status != "IN_PROGRESS" ) {
                    //console.log('computed partition Sqal2 : ' + JSON.stringify(data, null, 1));
                    window.clearInterval(sudoqual2_interval_id);
                    //console.log('Interval cleared');
                    // convert from new json response to old one
                    var sudoqual1_data = sudoqual2_to_1_convert(data);
                    sudoqual_add_to_ui(sudoqual1_data);
                    colours_proportion();
                    sudoqual_done = 'true'; // global variable
                    // analyses the RC attributes coming from the sudoqual diagnostic and adds colors
                    $('.rc').each(function() {
                        //console.log('******');
                        var rc_id = $(this).attr('id');
                        initial_vs_computed(rc_id);
                    });
                    // make RA unresizable if it is a source or target of a sudoqual connector
                    $('.ra').each(function() {
                        var ra_id = $(this).attr('id');
                        resizable_check(ra_id);
                    });
                    //
                    rc_sort_bycolour();
                    //
                    $.toast().reset('all');
                    sudoqual2_button_activates();   // reactivates the button
                    // adds sudoqual_why to RC with computedLink
                    sudoqual_why(data);
                }
                if ( response.status == '500' ) {
                    //alert('HTTP 500');
                    $.toast().reset('all');
                    sudoqual2_button_activates();   // reactivates the button
                }
                else {
                    //console.log('Let\'s go on');
                }
            });

        })
        .catch(function(error) {
            //console.log('Request failed' + error);
            //console.log(response.status);
            // @todo
            $.toast().reset('all');
            sudoqual2_button_activates();   // reactivates the button
        })
    //});
};

window.sudoqual2_clusters_call_job = function(sudoqual2_job_location) {
    console.log('FUNCTION sudoqual2_clusters_call_job()');
    fetch(CONFIG.wsBaseUrl + '/predict' + sudoqual2_job_location,
        {
            mode: 'cors',
            method: 'GET',
            headers: {
                //'Accept': 'text/json',
                //'Content-Type': 'text/json',
                'Access-Control-Request-Headers': 'Location'
                //'Access-Control-Allow-Methods': 'POST'
            }
        }
    )
        .then(function(response) {
            //response.json().then( function(data) {
            //console.log(JSON.stringify(data));
            // si réponse = {"status":"IN_PROGRESS"} sudoqual2_call_job() encore !
            response.json().then( function(data) {
                console.log('computed partition Sqal2 : ' + JSON.stringify(data, null, 1));
                if ( /*response.status != '200' || */ data.status != "IN_PROGRESS" ) {
                    console.log('data.status : '+ data.status);
                    window.clearInterval(sudoqual2_interval_id);
                    //console.log('Interval cleared');
                    sudoqual2_clusters_add_to_ui(data);
                    //
                    $.toast().reset('all');
                    sudoqual2_clusters_button_activates();   // reactivates the button
                }
                else {
                    //console.log('Let\'s go on');
                    //
                    $.toast().reset('all');
                    sudoqual2_clusters_button_activates();   // reactivates the button
                }
            });

        })
        .catch(function(error) {
            //console.log('Request failed' + error);
            //console.log(response.status);
            //
            $.toast().reset('all');
            sudoqual2_clusters_button_activates();   // reactivates the button
        })
    //});
};

// takes sudoqual2 output and format it for sudoqual1
window.sudoqual2_to_1_convert = function(data) {

    var sqal2 = data;
    //console.log(JSON.stringify(data));
    //console.log('computed partition Sqal2 : ' + JSON.stringify(data, null, 1));
    /*$( sqal2.diagnostic ).each(function() {
        console.log('. '+ this.source + ' (' + this.status + ') :\n' + JSON.stringify(this, null, 1));
    });*/

    var sqal1 = {};
    sqal1.finalPartition = {};
    sqal1.finalPartition.authorityReference = [];
    sqal1.finalPartition.contextualReference = [];

    $( sqal2.diagnostic ).each(function() {
        var rc = {};
        rc.id = this.source.replace('sudoc:', 'http://www.sudoc.abes.fr/');
        if (rc.initialLink) {
            rc.initialLink = this.initialLink.replace('idref:', 'http://www.idref.fr/') + '/id';
        }
        // computed
        if (this.computedLink) {
            rc.computedLink = this.computedLink.target.replace('idref:', 'http://www.idref.fr/') + '/id'
        };
        // status and case
        rc.status = this.status;
        rc.case = this.case;
        // impossible
        var Sqal2_impossibles = this.impossibleLinks;
        var Sqal1_impossibles = [];
        if (Sqal2_impossibles){
            $(Sqal2_impossibles).each(function() {
                var impossible = {};
                impossible.id =  this.target.replace('idref:', 'http://www.idref.fr/') + '/id';
                Sqal1_impossibles.push(impossible);
            });
            rc.impossibleLinks = Sqal1_impossibles
        }
        // suggested
        // à tester car je n'avais pas d'exemples
        var Sqal2_suggesteds = this.suggestedLinks;
        var Sqal1_suggesteds = [];
        if (Sqal2_suggesteds){
            $(Sqal2_suggesteds).each(function() {
                var suggested = {};
                suggested.id = this.target.replace('idref:', 'http://www.idref.fr/') + '/id';
                Sqal1_suggesteds.push(suggested)
            });
            rc.suggestedLinks = Sqal1_suggesteds
        }
        sqal1.finalPartition.contextualReference.push(rc);
    });

    //console.log('computed partition Sqal2 converted to Sqal1 format : ' + JSON.stringify(sqal1, null, 1));

    return sqal1;

    /*
     {"finalPartition":{
     "authorityReference":[{"id":"http://www.idref.fr/191666866/id"},{"id":"http://www.idref.fr/090180739/id"}],
     "contextualReference":
     [
     {
     "id":"http://www.sudoc.abes.fr/090180712-1",
     "initialLink":"http://www.idref.fr/090180739/id",
     "computedLink":"http://www.idref.fr/090180739/id",
     "status":"validatedLink",
     "case":1
     },
     {"id":"http://www.sudoc.abes.fr/097741868-1","initialLink":"http://www.idref.fr/191666866/id","status":"doubtfulLink","case":7}
     ]
     }}
     */

    /*
     {
     "diagnostic": [
     {
     "computedLink": {
     "why": [
     "[ID31] sameAs(X0,X1,3) :- rc(X0),ra(X1),personNameCriterionCA(X0,X1,2),contenuDimension(X0,X1,2).",
     "[ContDim10] contenuDimension(X0,X1,3) :- titleCriterionCA(X0,X1,2).",
     "It confirms an existing link."
     ],
     "target": "http://www.idref.fr/129493112/id"
     },
     "source": "http://www.sudoc.abes.fr/011522968-1",
     "case": 9,
     "status": "missingLink"
     },
     */
    // pour chaque diagnostic...
    //  . on ajoute la RA à une liste de RA (to dedup)
    //  . on fait un object par source (rc) et.


};

window.sudoqual2_clusters_call = function() {
    //console.log('FUNCTION sudoqual2_clusters_call()');

    $('.ui-tooltip').remove();

    // returns the current partition in JSON, built out of the ui
    var current_partition_json = sudoqual2_partition('sudoc-rc-rc');

    // if 200, result data json
    // if 202, loop fetch header.location (with delay) until 303 and 200
    fetch(CONFIG.wsBaseUrl + '/predict/cluster',
        {
            mode: 'cors',
            method: 'POST',
            headers: {
                //'Accept': 'text/json',
                //'Content-Type': 'text/json',
                'Access-Control-Request-Headers': 'Location'
                //'Access-Control-Allow-Methods': 'POST'
            },
            body: current_partition_json
        }
    )
        .then(function(response) {
            if ( response.status == '200' ) {
                //console.log('HTTP 200');
                response.json().then( function(data) {
                    console.log('computed partition Sqal2 : ' + JSON.stringify(data, null, 1));
                    sudoqual2_clusters_add_to_ui(data);
                    //
                    $.toast().reset('all');
                    sudoqual2_clusters_button_activates();   // reactivates the button
                });
            }
            if ( response.status == '202' ) {
                //console.log('HTTP 202');
                var location = response.headers.get('Location');
                //console.log(location);
                location = location.replace('.', '');
                $('#console').children('samp').text(CONFIG.wsBaseUrl + '/predict' + location);
                sudoqual2_interval_id = setInterval(function() {
                    sudoqual2_clusters_call_job(location);
                }, 2000);
            }
        }).catch(function(error) {
        //console.log('Request failed', error)
        //console.log(response.status);
    });

    $.toast({
        text: 'Clustering Qualinka en cours... (<a id="stop_sudoqual2clustering_call" href="#">STOP</a>)',
        icon: 'info',
        position: 'mid-center',
        allowToastClose: false,
        loader: false,
        hideAfter: false
    });
    $("#stop_sudoqual2clustering_call").click(function () {
        window.clearInterval(sudoqual2_interval_id);
        $.toast().reset('all');
        sudoqual2_clusters_button_activates();   // reactivates the button
    });

}

window.sudoqual2_partition = function(scenario) {

    $('.ui-tooltip').remove();

    // generates the new partition
    var current_partition = {};
    current_partition.scenario = scenario;
    // neither supports nor initial links nor safe links info for SudoQual2 RC-RC clustering
    if (scenario == 'sudoc-rc-ra'){
        current_partition.supports = "sources";
        current_partition.initialLinks = [];
        current_partition.safeLinks = [];
    };
    current_partition.targets = [];
    current_partition.sources = [];
    //
    var features = {}
    current_partition.features = features;
    // no need of info about RA for SudoQual2 RC-RC clustering
    if (scenario == 'sudoc-rc-ra') {
        // each RA (except orphanbox, ans new RA)
        $('.ra:visible:not(#orphanbox):not(.new_ra)').each(function (i, item) {
            var ra_id = $(this).attr('id');
            //console.log(ra_id);
            //console.log('gruik'+ra_id);
            var ra_jq_object = $('#' + ra_id);
            const ra = allReferences[ra_id];

            // ignores this reference if attributes not yet retrieved and loaded in features
            if ('features' in ra) {

                current_partition.targets.push('idref:' + ra_id);
                //
                var key = 'idref:' + ra_id;
                var ra_feature = {}
                features[key] = ra_feature;
                // Person : preferedform, variantforms, id
                ra_feature.personName = [];
                var Person = {};
                var ra_appellation = ra.features.preferedform.split(' (')[0];
                var nom = ra_appellation.split(',')[0];
                var prenom = appellation_firstname_get(ra_appellation);
                Person.last_name = nom;
                Person.first_name = prenom;
                //Person.person = key;
                ra_feature.personName.push(Person);
                // variantforms => new object in personName
                var variantsforms = ra.features.variantforms;
                $(variantsforms).each(function (index, variantform) {
                    var Person_variantform = {};
                    var nom = variantform.split(',')[0];
                    var prenom = appellation_firstname_get(variantform);
                    Person_variantform.last_name = nom;
                    Person_variantform.first_name = prenom;
                    //Person_variantform.person = key;
                    ra_feature.personName.push(Person_variantform);
                });
                // birth & death
                var date_birth = ra.features.birth;
                if (typeof(date_birth) != 'undefined' && date_birth != null) {
                    var date_birth_raw = date_birth.match(/\d+/);   // "1990?" => ["1990"] => "1990"
                    if (date_birth_raw != '' & date_birth_raw != null) {
                        if (date_birth_raw.toString().length == 4) {        // if date = '15' or '15..', ignored
                            ra_feature.birth = date_birth_raw.toString();
                        }
                    }
                }
                var date_death = ra.features.death;
                if (typeof(date_death) != 'undefined' && date_death != null) {
                    var date_death_raw = date_death.match(/\d+/);   // "1990?" => ["1990"] => "1990"
                    if (date_death_raw != '' & date_death_raw != null) {
                        if (date_death_raw.toString().length == 4) {        // if date = '15' or '15..', ignored
                            ra_feature.death = date_death_raw.toString();
                        }
                    }
                }
                //
                ra_feature.gender = ra.features.gender;
                //
                ra_feature.dateCreationNotice = ra.features.dateCreationNotice;
                //ra_feature.bioNote = [];
                //ra_feature.bioNote.push(ra.data('bioNote'));
                // Repeatable attributes
                ra_feature.source = ra.features.sources;
            }

            //
        });
    }
    //each RC (except .rc in .new_ra and hidden RC)
    $('.ra:not(.new_ra) .rc:visible').each(function(i, item) {
        const rc_id = $(this).attr('id');
        const rc_jq_object = $('#'+rc_id);
        const rc = allReferences[rc_id];

        // ignores this reference if attributes not yet retrieved and loaded in features
        if ('features' in rc) {

            current_partition.sources.push('sudoc:' + rc_id);
            if (scenario == 'sudoc-rc-rc') {
                current_partition.targets.push('sudoc:' + rc_id);
            }
            //
            //var key = rc.data('db')+':'+rc_id;
            var key = 'sudoc:' + rc_id;
            var rc_feature = {}
            features[key] = rc_feature;
            // Non repeatable attributes
            // // Person
            rc_feature.personName = [];
            var Person = {};
            Person.appellation = rc.features.appellation.split(' (')[0];
            //Person.person = key;
            rc_feature.personName.push(Person);
            //
            rc_feature.title = [];
            rc_feature.title.push(rc.features.title);
            rc_feature.dateCreationNotice = rc.features.dateCreationNotice;
            // publication dates
            var dateOrigPubDate = rc.features.originalPublicationDate;
            var datePubDate = rc.features.publicationDate;
            if (typeof(dateOrigPubDate) != 'undefined' && dateOrigPubDate != null && dateOrigPubDate != '') {
                var date_raw = dateOrigPubDate.match(/\d+/);   // "DL 1990" => ["1990"] => "1990"
                if (date_raw != '' & date_raw != null) {   //ex : "n.d."
                    if (date_raw.toString().length == 4) {
                        rc_feature.pubDate = date_raw.toString();
                    }
                }
            }
            else if (typeof(datePubDate) != 'undefined' && datePubDate != null && datePubDate != '') {
                var date_raw = datePubDate.match(/\d+/);   // "DL 1990" => ["1990"] => "1990"
                if (date_raw != '' & date_raw != null) {   //ex : "n.d."
                    if (date_raw.toString().length == 4) {
                        rc_feature.pubDate = date_raw.toString();
                    }
                }
            }
            var expLanguage = rc.features.docLang;
            //rc_feature.expLanguage = [];
            if (typeof(expLanguage) != 'undefined' && expLanguage != null) {
                //rc_feature.expLanguage.push(rc.features.docLang);
                rc_feature.expLanguage = rc.features.docLang;
            }
            var firstExpLanguage = rc.features.originalDocLang;
            //rc_feature.firstExpLanguage = [];
            if (typeof(firstExpLanguage) != 'undefined' && firstExpLanguage != null) {
                rc_feature.firstExpLanguage = rc.features.originalDocLang;
            }
            rc_feature.publisher = rc.features.publisher;
            // Repeatable attributes
            // keyword.subject : only the first term (before comma, if comma exists
            // subjects = rameau + kw >> to split > 2 attributes
            var feature_rameau = [];
            $(rc.features.rameaus).each(function (i, rameau) {
                feature_rameau.push(rameau);
                // if comma in the kw (subject)
                /*
                 if (rameau.indexOf('--') != -1 ){
                 feature_rameau.push(rameau.split(' --')[0]);
                 }
                 else {
                 feature_rameau.push(rameau);
                 }
                 */

            });
            rc_feature.rameau = feature_rameau;
            // kw
            var feature_keyword = [];
            $(rc.features.keywords).each(function (i, keyword) {
                feature_keyword.push(keyword);
            });
            rc_feature.keyword = feature_keyword;
            // domain code, not domain label
            rc_feature.domain = Array.from(new Set(rc.features.domains_code));   // dedup (with array=>Set>array)
            //
            rc_feature.dewey = Array.from(new Set(rc.features.deweys));  // dedup (with array=>Set>array)
            //
            rc_feature.mesh = Array.from(new Set(rc.features.meshs));    // dedup (with array=>Set>array)
            rc_feature.corporateBody = Array.from(new Set(rc.features.corporateBodies)); // dedup (with array=>Set>array)
            // role : mapping between old roles and new ones
            var roles = rc.features.roles_en;
            var feature_roles = [];
            $(roles).each(function (i, role) {        // an RC may have two roles ( ex : 19791912X-2 (Leclerc-Olive, Michele) )
                var role_out = sudoqual_roles_mapping(role.toString());
                feature_roles.push(role_out);
            });
            rc_feature.role = feature_roles;

            // cocontributor
            var cocontribs = rc.features.cocontribs;
            var cocontributors_list = [];
            $(cocontribs).each(function (i, item) {
                var cocontrib_object = {};
                cocontrib_object.cocontributor = item;
                cocontrib_object.person = key;
                cocontrib_object.idcocontrib = 'XXX';       // this fake id has just to be different from the rc_id
                cocontributors_list.push(cocontrib_object);
            });
            rc_feature.cocontributor = cocontributors_list;

            // asserted link
            /*
             var rc_radatabase = rc.attr("data-rcradatabase");
             if ( rc_radatabase != 'orphanbox' ) {
             rc_feature.assertedLink = [];
             rc_feature.assertedLink.push('idref:'+rc_radatabase);
             };
             */

            // neither supports nor initial links nor safe links info for SudoQual2 RC-RC clustering
            if (scenario == 'sudoc-rc-ra') {
                // initial links
                var rc_radatabase = rc.rcradatabase;
                if (rc_radatabase != 'orphanbox') {
                    var initialLink = {}
                    initialLink.source = 'sudoc:' + rc_id;
                    initialLink.target = 'idref:' + rc_radatabase;
                    initialLink.type = 'sameAs';
                    current_partition.initialLinks.push(initialLink);
                }
                ;

                // Safe links
                var rc_ra_now = rc_jq_object.closest('.ra').attr("id");
                var safeLink = {};
                //alert(rc.validated)
                if (rc.validated == "ok") {
                    safeLink.type = "sameAs";
                    safeLink.source = 'sudoc:' + rc_id;
                    safeLink.target = "idref:" + rc_ra_now;
                    current_partition.safeLinks.push(safeLink);
                }
                if (rc.validated == "ko") {
                    safeLink.type = "diffFrom";
                    safeLink.source = 'sudoc:' + rc_id;
                    safeLink.target = "idref:" + rc_ra_now;
                    current_partition.safeLinks.push(safeLink);
                }
            }
        }
    });

    //console.log( 'current_partition Sqal2 : ' + JSON.stringify(current_partition, null, 1 ));

    return JSON.stringify(current_partition);

};

// This function maps old roles (sudoqual1) to new ones (sudoqual2).
// If the role is not in the Map, it is returned unchanged.
window.sudoqual_roles_mapping = function(role) {

    let userRoles = new Map([
        //author_of_afterword_postface_colophon_etc.	author_of_afterword,_colophon,_etc.
        ['thesis_associated_company', 'associate_company'],
        ['doctoral_school', 'associate_ecole_doctorale'],
        ['thesis_associated_foundation', 'associate_fondation'],
        ['thesis_associated_laboratory', 'associate_laboratory'],
        ['thesis_associated_research_team', 'associate_research_team'],
        ['author_in_quotations_or_text_abstract', 'author_in_quotations_or_text_extracts'],
        ['author_of_afterword,_colophon,_etc.', 'author_of_afterword_postface_colophon_etc.'],
        ['author_of_screenplay', 'author_of_dialogue'],
        ['author_of_introd', 'author_of_introduction_etc.'],
        ['bibl._antecedent', 'bibliographic_antecedent'],
        ['bkjacket_designer', 'bookjacket_designer'],
        ['bkplate_designer', 'bookplate_designer'],
        ['indeterminate_function', 'carried_out_by_role'],
        ['choreographer', 'choregrapher'],
        ['author_(continuator)', 'continuator'],
        ['curator', 'curator_of_an_exhibition'],
        ['degree-grantor', 'degree_grantor'],
        ['thesis_reporter', 'examiner'],
        ['graphic_technician', 'graphics_technician'],
        ['Issuing_body_', 'issuing_body'],
        ['commentator', 'lecturer'],
        ['monitor/contractor', 'monitor'],
        ['organizer_of_meeting', 'organiser_of_meeting'],
        ['degree_co-grantor', 'joint_supervision_organisation'],
        ['thesis_associated_third_party', 'other_associate_partner'],
        ['inventor', 'patent_inventor'],
        ['patent_holder', 'patentee'],
        ['onscreen_presenter', 'presenter'],
        ['Project_manager', 'project_manager'],
        ['proofreader', 'proof_reader'],
        ['publishing_director', 'publishing_editor'],
        ['recipient', 'recipient_of_letters'],
        ['praeses', 'thesis_committee_president'],
        ['dissertant', 'PhD_student'],
    ]);

    var keys_array = Array.from(userRoles.keys())

    if ( keys_array.includes(role)) {
        return userRoles.get(role);
    }
    else {
        return role;
    }
}

window.sudoqual2_clusters_add_to_ui = function(data) {
    console.log('FUNCTION sudoqual2_clusters_add_to_ui()');

    var clusters_array = data.clusters;

    // restructuring data : RC bgrouped by cluster
    const rc_grouped_by_cluster = {};
    for(const {target, source} of clusters_array) {
        if (!rc_grouped_by_cluster[target]) {
            rc_grouped_by_cluster[target] = [];
        }
        rc_grouped_by_cluster[target].push(source);
    }
    console.log(JSON.stringify(rc_grouped_by_cluster, null, 2))

    // for each cluster
    for (var key in rc_grouped_by_cluster){
        //console.log( ". cluster : " + key);
        var cluster_color = colorGen1();
        // for each RC of the cluster
        rc_grouped_by_cluster[key].forEach(function(rc_id) {
            var raw_rc_id = rc_id.substring(6,17);
            var rc_jq_object = $('#'+raw_rc_id);
            var rc_ra_now = rc_jq_object.closest('.ra').attr("id");
            //console.log( ".. rc : " + raw_rc_id);
            //console.log( "... ra : " + rc_ra_now);
            $('#'+rc_ra_now).children('.rcs').prepend(rc); // sorting
            rc_jq_object.css( "background-color", cluster_color );    // colour change
            rc_jq_object.css( "color", "#2e4053" );    // colour change
            rc_jq_object.css( "color", "#2e4053" );    // colour change
            rc_jq_object.find('.rc_title').hover(function() {
                $(this).css( "color", "#2e4053" );
            });
        });
    }

    $('#console').children('samp').text('> C\'est moche, mais c\'est beau (C. Sipieter, 23/07/2019)');

}

//
window.sudoqual_add_to_ui = function(data) {

    console.log('FUNCTION add_sudoqual_to_ui()');

    // displays RA checkboxes
    $('.ra_checkbox').css('display', 'inline');

    // For each RC
    $.each(data.finalPartition.contextualReference, function(i_rc, rc_json) {

        const rc_id = rc_json.id.substring(25);
        console.log('-- RC : ' + rc_id);

        const rc = allReferences[rc_id];
        var rc_htmlelement = $('#'+rc_id);

        //removes all sudoqual related attributes (if this is not the first call of sudoqual)
        /*rc_htmlelement.removeAttr('data-case');
        rc_htmlelement.removeAttr('data-rcracomputed');
        rc_htmlelement.removeAttr('data-suggestedLinks');
        rc_htmlelement.removeAttr('data-impossibleLinks');*/

        // adds sudoqual case as dat-* attribute
        if (rc_json.case) {
            var rc_case = rc_json.case.toString();
            rc_htmlelement.data("case", rc_case)
            rc.case= rc_case;
        }
        // adds computedLink as data-* attribute
        if (rc_json.computedLink) {
            var rc_computed_ppn = rc_json.computedLink.substring(20, 34);
            rc_htmlelement.data("rcracomputed", rc_computed_ppn);
            rc.rcracomputed = rc_computed_ppn;
        }
        // adds suggestedLinks as data-* attribute
        if (rc_json.suggestedLinks) {
            var suggestedLinks_list = [];
            $(rc_json.suggestedLinks).each(function (index, suggested_ra) {
                var suggested_ra_ppn = suggested_ra.id.substring(20, 34);
                suggestedLinks_list.push(suggested_ra_ppn);
            });
            //console.log('suggestedLinks : '+suggestedLinks_list);
            rc_htmlelement.data("suggestedLinks", suggestedLinks_list);
            rc.suggestedLinks = suggestedLinks_list
        }
        // adds impossibleLinks as data-* attribute
        if (rc_json.impossibleLinks) {
            var impossibleLinks_list = [];
            $(rc_json.impossibleLinks).each(function (index, impossible_ra) {
                var impossible_ra_ppn = impossible_ra.id.substring(20, 34);
                impossibleLinks_list.push(impossible_ra_ppn);
            });
            //console.log('impossibleLinks : '+impossibleLinks_list);
            rc_htmlelement.data("impossibleLinks", impossibleLinks_list);
            rc.impossibleLinks = impossibleLinks_list;
        }

        //if no @data-validated, removes all colours + marker
        //console.log(rc_id + ' userset : ' + rc_htmlelement.attr('data-userset'));
        //if ( rc_htmlelement.data('userset') == 'true' ) {
        if ( rc.userset === true ) {
            //console.log(rc_id+' userset : true');
        }
        else {
            //console.log(rc_id+' userset : false');
            rc_htmlelement.removeClass("red_core");
            rc_htmlelement.removeClass("black_core");
            rc_htmlelement.removeClass("blue_core");
            rc_htmlelement.removeClass("green_core");
            rc_htmlelement.removeClass("orange_core");
            //
            rc_htmlelement.removeClass("red_border");
            rc_htmlelement.removeClass("black_border");
            rc_htmlelement.removeClass("blue_border");
            rc_htmlelement.removeClass("green_border");
            rc_htmlelement.removeClass("orange_border");
            // removes validation marker
            $('#'+rc_id+'_rc_title').children('span.validation_marker').remove();
        }
        // shows RA button for attracting all proposed RC
        $('.all_rc_attract').show();

        //shows ra and rc checkbox
        $('.ra_checkbox').show();


        // Suggested and impossible links
        // The mouseenter on a RC with suggested links changes its background color
        // The mouseenter on a RC with impossible links makes it less visible (greater opacity)
        /*
        if (rc_htmlelement[0].hasAttribute('data-suggestedLinks')) {
            var rc_id = $(rc_htmlelement).attr('id');
            var suggestedLinks = $('#' + rc_id).attr('data-suggestedLinks').split(',');
            $('#' + rc_id).mouseenter(function () {
                $('.ra').filter(function (index, ra) {
                    return suggestedLinks.includes($(ra).attr('id'));
                }).each(function (index, ra) {
                    $('#' + $(ra).attr('id') + '_wrap').addClass('suggestedRA');
                    $('#' + $(ra).attr('id')).addClass('suggestedRA');
                    $('#' + $(ra).attr('id')).children('.header').addClass('suggestedRA');
                });
            });
            $('#' + rc_id).mouseleave(function () {
                    $('.ra').each(function (index, ra) {
                        $('#' + $(ra).attr('id') + '_wrap').removeClass('suggestedRA');
                        $('#' + $(ra).attr('id')).removeClass('suggestedRA');
                        $('#' + $(ra).attr('id')).children('.header').removeClass('suggestedRA');
                    });
                });
        }

        if (rc_htmlelement[0].hasAttribute('data-impossibleLinks')){
            var rc_id = $(rc_htmlelement).attr('id');
            var impossibleLinks = $('#' + rc_id).attr('data-impossibleLinks').split(',');
            $('#'+rc_id).mouseenter(function() {
                $('.ra').filter(function (index, ra) {
                    return impossibleLinks.includes($(ra).attr('id'));
                }).each(function (index, ra) {
                    $('#' + $(ra).attr('id')+'_wrap').css('opacity', 0.3);
                    $('#' + $(ra).attr('id')+'_wrap').addClass('impossibleRA');
                });
            });
            $('#'+rc_id).mouseleave(function() {
                $('.ra').each(function (index, ra) {
                    $('#' + $(ra).attr('id')+'_wrap').css('opacity', 1);
                    $('#' + $(ra).attr('id')+'_wrap').removeClass('impossibleRA');
                });
            });
        }
        */

});
}


//
window.sudoqual2_benchmark_generate = function(){
    console.log('FUNCTION sudoqual2_benchmark_generate()');

    var bench = {};

    // **************************
    // First part : the initial partition (without hidden RCs, RAs and their links)
    // **************************

    // global variable partition_before has been valuated just after the initial partition display, before any user action

    // gets the list of the RCs that have *not* been hidden via the appellation dialog box
    var visible_rcs = [];
    $('.rc:visible').each(function(i, rc_jq_object) {
        const rc_id = $(rc_jq_object).attr('id');
        const rc = allReferences[rc_id];
        //visible_rcs.push($(rc).data( 'db')+':'+rc_id);
        visible_rcs.push(rc.db+':'+rc_id);
    });

    // gets the list of the RAs that have *not* been hidden via the appellation dialog box
    var visible_ras = [];
    $('.ra:visible').each(function(i, ra) {
        var ra_id = $(ra).attr('id');
        visible_ras.push('idref:'+ra_id);
    });


    // filters out links with a hidden RC as source (= these links are removed from "initialLinks")
    var initialLinks_before = [];
    initialLinks_before = partition_before.initialLinks;
    var initialLinks_filtered = [];
    initialLinks_filtered = initialLinks_before.filter(function(elem){
        return visible_rcs.includes(elem.source)
    });
    delete partition_before.initialLinks;
    partition_before.initialLinks = initialLinks_filtered;

    // Filters out hidden RCs (ie removed from sources)
    var sources_before = partition_before.sources;
    var sources_filtered = [];
    sources_filtered = sources_before.filter(function(elem){
        return visible_rcs.includes(elem);
    });
    delete partition_before.sources;
    partition_before.sources = sources_filtered;

    // Filters out hidden RAs (ie removed from targets)
    var targets_before = partition_before.targets;
    var targets_filtered = [];
    targets_filtered = targets_before.filter(function(elem){
        return visible_ras.includes(elem);
    });
    delete partition_before.targets;
    partition_before.targets = targets_filtered;

    // keeps features only for visible RCs and RAs
    var features_before = partition_before.features;
    var features_filtered = {};
    $(Object.keys(features_before)).each(function(i, k) {
        //console.log('key : '+ k);
        if ( visible_rcs.includes(k) || visible_ras.includes(k) ) {
            var v = features_before[k];
            features_filtered[k] = v;
        }
    });
    delete partition_before.features;
    partition_before.features = features_filtered;

    bench.input = partition_before;
    //console.log(bench)

    // **************************
    // Second part : the current partition, deemed to be the good one, the ground truth for evaluation
    // **************************

    var expectedLinks = [];

    /* For each RC :
     . sameAs its current RA (unless this RA is #orphanbox or a '.new_ra')
     . diffFrom all other RA (but #orphanbox or or a '.new_ra')
     */
    $('.ra .rc:visible').each(function(i, rc_jq_object) {
        const rc_id = $(this).attr('id');
        const rc = allReferences[rc_id];
        const rc_ra_now = $(this).closest('.ra').attr("id");      // current RA in interface
        // sameAs current RA
        if ( rc_ra_now != 'orphanbox' && !$('#'+rc_ra_now).hasClass("new_ra") ) {
            var expectedLink_Same = {};
            expectedLink_Same.source = rc.db+':'+rc_id;
            expectedLink_Same.type = "sameAs";
            expectedLink_Same.target = 'idref:' + rc_ra_now;
            expectedLinks.push(expectedLink_Same);
        };
        // diffFrom other RA
        $('.ra:visible:not(#orphanbox):not(.new_ra)').each(function(i, item) {
            var ra_id = $(this).attr('id');
            if ( ra_id != rc_ra_now ) {
                var expectedLink_Different = {};
                expectedLink_Different.source = rc.db+':'+rc_id;
                expectedLink_Different.type = "diffFrom";
                expectedLink_Different.target = 'idref:' + ra_id;
                expectedLinks.push(expectedLink_Different);
            };
        });
        //
    });

    bench.expectedLinks = expectedLinks;

    console.log(JSON.stringify(bench));
}

// adds sudoqual_why attribute to RC with computedLink
window.sudoqual_why = function(data) {

    $( data.diagnostic ).each(function() {
        const rc_id = this.source;
        const rc_id_noprefix = rc_id.split(":")[1];
        const rc = allReferences[rc_id_noprefix];
        const why_legit_attributes_target = ['birth', 'death', 'birthUncertain', 'deathUncertain', 'source'];     // to keep only theses RA attributes
        if ("computedLink" in this) {
            if ("sameAsClue" in this.computedLink.why) {
                let why_attributes_source = this.computedLink.why.sameAsClue.features.source;
                let why_attributes_target = this.computedLink.why.sameAsClue.features.target
                why_attributes_target = why_attributes_target.filter(item => why_legit_attributes_target.includes(item));
                const why_attributes_before_dedup = why_attributes_source.concat(why_attributes_target) // concat
                const why_attributes_after_dedup = [...new Set(why_attributes_before_dedup)];
                rc.why_attributes = why_attributes_after_dedup.map(sudoqual_why_attributes_mapping);
            }
            else if ("diffFromClue" in this.computedLink.why){
                let why_attributes_source = this.computedLink.why.diffFromClue.features.source;
                let why_attributes_target = this.computedLink.why.diffFromClue.features.target
                why_attributes_target = why_attributes_target.filter(item => why_legit_attributes_target.includes(item));
                const why_attributes_before_dedup = why_attributes_source.concat(why_attributes_target) // concat
                const why_attributes_after_dedup = [...new Set(why_attributes_before_dedup)];
                rc.why_attributes = why_attributes_after_dedup.map(sudoqual_why_attributes_mapping);
            }
        }
        else
            if ("impossibleLinks" in this) {
            let why_attributes = []
            $(this.impossibleLinks).each(function(i, imposs) {
                let why_attributes_source = imposs.why.diffFromClue.features.source;
                let why_attributes_target = imposs.why.diffFromClue.features.target
                why_attributes_target = why_attributes_target.filter(item => why_legit_attributes_target.includes(item));
                const why_attributes_sourceTarget = why_attributes_source.concat(why_attributes_target);
                why_attributes = why_attributes.concat(why_attributes_sourceTarget);
            });
            why_attributes = [...new Set(why_attributes)];  // dedup
            why_attributes = why_attributes.map(sudoqual_why_attributes_mapping);
            rc.why_attributes = why_attributes;
        }
    })

}

// Labels of the attributes mentioned in the Why
window.sudoqual_why_attributes_mapping = function(why_attribute) {

    var why_attributes_map = {
        initialLinks: 'Lien initial',
        dateCreationNotice: 'Date de création de la notice',
        personName: 'Nom de la personne',
        title: 'Titre',
        pubDate: 'Date de publication',
        publisher: 'Editeur',
        corporateBody: 'Collectivité',
        roleGroup: 'Groupe de rôles',
        filteredRole: 'Rôle pertinent',
        dewey: 'Indice Dewey',
        rameau: 'Terme RAMEAU',
        domain: 'Code de regroupement RAMEAU',
        keyword: 'Mot-clé libre',
        cocontributor: 'Co-contributeur',
        birth: 'Date de naissance',
        death : 'Date de décès',
        birthUncertain: 'Date de naissance incertaine',
        deathUncertain: 'Date de décès incertaine',
        expLanguage: 'Langue d\'expression',
        firstExpLanguage: 'Langue d\'expression originale',
        source: 'source de l\'autorité'

    };

    if ( Object.keys(why_attributes_map).includes(why_attribute) ) {
        return why_attributes_map[why_attribute];
    }
    else {
        return why_attribute;
    }


}