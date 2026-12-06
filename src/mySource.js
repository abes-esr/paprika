/*
This file is a demo file that shows how to add a new bibliographic source to Paprika.
The name of the source has to be declared in each function: const db = 'mysource';

To activate this source, you just have to add the name of the source as the value of the parameter "sources" in the url.
Example : https://paprika.idref.fr/?lastname=sperber&firstname=dan&sources=mysource
That will make possible the display of access points (RCs) originated from this source, linked or not linked to a RA.

The RA (authorities) db is idRef. Paprika is designed to handle other RA databases, 
but this generic dimension is not completely implemented yet.

The search for non linked RCs is done by the function mysource_rc_search_nonlinked().
The search for linked RCs is done by the function mysource_rc_get_linked().
The attributes of the RCs are loaded by the function get_mysource_rc_attributes().

If you want to let the user  modify or create links between RCs and RAs in the mysource database, you must implement :
* the login and logout functions (login_mysource() and logout_mysource())
* the function to update or create a link in the mysource database (mysource_update_link())
* the global parameters updatable_rc_database and rc_database_auth_map in the paprika.config.js file

The RC id should be built as follows: 'mysource' + rc_id (record id in the database) + suffix.
This suffix is necessary to differentiate between several RCs within the same bibliographic record.
For example, if a bibliographic record contains multiple access points (e.g., different authors or contributors),
you could use suffixes like '_01', '_02', etc., resulting in RC ids such as 'mysource12345_01' and 'mysource12345_02' for the same record with different access points.
The RC id should be unique in the global allReferences object.

The allReferences object is a global dictionary where each key is an RC or RA id.
It stored all the information about the RCs and RAs (attributes, states and links).
See the definitions in 'reference_classes_ra.js' and 'reference_classes_rc.js' for more details on the structure if needed.

================================================================================
NOTE: Sudoc RC Search Mechanism
================================================================================
The search for sudoc RCs is handled in a more complex way: it is done by two complementary searches,
the former being a strict search (main) and the latter being a more lax search (background).
The results of the main search are displayed in the main page by default.
The results of the background search are displayed in the appellations selector (as a complement of the
main search results).
This mechanism is not implemented in this demo file.
================================================================================
*/







// Dedicated config for Paprika
import CONFIG from './paprika.config.js';

//import {RC, RA } from './reference_classes.js';
import RA from './reference_classes_ra.js';
import RC from './reference_classes_rc.js';

"use strict";



