// Dedicated config for Paprika
import CONFIG from './paprika.config.js';

import RA from './reference_classes_ra.js';
import RC from './reference_classes_rc.js';

"use strict";



window.hal_rc_search = function(lastname, firstname, rc_profileSearch) {
    hal_rc_search_nonlinked(lastname, firstname); //strict search as main search prefered by user
}

// Search for Hal RC (linked to idref or not ? we don't know yet. data.idref. will tell it.
// Until established as linked or not by data.idref.fr, these Hal RC are considered as non linked RC (then put in #orphanbox)
// If identified as linked RC, an RC will be deleted from #orphanbox)
window.hal_rc_search_nonlinked = function(lastname, firstname) {
    console.log('FUNCTION hal_rc_search_nonlinked()');

    const db = 'hal';

    const search_id = 'rc_search_' + db;
    console.log(search_id + ' launched');
    // Adds the search to the list of running searches
    rc_running_searches.push(search_id); // adds the search to the list of RC running searches
    console.log(rc_running_searches);


    $.ajax({
        type: 'GET',
        url: hal_api_url + '?q=authFullName_t:"'+firstname+'+'+lastname+'"&wt=json&fl=label_s,halId_s',
        async: true,
        beforeSend: function (xhr) {
            if (xhr && xhr.overrideMimeType) {
                xhr.overrideMimeType('application/json;charset=utf-8');
            }
        },
        dataType: 'json',
        error: function (xhr, textStatus, errorThrown) {
            // HAL unavailable : the search goes on without the HAL RCs (else the page would wait forever)
            console.log(search_id + ' error : ' + textStatus);
            rc_running_searches = rc_running_searches.filter(item => item !== search_id);
            $.toast({
                text: 'HAL ne répond pas : ses points d\'accès ne sont pas affichés.',
                icon: 'warning',
                position: 'mid-center',
                allowToastClose: true,
                hideAfter: 5000,
                loader: false
            });
            search_display_according_results_count();
        },
        success: function (data) {
            // console html
            $('#console').children('samp').text('> Affichage des points d\'accès HAL');

            console.log(search_id + ' success');
            // Removes the search from the list of running searches 
            rc_running_searches = rc_running_searches.filter(item => item !== search_id);
            console.log(rc_running_searches);

            var rcs_array = data.response.docs;
            //console.log(rcs_array.length)

            // New RC to load
            //rcs_toload = rcs_toload + rcs_array.length;

            // For each result, a new RC Object
            $.each(rcs_array, function (i, rc) {
                //console.log(rc)
                const rc_id = rc.halId_s;
                //console.log('-- RC : ' + rc_id);
                var newRC = new RC(db + rc_id, db);
                allReferences[db + rc_id] = newRC;

                allReferences[db + rc_id].searchType = 'main_search';

                allReferences_add_appellations(db + rc_id, lastname, firstname); // TODO on met le nom et prénom de la recherche, pas du résu !! Pb ?
                //
                allReferences[db + rc_id].appellation_categorize();

                allReferences[db + rc_id].referenceType = 'rc';

                allReferences[db + rc_id].rcranow = 'orphanbox';
                allReferences[db + rc_id].rcrainitial = 'orphanbox';
                allReferences[db + rc_id].rcradatabase = 'orphanbox';

            });

            // display of Rcs
            search_display_according_results_count();

        },
    });
}


window.hal_rc_get_linked = function(ppn, ra_db) {
    //console.log('FUNCTION hal_rc_search_linked() avec ra_id : '+ppn);
    ra_db = ra_db || default_ra_database;
    const cfg = ra_databases_config[ra_db];
    if (!(cfg && cfg.sparql_endpoint)) return; // RA database not supported via SPARQL
    const ra_id = ra_id_build(ppn, ra_db);
    const ra_uri = cfg.uri_pattern.replace('{raw_id}', ppn);

    const db = 'hal';

    //let query = encodeURIComponent('PREFIX foaf: <http://xmlns.com/foaf/0.1/>')
    let query = ' SELECT * WHERE { ?uri ?relator <'+ra_uri+'>.'
    query += ' FILTER (strstarts(str(?uri), "https://hal.archives-ouvertes.fr"))  } limit 30'
    const query_url = cfg.sparql_endpoint + '?default-graph-uri=&query='+ encodeURIComponent(query)
    //console.log(query_url)

    // calls data.idref.fr/sparql for each RA, to get linked HAL RC
    $.ajax({
        type: 'GET',
        url: query_url ,
        async: true,
        beforeSend: function (xhr) {
            if (xhr && xhr.overrideMimeType) {
                xhr.overrideMimeType('application/json;charset=utf-8');
            }
        },
        dataType: 'json',
        error: function (xhr, textStatus) {
            // the RA is shown without its linked HAL RCs
            console.log('hal_rc_get_linked ' + ra_id + ' error : ' + textStatus);
        },
        success: function (data) {
            //console.log(data);

            const linked_rcObjects_array = data.results.bindings;

            // For each result, a new RC Object (if this RC does not exist)
            $.each(linked_rcObjects_array, function (i, linked_rcObject) {
                const linked_rcObject_uri = linked_rcObject.uri.value;
                const rc_id = db + linked_rcObject_uri.substring(33).replace('#id','');
                //console.log('-- linked RC : ' + rc_id);

                if (allReferences[rc_id] == undefined){
                    console.log('--- NEW linked RC : ' + rc_id);}
                else {                                                          // if RC already in #orphanbox
                    //console.log('-- linked RC already displayed : ' + rc_id);
                    $("#"+rc_id).remove();          // delete from interface
                    references_count_display();
                }
                var newRC = new RC(rc_id, db);
                allReferences[rc_id] = newRC;

                allReferences[rc_id].searchType = 'main_search';

                allReferences_add_appellations(rc_id, lastname, firstname);
                //
                allReferences[rc_id].appellation_categorize();

                allReferences[rc_id].referenceType = 'rc';

                allReferences[rc_id].rcranow = ra_id;
                allReferences[rc_id].rcrainitial = ra_id;
                allReferences[rc_id].rcradatabase = ra_id;

                // Displays the linked RC
                allReferences[rc_id].show();

            });

        }
    });

}

window.comparerNomsPrenoms = function(nom1, prenom1, nom2, prenom2, prénomSimilitudeSeuil = 0.8) {
  nom1 = nom1.toLowerCase();
  prenom1 = prenom1.toLowerCase();
  nom2 = nom2.toLowerCase();
  prenom2 = prenom2.toLowerCase();

  // 1. Égalité stricte.
  if (nom1 === nom2 && prenom1 === prenom2) {
    return true;
  }

  // 2. Même nom, prénoms similaires (Levenshtein).
  if (nom1 === nom2) {
    const similitude = calculerSimilitudeStrings(prenom1, prenom2);
    if (similitude >= prénomSimilitudeSeuil) {
      return true;
    }
  }

  // 3. Prénom de l'un correspond aux initiales de l'autre.
  if (correspondAuxInitiales(prenom1, prenom2) || correspondAuxInitiales(prenom2, prenom1)) {
    return true;
  }

  // 4. Un nom de famille est contenu dans l'autre.
  if (nom1.includes(nom2) || nom2.includes(nom1)) {
    return true;
  }

  // 5. Aucune correspondance trouvée.
  return false;
};

window.correspondAuxInitiales = function(prenom1, prenom2) {
  const initialesAttendues = prenom1
    .split(' ')
    .map(mot => mot.charAt(0))
    .join('')
    .toLowerCase();

  return initialesAttendues === prenom2.toLowerCase();
};

window.calculerSimilitudeStrings = function(str1, str2) {
  const distance = levenshteinDistance(str1, str2);
  const maxLength = Math.max(str1.length, str2.length);
  return 1 - (distance / maxLength);
};

window.levenshteinDistance = function(str1, str2) {
  const m = str1.length;
  const n = str2.length;
  const matrix = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) {
    matrix[i][0] = i;
  }
  for (let j = 0; j <= n; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // Substitution
          matrix[i][j - 1] + 1,     // Insertion
          matrix[i - 1][j] + 1      // Suppression
        );
      }
    }
  }

  return matrix[m][n];
};