/*
*** mysource_rc_search_nonlinked() ***

The mysource_rc_search_nonlinked() function is responsible for searching non-linked RCs in the mysource database.
They are displayed in a dedicated section of the main page.

Nota Bene :
The rc_profileSearchParam parameter is used to dynamically fix the search type (more or less strict, with or without firstname).
It is very specific to the Sudoc use case.
=> It can be ignored here.

*/
window.mysource_rc_search_nonlinked = function(lastname, firstname) {
    console.log('FUNCTION mysource_rc_search_nonlinked()');

    const db = 'mysource'; // @you: Spécifiez le nom de votre source de données.

    const search_id = 'rc_search_' + db;
    console.log(search_id + ' launched');
    rc_running_searches.push(search_id); // adds the search to the list of RC running searches
    console.log(rc_running_searches);

    const data = 'firstName=' + firstname + '&lastName=' + lastname;

    // @you 
    $.ajax({
        type: 'GET',
        url : CONFIG.wsBaseUrl + '/data/find-nonlinked-rc-sudoc/api/v2/req', // @you REPLACE the url by the url of your web service (beware of CORS)
        async: true, // Pour une meilleure expérience utilisateur, il est recommandé de garder les appels asynchrones.
        data: data,
        beforeSend: function (xhr) {
        },
        error: function (xhr, textStatus, errorThrown) {
            // Up to you to handle the error types of your API
            console.error(`Error during mysource_rc_search_nonlinked: ${textStatus}`, errorThrown);
            // Always remove the search from the running searches and let the display go on,
            // else the page waits forever for this search
            rc_running_searches = rc_running_searches.filter(item => item !== search_id);
            $.toast({
                text: 'mysource ne répond pas : ses points d\'accès ne sont pas affichés.',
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
            $('#veil').hide(); // Cache le voile de chargement

            console.log(search_id + ' success');
            // Removes the search from the list of RC running searches 
            rc_running_searches = rc_running_searches.filter(item => item !== search_id);
            console.log(rc_running_searches);

            let rcs_array = [];
            // Loop
            $.each(data.ids, function (i, rc_in_response) {
                rcs_array.push(rc_in_response);
            });
            rcs_array = [...new Set(rcs_array)];        // dedup rcs_array

            $.each(rcs_array, function (i, rc_in_response) {
                //console.log('-- RC : ' + rc_id);

                const rc_id = db + rc_in_response.ppn;

                // creates the RC in the global allReferences object
                allReferences[rc_id] = new RC(rc_id, db);
                const rc = allReferences[rc_id];

                // ?? Rather calling the generic function appellation_firstname_get() ?
                let firstName_in_response = '';     // default value
                if (rc_in_response.firstName != null){
                    firstName_in_response = rc_in_response.firstName.trim()
                }
                else {
                    firstName_in_response = ''
                }

                // @you Nothing to change below this line

                console.log("Names in mysource :::", firstName_in_response);
                const lastName_in_response = rc_in_response.lastName;
                console.log(lastName_in_response);
                allReferences_add_appellations(rc_id, lastName_in_response, firstName_in_response);

                rc.searchType = 'main_search';
                rc.appellation_categorize(); // Identifies the type of proximity between the search term and the appellation name
                // Ex : sameLastname_sameFirstname, similarLastname_sameFirstname, sameLastname_matchingInitials
                rc.referenceType = 'rc';
                rc.rcranow = 'orphanbox';
                rc.rcrainitial = 'orphanbox';
                rc.rcradatabase = 'orphanbox';

            });

            // display of Rcs
            search_display_according_results_count(); 
            
            }
    })

}


/*
*** mysource_rc_get_linked() ***

The mysource_rc_get_linked() function is responsible for retrieving 
and displaying the RCs linked to a specific RA in the mysource database.
It checks if the RA has already been displayed and loaded.
If not, it makes an AJAX request to fetch the linked RCs from the mysource API
and processes the response to create RC objects.
If the RA has already been displayed, it retrieves the linked RCs from the allReferences object 
and displays them.

For demo purposes, the web service is a Sudoc web service that retrieves the linked RCs from the Sudoc database.
You have to replace the URL of the web service by the URL of your own web service.
*/
window.mysource_rc_get_linked = function(ra_ppn, ra_db) {                           // ra_ppn is the raw id of the RA in the authority database
    //console.log('FUNCTION mysource__rc_get_linked() avec ra_id : ' + ra_ppn);
    ra_db = ra_db || default_ra_database;
    const ra_id = ra_id_build(ra_ppn, ra_db);
    const ra = allReferences[ra_id];

    const db = 'mysource'; // @you: Spécifiez le nom de votre source de données.

    // @you
    // if the RA has not already been displayed and then loaded
    if (allReferences[ra_id].linkedRCs_retrieved == false || allReferences[ra_id].linkedRCs_retrieved == "false") {
        $.ajax({
            type: 'GET',
            url: CONFIG.wsBaseUrl + '/data/linked-rc-idref-sudoc/api/v2/req',   // @you REPLACE the url by the url of your web service (beware of CORS)
            async: true, // Recommandé pour ne pas bloquer l'interface utilisateur.
            data: 'ra_id=' + ra_ppn,
            beforeSend: function (xhr) {
                // something to do ?
            },
            error: function (xhr, textStatus, errorThrown) {
                console.error(`Error during mysource_rc_get_linked for RA ${ra_ppn}: ${textStatus}`, errorThrown);
                // Gérer l'erreur, par exemple en affichant un message.
            },
            success: function (data) {
                $.toast().reset('all');
                $('#veil').hide();

                //
                allReferences[ra_id].linkedRCs_retrieved = true;

                let rcs_array = [];
                // LOOP ON RCS OF THE RESULT
                $.each(data.ids, function (i, rc_in_response) {         // REPLACE 'data.ids' by your path to the RC identifiers
                    rcs_array.push(rc_in_response);

                });
                rcs_array = [...new Set(rcs_array)];        // dedup rcs_array

                // @you Nothing to change below this line

                // for each RC (if any)
                $.each(rcs_array.slice(0, 5000), function (i, rc_in_response) {
                    const rc_id = db + rc_in_response.id;
                    //console.log('-- RC rc_id : ' + rc_id);
                    // creates the RC in the global allReferences object
                    allReferences[rc_id] = new RC(rc_id, db);
                    const rc = allReferences[rc_id];

                    rc.firstName = ra.firstName;
                    rc.lastName = ra.lastName;
                    rc.appellation = ra.appellation;
                    rc.appellation_raw = ra.appellation_raw;

                    // Identifies the type of proximity between the search term and the appellation name
                    // Ex : sameLastname_sameFirstname, similarLastname_sameFirstname, sameLastname_matchingInitials, etc.
                    // This category is used to display the appellation in the appellations selector.
                    rc.appellation_categorize();

                    rc.referenceType = 'rc';

                    rc.rcranow = ra_id;
                    rc.rcrainitial = ra_id;
                    rc.rcradatabase = ra_id;
                    //
                    // the RC is displayed even if its attributes are not loaded yet.
                    // This is done to allow the user to see the RCs linked to the RA as soon as possible.
                    rc.show(); // displays the RC in the RA div

                    // How many RC for the RA ? Displays it in span.count_rc
                    rc_count_set(ra_id);

                    // Changing the RA div size according to the number of its RC.
                    // At the partition loading, but also (cf further) after drag/drop of RC (cf sortable)
                    ra_resize(ra_id);

                });
            }

        })
    }

    // if the RA has already been displayed and then loaded : no need to retrieve again its linked RCs
    // just display them
    else {
        console.log(`RA ${ra_id} already loaded, displaying linked RCs from cache.`);
        const allReferences_list = Object.values(allReferences);
        // initial RA is not "orphanbox"
        const linked_rcs_id = allReferences_list.filter(item => item.referenceType === "rc").filter(item => item.db === db).filter(item => item.rcranow === ra_id).map(item => item.id);
        //console.log(linked_rcs_id)
        linked_rcs_id.forEach((rc_id, index) => {
            //console.log(rc_id);
            allReferences[rc_id].show();
        })
        ra_resize(ra_id);
        rc_count_set(ra_id); // uncommented on 2023-08-14

    }
}

// The rc_profileSearchParam parameter is used to fix the search type (more or less strict, with or without firstname).
// it is very specific to the Sudoc use case.
// => It can be ignored here.
window.mysource_rc_search = function(lastname, firstname, rc_profileSearch, ) {
    //console.log('FUNCTION mysource_rc_search');
    mysource_rc_search_nonlinked(lastname, firstname); 
}

/*
*** get_mysource_rc_attributes() ***

The get_mysource_rc_attributes() function is responsible for retrieving the attributes of a specific RC in the mysource database.
It makes an AJAX request to the mysource API to fetch the attributes based on the RC ID.
The function processes the response, constructs an object with the RC features, and updates the RC object in the allReferences global object.
It also handles the display of the RC's appellation and updates the count of RCs.
The function checks if the RC has a valid appellation and removes it if not.
It also manages the loading state of the RC attributes and updates the UI accordingly.

For the demo purposes, the web service is a Sudoc web service that retrieves the attributes of the RC from the Sudoc database.
You have to replace the URL of the web service by the URL of your own web service.
The following code does not use the result of the web service, but rather a hardcoded object that simulates the response from the web service.
You have to replace this hardcoded object by the response from your web service.
Nota bene : If you needed to add new bibliographic properties to RCs, you would have to update
the core Paprika codebase, not just the mysource.js file. Trickier :)
*/
window.get_mysource_rc_attributes = function(rc_id) {
    //console.log('FUNCTION get_rc_attributes()');
    //console.log('.. '+rc_id);
    const rc_id_original = rc_id.replace('mysource', '');  // @you : adapt if necessary to get the original id of the RC in the mysource database
    const rc = allReferences[rc_id];
    $.ajax({
        type: 'GET',
        url: CONFIG.wsBaseUrl + '/data/attrrc/api/v2/req?rc_id='+rc_id_original,  /// @you REPLACE the url by the url of your web service (beware of CORS)
        async: true,
        beforeSend: function (xhr) {
        },
        error: function (xhr, textStatus, errorThrown) {
            console.error(`* ${rc_id} > failed attributes loading: ${textStatus}`, errorThrown);
            // removes the RC from the display
            $('#'+rc_id).remove();
            //
            //console.log('(before update) at '+rc_id+' in error rcs_toload = '+window.rcs_toload)
            // enlève l'ID de la liste rcs_toload
            window.rcs_toload = window.rcs_toload - 1
            //console.log('(after update) at '+rc_id+' in error rcs_toload = '+window.rcs_toload)
            //  check if window.rcs_toload == 0;
            check_if_rcs_toload_at_zero();
        },
        success: function (rc_data) {

            if(IsValidJSONString(JSON.stringify(rc_data))==false){
                //console.log(rc_id+ ' valide ? : '+ IsValidJSONString(JSON.stringify(rc_data)));
            }

            const title = "Titre mysource";

            // @you CONVERT the "data" retrieved into an object that looks like :
            const rc_features = {
                "id": rc_id,
                "case": "",
                "rcracomputed": "",
                "suggestedLinks": [],
                "impossibleLinks": [],
                "appellation": "Priqueler, Jacques-Antoine",
                "record_id": "221420797",
                "record_url": "http://www.mysource.com/"+rc_id,
                "record_id_star": "",
                "dateCreationNotice": "20161208",
                "citation": "Citation biblio mysource",
                "title": title,
                "thesisNote": "",
                "location": true,  // true or false : has an item in the db or not => greyed or not
                "publicationDate": "2015",
                "originalPublicationDate": "",
                "docLang": [
                    "fre"
                ],
                "originalDocLang": [],
                "publisher": [
                    "Editeur my Source"
                ],
                "publisherPlace": [
                    "Champagney"
                ],
                "subjects": [
                    "Esclavage -- Aspect économique",
                    "Révolution française"
                ],
                "rameaus": [
                    "Culture -- Aspect économique",
                    "Bibliothèques -- Finances -- 1990-2020",
                    "Musées -- Finances -- 1990-2020"
                ],
                "keywords": [],
                // Roles
                // Roles in french and roles in english are parallel arrays.
                // Roles in french are for display only in Paprika (roles_fr)
                // Roles in english are for sending to sudoqual/qualinka (roles_en). These roles are normalized.
                // The normalization is done by the sudoqual_roles_mapping() function in sudoqual.js. If the role is not in the mapping, it is returned unchanged.
                // The complete list of roles supported by sudoqual/qualinka is here : linking-scenarios-sudoc/src/main/java/fr/abes/qualinka/sudoc/util/RoleUtils.java
                "roles": [], // discarded, not used
                "roles_fr": ["choreographe", "clownfr"], // role to display
                "roles_en": [                   // role to be sent to sudoqual/qualinka (after normalization by sudoqual_roles_mapping())
                    "choreographer"
                ],
                "roles_code": [
                    "choreographer"
                ],
                "domains": [
                    "Sciences sociales",
                    "Économie politique",
                    "Sciences de l'information",
                    "Généralités",
                    "Urbanisme"
                ],
                "domains_code": [
                    "300",
                    "330",
                    "020",
                    "000",
                    "710"
                ],
                "deweys": [
                    "069.090 51",
                    "001",
                    "069"
                ],
                "meshs": [],
                "cocontribs": [],
                "corporateBodies": [],
                "validated": "xx",
                "userset": "xx",
                "rasaved": "xx",
                "db": "xx",
                "load": "xx",
                "rcradatabase": "xx",
                "rcrainitial": "xx"
            }

            // @you Nothing to change below this line

            // Updates the RC object in the global allReferences object with the features retrieved
            rc.features = rc_features;

            // This variable indicates whether this bibliographic record has an item in the library (true) or not (false).
            // It is used to grey out the RC at display if there is no item.
            const location = rc.features.location;

            // displays appellation in the rc html div
            rc_html_display_appellation(rc_id, title, rc.features.roles_fr, 'mysource', location);

            rc.attributesLoad = true;

            // removes the id from the list rcs_toload
            window.rcs_toload = window.rcs_toload - 1;
            //console.log('rcs_toload in get_rc_attributes() : '+window.rcs_toload);
            //  check if window.rcs_toload == 0;
            check_if_rcs_toload_at_zero();

            // RC without appellation are deleted
            //var appellation = rc.data('appellation')
            const appellation = rc.features.appellation
            if (  typeof appellation == 'undefined' || appellation == '' ){
                rc.remove();
                delete allReferences[rc_id];    // delete from allReferences Object
                // updates the count of RC
                references_count_display();
            }

            //console.log (JSON.stringify(rc.data()));
        }
    });
}



/*

*** mysource_update_link() ***

The mysource_update_link() function is responsible for updating or creating a link between an access point in a bibliographic record (RC) 
and an authority record (RA) in the "mysource" database. 
It determines whether to create or modify the link based on the current state, extracts relevant identifiers, and prepares the necessary data. 
The function then calls the appropriate mysource API to perform the update. 
Depending on the result (success or error), it updates the UI and the RC object status (in the global allReferences object), 
displaying a success or error message .

Nota bene : to modify the bibliographic record, you need to know which access point of the record you want to link to the idref RA.
Modification operation : as you know the current link in the record (property 'rc_radatabase' of the RC), it is straightforward to modify the link by replacing the current link ('rc_radatabase') with the new idref RA id ('rc_ranow').
Creation operation : the method to identify the relevant access point is up to you (appellation, position in the record, access point local id, etc.)

Variables :
- rc_id : the id of the RC to update (ex: 'mysource12345_01')
- rc_recordid : the id of the bibliographic record in the mysource database (ex: '12345')
- rc_radatabase : the id of the RA linked to the RC *in the current state of the mysource database*
- rc_ranow : the  id of the RA to link to the RC *in the current state of the Paprika interface*
- mode : deprecated, not used anymore

*/
window.mysource_update_link = function(rc_id, rc_radatabase,rc_ranow, rc_racomputed, mode) {
    console.log('FUNCTION mysource_update_link() pour mettre à jour la notice bibliographique de la base de données mysource');
    
    const rc = allReferences[rc_id];

    // Id of the bibliographic record in the mysource database
    const rc_recordid = rc.features.record_id

    // From the RAs id, extracts the raw authority record id (without database prefix)
    const ra_db = (rc_ranow && allReferences[rc_ranow] && allReferences[rc_ranow].db) ? allReferences[rc_ranow].db : default_ra_database;
    const rc_radatabase_nodbprefix = ra_id_strip(rc_radatabase, ra_db);
    const rc_ranow_nodbprefix = ra_id_strip(rc_ranow, ra_db);

    // Updating the bibliographic record in the database means creating a link to idref or modifying an existing link.
    // If there is no link to idref in the current state of the mysource database (rc_radatabase == ''), it is a creation.
    let action = '';
    if (rc_radatabase == '') {
        action = 'creation';
    }
    else {
        action = 'modification';
    }

    if ( connected != 'ok') {
        login_display();
    }
    else {
        const rc_appellation = rc.features.appellation;
        let nom = '';
        let prenom = '';
        if ( rc_appellation.includes(',') ) {
            nom = rc_appellation.split(',')[0];
            prenom = rc_appellation.split(', ')[1].split(' (')[0]; // after comma, before parenthesis
        }
        else {
            nom = rc_appellation.split(' (')[0];
            prenom = '';
        }
        //console.log('>> nom : ' + nom + ' >> donc prenom : ' + prenom)

        const rc_ranow_appellation = allReferences[rc_ranow].preferedform;

        alert("appel de l'API de modification de la notice bibliographique de mysource : ")
        /* 
        
        Description of the process to implement in the mysourse environment :

        1. through your API, try to modify the record in the remote bibliographic database (add or modify the link to idref)
        2. get the result of the operation (success or error)
        3. if success, call the generic function `db_update_link_OK(rc_id, rc_ranow, rc_ranow_appellation)` to  :
            * display the success message
            * remove the 'save' icon
            * update the history table
            * update the properties of the RC in the allReferences object !
                * property 'rasaved' : 'ok'
                * property 'rcradatabase' : the idref RA id (with prefix 'idref')    
        4. if error, call the generic function `db_update_link_KO(rc_id, rc_ranow, rc_ranow_appellation)` to  : ????
            * display an error message
            * update the history table
            * the RC in the allReferences object :
                * RC property 'rasaved' : 'error' or your own more specific error codes or types
                * RC property 'dberror' : the error message sent back by the mysource API
        
        */

    }
};


// Login function for mysource
// You have to adapt this function to your authentication system
// The function has to call the generic functions login_success_effects() or login_failure_effects()
window.login_mysource = function() {
    alert('Vous essayez de vous connecter à mysource pour pouvoir modifier les notices bibliographiques de mysource.');
    const login_mysource_state = ''
    if (login_mysource_state == 'success') {
        // login = ... (the account of the user)
        login_type = login_check(login);
        login_success_effects();
    }
    else {
        login_failure_effects('Erreur : impossible de se connecter à mysource.');
    }

}

// Logout function for mysource
// You have to adapt this function to your authentication system
// The function has to call the generic functions logout_success_effects() or logout_failure_effects()
window.logout_mysource = function() {
    alert('Vous essayez de vous déconnecter de mysource.');
    const logout_mysource_state = ''
    if (logout_mysource_state == 'success') {
        logout_success_effects();
    }
    else {
        logout_failure_effects('Erreur : impossible de se déconnecter de mysource.');
    }

}