//
window.get_hal_rc_attributes = function(rc_id) {

    //console.log('FUNCTION get_hal_rc_attributes()');
    //console.log('.. '+rc_id);

    const db = 'hal';

    const rc_id_raw = rc_id.replace(db, '');

    var rc = $('#'+rc_id);
    $.ajax({
        type: 'GET',
        url: hal_api_url + '?q=halId_s:'+rc_id_raw+'&wt=xml-tei&fl=*',
        //data: data,
        async: true,
        beforeSend: function (xhr) {
            if (xhr && xhr.overrideMimeType) {
                xhr.overrideMimeType('application/json;charset=utf-8');
            }
        },
        dataType: 'xml',
        error: function () {
            //console.log('* '+rc_id+' > error');
            // @todo si erreur, on supprime l'élément. Bonne idée ?
            rc.remove();
        },
        success: function (rc_data) {

            const hal_id = $(rc_data).find( "biblFull>publicationStmt>idno[type='halId']").text();

            var rc_domains = [];
            var rc_domains_code = [];
            var rc_meshs = [];
            var rc_deweys = [];
            var rc_subjects = [];
            var rc_cocontribs = [];
            var rc_publishers = [];
            var rc_publishers_places = [];
            var rc_roles = [];
            var rc_roles_en = [];
            var rc_roles_fr = [];
            var rc_roles_code = [];
            var rc_corporateBodies = [];

            //console.log(JSON.stringify(rc_data))
            //console.log(JSON.stringify(rc_data.response.docs[0].title_s))

            //var appellation = $(rc_data).find( "biblFull>titleStmt>author>persName" ).has('surname:contains(firstname)').find('forename').text();
            /*
            var hal_forename = $(rc_data).find( "biblFull>titleStmt>author>persName" ).filter(function( index ) {
                var lowerSurname = $(this).find('surname').text().toLowerCase();
                var lowerForename = $(this).find('forename').text().toLowerCase();
                //var lowerForname
                return lowerSurname == 'nicolas' && lowerForename == 'yann' ;
            }).find('forename').text();
    */
            // Does surname/forename match with the search terms (lastname and firstname)
            let match_search_appellation = false;
            let hal_rc_appellation = '';
            let hal_rc_role = '';
            const search_firstname = firstname;
            const search_lastname = lastname;
            // Looking for the search matching contributor among all the contributors
            // if none, the record is ignored
            $(rc_data).find( "biblFull>titleStmt>author" ).each(function() {
                var hal_surname = $(this).find('persName surname').text();
                var hal_forename = $(this).find('persName forename').text();
                console.log(hal_surname + ", " + hal_forename);
                /*if (string_match_referenceAppellation_searchAppellation(search_lastname, hal_surname, search_firstname, hal_forename))
                    {
                        match_search_appellation = true
                        hal_rc_appellation = hal_surname + ', ' + hal_forename;
                        rc.data( 'appellation', hal_rc_appellation);
                        //
                        hal_rc_role = $(this).attr('role');
                        rc.data( 'roles', hal_rc_role);
                    }
                else {
                    //console.log("pas le nom de recherche : "+hal_surname + ", " + hal_forename)
                    rc_cocontribs.push(hal_surname + ', ' + hal_forename);
                    return
                    }
                })*/
               // if the rc appellation matches or not with the search appellation
                if (comparerNomsPrenoms(search_lastname, search_firstname, hal_surname, hal_forename, 0.9))
                    {
                        console.log("match : true");
                        match_search_appellation = true;
                        hal_rc_appellation = hal_surname + ', ' + hal_forename;
                        rc.data( 'appellation', hal_rc_appellation);
                        //
                        rc_roles.push($(this).attr('role'));
                        rc.data('roles', rc_roles);
                        rc.data('roles_fr', rc_roles);

                    }
                else {
                    console.log("match : false");
                    rc_cocontribs.push(hal_surname + ', ' + hal_forename);
                    }
                });

                // if no contributor appellation matching the search appellation => record ignored
                if (match_search_appellation == false ){
                    console.log("match_search_appellation false pour : "+rc_id)
                    console.log("NO MATCH appellation for : "+rc_id)
                    rc.remove();                    // delete from the interface
                    delete allReferences[rc_id];    // delete from allReferences Object
                    references_count_display();     // updates the count of RC
                    // delete from rcs_toload count
                    console.log("hal rc considered as processed (success or not) : "+rc_id);
                    window.rcs_toload = window.rcs_toload - 1;
                    console.log('rcs_toload in get_rc_attributes() : '+window.rcs_toload);
                    //  check if window.rcs_toload == 0;
                    check_if_rcs_toload_at_zero();
                }
                else {

                    rc.data('record_id', hal_id);

                    // url attribute : needed for hyperlink to the online record, in the detailed display diaog box
                    rc.data('record_url', 'https://hal.archives-ouvertes.fr/'+hal_id);


                    rc.data( 'citation', $(rc_data).find( "biblFull>titleStmt>title" ).text());
                    rc.data( 'title', $(rc_data).find( "biblFull>titleStmt>title" ).text());
                    var title_attribute = hal_rc_role +' de :\n' + rc.data('citation');
                    $('#'+rc_id+'_rc_title').children('span.rc_title_string').text(rc.data( 'citation'));
                    $('#'+rc_id+'_rc_title').children('span.rc_title_string').prepend('<span class="rc_db">HAL</span>')
                    rc.attr('title', title_attribute);

                    rc.data( 'publicationDate', $(rc_data).find( "imprint>date[type='datePub']").text().substring(0, 4));

                    rc.data( 'docLang', $(rc_data).find( "langUsage>language ").attr("ident"));

                    $(rc_data).find( "textClass>keywords>term" ).each(function(i, kw) {
                        rc_subjects.push($(kw).text());
                    });

                    $(rc_data).find( "textClass>classCode" ).each(function(i, kw) {
                        var hal_domain = $(kw).attr("n");
                        if ($(kw).attr("scheme") == "halDomain"){
                            rc_domains.push(hal_domain);
                            if (hal_domains_dewey_mapping(hal_domain) != null){
                                rc_deweys.push(hal_domains_dewey_mapping(hal_domain));
                            }
                        }
                    });

                    $(rc_data).find( "listOrg>org" ).each(function(i, org) {
                        rc_corporateBodies.push($(org).find("orgName").first().text());
                    });


                    //publisher, publisher place

                    /*


                        // old attribute WS
                        else if ( Object.keys(it) == 'domain' && it.domain != null ) {
                            rc_domains.push(it.domain.substring(5));
                            rc_domains_code.push(it.domain.substring(0,3));
                        }
                        // new attribute WS
                        else if ( Object.keys(it) == 'domain_code' && it.domain_code != null ) {
                            rc_domains_code.push(it.domain_code);
                        }
                        else if ( Object.keys(it) == 'domain_lib' && it.domain_lib != null ) {
                            rc_domains.push(it.domain_lib);
                        }
                        else if ( Object.keys(it) == 'dewey' && it.dewey != null ) {
                            rc_deweys.push(it.dewey);
                        }
                        else if ( Object.keys(it) == 'mesh' && it.mesh != null ) {
                            // MeSH attributes not clean => cleaning in js
                            // if the MeSh entry is complex (subdivisions), one takes only the main entry (without its ID)
                            // else on takes the whole string
                            var mesh = it.mesh;
                            if ( mesh.includes(', ') ) {
                                mesh = mesh.split(', ')[1];
                            }
                            else {
                                mesh = mesh;
                            }
                            rc_meshs.push(mesh);
                        }
                        else if ( Object.keys(it) == 'cocontributor' && it.cocontributor != null ) {
                            rc_cocontribs.push(it.cocontributor);
                        }
                        // old attribute WS
                        else if ( Object.keys(it) == 'role' && it.role != null ) {
                            rc_roles.push(it.role);
                        }
                        // new attribute WS
                        else if ( Object.keys(it) == 'role_en' && it.role_en != null ) {
                            rc_roles_en.push(it.role_en.replace(/ /g, '_'));
                        }
                        else if ( Object.keys(it) == 'role_fr' && it.role_fr != null ) {
                            rc_roles_fr.push(it.role_fr);
                        }
                        else if ( Object.keys(it) == 'role_code' && it.role_code != null ) {
                            rc_roles_code.push(it.role_code);
                        }
                        else if ( Object.keys(it) == 'corporateBody' && it.corporateBody != null ) {
                            rc_corporateBodies.push(it.corporateBody);
                        }
                    };
                    */
                    //
                    
                    rc.data( 'subjects', []);
                    rc.data( 'domains', []);
                    rc.data( 'domains_code', []);
                    rc.data( 'deweys', []);
                    rc.data( 'meshs', []);
                    rc.data( 'cocontribs', rc_cocontribs);
                    rc.data( 'publisher', []);
                    rc.data( 'publisherPlace', []);
                    rc.data( 'corporateBodies', []);
                    // Roles in french are the default values.
                    // So role_fr populates both the specific 'roles_fr' attribute and the generic 'roles' atribute
                    /*rc.data( 'roles', rc_roles_fr);
                    rc.data( 'roles_fr', rc_roles_fr);
                    rc.data( 'roles_en', rc_roles_en);
                    rc.data( 'roles_code', rc_roles_code);
                    rc.data( 'corporateBodies', rc_corporateBodies);
                    */

                    //console.log("rc_id : "+rc_id);
                    allReferences[rc_id].attributesLoad = true;
                    allReferences[rc_id].features = rc.data();

                    // displays the title and roles in the rc html div (once the features are loaded)
                    rc_html_display_appellation(rc_id, allReferences[rc_id].features.title, allReferences[rc_id].features.roles || [], "hal", true);
                    //console.log('******');
                    // removes the id from the list rcs_toload
                    window.rcs_toload = window.rcs_toload - 1;
                    //console.log('rcs_toload in get_rc_attributes() : '+window.rcs_toload);
                    //  check if window.rcs_toload == 0;
                    check_if_rcs_toload_at_zero();

                    console.log(allReferences[rc_id].features)

                    // RC without appellation are deleted
                    //var appellation = rc.data('appellation')
                    const appellation = allReferences[rc_id].features.appellation
                    if (  typeof appellation == 'undefined' || appellation == '' ){
                        rc.remove();
                        delete allReferences[rc_id];    // delete from allReferences Object
                        // updates the count of RC
                        references_count_display();
                    }
                    // displays appellation in the rc html div
                    //rc_html_display_appellation(rc_id);
                    //rc_html_display_appellation(rc_id, allReferences[rc_id].features.title, allReferences[rc_id].features.roles, "hal", true);

                    //console.log (rc_id + ' ::');
                    //console.log (rc.data());
        }
        }
    });
}


// Mapping between Hal domains and Dewey
window.hal_domains_dewey_mapping = function(hal_domain) {

    let domains = new Map([
        ['chim', '540'],
        ['chim.anal', '543'],
        ['chim.cata', '541.395'],
        ['chim.chem', '542.85'],
        ['chim.coor', '541.224 2'],
        ['chim.cris', '548'],
        ['chim.geni', '660.2'],
        ['chim.inor', '546'],
        ['chim.mate', '620.11'],
        ['chim.orga', '547'],
        ['chim.poly', '547.7'],
        ['chim.radio', '541.38'],
        ['chim.theo', '541.2'],
        ['chim.ther', '615.58'],
        ['info', '621'],
        ['info.eiah', '371.334'],
        ['info.info-ai', '006.3'],
        ['info.info-ar', '004.65'],
        ['info.info-au', '629.8'],
        ['info.info-bi', '570.285'],
        ['info.info-ce', '332.028 5'],
        ['info.info-cg', '518.1'],
        ['info.info-cl', '005.13'],
        ['info.info-cr', '652.8'],
        ['info.info-cy', '303.483'],
        ['info.info-db', '025.04'],
        ['info.info-dc', '004.35'],
        ['info.info-dl', '027.002 85'],
        ['info.info-dm', '511.1'],
        ['info.info-es', '621.38'],
        ['info.info-fl', '511.3'],
        ['info.info-gr', '006.8'],
        ['info.info-hc', '620.82'],
        ['info.info-ia', '620'],
        ['info.info-ir', '025.0425'],
        ['info.info-it', '003.54'],
        ['info.info-iu', '0'],
        ['info.info-lo', '004.015 113'],
        ['info.info-mc', '621.39167'],
        ['info.info-mm', '006.7'],
        ['info.info-mo', '371.397'],
        ['info.info-ne', '006.32'],
        ['info.info-os', '005.43'],
        ['info.info-pf', '004.1'],
        ['info.info-pl', '005.13'],
        ['info.info-rb', '629.892'],
        ['info.info-ro', '658.4034'],
        ['info.info-sc', '512.002 85'],
        ['info.info-sd', '006.5'],
        ['info.info-se', '005.1'],
        ['info.info-ti', '621.367'],
        ['info.info-ts', '621.382 2'],
        ['info.info-tt', '005.52'],
        ['info.info-wb', '004.678'],
        ['math', '510'],
        ['math.math-ac', '512.44'],
        ['math.math-ag', '516.35'],
        ['math.math-ap', '515.353'],
        ['math.math-at', '514.2'],
        ['math.math-ca', '515'],
        ['math.math-co', '511.6'],
        ['math.math-ct', '511.32'],
        ['math.math-cv', '515.9'],
        ['math.math-dg', '516.36'],
        ['math.math-ds', '003.85'],
        ['math.math-fa', '515.7'],
        ['math.math-gm', '510'],
        ['math.math-gn', '514'],
        ['math.math-gr', '512.2'],
        ['math.math-gt', '514.3'],
        ['math.math-ho', '510'],
        ['math.math-it', '003.54'],
        ['math.math-lo', '511.3'],
        ['math.math-mg', '516.1'],
        ['math.math-mp', '530.15'],
        ['math.math-na', '518'],
        ['math.math-nt', '512.7'],
        ['math.math-oa', '512.556'],
        ['math.math-oc', '519.6'],
        ['math.math-pr', '519.2'],
        ['math.math-ra', '512.4'],
        ['math.math-rt', '512.2'],
        ['math.math-sg', '516.36'],
        ['math.math-sp', '515.722 2'],
        ['math.math-st', '519.5'],
        ['nlin.nlin-cg', '511.35'],
        ['nlin.nlin-ps', '530.1'],
        ['phys.astr', '523.01'],
        ['phys.astr.co', '523.1'],
        ['phys.astr.ep', '523.4'],
        ['phys.astr.ep', '525'],
        ['phys.astr.ga', '523.112'],
        ['phys.astr.he', '523.019 7223'],
        ['phys.astr.he', '523.019 76'],
        ['phys.astr.im', '522'],
        ['phys.astr.sr', '523.8'],
        ['phys.astr.sr', '523.7'],
        ['phys.cond', '530.41'],
        ['phys.cond.cm-ds-nn', '530.413'],
        ['phys.cond.cm-s', '537.623'],
        ['phys.cond.cm-scm', '530.41'],
        ['phys.cond.cm-sm', '530.13'],
        ['phys.cond.gas', '530.41'],
        ['phys.grqc', '530.11'],
        ['phys.hexp', '539.76'],
        ['phys.hlat', '539.76'],
        ['phys.hphe', '539.76'],
        ['phys.hthe', '539.76'],
        ['phys.meca', '531'],
        ['phys.meca.acou', '534'],
        ['phys.meca.biom', '571.43'],
        ['phys.meca.geme', '621'],
        ['phys.meca.mefl', '532'],
        ['phys.meca.mema', '620.112 92'],
        ['phys.meca.solid', '531'],
        ['phys.meca.stru', '624.171'],
        ['phys.meca.ther', '536.7'],
        ['phys.meca.vibr', '531.32'],
        ['phys.mphy', '530.15'],
        ['phys.nexp', '539.76'],
        ['phys.nucl', '539.76'],
        ['phys.phys', '530'],
        ['phys.phys.phys-acc-ph', '539.73'],
        ['phys.phys.phys-ao-ph', '551.51'],
        ['phys.phys.phys-atm-ph', '539.6'],
        ['phys.phys.phys-atom-ph', '539.7'],
        ['phys.phys.phys-bio-ph', '571.4'],
        ['phys.phys.phys-class-ph', '530'],
        ['phys.phys.phys-comp-ph', '530.158'],
        ['phys.phys.phys-data-an', '519.53'],
        ['phys.phys.phys-ed-ph', '530.071'],
        ['phys.phys.phys-ed-ph', '530.158'],
        ['phys.phys.phys-flu-dyn', '532.05'],
        ['phys.phys.phys-gen-ph', '530'],
        ['phys.phys.phys-geo-ph', '551.1'],
        ['phys.phys.phys-hist-ph', '530.09'],
        ['phys.phys.phys-ins-det', '530.7'],
        ['phys.phys.phys-med-ph', '610.153'],
        ['phys.phys.phys-optics', '535.2'],
        ['phys.phys.phys-plasm-ph', '530.44'],
        ['phys.phys.phys-pop-ph', '530.02'],
        ['phys.phys.phys-space-ph', '523.01'],
        ['phys.qphy', '539'],
        ['qfin', '332.015'],
        ['qfin.cp', '332.015'],
        ['qfin.gn', '332.015'],
        ['qfin.pm', '332.6'],
        ['qfin.pr', '658.816'],
        ['qfin.rm', '658.155'],
        ['qfin.st', '332.015'],
        ['qfin.tr', '332.63'],
        ['scco.comp', '006.3'],
        ['scco.ling', '410'],
        ['scco.neur', '612.823 3'],
        ['scco.psyc', '150'],
        ['sde', '333.7'],
        ['sde.be', '577'],
        ['sde.ie', '628'],
        ['sde.mcg', '551.6'],
        ['sdu.astr', '523.01'],
        ['sdu.astr.co', '523.1'],
        ['sdu.astr.ep', '523.4'],
        ['sdu.astr.ga', '523.112'],
        ['sdu.astr.he', '523.1'],
        ['sdu.astr.im', '523.01'],
        ['sdu.astr.sr', '523.1'],
        ['sdu.envi', '551.13'],
        ['sdu.ocean', '551.4'],
        ['sdu.stu', '550'],
        ['sdu.stu.ag', '550'],
        ['sdu.stu.cl', '551.6'],
        ['sdu.stu.gc', '551.9'],
        ['sdu.stu.gl', '551.31'],
        ['sdu.stu.gm', '551.41'],
        ['sdu.stu.gp', '551.1'],
        ['sdu.stu.hy', '551.48'],
        ['sdu.stu.me', '551.5'],
        ['sdu.stu.mi', '549'],
        ['sdu.stu.oc', '551.46'],
        ['sdu.stu.pe', '552'],
        ['sdu.stu.pg', '560'],
        ['sdu.stu.pl', '523.4'],
        ['sdu.stu.st', '551.7'],
        ['sdu.stu.te', '551.8'],
        ['sdu.stu.vo', '551.21'],
        ['sdv.aen', '641.3'],
        ['sdv.ba', '590'],
        ['sdv.ba.mvsa', '636.089'],
        ['sdv.ba.zi', '592'],
        ['sdv.ba.zv', '596'],
        ['sdv.bbm', '572.8'],
        ['sdv.bbm.bc', '572'],
        ['sdv.bbm.bm', '572.8'],
        ['sdv.bbm.bp', '571.4'],
        ['sdv.bbm.bs', '570.2'],
        ['sdv.bc', '571.6'],
        ['sdv.bc.bc', '571.6'],
        ['sdv.bdd', '571.8'],
        ['sdv.bdd.gam', '571.845'],
        ['sdv.bdd.mor', '571.833'],
        ['sdv.bdlr', '571.8'],
        ['sdv.bdlr.ra', '571.89'],
        ['sdv.bdlr.rs', '571.8'],
        ['sdv.bibs', '570.11'],
        ['sdv.bid', '577'],
        ['sdv.bid.evo', '576.8'],
        ['sdv.bid.spt', '578.012'],
        ['sdv.bio', '660.6'],
        ['sdv.bv', '581'],
        ['sdv.bv.ap', '631.523 3'],
        ['sdv.bv.bot', '580'],
        ['sdv.can', '616.994'],
        ['sdv.ee', '577.27'],
        ['sdv.ee.bio', '577.22'],
        ['sdv.ee.eco', '577'],
        ['sdv.ee.ieo', '577'],
        ['sdv.ee.sant', '615.902'],
        ['sdv.eth', '174.957'],
        ['sdv.gen', '576.5'],
        ['sdv.gen.ga', '591.3'],
        ['sdv.gen.gh', '599.935'],
        ['sdv.gen.gpl', '581.3'],
        ['sdv.gen.gpo', '576.58'],
        ['sdv.ib', '610.28'],
        ['sdv.ib.bio', '610.28'],
        ['sdv.ib.ima', '616.075 4'],
        ['sdv.ib.mn', '616.075 75'],
        ['sdv.ida', '664'],
        ['sdv.imm', '571.96'],
        ['sdv.imm.all', '616.97'],
        ['sdv.imm.ia', '571.96'],
        ['sdv.imm.ii', '571.96'],
        ['sdv.imm.imm', '616.994 079'],
        ['sdv.imm.vac', '614.47'],
        ['sdv.mhep', '610'],
        ['sdv.mhep.aha', '611'],
        ['sdv.mhep.chi', '617'],
        ['sdv.mhep.csc', '616.12'],
        ['sdv.mhep.derm', '616.5'],
        ['sdv.mhep.em', '616.4'],
        ['sdv.mhep.geg', '618.97'],
        ['sdv.mhep.geo', '618'],
        ['sdv.mhep.hem', '616.15'],
        ['sdv.mhep.me', '610'],
        ['sdv.mhep.mi', '610'],
        ['sdv.mhep.os', '612.8'],
        ['sdv.mhep.ped', '618.92'],
        ['sdv.mhep.phy', '612'],
        ['sdv.mhep.psm', '616.89'],
        ['sdv.mhep.psr', '616.2'],
        ['sdv.mhep.rsoa', '616.7'],
        ['sdv.mhep.un', '616.6'],
        ['sdv.mp', '616.9'],
        ['sdv.mp.bac', '616.920 1'],
        ['sdv.mp.myc', '616.969'],
        ['sdv.mp.par', '616.96'],
        ['sdv.mp.vir', '616.910 1'],
        ['sdv.neu', '612.8'],
        ['sdv.neu.nb', '610'],
        ['sdv.neu.pc', '616.891'],
        ['sdv.neu.sc', '612.823 3'],
        ['sdv.sa.aep', '630'],
        ['sdv.sa.agro', '630'],
        ['sdv.sa.hort', '635'],
        ['sdv.sa.sds', '631.4'],
        ['sdv.sa.sf', '634.95'],
        ['sdv.sa.spa', '636'],
        ['sdv.sa.sta', '630'],
        ['sdv.sa.zoo', '636'],
        ['sdv.sp', '615'],
        ['sdv.sp.med', '615.1'],
        ['sdv.sp.pg', '615.19'],
        ['sdv.sp.pharma', '615.1'],
        ['sdv.spee', '614.4'],
        ['sdv.tox', '571.95'],
        ['sdv.tox.eco', '571.95'],
        ['shs.anthro-bio', '599.95'],
        ['shs.archeo', '930.1'],
        ['shs.archi', '720'],
        ['shs.art', '700'],
        ['shs.demo', '304.6'],
        ['shs.droit', '340'],
        ['shs.eco', '330'],
        ['shs.edu', '370'],
        ['shs.envir', '363.7'],
        ['shs.genre', '305.3'],
        ['shs.geo', '910'],
        ['shs.gestion', '658'],
        ['shs.langue', '410'],
        ['shs.litt', '800'],
        ['shs.museo', '069'],
        ['shs.musiq', '780.72'],
        ['shs.psy', '150'],
        ['shs.relig', '200'],
        ['shs.scipo', '320'],
        ['shs.socio', '301'],
        ['spi.acou', '534'],
        ['spi.auto', '629.892'],
        ['spi.elec', '537'],
        ['spi.gciv', '624'],
        ['spi.gciv.cd', '728.047'],
        ['spi.gciv.ch', '627'],
        ['spi.gciv.dv', '620.3'],
        ['spi.gciv.ec', '658.575 2'],
        ['spi.gciv.gcn', '621.483 2'],
        ['spi.gciv.geotech', '624.151'],
        ['spi.gciv.it', '625'],
        ['spi.gciv.mat', '620.118'],
        ['spi.gciv.rhea', '624'],
        ['spi.gciv.risq', '624'],
        ['spi.gciv.struct', '624'],
        ['spi.mat', '620.11'],
        ['spi.meca', '531'],
        ['spi.meca.biom', '571.43'],
        ['spi.meca.geme', '621'],
        ['spi.meca.mefl', '532'],
        ['spi.meca.mema', '620.1'],
        ['spi.meca.msmeca', '530.411'],
        ['spi.meca.solid', '531'],
        ['spi.meca.stru', '624.171'],
        ['spi.meca.ther', '621.402'],
        ['spi.meca.vibr', '620.3'],
        ['spi.nano', '621.381'],
        ['spi.nrj', '537'],
        ['spi.opti', '535.2'],
        ['spi.plasma', '530.44'],
        ['spi.signal', '621.382'],
        ['spi.tron', '537.5'],
        ['stat', '519.5'],
        ['stat.ap', '519.5'],
        ['stat.co', '519.502 12'],
        ['stat.me', '519.5'],
        ['stat.ml', '519.5'],
        ['stat.ot', '519.5'],
        ['stat.th', '519.5'],
    ]);

    var keys_array = Array.from(domains.keys())

    if ( keys_array.includes(hal_domain)) {
        return domains.get(hal_domain);
    }
    else {
        return null;
    }
}

