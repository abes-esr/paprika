/**
 * Created by nicolas on 22/08/2018.
 */

// load the global paprika css from here
// webpack will detect it and automaticaly create
// a bundled result file with sourcemap if
// local, dev or test env
// fonts served by Paprika itself (no Google Fonts)
import '@fontsource/roboto-slab/400.css';
import '@fontsource/roboto-mono/400.css';
import 'material-icons/iconfont/filled.css';
import './css/styles.css';

import CONFIG   from './paprika.config.js';
import RA from './reference_classes_ra.js';
import RC from './reference_classes_rc.js';

// // XML parsing demo using the node-xml2js package
// import { parseString }  from 'xml2js';
// var xml = '<root xmlns:toto="http://blabla">Hello <toto:a>coucou</toto:a></root>';
// parseString(xml, function (err, result) {
//     console.log('AAAAAAAAAAAB', err, result);
//     console.log(result['root']['toto:a'])
// });

"use strict";

// test déploiement jenkins



// Gets search parameters from the url > executes the search
//const urlParams = new URLSearchParams(window.location.search); not supported in IE
window.urlParam = function(name){
    var results = new RegExp('[\?&]' + name + '=([^&#]*)').exec(window.location.href);
    if (results==null){
        return null;
    }
    else{
        //return decodeURI(results[1]) || 0;
        return decodeURI(results[1]) || '';
    }
}

// default rc and ra databases
//window.default_ra_database = 'idref';
//window.default_rc_database = 'sudoc';
// values from url param 'sources' > rc databases that supplement the default_rc_database
window.extra_rc_databases = [];
// values from url param 'targets' > ra databases to use instead of the default_ra_database
window.nondefault_ra_databases = [];

// ppns = Sudoc RC or idref RA to focus on in the ui
window.ppns_focus = [];

// Extracts values from url params 'sources' and 'targets'
// sources = rc
if(urlParam('sources') != null) {
    $(urlParam('sources').split(',')).each(function (i, rc_database) {
        extra_rc_databases.push(rc_database);
    })
}
// targets = ra
if(urlParam('targets') != null) {
    $(urlParam('targets').split(',')).each(function (i, ra_database) {
        if (enabled_ra_databases.includes(ra_database)) {
            nondefault_ra_databases.push(ra_database);
        }
        else {
            console.log('targets : ' + ra_database + ' is disabled, ignored');
        }
    })
}
console.log('nondefault_ra_databases : '+nondefault_ra_databases);

// ppns = Sudoc RC or idref RA to focus on in the ui
if(urlParam('ppns') != null) {
    $(urlParam('ppns').split(',')).each(function (i, ppn) {
        ppns_focus.push(ppn.toUpperCase());
    })
}
console.log('ppns to focus on : '+ppns_focus);

// Saving or not on the disk the partition json for sudoqual2
window.save_file = '';  // if 'ok', some consequences, else nothing happens
if(urlParam('save_file') == 'ok') {
    save_file = 'ok';
}

//param to select one among different possible RA or RC search profile
// rc_light and ra_light as default ==> no need to give url params to use them
if (urlParam('rc_profileSearch') == null){
    window.rc_profileSearch = 'rc_light'
}
else {
    window.rc_profileSearch = urlParam('rc_profileSearch');
}
if (urlParam('ra_profileSearch') == null){
    window.ra_profileSearch = 'ra_light'
}
else {
    window.ra_profileSearch = urlParam('ra_profileSearch');
}
console.log('rc_profileSearch : '+rc_profileSearch);
console.log('ra_profileSearch : '+ra_profileSearch);

// search terms
window.firstname = '';
window.lastname = '';

// inventory and description of each reference : ra, rc (linked or not)
// essential globale JS object
window.allReferences = {};

// ajax call of initial partition, to abort it
window.partition_ajax_call_main_search = '';
//
window.partition_ajax_call = '';


window.history_html = '';

// authentication (see auth_selected in paprika.config.js)
window.login = null;
window.connected = 'ko';
window.login_type = null; // values : basic, coraut, vip (see login_check())
//console.log(typeof sudoc)

// initial partition, before any user action. Used for the benchmark generation (to evaluate Sudoqual)
// valuated in get_sudoc_rc_attributes(), after all RC attributes have been loaded
window.partition_before = '';


// sudoqual (qualinka) has been called or not ?
window.sudoqual_done = 'false';

// Id of the timer of the setInterval() needed to call SudoQual2 jobs until 303 response
window.sudoqual2_interval_id = '';

// Activates epossible events on the homepage
// If at least a lastname as search parameter, activates the main_search_preparation() function
$(document).ready(function() {

    $('#search').show();

    $.toast({
        text: 'Lancer une recherche',
        icon: 'info',
        position: 'mid-center',
        allowToastClose: false,
        hideAfter: false
    })

    // reset
    firstname = '';
    lastname = '';
    $('#search_firstname').val('');
    $('#search_lastname').val('');
    $('#gobal_header_references_count').text('');


    // no authentication system : hides the login button
    if (!auth_selected) {
        $('#global_buttons_login').hide();
    }


    // if url search params non empty, launches the search preparation
    firstname = urlParam('firstname');
    lastname = urlParam('lastname');
    if ( lastname != null ) {                           // ok if no first name
    //if ( firstname != null && lastname != null ) {
        $('#search_firstname').val(firstname);
        $('#search_lastname').val(lastname);
        main_search_preparation();
    }


    // click on logo to reinits the page
    $( "#paprika_logo" ).click(function(event) {
        event.preventDefault();
        if ($('.ra_wrap').length > 0) {
            search_yes_or_no("Souhaitez-vous lancer une nouvelle recherche ? <br>Vous perdrez vos actions non enregistrées.");


            /*var go_to_homepage_dialog_box = '<div id="go_to_homepage" title="Souhaitez-vous revenir à la page d\'accueil ?"><p><span>Vous perdrez vos actions non enregistrées.</span></p></div>';
            $('body').append(go_to_homepage_dialog_box);

            $("#go_to_homepage").dialog({
                resizable: false,
                height: "auto",
                width: 800,
                height: 300,
                position: {my: "center", at: "center"},
                modal: true,
                open: function (event, ui) {
                    document.querySelector("body").style.overflow = "hidden";   // disable window scroll
                },
                close: function (event, ui) {
                    document.querySelector("body").style.overflow = "auto";   // enable window scroll
                },
                buttons: {
                    "Ok, je continue": function () {
                        $(this).dialog("close");
                        $("#go_to_homepage").remove();
                        $.toast().reset('all');
                        $('#veil').hide();
                        $('#search_firstname').val('');
                        $('#search_lastname').val('');
                        partition_clean();
                        $.toast({
                            text: 'Lancer une recherche',
                            icon: 'info',
                            position: 'mid-center',
                            allowToastClose: false,
                            hideAfter: false
                        })
                    },
                    "Merci, je renonce": function () {
                        $(this).dialog("close");
                        $("#go_to_homepage").remove();
                    }
                }
            });*/
        }
    });

    // Fires the search
    $( "#search_go" ).click(function(event) {
        event.preventDefault();
        main_search_preparation();
    });
    // After dialog box, empties the page and the form
    $( "#search_new" ).click(function(event) {
        search_yes_or_no("Annuler la recherche ?");
    });

    $('#search_firstname,#search_lastname').keypress(function(event) {
        //console.log('clavier touche 13');
        if (event.keyCode == 13 || event.which == 13) {
            main_search_preparation();
        }
    });

    $( "#login_display" ).click(function(event) {
        event.preventDefault();
        login_display();
    });

    // Browser alert before closing or reloading the page (tab or browser)
    window.addEventListener('beforeunload', (event) => {    // @todo ?? ?? pq pas utiliser search_yes_or_no() ????
        // Cancel the event as stated by the standard.
        event.preventDefault();
        // Chrome requires returnValue to be set.
        event.returnValue = '';
    });

    // Tooltips generalconfig
    $( document ).tooltip({
        show: { delay: 250, duration: 0}
    });
    // Removes remanent tooltips by any click : https://stackoverflow.com/questions/19266886/jquery-tooltip-not-disappearing
    $( document ).click(function() {
        $('.ui-tooltip').remove();
    });

});

// Main
// if search confirmed by user, calls the main_search() fucntion
window.main_search_preparation = function() {

    $('#console').children('samp').html('');
    $.toast().reset('all');
    $( "#search_new" ).hide();

    // If a partition is already displayed, asking the user before reload. If not, launch search
    if ($('.ra_wrap').length > 0) {

        search_yes_or_no("Souhaitez-vous lancer une nouvelle recherche ? <br>Vous perdrez vos actions non enregistrées.", "searchform");
    }
    else {
        main_search();
    }
};

// Main search because there is also a background search (less strict than the main one).
// The background search is used to populate the appellations selector, for the user to select more or less appellations
window.main_search = function() {
    //console.log('FUNCTION main_search *****************************************');

    // resets
    partition_clean();

    //  Object that contains all the information about RCs and RAs (links and properties)
    allReferences = {};

    // counts RCs (for checking if all RCs have been called, with success or not)
    window.rcs_toload = 0;

    //
    /*window.ra_search_main_count = 0;
    window.ra_search_background_count = 0;
    window.rc_search_main_count = 0;
    window.rc_search_background_count = 0;*/
    //
    /*window.ra_search_main_done = 'not launched';
    window.ra_search_background_done = 'not launched';
    window.rc_search_main_done = 'not launched';
    window.rc_search_background_done = 'not launched';*/

    // new 14/08/2025
    window.ra_running_searches = [] // RA searches currently running
    window.rc_running_searches = [] // RC searches currently running


    // search criteria from the form values ( via user input or url params )
    lastname = $('#search_lastname').val().trim();
    firstname = $('#search_firstname').val().trim();

    // resets appellations_with_check_status
    //appellations_with_check_status = {};



    // ACT @TODO expressions régulières pour empêcher injection de code ??
    if (lastname == '') {        // TODO ce contrôle ne devrait pas être fait en amont ?
        $('#veil').show();
        $.toast({
            text: 'Saisir au moins un nom',
            icon: 'error',
            position: 'mid-center',
            allowToastClose: true,
            hideAfter: false,
            loader: false,
            beforeShow: function () {
                $('#veil').show();
            },
            afterHidden: function () {
                $('#veil').hide();
            }
        });
        //setTimeout(function() {$('#veil').hide();}, 5000);
    }
    else {
        // Adds search param to the URL
        var search_params = '?lastname=' + lastname + '&firstname=' + firstname;
        // keeps other params in url
        if (extra_rc_databases.length != 0) {
            search_params = search_params + '&sources=' + extra_rc_databases.join();
        }
        if ( nondefault_ra_databases.length != 0) {
            search_params = search_params + '&targets=' + nondefault_ra_databases.join();
        }

         if (ppns_focus.length != 0) {
            search_params = search_params + '&ppns=' + ppns_focus.join();
         }

        if (save_file == 'ok') {                                // TODO à supprimer
            search_params = search_params + '&save_file=ok';
        }
        /* pour l'instant, on ne veut pas montrer ces params à l'utilisateur
        if (ra_profileSearch != null) {
            search_params = search_params + '&ra_profileSearch='+ra_profileSearch;
        }
        if (rc_profileSearch != null) {
            search_params = search_params + '&rc_profileSearch='+rc_profileSearch;
        }
        */
        history.pushState(null, null, search_params);

        //
        document.title = 'Paprika : ' + lastname + ', ' + firstname;

        // displays #orphanbox
        //$('#orphanbox').show();
        // resets, if a focus event has opacified the orphanbox
        //$('#orphanbox').css('opacity', '1');

        $.toast({
            text: 'Recherche en cours ...',
            icon: 'info',
            position: 'mid-center',
            allowToastClose: false,
            hideAfter: false
        })

        // If url param 'targets' is empty (= nondefault_ra_database array empty), searches in the default RA database
        // If not, searches in each value of the param 'targets'

        if (nondefault_ra_databases.length == 0) {
            var function_to_call = default_ra_database + '_ra_search';                  // ex : idref
            window[function_to_call](lastname, firstname, ra_profileSearch);
        }
        else {
            $(nondefault_ra_databases).each(function (i, ra_database) {
                console.log(ra_database)
                var function_to_call = ra_database + '_ra_search';
                console.log(function_to_call)
                window[function_to_call](lastname, firstname, ra_profileSearch);
            });
        }


        // searches for default database RC

        var function_to_call = default_rc_database + '_rc_search';                      // ex : sudoc
        console.log(function_to_call)
        window[function_to_call](lastname, firstname, rc_profileSearch);
        // For each extra_rcs_db, call {extra_rcs_db name}_partition_call
        if (extra_rc_databases.length != 0) {
            console.log('**')
            console.log(typeof extra_rc_databases)
            $(extra_rc_databases).each(function (i, db){
                console.log(db)
                var function_to_call = db + '_rc_search';                               //ex : hal
                console.log(function_to_call)
                window[function_to_call](lastname, firstname, rc_profileSearch);  // 3rd param useful ?
            });
        }


    }

}

//@todo mieux gérer erreurs
/*window.ra_response_handle = function (response) {
    console.log('FUNCTION ra_response_handle()')
    $.toast().reset('all');
    if (response[0] == 'ko') {
        console.log('Partition call error');
        $.toast({
            text: 'La recherche n\'a pas abouti : '+escape_html(response[1]),
            icon: 'error',
            position: 'mid-center',
            allowToastClose: true,
            hideAfter: false,
            loader: false,
            beforeShow: function () {
                $('#veil').show();
            },
            afterHidden: function () {
                $('#veil').hide();
            }
        })
    }
    else if (response.count != 0) {

        //var data = response.ids;

        //partition_build_ui(data);
        var orphanbox = $('#orphanbox');
        orphanbox.show();
        // resets, if a focus event has opacified the orphanbox
        orphanbox.css('opacity', '1');

        // Sudoqual buttons
        if ( connected =='ok') {
            $('#sudoqual2_button').show();
            if ( login_type == 'vip' ) {
                $('#sudoqual2_clusters_button').show();
                $('#sudoqual2_benchmark_button').show();
            }
            else {
                $('#sudoqual2_clusters_button').hide();
                $('#sudoqual2_benchmark_button').hide();
            }
        }
        else {
            $('#sudoqual2_button').hide();
            $('#sudoqual2_clusters_button').hide();
            $('#sudoqual2_benchmark_button').hide();
        }

        // list of RA
        //var ras_array = data.targets;

        $( "#search_new" ).show();
        // activates the .global_buttons
        partition_events_attach()

        console.log(response[1]);
        // for each RA
        $.each(response[1].ids, function(i, ra) {
            //console.log(ra);
            // @todo utiliser this ?
            var ra_id = ra.ppn;
            console.log('- RA : ' + ra_id);
            ra_build_and_display(ra_id, default_ra_database);
            $('.ra_checkbox').hide();
        });
        // activates the .ra events
        ra_events_attach()
        //

        references_count_display();

        // gets RA attribute (async)
        $( ".ra" ).slice(1).each(function() {
            var ra_id = $(this).attr("id");
            reference_attributes_load(ra_id, 'ra');
        });


    }
}*/

// Launch a search : yes or no ?



window.search_yes_or_no = function(message, origin) {
    $("#validation_dialog_box").html(message);
    $("#validation_dialog_box").dialog({
        resizable: false,
        modal: true,
        title: "OUI ou NON",
        height: 400,
        width: 450,
        classes: {
            "ui-dialog": "dialog_search_yes_or_no"
        },
        // In case the impossible RAs of this RC are currently opacified
        // (we force the removing of this style because the dialog box opening prevents the mouseout)
        open: function( event, ui ) {
            document.querySelector("body").style.overflow = "hidden";   // disable window scroll
        },
        close : function( event, ui ) {
            document.querySelector("body").style.overflow = "auto";   // enable window scroll
        },
        buttons: {
            "Oui": function () {
                $(this).dialog('close');
                event.preventDefault();
                $.toast().reset('all');
                // TODO mais ce n'est pas une fonction seulement pour l'appellation selector !!!!
                $('.ui-dialog-content').dialog('close') // close all dialogs (above all for the appellations selector)

                $('#veil').hide();
                partition_clean();

                // if the user uses the search form to launch a new search
                if (origin == 'searchform'){
                    main_search_preparation();
                }
                // other origins : from the appellations selector
                else {                              // TODO plutôt appeler une fonction a
                    $('#search_firstname').val('');
                    $('#search_lastname').val('');
                    // cancels current search if any
                    if (partition_ajax_call_main_search != '') {
                        partition_ajax_call_main_search.abort();
                    }
                    $.toast({
                        text: 'Lancer une recherche',
                        icon: 'info',
                        position: 'mid-center',
                        allowToastClose: false,
                        hideAfter: false
                    })
                }
            },
            "Non": function () {
                $(this).dialog('close');
                event.preventDefault();
                $.toast().reset('all');
                // if a dialog is already open (hence with the veil displayed), do not hide the veil after clicking "no"
                // at least relevant for this case : new search from the appellations selector
                if ( $(".ui-dialog-content").is(':visible') == false ){
                    $('#veil').hide();
                }
            }
        }
    });
};


//
window.login_display = function() {
    $.toast().reset('all');
    if (!auth_selected) {
        $.toast({
            text: "Cette version de Paprika ne permet pas d'enregistrer les liens.",
            icon: 'info',
            position: 'mid-center',
            allowToastClose: true,
            hideAfter: false,
            loader: false
        });
        return;
    }
    //$('#veil').show();
    var text = '<form id="login_form">';
    text += '<input id="paprika_account" type="text" placeholder="Login">';
    text += '<input id="paprika_password" type="password" placeholder="Mot de passe">';
    text += '<span id="login_button" class="global_button" title="Se connecter"><i class="material-icons">done</i></span>'
    text += '</form>';
    $.toast({
        heading: 'S\'authentifier avec ' + auth_selected,
        text: text,
        hideAfter: false,
        allowToastClose: true,
        icon: 'info',
        position: 'mid-center',
        beforeShow: function () {
            $('#veil').show();
        },
        afterHidden: function () {
            $('#veil').hide();
        }
    });
    //activates click
    $('#login_button').click(function(event){
        event.preventDefault();
        //ici il faut faire un appel dynamique en fonction de la 
        //database prioritaire déclarée dans config.js avec la variable authentication_default !!
        // dynamic call to the function related to the db
        var function_to_call = 'login_' + auth_selected;  // ex : login_mysource (see rc_database_auth_map)
        console.log(function_to_call) ;
        window[function_to_call]();
    })
    // Focus
    $( "#paprika_account" ).focus();
    // Enter Key
    $('#paprika_account, #paprika_password').keypress(function(event) {
        //console.log('clavier touche 13');
        if (event.keyCode == 13 || event.which == 13) {
            // dynamic call to the function related to the db
            var function_to_call = 'login_' + auth_selected ;  // ex : login_mysource (see rc_database_auth_map)
            console.log(function_to_call) ;
            window[function_to_call]();
        }
    });
};
window.logout_display = function() {
    $.toast().reset('all');
    $.toast({
        heading: 'Se déconnecter ?',
        text: '<span id="logout_yes">oui</span><span id="logout_no">non</span>',
        hideAfter: false,
        allowToastClose: false,
        icon: 'warning',
        position: 'mid-center',
        beforeShow: function () {
            $('#veil').show();
        },
        afterHidden: function () {
            $('#veil').hide();
        }
    });
    $('#logout_yes').click(function(event){
        event.preventDefault();
        window['logout_' + auth_selected]();
    });
    $('#logout_no').click(function(event){
        event.preventDefault();
        $.toast().reset('all');
        $('#veil').hide();
    })
};




//Effects of a successful login
window.login_success_effects = function() {

    connected = 'ok';

    $('#connected_account').html(login);
    $('#connected_account').show();

    $.toast().reset('all');
    var text = 'Connecté(e) avec ' + auth_selected + ' en tant que ' + escape_html(login);
    $.toast({
        text: text,
        hideAfter: 2000,
        icon: 'success',
        position: 'mid-center',
        loader: false,
        beforeShow: function () {
            $('#veil').show();
        },
        afterHidden: function () {
            $('#veil').hide();
        }
    });

    $('#login_display').hide();
    $('#logout_display').show();
    $('#logout_display').click(function(event) {
        event.preventDefault();
        logout_display();
    });


    // Global buttons
    // sudoqual2 button visibility depending on the default setting
    // if sudoqual2_button_default_visibility == true, the button is already shown
    // otherwise, it is shown only after login
    // this setting is set in config.js
    if (sudoqual2_button_default_visibility == true) {
        console.log('sudoqual2 button already visible');
    }
    else {          
        $('#sudoqual2_button').show();  
    }
}




//Effects of a successful logout
window.logout_success_effects = function() {
    connected = 'ko';
    $('#connected_account').hide();
    var text = 'Vous êtes déconnecté(e)';
    $.toast({
        text: text,
        icon: 'success',
        position: 'mid-center',
        hideAfter: 1000,
        loader: false,
        beforeShow: function () {
            $('#veil').show();
        },
        afterHidden: function () {
            $('#veil').hide();
        }
    });
    $('#login_display').show();
    $('#logout_display').hide();
    //$('#veil').hide();
    // sudoqual2 button visibility depending on the default setting
    // if sudoqual2_button_default_visibility == true, always shows the button
    // this setting is set in config.js
    if (sudoqual2_button_default_visibility == true) {
        $('#sudoqual2_button').show();  // ce qui est déjà le cas
    }
    else {          
        $('#sudoqual2_button').hide();  
    }   
    $('#sudoqual2_clusters_button').hide();
    $('#sudoqual2_benchmark_button').hide();
}

window.logout_failure_effects = function(error) {
    $.toast({
        text: error,
        icon: 'error',
        allowToastClose: true,
        position: 'mid-center',
        loader: false,
        allowToastClose: true,
        hideAfter: false
    });
}

window.login_failure_effects = function(error) {
    $.toast({
        text: error,
        icon: 'error',
        allowToastClose: true,
        position: 'mid-center',
        loader: false,
        allowToastClose: true,
        hideAfter: false
    });
    // if connexion impossible, login var  is reset to null
    login = null;
    login_type = null;    
}

// Generates an HTML div for stats info inside the History page
// Regenerated at each link update, creation, validation and invalidation
window.history_statistics = function() {

    $('#history_stats').remove(); // deletes the previous stats div

    const allReferences_list = Object.values(allReferences);

    // initial RA is not "orphanbox"
    const corrected_links = allReferences_list.filter( item => item.referenceType === "rc").filter( item => item.rcrainitial != "orphanbox").filter( item => item.rcradatabase != item.rcrainitial).length;
    // initial RA is orphanbox
    const created_links = allReferences_list.filter( item => item.referenceType === "rc").filter( item => item.rcrainitial === "orphanbox").filter( item => item.rcradatabase != item.rcrainitial).length;

    // just validated or unvalidated links (without creation or correction)
    const validated_links = allReferences_list.filter( item => item.referenceType === "rc").filter( item => item.validated === "ok").filter( item => item.rcranow === item.rcradatabase).filter( item => item.rasaved != "ok").length;    // confirmed where it is (a moved RC is a correction, not a validation)
    const unvalidated_links = allReferences_list.filter( item => item.referenceType === "rc").filter( item => item.validated === "ko").filter( item => item.rasaved != "ok").length;

    // count orphans (before and after user actions)
    const initial_orphan_rc_count = allReferences_list.filter( item => item.referenceType === "rc").filter( item => item.rcrainitial === "orphanbox").length;
    const now_orphan_rc_count = allReferences_list.filter( item => item.referenceType === "rc").filter( item => item.rcrainitial === "orphanbox").filter( item => item.rcradatabase === "orphanbox").length;



    var history_stats = '';
    history_stats = history_stats + '<div id="history_stats">';
    history_stats = history_stats + '<div id="history_stats_actions">';
    history_stats = history_stats + '<span>Bilan des actions :</span>';
    history_stats = history_stats + '<ul>';
    history_stats = history_stats + '<li id="corrected_links_count"><span class="history_stats_links_count">'+corrected_links+'</span> lien(s) corrigé(s)</li>';
    history_stats = history_stats + '<li id="created_links_count"><span class="history_stats_links_count">'+created_links+'</span> lien(s) créé(s)</li>';
    history_stats = history_stats + '<li id="validated_links_count"><span class="history_stats_links_count">'+validated_links+'</span> lien(s) validé(s)</li>';
    history_stats = history_stats + '<li id="unvalidated_links_count"><span class="history_stats_links_count">'+unvalidated_links+'</span> lien(s) invalidé(s)</li>';
    history_stats = history_stats + '</ul>';
    history_stats = history_stats + '</div>';
    history_stats = history_stats + '<div id="history_stats_dbstate">';
    history_stats = history_stats + '<span>Nombre de points d\'accès non liés :</span>';
    history_stats = history_stats + '<ul>';
    history_stats = history_stats + '<li id="initial_orphan_links_count">Avant : <span class="history_stats_links_count">'+initial_orphan_rc_count+'</span></li>';
    history_stats = history_stats + '<li id="now_orphan_links_count">Après : <span class="history_stats_links_count"></span>'+now_orphan_rc_count+'</li>';
    history_stats = history_stats + '</ul>';
    history_stats = history_stats + '</div>';
    history_stats = history_stats + '</div>';

    return history_stats;
}

window.history_useraction_checks_ui = function() {
    var checks_html = '';
    checks_html += '<div id="history_useraction_checks">';
    //checks_html += '<div><input class="history_useraction_check" type="checkbox" id="all_check">';
    //checks_html += '<label for="all_check">Tout ou rien</label></div>';
    checks_html += '<div><input class="history_useraction_check" type="checkbox" checked id="to_update_check">';
    checks_html += '<label for="to_update_check">Liens à enregistrer</label></div>';
    checks_html += '<div><input class="history_useraction_check" type="checkbox" checked id="to_create_check">';
    checks_html += '<label for="to_create_check">Liens à établir</label></div>';
    checks_html += '<div><input class="history_useraction_check" type="checkbox" checked id="to_validate_check">';
    checks_html += '<label for="to_validate_check">Validation/invalidation à enregistrer</label></div>';
    checks_html += '<div><input class="history_useraction_check" type="checkbox" checked id="done_check">';
    checks_html += '<label for="done_check">Déjà enregistré</label></div>';
    checks_html += '<div><input class="history_useraction_check" type="checkbox" checked id="error_check">';
    checks_html += '<label for="error_check">Anomalies</label></div>';
    checks_html += '</div>';

    return checks_html;
}

function download_csv(csv, filename) {
    var csvFile;
    var downloadLink;

    // CSV FILE
    csvFile = new Blob([csv], {type: "text/csv"});

    // Download link
    downloadLink = document.createElement("a");

    // File name
    downloadLink.download = filename;

    // We have to create a link to the file
    downloadLink.href = window.URL.createObjectURL(csvFile);

    // Make sure that the link is not displayed
    downloadLink.style.display = "none";

    // Add the link to your DOM
    document.body.appendChild(downloadLink);

    // Lanzamos
    downloadLink.click();
}

function export_table_to_csv(html, filename) {
    // Paprika full ids are replaced by the original record ids (ex : idref123456789 => 123456789)
    const references_id_list = Object.keys(allReferences)
    let csv = [];
    const rows = document.querySelectorAll("table tr");

    console.log(rows[0])

    for (var i = 0; i < rows.length; i++) {
        let row = [];
        const cols = rows[i].querySelectorAll("td, th");
        console.log(row)
        for (var j = 0; j < cols.length; j++){
            const col_value = cols[j].innerText;
            const col_value_firstToken = col_value.split(" ")[0];   // the id before the appellation
            if (references_id_list.includes(col_value_firstToken) & j != 0){               // exception pour la première colonne : on garde l'id complet (car on l'id d doc plus loin)
                const record_id = allReferences[col_value_firstToken].features.record_id
                row.push(record_id);
            }
            else {
                row.push(col_value);;
            }
        }

        csv.push(row.join("\t"));
    }

    // Download CSV
    download_csv(csv.join("\n"), filename);
}


// attaches a click event to each checkbox that hide or show lines in history table according user action type (last column)
window.history_useraction_checks_events = function() {
    $("#to_update_check").click(function() {
        history_show_hide('to_update_check');
    });
    $( "#to_create_check" ).click(function() {
        history_show_hide('to_create_check');
    });
    $( "#to_validate_check" ).click(function() {
        history_show_hide('to_validate_check');
    });
    $( "#done_check" ).click(function() {
        history_show_hide('done_check');
    });
    $( "#error_check" ).click(function() {
        history_show_hide('error_check');
    });
}
// hides or shows lines in history table
window.history_show_hide = function(user_action) {
    var line = 'tr.'+user_action;
    if( $("#"+user_action).is(':checked') ){
        $(line).show();
    }
    else {
        $(line).hide();
    }
}




// @todo déplacer ailleurs + refactor
// Opens the history table > possibility to save changes to the RC database (ex: Sudoc)
window.history_open = function() {
    //console.log('FUNCTION history_open()');
    //console.log('history_call');

    // le référentiel des RA
    let ras_db = "";
    if (nondefault_ra_databases.length == 0) {
        ras_db = default_ra_database ;                  // ex : idref
    }
    else {
        ras_db = nondefault_ra_databases[0]             // on prend la première, car en principe un seul référentiel de RAs dans l'interface
    }

    // (re)initializes the History window
    // builds an empty table
    var history_html = '';
    history_html += '<div id="history">';
    history_html += '<a href="#" id="history_close"><i class="material-icons">close</i></a>';
    history_html += '<div id="history_title_export"><h2 id="history_title">Bilan '+updatable_rc_databases.join(', ')+'</h2><button id="history_export_button">Exporter</button></div>';
    history_html += history_statistics();   // generated the stats div
    history_html += history_useraction_checks_ui(); // generated checkboxes
    history_html += '<table id="history_table" class="display">' +
        '<thead id="history_table_header"><tr id="history_table_header_tr">' +
        '<th class="history_rc_id">Point d\'accès</th>' +
        '<th class="history_rc_appellation">Appellation</th>' +
        '<th class="history_rc_title">Document</th>' +
        '<th class="history_rc_doc_id">Document id</th>' +
        '<th class="history_rc_rainitial">Autorité liée initialement ('+ras_db+')</th>' +
        '<th class="history_rc_radatabase">Autorité liée actuellement ('+ras_db+')</th>' +
        '<th class="history_rc_raselected">Autorité choisie par vous ('+ras_db+')</th>' +
        '<th class="history_rc_rarejected">Autorité rejetée par vous ('+ras_db+')</th>' +
        '<th class="history_rc_racomputed">Autorité choisie par Qualinka ('+ras_db+')</th>' +
        '<th class="history_rc_raimpossible">Autorité(s) rejetée(s) par Qualinka ('+ras_db+')</th>' +
        '<th class="history_rc_useraction">Votre action</th>' +
        '</tr></thead>' +
        '<tbody id="history_body"></tbody>' +
        '</table>' +
        '</div>';
    //history_html += '</div>';
    //history_html = history_html + '</tbody></table></div>';
    $("body").append(history_html);

    history_useraction_checks_events(); // activates events attached to checkboxes

    // to export the table in csv
    document.querySelector("#history_export_button").addEventListener("click", function () {
        var html = document.querySelector("#history_table").outerHTML;
        var export_filename = "paprika_export_"+firstname+"_"+lastname;
        export_table_to_csv(html, export_filename);
    });

    $(".rc").removeClass('blink');

    // For each RC, updates the history table
    $('.rc:visible').each(function() {
        //console.log('******');
        var rc_id = $(this).attr('id');
        const rc_db = allReferences[rc_id].db; 
        rc_save(rc_id, 'history', rc_db);
    });




    $( "#history_close" ).click(function(event) {
        event.preventDefault();
        $("#history").remove();
        $.toast().reset('all');
        $('#veil').hide();
        $("#jauge").show();
        $("#global_header").show();
        $("#wrapper").show();
        $("#global_container").show();
    });

    // Sort
    /*
     $('#history tr.history_row').each(function(i, row) {
     var useraction = $(this).children('td.history_rc_useraction').html();
     //console.log(useraction);
     if ( useraction == '<span>Lien à établir</span>'){
     //console.log('OK');
     }
     else {
     //console.log('KO');
     //console.log(row);
     $('#history_table_header').after(row);
     }
     });
     */

    // no table and no checkboxes if no action to do
    if ( $('td.history_rc_useraction').length == 0 ){
        $('#history_table').hide();
        $('#history_useraction_checks').hide();
        $('#veil').show();
        $.toast({
            text: 'Aucune action à effectuer pour l\'instant',
            icon: 'success',
            position: 'mid-center',
            loader: false,
            hideAfter: 2000
        });
        $('#veil').hide();
    }

    $("#jauge").hide();
    $("#global_header").hide();
    $("#wrapper").hide();
    $("#global_container").hide();

    // empties the #console
    $('#console').children('samp').html('');
};

// This function indicates which actions on a RC are possible and which message to display according to several parameters :
// save the link, save a validation, an invalidation
// mode parameter : via right click ('rclick') or history ('history')
window.rc_save = function(rc_id, mode, rc_db) {
    console.log('FUNCTION rc_save()');
    console.log('rc_id: '+rc_id);
    console.log('db: '+rc_db);

    // This version saves nothing : on right click, tells it for a Sudoc RC the user has modified
    if (mode == 'rclick' && rc_db == 'sudoc' && !updatable_rc_databases.includes(rc_db) && allReferences[rc_id].userset) {
        $('#rc_save_rclick_info').html('<span>La modification dans le Sudoc est désactivée dans cette version de Paprika.</span>').after('<hr>');
    }

    // if the RC db is one of the updatable databases
    // Else do nothing because no update possible
    if (updatable_rc_databases.includes(rc_db)) {        

    var login = getCookie('login');

    var search_appellation = lastname + ', ' + firstname;

    const rc = allReferences[rc_id];

    var rc_recordid = rc_id.split('-')[0];
    var rc_appellation = rc.features.appellation;
    var nom = rc_appellation.split(',')[0];
    var prenom = appellation_firstname_get(rc_appellation); // '' if no firstname
    var db = rc.db;    // db as variable to call dynamically the function related to a specific db

    var rc_validated = rc.validated;
    console.log('. rc_validated: ' + rc_validated);

    // le référentiel des RA
    let ras_db = "";
    if (nondefault_ra_databases.length == 0) {
        ras_db = default_ra_database ;                  // ex : idref
    }
    else {
        ras_db = nondefault_ra_databases[0]             // on prend la première, car en principe un seul référentiel de RAs dans l'interface
    }


    //var rc_ranow = rc_jq_object.closest('.ra').attr('id');
    let rc_ranow = rc.rcranow
    console.log('. rc_ranow: '+rc_ranow);
    if (rc_ranow == 'orphanbox') {
        rc_ranow = '';
    }
    var rc_ranow_rawid = rc_ranow.replace(ras_db, "");


    var rc_rainitial = rc.rcrainitial;
    console.log('. rc_rainitial: '+rc_rainitial);
    if (rc_rainitial == 'orphanbox') {
        rc_rainitial = '';
    }
    var rc_rainitial_rawid = rc_rainitial.replace(ras_db, "")


    var rc_radatabase = rc.rcradatabase;
    console.log('. rc_radatabase: '+rc_radatabase);
    if (rc_radatabase == 'orphanbox') {
        rc_radatabase = '';
    }
    var rc_radatabase_rawid = rc_radatabase.replace(ras_db, "")


    var rc_racomputed = rc.rcracomputed;
    var rc_racomputed_rawid = rc_racomputed.replace(ras_db, "");
    /*
    var rc_racomputed_appellation = '';
    // if no computed link, value = ''
    if (rc_racomputed == '') {
        rc_racomputed = '';
        rc_racomputed_appellation = '';
    }
    else {
        rc_racomputed_appellation = allReferences[rc_racomputed].preferedform;
    }
    */

    //console.log('. rc_racomputed : '+rc_racomputed);
    //console.log('. rc_racomputed_appellation : '+rc_racomputed_appellation);

    // special logic for impossibleLinks because there can be more than one of them : concatenated ids in the same cell (blank as separator)
    // TODO afficher warning si contradiction avec impossibles
    var rc_rasimpossible = rc.impossibleLinks;  //array
    var rc_rasimpossible_raw = rc_rasimpossible.map((x) => x.replace(ras_db, ""));
    var rc_rasimpossible_html = ''
    if (rc_rasimpossible == null) {
        rc_rasimpossible_html = '';
    }
    else {
        rc_rasimpossible_html = '<div class="rasimpossible_cell">' + rc_rasimpossible_raw.join(' ') + '</div>'
    }

    var rc_rasaved = rc.rasaved;
    console.log('. rc_rasaved : '+rc_rasaved);

    // RC without any link to RA => Find the right RA or create it
    if (rc_ranow ==  '') {
        if (mode == 'history') {
            console.log('.. Tjs dans Orphanbox');
            history_ui(rc_id);
            var history_row = $('#history_' + rc_id);
            history_row.children('.history_rcrainitial').html('<span></span>');
            history_row.children('.history_rc_radatabase').html('<span></span>');
            history_row.children('.history_rc_raselected').html('<span></span>');
            history_row.children('.history_rc_rarejected').html('<span></span>');
            history_row.children('.history_rc_racomputed').html('<span>' + rc_racomputed_rawid + '</span>');
            history_row.children('.history_rc_raimpossible').html(rc_rasimpossible_html);
            history_row.children('.history_rc_useraction').html('<span>Lien à établir</span>');
            history_row.removeClass("to_validate_check done_check error_check to_update_check").addClass('to_create_check');
        }
        else if (mode == 'rclick' ){
            // nothing to show ?
        }
    }
    // In case of new RA (before creation in RA db)
    else if ( $('#'+rc_ranow).hasClass('new_ra') ) {
        console.log('.. Cette RC est dans une nouvelle RA pas encore créée dans IdRef');
        console.log('mode : '+mode);
        var message = "Enregistrement impossible : la nouvelle autorité doit d\'abord être créée dans IdRef.";
        if (mode == 'history') {
            history_ui(rc_id);
            var history_row = $('#history_' + rc_id);
            history_row.children('.history_rc_rainitial').html('<span>' + rc_rainitial_rawid + '</span>');
            history_row.children('.history_rc_radatabase').html('<span>' + rc_radatabase_rawid + '</span>');
            // no selected RA
            history_row.children('.history_rc_raselected').html('<span>' + rc_ranow_rawid + '</span>');
            history_row.children('.history_rc_rarejected').html('<span></span>');
            history_row.children('.history_rc_racomputed').html('<span>' + rc_racomputed_rawid + '</span>');
            history_row.children('.history_rc_raimpossible').html(rc_rasimpossible_html);
            history_row.children('.history_rc_useraction').html('<span>'+message+'</span>');
            history_row.removeClass("to_validate_check done_check to_update_check to_create_check").addClass('error_check');
        }
        else if (mode == 'rclick' ){
            $('#rc_save_rclick_info').html('<span>'+message+'</span>').after('<hr>');
        }
    }
    // No Link to save in Sudoc because current link is unvalidated by user => Find the right RA or create it
    // or validate the RA
    else if (rc.validated == "ko") {
        console.log('.. Le user a invalidé le lien courant sans déplacer');
        if (mode == 'history') {
            history_ui(rc_id);
            var history_row = $('#history_' + rc_id);
            history_row.children('.history_rc_rainitial').html('<span>' + rc_rainitial_rawid + '</span>');
            history_row.children('.history_rc_radatabase').html('<span>' + rc_radatabase_rawid + '</span>');
            // no selected RA
            history_row.children('.history_rc_raselected').html('<span></span>');
            history_row.children('.history_rc_rarejected').html('<span>' + rc_ranow_rawid + '</span>');
            history_row.children('.history_rc_racomputed').html('<span>' + rc_racomputed_rawid + '</span>');
            history_row.children('.history_rc_raimpossible').html(rc_rasimpossible_html);
        }
        var message = 'Contradiction du lien (non enregistrée).';
        if (mode == 'history') {
            history_row.children('.history_rc_useraction').html('<span>'+message+'</span>');
            history_row.removeClass("to_update_check done_check error_check to_create_check").addClass('to_validate_check');
        }
        if (mode == 'rclick' ){
            $('#rc_save_rclick_info').html(message).after('<hr>');
        }
    }
    else if ( rc_rasaved != "neutral" && rc_radatabase ==  rc_ranow ) {
        //console.log('>> dans History');
        console.log('.. L\'enregistrement a déjà été effectué ou tenté');
        if (mode == 'history') {
            history_ui(rc_id);
            var history_row = $('#history_' + rc_id);
            history_row.children('.history_rc_rainitial').html('<span>' + rc_rainitial_rawid + '</span>');
            history_row.children('.history_rc_radatabase').html('<span>' + rc_radatabase_rawid + '</span>');
            history_row.children('.history_rc_raselected').html('<span class="history_grey">' + rc_radatabase_rawid + '</span>');
            history_row.children('.history_rc_rarejected').html('<span></span>');
            history_row.children('.history_rc_racomputed').html('<span>' + rc_racomputed_rawid + '</span>');
            history_row.children('.history_rc_raimpossible').html(rc_rasimpossible_html);
        }
        if (rc_rasaved == 'ok') {
            //console.log('... rasaved = ok');
            var message = 'Enregistrement déjà effectué.';
            if (mode == 'history') {
                history_row.children('.history_rc_useraction').html('<span>'+message+'</span>');
                //history_row.find('.history_rc_raselected, .history_rc_rarejected').addClass('history_RA_gray');
                history_row.removeClass("to_validate_check to_update_check error_check to_create_check").addClass('done_check');
            }
            if (mode == 'rclick') {
                $('#rc_save_rclick_info').html(message).after('<hr>');
            }
            /*
             if (rc_rainitial == '') {
             created_links = created_links + 1
             $('#created_links_count span').html(created_links);
             }
             else {
             corrected_links = corrected_links + 1
             $('#corrected_links_count span').html(corrected_links);
             }
             */
        }
        else if (rc_rasaved == 'nomodif') {
            //console.log('... rasaved = nomodif');
            var message = 'Enregistrement tenté mais rien à changer';
            if (mode == 'history') {
                $('#history_' + rc_id).children('.history_rc_useraction').html('<span>' + message + '</span>');
                history_row.removeClass("to_validate_check to_update_check error_check to_create_check").addClass('done_check');
            }
            if (mode == 'rclick') {
                $('#rc_save_rclick_info').html(message).after('<hr>');
            }
        }
        else if (rc_rasaved == 'error' || rc_rasaved == 'error_final') {    //'error_final' > ex : record to be updated in star, not in sudoc
            console.log('... rasaved = error or error_final');
            var message = escape_html(rc.dberror);
            if (mode == 'history') {
                $('#history_' + rc_id).children('.history_rc_useraction').html('<span>' + message + '</span>');
                history_row.removeClass("to_validate_check done_check to_update_check to_create_check").addClass('error_check');
            }
            if (mode == 'rclick') {
                $('#rc_save_rclick_info').html(message).after('<hr>');
            }
        }
        else {
            console.log('pb : ce cas ne devrait pas arriver');
        }
    }
    // current link is different from db link
    else if ( rc_radatabase !=  rc_ranow ) {
        console.log('.. Le user vient de déplacer une RC');
        if (mode == 'history') {
            history_ui(rc_id);
            var history_row = $('#history_' + rc_id);
            history_row.children('.history_rc_rainitial').html('<span>' + rc_rainitial_rawid + '</span>');
            history_row.children('.history_rc_radatabase').html('<span>' + rc_radatabase_rawid + '</span>');
            history_row.children('.history_rc_raselected').html('<span>' + rc_ranow_rawid + '</span>');
            history_row.children('.history_rc_rarejected').html('<span></span>');
            history_row.children('.history_rc_racomputed').html('<span>' + rc_racomputed_rawid + '</span>');
            history_row.children('.history_rc_raimpossible').html(rc_rasimpossible_html);
        }
        if (rc_rasaved == 'ok') {
            //console.log('... rasaved = ok');
            var message = "(à nouveau) Enregistrer la modification du lien.";
            if (mode == 'history') {
                history_row.children('.history_rc_useraction').html('<span>'+message+'</span><a href="#" id="' + rc_id + '_db_save" class="db_save"><i class="material-icons">save</i></a>');
                history_row.removeClass("to_validate_check done_check error_check to_create_check").addClass('to_update_check');
                $('#' + rc_id + '_db_save').click(function (event) {
                    event.preventDefault();
                    // dynamic call to the function related to the db
                    var function_to_call = db + '_update_link';
                    window[function_to_call](rc_id, rc_radatabase, rc_ranow, rc_racomputed);
                    //sudoc_correct_link(rc_id, rc_radatabase,rc_ranow, rc_racomputed);
                });
            }
            if (mode == 'rclick' ){
                $('#rc_save_rclick_info').html('<a href="#" id="' + rc_id + '_db_save" class="db_save"><i class="material-icons">save</i><span>'+message+' </span></a><hr>');
                $('#' + rc_id + '_db_save').click(function (event) {
                    event.preventDefault();
                    // dynamic call to the function related to the db
                    var function_to_call = db + '_update_link';
                    window[function_to_call](rc_id, rc_radatabase, rc_ranow, rc_racomputed);
                });
            }
        }
        else if (rc_rasaved == 'nomodif') {
            //console.log('... rasaved = nomodif');
            var message = 'Lors d\'un précédent essai la notice Sudoc n\'avait pas été modifiée.<br />Essayer à nouveau d\'enregistrer la modification du lien.';
            if (mode == 'history') {
                history_row.children('.history_rc_useraction').html('<span>' + message + '</span><a href="#" id="' + rc_id + '_db_save" class="db_save"><i class="material-icons">save</i></a>');
                history_row.removeClass("to_validate_check done_check error_check to_create_check").addClass('to_update_check');
            }
            if (mode == 'rclick') {
                $('#rc_save_rclick_info').html('<a href="#" id="' + rc_id + '_db_save" class="db_save"><i class="material-icons">save</i><span>'+message+' </span></a>').after('<hr>');
            }
            $('#'+rc_id+'_db_save').click(function(event) {
                event.preventDefault();
                // dynamic call to the function related to the db
                var function_to_call = db + '_update_link';
                window[function_to_call](rc_id, rc_radatabase,rc_ranow, rc_racomputed);
                //sudoc_correct_link(rc_id, rc_radatabase,rc_ranow, rc_racomputed);
            });
        }
        else if (rc_rasaved == 'error') {
            //console.log('... rasaved = error');
            var message = 'Cette notice Sudoc était en erreur : <br /><code>' + escape_html(rc.dberror) + '</code>.<br />Essayer à nouveau d\'enregistrer la modification du lien.'
            if (mode == 'history') {
                history_row.children('.history_rc_useraction').html('<span>'+message+'</span><a href="#" id="' + rc_id + '_db_save" class="db_save"><i class="material-icons">save</i></a>');
                history_row.removeClass("to_validate_check done_check to_update_check to_create_check").addClass('error_check');
            }
            if (mode == 'rclick') {
                $('#rc_save_rclick_info').html('<a href="#" id="' + rc_id + '_db_save" class="db_save"><i class="material-icons">save</i><span>'+message+' </span></a>').after('<hr>');
            }
            $('#'+rc_id+'_db_save').click(function(event) {
                event.preventDefault();
                // dynamic call to the function related to the db
                var function_to_call = db + '_update_link';
                window[function_to_call](rc_id, rc_radatabase,rc_ranow, rc_racomputed);
            });
        }
        // if final error : one must not propose a new try
        else if (rc_rasaved == 'error_final') {
            console.log('... rasaved = error_final');
            var message = escape_html(rc.dberror);
            if (mode == 'history') {
                history_row.children('.history_rc_useraction').html('<span>'+message+'</span>');
                history_row.removeClass("to_validate_check done_check to_update_check to_create_check").addClass('error_check');
            }
            if (mode == 'rclick') {
                $('#rc_save_rclick_info').html(message).after('<hr>');
            }
        }
        else {                                  // standard case : creation or modification of link in db
            //alert()
            var action = '';
            if (rc_radatabase == '') {          // if no link in database
                action = 'création';
            }
            else {
                action = 'modification';
            }
            var message = 'Enregistrer la '+action+' du lien. ';
            if (mode == 'history' ) {
                history_row.children('.history_rc_useraction').html('<span>'+message+'</span><a href="#" id="' + rc_id + '_db_save" class="db_save"><i class="material-icons">save</i></a>');
                history_row.removeClass("to_validate_check done_check error_check to_create_check").addClass('to_update_check');
            }
            if (mode == 'rclick' ){
                $('#rc_save_rclick_info').html('<a href="#" id="' + rc_id + '_db_save" class="db_save"><i class="material-icons">save</i><span>'+message+' </span></a>').after('<hr>');
            }
            $('#' + rc_id + '_db_save').click(function (event) {
                //alert()
                event.preventDefault();
                // dynamic call to the function related to the db
                var function_to_call = db + '_update_link';
                window[function_to_call](rc_id, rc_radatabase, rc_ranow, rc_racomputed);
            });
        }
    }
    else if ( rc.validated == "ok" ) {
        //console.log('.. Le user a validé le lien courant sans déplacer');
        if (mode == 'history') {
            history_ui(rc_id);
            var history_row = $('#history_' + rc_id);
            history_row.children('.history_rc_rainitial').html('<span>' + rc_rainitial_rawid + '</span>');
            history_row.children('.history_rc_radatabase').html('<span>' + rc_radatabase_rawid + '</span>');
            // no selected RA
            history_row.children('.history_rc_raselected').html('<span>' + rc_ranow_rawid + '</span>');
            history_row.children('.history_rc_rarejected').html('<span></span>');
            history_row.children('.history_rc_racomputed').html('<span>' + rc_racomputed_rawid + '</span>');
            history_row.children('.history_rc_raimpossible').html(rc_rasimpossible_html);
        }
        var message = 'Confirmation du lien (non enregistrée).';
        if (mode == 'history') {
            history_row.children('.history_rc_useraction').html('<span>'+message+'</span>');
            history_row.removeClass("to_update_check done_check error_check to_create_check").addClass('to_validate_check');
        }
        if (mode == 'rclick' ){
            $('#rc_save_rclick_info').html(message).after('<hr>');
        }
    }
    else {
        console.log('.. On ne fait rien');
    }

    // @todo afficher warning si contradiction avec impossibles
    // Adds warning message if contradiction between user choice and computation (if the RC is not in the orphanbox and a computed link exists)
    if ( rc_ranow != rc_racomputed && rc_ranow != '' && rc_racomputed ) {
        $('#history_' + rc_id).children('.history_rc_useraction').prepend('<span class="history_bold_message">Attention, vous n\'êtes pas d\'accord avec Qualinka !</span>  ');
    }

}
    else {
        console.log('.. La base de la RC n\'est pas modifiable ('+rc_db+') => on ne fait rien');
    }

}


window.history_ui = function(rc_id) {

    const rc = allReferences[rc_id];
    const rc_appellation = rc.features.appellation;
    const rc_title = rc.features.title;
    const rc_doc_id = rc.features.record_id;

    let history_row = '<tr class="history_row" id="history_'+rc_id+'">';
    history_row = history_row + '<td class="history_rc_id"><span>'+rc_id+'</span></td>';
    history_row = history_row + '<td class="history_rc_appellation"><span>'+escape_html(rc_appellation)+'</span></td>';
    history_row = history_row + '<td class="history_rc_title">'+escape_html(rc_title)+'</td>';
    history_row = history_row + '<td class="history_rc_doc_id">'+rc_doc_id+'</td>';
    history_row = history_row + '<td class="history_rc_rainitial"></td>';
    history_row = history_row + '<td class="history_rc_radatabase"></td>';
    history_row = history_row + '<td class="history_rc_raselected"></td>';
    history_row = history_row + '<td class="history_rc_rarejected"></td>';
    history_row = history_row + '<td class="history_rc_racomputed"></td>';
    history_row = history_row + '<td class="history_rc_raimpossible"></td>';
    history_row = history_row + '<td class="history_rc_useraction">';
    history_row = history_row + '</td>';
    history_row = history_row + '</tr>';

    $('#history_body').append(history_row);

    if ( login_type == 'coraut' || login_type == 'vip' ) {
        $('.history_rc_racomputed').show();
        $('.history_rc_raimpossible').show();
    }
    else {
        $('.history_rc_racomputed').hide();
        $('.history_rc_raimpossible').hide();
    }

};

window.partition_events_attach = function() {

    $("#ra_minimize").off();
    $("#ra_maximize").off();
    $( "#ra_minimize" ).click(function(event) {
        event.preventDefault();
        console.log('xxxxxxxxx')
        // minimizes only CSS with resize:vertical in CSS (= no RA with RC woth connector)
        $('div.ra_wrap:not(.noresizable)').css("height", "203");
        $('div.ra_wrap:not(.noresizable)').css("width", "440");
        $("#ra_minimize").hide();
        $("#ra_maximize").show();
    });
    $( "#ra_maximize" ).click(function(event) {
        event.preventDefault();
        $('.ra_wrap').css("height", "");
        $('.ra').each(function(i, ra) {         // restores the right width with ra_resize()
            var ra_id = $( this ).attr("id");
            ra_resize(ra_id);
        });
        $("#ra_maximize").hide();
        $("#ra_minimize").show();
    });

    $( "#sort_ra" ).off();
    $( "#sort_ra" ).click(function(event) {
        event.preventDefault();
        ra_sort_by_appellation();
    });

    $( "#appellations_selector" ).off();
    $( "#appellations_selector" ).show();
    $( "#appellations_selector" ).click(function(event) {
        event.preventDefault();
        appellations_selector('Sélectionner des appellations','');
    });

    sudoqual2_button_activates();

    sudoqual2_clusters_button_activates();

    $( "#sudoqual2_benchmark_button" ).off();
    $( "#sudoqual2_benchmark_button" ).click(function(event) {
        event.preventDefault();
        sudoqual2_benchmark_generate();
    });

    $( "#history_call" ).off();
    $( "#history_call" ).click(function(event) {
        event.preventDefault();
        history_open();
    });

}

window.sudoqual2_button_activates = function() {
    $( "#sudoqual2_button" ).off();
    $( "#sudoqual2_button" ).click(function(event) {
        event.preventDefault();
        sudoqual2_call();
        $( "#sudoqual2_button" ).off();  // button off until reponse received or fetch interrupted by user to prevent double click
    });
}

window.sudoqual2_clusters_button_activates = function() {
    $( "#sudoqual2_clusters_button" ).off();
    $( "#sudoqual2_clusters_button" ).click(function(event) {
        event.preventDefault();
        sudoqual2_clusters_call();
        $( "#sudoqual2_clusters_button" ).off();  // button off until reponse received or fetch interrupted by user to prevent double click
    });
}

window.ra_events_attach = function() {

    $('.ra_hint').off();
    $('.ra_hint').click(function () {
        var hint = $(this);
        ra_hint_prompt(hint);
    });

    //
    $('.ra_checkbox').off();
    $('.ra_checkbox').click(function () {
        var ra_id = $(this).attr("id").substring(0, 9);
        if ($(this).is(':checked')) {
            //console.log('RA checked : ' + ra_id);
            ra_focus();
        }
        else {
            //console.log('RA unchecked : ' + ra_id);
            ra_focus();
        }
    });
    //
    $(".ra_detail_button").off();
    $(".ra_detail_button").click(function (event) {
        event.preventDefault();
        $("*").removeClass('blink');

        var ra_id = $(this).closest('.ra').attr('id');
        //console.log('ra_id : ' + ra_id);

        ra_details_ui(ra_id);
        $('#' + ra_id + '_detail').addClass('detail_solo');
        ;

        // Opacify #ras, #orphanbox
        $('#ras, #orphanbox').fadeTo("fast", 0.33);

    });


    $(".ra_cloud_button_span").click(function (event) {
        event.preventDefault();
        $("*").removeClass('blink');

        var ra_id = $(this).closest('.ra').attr('id');
        //console.log('ra_id : ' + ra_id);

        $('#' + ra_id).fadeTo("fast", 0.2);

        $("#"+ra_id+"_cloud_ra_span").hide();
        $("#"+ra_id+"_cloud_off_ra_span").show().css("color", "red");

    });

    $(".ra_cloud_off_button_span").click(function (event) {
        event.preventDefault();
        $("*").removeClass('blink');

        var ra_id = $(this).closest('.ra').attr('id');
        //console.log('ra_id : ' + ra_id);

        $('#' + ra_id).fadeTo("fast", 1);

        $("#"+ra_id+"_cloud_off_ra_span").hide();
        $("#"+ra_id+"_cloud_ra_span").show();

    });


    //
    ra_sortable();
};

window.rc_events_attach = function() {
    $( ".rc" ).off(); // reinits
    //
    $( ".rc" ).dblclick(function(event) {
        event.preventDefault();
        $("*").removeClass('blink');
        var rc = $(this);
        var rc_id = rc.attr('id');
        //console.log('rc_id : '+rc_id);
        rc_details_ui(rc_id);
        $('#'+rc_id+'_detail').addClass('detail_solo');
        // Opacify #ras, #orphanbox
        $('#ras, #orphanbox').fadeTo( "fast", 0.33 );
    });
    //
    rc_all_attract();
    //
    rc_sortable();
    // compares initial partition and computed partition => colors + connections
    //initial_vs_computed();
    //
    colours_proportion();
    //
    $('.rc').contextmenu( function(e) {
        var rc_id
        // cuurentTarget => returns the element where event attached, even if the click pointed one of its child
        var target = e.currentTarget
        //console.log("Classe of the right-clicked element : " +e.currentTarget.className);
        rc_id = e.currentTarget.id;
        //console.log('e > target > id : '+rc_id);
        rc_contextmenu(rc_id,e);

        // disables default (browser) context menu
        return false;

    });

};

window.rc_content_build = function(rc_id, rcrainitial, rcradatabase, db, css_class) {
    var rc_content = '';

    var xx = 'xx'

    //rc_content = '<div id="' + rc_id + '" data-rcrainitial="'+rcrainitial+'" data-rcradatabase="'+rcradatabase+'" class="'+css_class+'" data-load="false" data-db="'+db+'" data-rasaved="false" data-userset="false" data-validated="neutral">';
    rc_content = '<div id="' + rc_id + '" data-rcrainitial="'+xx+'" data-rcradatabase="'+xx+'" class="'+css_class+'" data-load="xx" data-db="'+xx+'" data-rasaved="xx" data-userset="xx" data-validated="xx">';


    // Title
    rc_content = rc_content + '<div id="' + rc_id + '_rc_title" class="rc_title">';
    rc_content = rc_content + '<input class="rc_checkbox" type="checkbox">';
    rc_content = rc_content + '<span class="rc_title_string">titre : ' + rc_id + '</span>';
    rc_content = rc_content + '<span class="rc_options">Double-clic pour en voir plus.</span>';
    //rc_content = rc_content + '<span id="'+rc_id+'_zoom_in_rc" class="rc_button"><a href="#" class="reference_dialog_button"><i id="icon_zoom_in" class="material-icons md-24">zoom_in</i></a></span>'
    rc_content = rc_content + '</div>';
    rc_content = rc_content + '</div>';
    // Buttons
    //rc_content = rc_content + '<div class="rc_buttons">'
    //rc_content = rc_content + '<span title="Déplacer ce point d\'accès"><a href="#"><i id="icon_drag_handle" class="material-icons md-16 rc_drag_handle">drag_indicator</i></a></span>'
    //rc_content = rc_content + '<span id="'+rc_id+'_zoom_in_rc" class="rc_button" title="Voir plus d\'informations sur ce point d\'accès"><a href="#" class="reference_dialog_button"><i id="icon_zoom_in" class="material-icons md-24">zoom_in</i></a></span>'
    //rc_content = rc_content + '<span class="rc_button" title="Tuer ce point d\'accès (action à supprimer ou adapter)"><a href="#" class="hide"><i id="icon_clear" class="material-icons md-16">clear</i></a></span>'
    //rc_content = rc_content + '<span class="rc_button" title="Déplacer cette RC"><a href="#" id="links_shower1"><i id="icon_link" class="material-icons md-16">link</i></a></span>'
    //rc_content = rc_content + '</div>'

    return rc_content;

};


// Creates new record in idref.fr test
window.new_ra_creator_database_click = function() {
    $( ".new_ra .ra_name" ).click(function() {
        //console.log('FUNCTION new_ra_creator_database_click()');

        // gets the provisional local id of the new RA before creation in www.idref.fr
        const new_ra_provisional_id = $(this).closest('.ra').attr('id');  // global variable
        //console.log('new_ra_provisional_id : ' + new_ra_provisional_id);

        let sources = [];

        const new_ra_linkedRCs = Object.values(allReferences).filter( item => item.rcranow == new_ra_provisional_id).map(item => item.id);
        const new_ra_linkedRCs_count = new_ra_linkedRCs.length;
        //console.log('new_ra_linkedRCs_count : '+new_ra_linkedRCs_count);
        if (new_ra_linkedRCs_count == 0) {
            $('#console').children('samp').text('Impossible de créer une nouvelle autorité sans point d\'accès déjà lié')
        }
        else {
            let appellation = '';
            let nom = '';
            let prenom = '';
            $(new_ra_linkedRCs).each(function (i, rc_id) {
                    //console.log('rc_id : ' + rc_id);
                    const rc = allReferences[rc_id];
                    let source = rc.features.citation;
                    //ACT : expression reguliere qui cherche un ' de maniere g(lobale) et le remplace par un double echappement \\'
                    source = source.replace(/'/g, "\\'");
                    sources.push(source);
                    //todo gérer les appellations de chaque RC. Pour l'instant, on prend l'appellation de la première RC venue
                    if ( i == 0) {
                        appellation = rc.features.appellation;
                        nom = appellation.split(',')[0];
                        prenom = appellation_firstname_get(appellation);
                    }
                });

            // one 810 per source
            var sources_param = '';
            $(sources).each(function (i, source) {
                var i = i+1;
                sources_param += ',z810_a_'+i+':\''+source+'\'';
            });
            console.log('sources_param : '+sources_param);
            /* Just for testing the ' escaping
             console.log( ' z101_a:\'fre\',z102_a:\'FR\', z200_a:\''
             + nom + '\', z200_b:\''
             + prenom + '\''+
             ',z810_a_1:\'The Alexander Turnbull Library \''
             );
             */
            // opens the idref iframe, to create the new RA
            // last param = id of the provisional RA, in order to delete this RA after the creation of the real new one in the database
            //envoiClient('Personne', appellation, '', '', '', '', '', '', ' z101_a:\'fre\',z102_a:\'FR\', z200_a:\''+nom+'\', z200_b:\''+prenom+'\',z810_a:\''+title+'\' ', new_ra_provisional_id);
            envoiClient('Personne',
                appellation, '', '', '', '', '', '', ' z101_a:\'fre\',z102_a:\'FR\', z200_a:\'' + nom + '\', z200_b:\'' + prenom + '\''
                + sources_param
                +' ',
                new_ra_provisional_id);
        }
    });
};


// given one RA, move all the RC the computed link it is for, at once
window.rc_all_attract = function() {
    //console.log('FUNCTION all_rc_attract_click()');

    $( ".all_rc_attract" ).click(function(event) {

        event.preventDefault();


        //console.log(this);
        //console.log($(this));
        // attractor RA : the RC will be moved into this RA
        var ra_id = $(this).closest('.ra').attr('id');

        $('connection.to_' + ra_id).each(function () {

            var rc_id = $(this).attr('class').split('from_')[1].split(' ')[0];
            //console.log('rc_id sources of connections : '+rc_id);
            const rc_jq_object = $('#' + rc_id);
            const rc = allReferences[rc_id];

            // current RA of the RC before this latter moves
            var ra_parent_rc_ppn = rc_jq_object.closest('.ra').attr('id');
            //console.log('ra_parent_rc_ppn  : '+ra_parent_rc_ppn);

            $('#'+ra_id+'_rcs').prepend(rc_jq_object);

            // validation marker
            $('#'+rc_id+'_rc_title').children('span.validation_marker').remove();
            $('#'+rc_id+'_rc_title').prepend('<span id="'+rc_id+'_validation_marker" class="validation_marker">&#10003;</span>');
            rc.userset = true; // TODO utile ??? redondant avec validate_effcts ?

            // Validation
            rc_validate(rc_id, ra_parent_rc_ppn, 'backhome');

            // console html
            $('#console').children('samp').text("> Points d\'accès déplacés vers leur autorité calculée");

            //@todo : les 4 appels de fonctions qui suivent sont-ils utiles ? déjà faits par validate() ?
            // updates the count and size of the target RA
            rc_count_set(ra_id);
            ra_resize(ra_id);
            // updates the count and size of the original RA
            rc_count_set(ra_parent_rc_ppn);
            ra_resize(ra_parent_rc_ppn);
        });
    });
};

/*window.rc_detail_click = function() {
 console.log('FUNCTION rc_detail_click()');

 };*/

/*window.ra_detail_click = function() {
 console.log('FUNCTION ra_detail_click()');

 };*/

window.reference_detail_container = function(reference_type, reference_id) {
    //console.log('FUNCTION reference_detail_container()');

    $("#jauge").hide();
    $("#global_header").hide();
    $("#wrapper").hide();
    $("#global_container").hide();


    var reference_detail_container = '<div id="reference_detail_container" data-focusreference ="'+reference_type+'">';
    reference_detail_container = reference_detail_container + '<a href="#" id="detail_container_close"><i class="material-icons">close</i></a>';
    reference_detail_container = reference_detail_container + '</div>';
    $('body').append(reference_detail_container);

    $( "#detail_container_close" ).click(function(event) {
        event.preventDefault();
        var fullscreen = $("#reference_detail_container");
        var rc_in_fullscreen = fullscreen.children('.rc_detail').prop('id').split('_')[0];
        //console.log('rc_in_fullscreen : '+rc_in_fullscreen)
        var ra_in_fullscreen = fullscreen.children('.ra_detail').prop('id').split('_')[0];
        // copy+paste ra_hint content from detail screen to main screen
        $('#'+ra_in_fullscreen+'_ra_hint_normal').html($('#'+ra_in_fullscreen+'_ra_hint_detail').html());
        $('#'+ra_in_fullscreen+'_ra_hint_normal').attr('title', $('#'+ra_in_fullscreen+'_ra_hint_detail').html());
        //
        fullscreen.remove();
        $("#jauge").show();
        $("#global_header").show();
        $("#global_container").show();
        $("#wrapper").show();
        $("#orphanbox").show().fadeTo( "fast", 1 );
        $("#ras").show().fadeTo( "fast", 1 );
        //
        $('#'+rc_in_fullscreen).fadeIn(200).fadeOut(200).fadeIn(200).fadeOut(200).fadeIn(200);
        $('#'+ra_in_fullscreen).fadeIn(200).fadeOut(200).fadeIn(200);
        // in order not to be sent to the top of the page
        $(window).scrollTop($('#'+reference_id).offset().top);
    });

}

// Get attributes of a reference (RA or RC)
// if db='sudoc' and reference_type='rc', will call this function : get_sudoc_rc_attributes()
window.reference_attributes_load = function(reference_id, reference_type, db) {
    //console.log('=> FUNCTION reference_attributes_load() : ' + reference_type + ' : ' + reference_id + ' : db : ' + db);
    //console.log('.. db : ' + db);
    var function_to_call = 'get_'+ db +'_'+reference_type+'_attributes';
    //console.log('.. function_to_call : ' + function_to_call);
    window[function_to_call](reference_id);
};

/*
 Activation Functions
 */

// Hide function
/*
 window.hide_click = function() {
 console.log('FUNCTION hide_click()');
 $( ".hide" ).click(function() {
 console.log('clic hide');
 // the RA of this RC
 var ra_id = $(this).closest('.ra').attr('id');
 $(this).closest('.rc').css("animation", "blinker 1s linear 1");
 $(this).closest('.rc').hide("slow");
 $(this).closest('.rc').fadeOut("normal", function() {
 $(this).remove();
 // console html
 $('#console').children('samp').text('> Disparition de la biblio '+$(this).attr('id'));
 // updates the displayed number of RC
 console.log(ra_id);
 rc_count_set(ra_id);
 });

 });
 }
 */



// Making RA sortable
window.ra_sortable = function() {
    //console.log('FUNCTION sortableRA()');
    $( "#ras" ).sortable({
        connectWith: "#ras",
        handle: ".ra_drag_handle",
        opacity: 0.9,
        zIndex: 99,
        tolerance: 'pointer'
        //cursorAt:{ top: 50 }
    });
};

window.$.fn.filterNode = function(name) {
    return this.find('*').filter(function() {
        return this.nodeName === name;
    });
};


//
window.ra_build_and_display = function(ra_id, ra_db) {
    //console.log('FUNCTION ra_build_and_display()');

    // url construction
    var ra_url;
    if (ra_db === 'new') {
        ra_url = '#';
    } else {
        const cfg = ra_databases_config[ra_db];
        const raw_id = cfg ? ra_id_strip(ra_id, ra_db) : ra_id;
        ra_url = cfg ? cfg.public_url.replace('{raw_id}', raw_id) : '#';
    }

    // Creation of the RA block
    var ra = '';
    ra = ra + '<div id="'+ra_id+'_wrap" class="ra_wrap">';
    ra = ra + '<div id="'+ra_id+'_target" class="ra_target"></div>'; //test
    ra = ra + '<div class="ra '+ra_db+'_ra" id="'+ra_id+'">';
    ra = ra + '<div class="ra_buttons">';
    ra = ra + '<input id="'+ra_id+'_ra_checkbox" class="ra_checkbox" type="checkbox" title="Afficher seulement les connections de ou vers cette autorité">';
    ra = ra + '<i id="icon_drag_handle" class="material-icons ra_drag_handle ra_button" title="Déplacer cette autorité">drag_indicator</i>';
    ra = ra + '<span id="'+ra_id+'_zoom_in_ra"><a href="#" class="ra_button ra_detail_button"><i id="icon_zoom_in" class="material-icons" title="Voir plus d\'informations sur cette autorité">zoom_in</i></a></span>';
    ra = ra + '<span id="'+ra_id+'_cloud_ra_span" class="ra_cloud_button_span"><a href="#" class="ra_button ra_cloud_button"><i id="icon_cloud" class="material-icons" title="Cacher un peu cette autorité">cloud</i></a></span>';
    ra = ra + '<span id="'+ra_id+'_cloud_off_ra_span" class="ra_cloud_off_button_span"><a href="#" class="ra_button ra_cloud_off_button"><i id="icon_cloud_off" class="material-icons" title="Rallumer cette autorité">cloud_off</i></a></span>';

    //ra = ra + '<i id="icon_link" class="material-icons md-16">link</i>'
    if (ra_db != 'new') {
        ra = ra + '<span id="' + ra_id + '_all_rc_attract"><a href="#" class="all_rc_attract ra_button"><i id="done_all" class="material-icons" title="Déplacer vers cette autorité tous les points d\'accès proposés">done_all</i></a></span>'
    }
    ra = ra + '</div>';
    ra = ra + '<div class="header">';
    ra = ra + '<div id="'+ra_id+'_ra_name" class="ra_name">';
    //ra = ra + '<span id="'+ra_id+'_ra_connector_target" class="ra_connector_target"></span>';
    if (ra_db == 'new') {
        ra = ra + '<a id="'+ra_id+'_ra_db_link" class="'+ra_db+'_link">';
    }
    else {
        ra = ra + '<a id="'+ra_id+'_ra_db_link" class="'+ra_db+'_link" target="_blank" href="'+ra_url+'">';
    }
    ra = ra + '<img border="0" alt="logo '+ra_db+'" src="/images/'+ra_db+'Logo_small.png" height="15">';
    ra = ra + '</a>';
    ra = ra + '<span id="'+ra_id+'_ra_name_string" class="ra_name_string">Créer une autorité</span>';
    ra = ra + '</div>';
    ra = ra + '<div>';
    ra = ra + '<div id="'+ra_id+'_ra_count_rc" class="count_rc">0</div>';
    ra = ra + '<div id="'+ra_id+'_ra_hint_normal" class="ra_hint" title="Écrivez un pense-bête...">Écrivez un pense-bête...</div>';
    ra = ra + '</div>';
    ra = ra + '</div>';
    ra = ra + '<div class="rcs" id="'+ra_id+'_rcs"><div class="clear"></div></div>';
    ra = ra + '</div>';
    ra = ra + '</div>';

    $('#ras').prepend(ra);
    rc_sortable();



}



// Creates a new RA and optionally inserts an RC inside (if param !='')
window.new_ra_creator = function(rc_id) {
    //console.log('FUNCTION new_ra_creator()');

    // TODO utiliser new pour crer une nouvelle RA dans allreferences

    var rc = $('#'+rc_id);

    // How many existing new_ra ?
    var new_ra_count = $(".new_ra").length;
    // new_ra number by incrementation :
    var new_ra_number = new_ra_count + 1;
    var new_ra_id = 'new_ra_' + new_ra_number.toString();
    var new_ra_id2 = ra_id_build(new_ra_id, default_ra_database)

    // Updates allReferences
    const newRA = new RA(new_ra_id2, default_ra_database);
    allReferences[new_ra_id2] = newRA;
    //allReferences['idref'+ra_id].searchType = 'main_search';
    //allReferences_add_appellations(new_ra_id2, ra.lastName, ra.firstName);
    allReferences_add_appellations(new_ra_id2, "lastName", "firstName");
    //allReferences['idref'+ra_id].appellation_categorize();
    allReferences[new_ra_id2].referenceType = 'ra';
    //allReferences[new_ra_id2].show();
    //ra_html_display_appellation(new_ra_id2);

    ra_build_and_display(new_ra_id, 'new')



    $('.new_link').fadeTo( 'fast', 0.25 );

    // adds delete button (only for new ra if not yet created in IdRef)
    $('#'+new_ra_id).find('.ra_buttons').append('<span id="' + new_ra_id + '_new_ra_delete"><a href="#"><i class="material-icons md-16" title="Annuler">close</i></a></span>');
    $('#'+ new_ra_id + '_new_ra_delete').click(function(event) {
        event.preventDefault();
        //console.log('. Supprimer '+new_ra_id);
        //console.log('  . Et ses éventuelles RC :');
        $('#'+new_ra_id).find('.rc').each( function() {
                var rc_id_innewra = this.id;
                //console.log('    . RC à virer :'+rc_id_innewra);
                var rc_rainitial = allReferences[rc_id_innewra].rcrainitial;
                //console.log('      . sa RA initiale :'+rc_rainitial);
                rc_backhome(rc_id_innewra, new_ra_id, rc_rainitial);
            }
        );
        $('#'+ new_ra_id + '_wrap').remove();
    });


    // console html
    $('#console').children('samp').text("> Nouvelle autorité virtuelle");

    // inserts rc passed as param (if there is one) in the new ra
    if (rc_id != '') {

        // RC RA-parent before moving into new RA
        var start_ra_parent_id = rc.closest('.ra').attr('id');

        $('#'+new_ra_id+'_rcs').prepend(rc);
        rc.removeClass('blink');

        rc_validate(rc_id, start_ra_parent_id, 'newra');

        // console html
        $('#console').children('samp').text("> Nouvelle autorité virtuelle et son point d\'accès");
        //
        rc_count_set(new_ra_id)
    }

    rc_sortable();
    $( ".ra_create" ).off();
    new_ra_creator_database_click();
};

// RA check or unckeck
/*
 window.ra_focus_click = function() {
 console.log('FUNCTION ra_focus_click()');

 };
 */


// Focus on checked RA and their connected RA+connections
// @todo prendre les RA pointées par les RC de la RA cochée
// @todo on ne prend les RA associées que quand le connecteur est encore là ou pas (car l'utilisateur a pu l'enlever) ?
window.ra_focus = function() {
    //console.log('FUNCTION focus()');

    var focus_list_of_checked_ra = [];
    var focus_list_for_ra = [];
    /*var focus_list_for_connectors = []*/

    $('.ra_checkbox:checked').each(function() {

        var ra_checked_id = $(this).attr("id").split('_ra')[0];
        //console.log("ra cochée : " + ra_checked_id);
        focus_list_of_checked_ra.push(ra_checked_id.toString());
        //
        focus_list_for_ra.push(ra_checked_id.toString());
        //console.log('focus_list_for_ra : ' + focus_list_for_ra);
        //console.log('focus_list_for_ra taille : ' + focus_list_for_ra.length);
        //

        if (focus_list_for_ra.length <= 1) {
            $('#console').children('samp').text("")
        }
        // List values for focus_list_for_ra
        if (focus_list_for_ra.length != 0) {

            const rc_with_rcracomputed =  Object.values(allReferences).filter( item => item.referenceType === "rc").filter( item => item.rcracomputed != "").map(item => item.id);

            rc_with_rcracomputed.forEach((rc_id, index) => {
                //console.log(rc_id) //value
                //console.log(index) //index
                const rcracomputed = allReferences[rc_id].rcracomputed;
                const rc_ranow = $('#' + rc_id).closest('.ra').attr('id');
                //console.log('rc_id : ' + rc_id);
                //console.log('rcracomputed : ' + rcracomputed);

                // if the computed ra of an rc is a checked ra => the current parent ra of this rc is added to the list focus_list_for_ra
                if (rcracomputed == ra_checked_id) {
                    //console.log('--');
                    // @todo : ne conserver que les RC qui sont le from d'une connection
                    focus_list_for_ra.push(rc_ranow);
                    //console.log('focus_list_for_ra : ' + focus_list_for_ra);
                }
                // if the current parent of the rc is checked => the computed ra of this rc is added to the list focus_list_for_ra
                if ($('#' + rc_id).closest('.ra').attr('id') == ra_checked_id) {
                    focus_list_for_ra.push(rcracomputed);
                }
            });
        }
    });
    //console.log('focus_list_of_checked_ra : '+focus_list_of_checked_ra);
    //console.log('focus_list_for_ra : '+focus_list_for_ra);
    // deduplicate the RA (list=>set=>list)
    var focus_set_for_ra = new Set(focus_list_for_ra);
    //console.log('appellations_set size : '+appellations_set.size);
    focus_list_for_ra = [...focus_set_for_ra]
    //
    //console.log('focus_list_for_ra : '+focus_list_for_ra);
    //console.log('focus_list_for_ra taille : '+focus_list_for_ra.length);
    /*console.log('focus_list_for_connectors : '+focus_list_for_connectors);*/
    //
    if (focus_list_for_ra.length != 0) {
        // makes everything discreet
        $('connection').removeClass('fast_hidden');
        $('connection').removeClass('fast_saliant');
        $('connection').addClass('fast_hidden');
        $('.ra_wrap').css('opacity', '0.1');

        // Focus on all relevant RA
        $(focus_list_for_ra).each(function (index, ra_id) {
            $('#' + ra_id + '_wrap').css('opacity', '1')
        });

        // Focus on all relevant connections
        const ras_id = Object.values(allReferences).filter( item => item.referenceType === "ra").map(item => item.id);
        ras_id.forEach((ra_id, index) => {
            if ($.inArray(ra_id,focus_list_of_checked_ra) >= 0) {
                //console.log('+ This ra_id is in the list of checked RA : '+ra_id);
                $('connection.to_' + ra_id).each(function () {
                    $(this).removeClass('fast_hidden');
                    $(this).addClass('fast_saliant');
                });
                //alert();
            }
        });
        /*
        $('.ra').each(function (index, ra) {
            var ra_id = $(this).attr("id").toString();
            //console.log('ra_id : ' + ra_id);
            //console.log('type de ra_id : ' + typeof ra_id);

            if ($.inArray(ra_id,focus_list_of_checked_ra) >= 0) {
                //console.log('+ This ra_id is in the list of checked RA : '+ra_id);
                $('connection.to_' + ra_id).each(function () {
                    $(this).removeClass('fast_hidden');
                    $(this).addClass('fast_saliant');
                });
                //alert();
            }
            */
            //
        $('connection').each(function () {
            //console.log('- class : '+$(this).attr('class'))
            // takes the rc ppn from the second class, after 'from_' string
            var rc_id = $(this).attr('class').split(" ")[1].substring(5);
            //console.log('rc from : '+rc_id);
            var rc_ranow = $('#' + rc_id).closest('.ra').attr('id');
            //console.log('rc parent : '+ra_parent_rc_ppn);
            // si rc origin a pour parent une RA cochée
            if ($.inArray(rc_ranow,focus_list_of_checked_ra) >= 0) {
                $(this).removeClass('fast_hidden');
                $(this).addClass('fast_saliant');
            };
        });

    }
    else {
        $('.ra_wrap').css('opacity', '1');
        $('connection').removeClass('fast_hidden');
        $('connection').removeClass('fast_saliant');
        $('connection').addClass('fast_saliant');
    }
};

/*
 Sets colors to RC (before or after Sudoqual)
 After Sudoqual, sets colors and connectors
 */
window.initial_vs_computed = function(rc_id) {

    //console.log('FUNCTION initial_vs_computed() : ' + rc_id);

    // detailed console or not
    var debug = 0;

    const rc_jq_object = $('#' + rc_id);

    const rc = allReferences[rc_id];
    //console.log(rc)

    const rc_userset = rc.userset;

    //console.log('rc_userset : ' + rc_userset)

    // counts RA
    var count_ra = $('#ras .ra').length;

    // ignores RC with data-userset='true'
    // (because one wants them to remain the way they are : no core color change and no connection drawed).
    // That is why the computed RA is compared to the database RA (not the current one)
    if (rc_userset == false) {

        var rc_radatabase = rc.rcradatabase;
        //console.log('-- rc_radatabase : '+rc_radatabase);
        // @todo blinder les types : car les PPN sont pris comme...
        //console.log('--- rc_radatabase a pour type : '+typeof rc_radatabase);
        var rc_racomputed = rc.rcracomputed;
        //console.log('-- rc_racomputed : '+rc_racomputed);
        //console.log('--- rc_racomputed a pour type : '+typeof rc_racomputed);
        var rc_ranow = rc_jq_object.closest('.ra').attr("id");
        //console.log("_ " + rc_id + " est positionnée dans : "+rc_ranow)

        // counts RA impossible for this RC
        var count_impossibles = rc.impossibleLinks.length;
        /*if (rc.data('impossibleLinks') != undefined) {
            count_impossibles = rc.data('impossibleLinks').length;
            // toString() car les PPN seuls (et sans X à la fin) renvoyés par Sudoqual1 sont interprétés comme number, et non string (strange)
        }
        else {
            count_impossibles = 0;
        }*/


        // reinitializes (mainly for rc_backhome() )
        rc_jq_object.removeClass("green_core");
        rc_jq_object.removeClass("orange_core");
        rc_jq_object.removeClass("red_core");
        rc_jq_object.removeClass("black_core");
        $('#' + rc_id + '_validation_marker').remove();
        rc_jq_object.connections('remove');

        //console.log("rc.id : " + rc.id)

        if (rc.id != undefined) {
            /*debug*/
            if (debug == 1) {
                //console.log("_ " + rc_id + " a un identifiant")
            }

            if (rc_radatabase != 'orphanbox') {
                /*debug*/
                if (debug == 1) {
                    console.log("__ " + rc_id + " a un lien asserté dans la DB : " + rc_radatabase)
                }
                ;
                if (rc_racomputed != '') {
                    /*debug*/

                    if (debug == 1) {
                        console.log("___ " + rc_id + " a une RA cible calculée par SudoQual : " + rc_racomputed)
                    }
                    ;
                    if (rc_ranow == rc_racomputed) {
                        /*debug*/
                        if (debug == 1) {
                            console.log("____ " + rc_id + " est correctement liée selon le calcul")
                        }
                        ;
                        rc_jq_object.addClass("green_border");
                        rc_jq_object.addClass("green_core");
                    }
                    else {
                        /*debug*/
                        if (debug == 1) {
                            //console.log("____ " + rc_id + " n'est pas correctement liée selon le calcul ==> dessiner une flèche")
                        }
                        ;
                        rc_jq_object.addClass("red_border");
                        rc_jq_object.addClass("red_core");
                        var vara = "#" + rc_id;
                        //var vara = "#"+rc_id+"_anchor";
                        var varb = "#" + rc_racomputed + "_target";
                        $().connections({
                            from: vara,
                            to: varb,
                            class: 'fast fast_saliant from_' + rc_id + ' to_' + rc_racomputed + ' fast_default_color',
                            borderClasses: {
                                top: 'border-top',
                                right: 'border-right',
                                bottom: 'border-bottom',
                                left: 'border-left'
                            }
                        });
                        $('*').disableSelection();
                        $.repeat().add('connection').each($).connections('update').wait(0);
                    }
                }
                else {
                    // NO COMPUTED LINK !
                    /*debug*/
                    if (debug == 1) {
                        console.log("___ " + rc_id + " n'a pas de RA cible calculée")
                    }
                    ;

                    // avec sudoqual (car propriété data-case non nulle)
                    if (rc.case != '') {
                        console.log('** ' + rc_id + ' a été diagnostiqué (a @data-case) ***');

                        //if at least on impossible RA and the asserted RA is one the impossible RA : erroneousLink (case 5)
                        if (rc.impossibleLinks.length > 0 && rc.impossibleLinks.includes(rc_ranow)) {
                                //console.log('erroneousLink (case 5)');
                                rc_jq_object.addClass("red_border");
                                rc_jq_object.addClass("red_core");
                                //if all RA impossibles
                                if (rc.impossibleLinks.length == count_ra) {
                                    //console.log("case 4");
                                }
                        }
                        else if (rc.suggestedLinks.length > 0) {
                            //console.log('suggested exists');
                            if (rc.suggestedLinks.includes(rc_ranow)) {
                                //if (suggested_ra == rc_radatabase.toString()) {
                                //console.log('almostValidatedLink (case 6)');
                                // the asserted RA is one the suggested RA : almostValidatedLink (case 6) = probably OK
                                rc_jq_object.addClass("green_border");
                                rc_jq_object.addClass("green_core");
                                $('#' + rc_id + '_rc_title').prepend('<span id="' + rc_id + '_validation_marker" class="validation_marker">?</span>');

                            }
                            else {
                                // the asserted RA is not one the suggested RA : (very) doutbfulLink (case 8) = probably wrong
                                //console.log('(very) doutbfulLink (case 8)');
                                rc_jq_object.addClass("orange_border");
                                rc_jq_object.addClass("orange_core");
                                //$('#'+rc_id+'_rc_title').prepend('<span id="'+rc_id+'_validation_marker" class="validation_marker">?</span>');

                            }
                        }
                        else {
                            // no suggested link : doutbfulLink (case 7)
                            //console.log(rc_id + ' : no suggested link : doutbfulLink (case 7)');
                            rc_jq_object.addClass("orange_border");
                            rc_jq_object.addClass("orange_core");
                        }
                    }
                    else {
                        //console.log('____ '+rc_id+' : on est avant sudoqual');
                        rc_jq_object.addClass("black_border");
                        rc_jq_object.addClass("black_core");
                    }
                }
            }
            else {
                /*debug*/
                if (debug == 1) {
                    //console.log("__ " + rc_id + " is an orphan RC")
                }
                ;
                if (rc_racomputed != '') {
                    // ici il faudrait distinguer le cas où cette rc est encore dans l'orphanbox (et dc rouge) et le cas où elle est dans sa racomputed (couleur verte OK)
                    /*debug*/
                    if (debug == 1) {
                        console.log("___ " + rc_id + " est une orpheline mais a une RA cible calculée par SudoQual : " + rc_racomputed)
                    }
                    ;
                    rc_jq_object.addClass("sudoc_border"); // @todo couleur sudoc ou en fait couleur "orphan" (car les sudoc non orphan n'ont pas cette couleur)
                    rc_jq_object.addClass("sudoc_core");
                    var vara = "#" + rc_id;
                    var varb = "#" + rc_racomputed + "_target";
                    $().connections({
                        from: vara,
                        to: varb,
                        class: 'fast fast_saliant from_' + rc_id + ' to_' + rc_racomputed + ' fast_blue',
                        borderClasses: {
                            top: 'border-top',
                            right: 'border-right',
                            bottom: 'border-bottom',
                            left: 'border-left'
                        }
                    });
                    $('*').disableSelection();
                    $.repeat().add('connection').each($).connections('update').wait(0);

                }
                else {
                    /*debug*/
                    if (debug == 1) {
                        console.log("___ " + rc_id + " est une orpheline et n'a mm pas de RA cible calculée par SudoQual")
                    }
                    ;
                    rc_jq_object.addClass("sudoc_border"); // @todo couleur sudoc ou en fait couleur "orphan" (car les sudoc non orphan n'ont pas cette couleur)
                    rc_jq_object.addClass("sudoc_core");
                    //if all RA impossibles
                    if (count_impossibles == count_ra) {
                        //console.log("case 10");
                    }
                }
            }
        }
        else {
            //console.log('pas de id')// sinon, si pas d'attributs id, on fait quoi ? rien.
        }
    }
    else {
        //console.log('userset = true')
    }

    // RA not resizable if it has at least one RC with a connector
    //resizable_check(rc_ranow);

    colours_proportion()

    // if any RA checked, call of ra_focus() to hide newly created connections (if any)
    if ( $('.ra_checkbox:checked').length > 0 ){
        ra_focus();
    }

};


// dictionary of appellations = allReferences Object group by appellation
// for each appellation, ids of ras and (non linked) rcs
window.references_by_appellation = function(references) {
    //console.log('FONCTION references_by_appellation()');
    const v = Object.values(references);
    const appellations = v.map(truc => truc.appellation);
    const distinct_appellations = [... new Set(appellations)];
    //console.log(distinct_appellations)
    const appellationsIndex = {};
    let rcs_checked_global_count = 0;   // how many checked RCs ?
    let rcs_global_count = 0;           // how many RCs, checked or not ?
    let ras_checked_global_count = 0;   // how many checked RAs ?
    let ras_global_count = 0;           // how many RAs, checked or not ?
    let referenceType_property = '';
    distinct_appellations.forEach(function(appellation){
        //console.log('Appellation : '+appellation);
        const rcs_for_this_appellation = v.filter( item => item.appellation === appellation).filter( item => item.referenceType === 'rc').filter( item => item.rcranow === 'orphanbox');
        const ras_for_this_appellation = v.filter( item => item.appellation === appellation).filter( item => item.referenceType === 'ra');
        const rc_ids = rcs_for_this_appellation.map(item => item.id);
        const ra_ids = ras_for_this_appellation.map(item => item.id);
        const rcs_displayStatus = rcs_for_this_appellation.map(item => item.display);
        const ras_displayStatus = ras_for_this_appellation.map(item => item.display);
        const rcs_searchType = rcs_for_this_appellation.map(item => item.searchType);
        const ras_searchType = ras_for_this_appellation.map(item => item.searchType);
        const rcs_appellation_raw = rcs_for_this_appellation.map(item => item.appellation_raw);
        const ras_appellation_raw = ras_for_this_appellation.map(item => item.appellation_raw);
        const rcs_appellationCategory = rcs_for_this_appellation.map(item => item.appellationCategory);
        const ras_appellationCategory = ras_for_this_appellation.map(item => item.appellationCategory);

        //console.log('ras_for_this_appellation : '+JSON.stringify(ras_for_this_appellation));
        appellationsIndex[appellation] = {};
        appellationsIndex[appellation]['rcs'] = rc_ids;
        appellationsIndex[appellation]['ras'] = ra_ids;

        // the display status = the check status
        // by construction all the references have the status : so just pick the first one (among ras or rcs)
        if (rcs_displayStatus[0] == true || ras_displayStatus[0] == true){
            appellationsIndex[appellation].check_status = true;
        }
        else {
            appellationsIndex[appellation].check_status = false;
        }

        // the searchType : main or background
        // by construction all the references have the searchType : so just pick the first one (among ras or rcs)
        if (ras_searchType.length > 0){
            appellationsIndex[appellation].searchType = ras_searchType[0];
        }
        else {
            appellationsIndex[appellation].searchType = rcs_searchType[0];
        }

        // the raw appellation
        // by construction all the references have the same raw appellation : so just pick the first one (among ras or rcs)
        if (ras_appellation_raw.length > 0){
            appellationsIndex[appellation].appellation_raw = ras_appellation_raw[0];
        }
        else {
            appellationsIndex[appellation].appellation_raw = rcs_appellation_raw[0];
        }

        // the appellationCategory
        // by construction all the references have the same appellationCategory : so just pick the first one (among ras or rcs)
        if (ras_appellation_raw.length > 0){
            appellationsIndex[appellation].appellationCategory = ras_appellationCategory[0];
        }
        else {
            appellationsIndex[appellation].appellationCategory = rcs_appellationCategory[0];
        }

        //appellationsIndex[appellation].appellation_raw =  [... new Set(rcs_appellation_raw)].toString();    //or ras_displayStatus : no matter, same raw appellation because same appellation
        //console.log('-------------')
        if (appellationsIndex[appellation].check_status == true){
            rcs_checked_global_count = rcs_checked_global_count + appellationsIndex[appellation]['rcs'].length;
            ras_checked_global_count = ras_checked_global_count + appellationsIndex[appellation]['ras'].length;
        }
        rcs_global_count = rcs_global_count + appellationsIndex[appellation]['rcs'].length;
        ras_global_count = ras_global_count + appellationsIndex[appellation]['ras'].length;
    });

    //console.log(appellationsIndex);

    return [appellationsIndex, rcs_checked_global_count, rcs_global_count, ras_checked_global_count, ras_global_count];
};



//	Selecting RA to keep/remove, by appellation
/*
Which appellations are checked ?
    1. Displayed appellations (display attribute == true)
    2. Specific case : when there are too many RAs to display, the appellations selector is displayed,
    and appellations retrieved by  "main search" are checked. This specific case is triggered
    when the "specific_case" parameter == 'if_too_much_ras_check_all_mainsearch_appellations'
 */
window.appellations_selector = function(message, specific_case) {
    console.log('FUNCTION appellations_selector : '+message);

    $('#veil').show();

    // Empties the list of appellations, to refresh (and not duplicate)
    $(".appellationCategory").children("div").remove();

    $('#appellations_dialog').find('*').off();

    var height = $(window).height();
    height = height*0.90;
    var width = $(window).width();
    width = width*0.60;

    $("#appellations_dialog").dialog({
        title: "Sélectionner les appellations",
        autoOpen: false,
        closeOnEscape: false,
        modal:true,
        draggable: false,
        width: width,
        height: height,
        resizable: false,
        closeText: "Ne rien faire et fermer",
        /*
         buttons: {
         "Valider et fermer": function() {
         $( this ).dialog( "close" );
         }
         },
         */
        open: function(event){
            document.querySelector("body").style.overflow = "hidden";   //to disable the window scroll
            $(".ui-button.ui-corner-all.ui-widget.ui-button-icon-only.ui-dialog-titlebar-close").hide();    //to hide the close [x] button
            //appellations_selector('', '');
        },
        /*
         close: function(event) {
         event.preventDefault();
         appellations_dialog_close();
         document.querySelector("body").style.overflow = "auto";     //to enable the window scroll
         $('#veil').hide();
         }
         */
    });



    // allReferences =  all references (rc or ra)
    let references = Object.values(allReferences); //array
    // appellations_with_check_status
    // ex : {"Courcel, Pierre":{"rcs":[],"ras":["idref241641071"],"check_status":false,"appellation_raw":"courcel, pierre"},"Dricot, Jean M.":{"rcs":[] ....
    let appellations_with_check_status = {}
    //references (ras and non linked rcs) grouped by appellation + counts
    let references_by_appellation_array = references_by_appellation(references);
    //console.log(references_by_appellation_array)
    // references grouped by appellation
    appellations_with_check_status = references_by_appellation_array[0];
    // how many rcs without link for all the checked appellations ?
    let rcs_checked_global_count = references_by_appellation_array[1]; // @ non linkedajouter non linked
    // how many rcs without link for *all* the  appellations ?
    let rcs_global_count = references_by_appellation_array[2];
    // how many ras for all the checked appellations ?
    let ras_checked_global_count = references_by_appellation_array[3];
    // how many ras for *all* the  appellations ?
    let ras_global_count = references_by_appellation_array[4];


    //console.log(appellations_with_check_status);

    // Sorting the appellations from A to Z (ignoring dots, accents etc.)
    var tosort = Object.entries(appellations_with_check_status)     // from object to array
    tosort.sort(function (a, b) {
        return a[1].appellation_raw.localeCompare(b[1].appellation_raw)
    });
    //console.log(tosort)
    appellations_with_check_status = Object.fromEntries(tosort)     // back from array to object

    // displays counts
    document.getElementById('ras_checked_global_count').innerText = ras_checked_global_count.toString();
    document.getElementById('rcs_checked_global_count').innerText = rcs_checked_global_count.toString();

    //console.log('appellations_with_check_status : '+JSON.stringify(appellations_with_check_status));

    // creates the buttons to check all or nothing
    //let dialog_html = '';
    //dialog_html = dialog_html + '<button id="appellations_checkall">Tout cocher</button>';
    //dialog_html = dialog_html + '<button id="appellations_checknone">Tout décocher</button>';
    //dialog_html = dialog_html + '<span id="rcs_checked_global_count">'+rcs_checked_global_count+'</span><span> RCs | </span>';
    //dialog_html = dialog_html + '<span id="ras_checked_global_count">'+ras_checked_global_count+'</span><span> autorité(s). </span>';
    //dialog_html = dialog_html + '<span id="appellations_selector_advice">'+advice+'</span>';
    //dialog_html = dialog_html + '<button id="appellations_exact">Appellation exacte</button>';
    //dialog_html = dialog_html + '<div id="appellation_groups">';
    //dialog_html = dialog_html + '<button id="appellations_cancel_toomanyras">Annuler</button>';
    //dialog_html = dialog_html + '<button id="appellations_cancel_zerora">Annuler</button>';
    //dialog_html = dialog_html + '<button id="appellations_validate">Valider</button>';
    //dialog_html = dialog_html + '<div id="sameLastname_sameFirstname"><input class="appellation_check" type="checkbox"><label>sameLastname_sameFirstname</label></div>'
    //dialog_html = dialog_html + '</div>';

    //$("#appellations_dialog").append(dialog_html);

    // Creates the content of the dialog
    $( Object.keys(appellations_with_check_status) ).each(function(i, appellation) {
        //console.log('Creates the content of the dialog')
        //console.log(appellation)

        // how many rcs or ras by appellation
        const rcs_count = appellations_with_check_status[appellation].rcs.length;
        const ras_count = appellations_with_check_status[appellation].ras.length;

        //
        $("#appellations_dialog").dialog('option', 'title', message);

        let appellation_group_html = '<div id="appellation_group_'+i+'" class="appellation_dialog form-group">';
        if (appellations_with_check_status[appellation].check_status == true) {
            appellation_group_html = appellation_group_html + '<input class="appellation_check '+appellations_with_check_status[appellation].searchType+'" checked type="checkbox" name="appellation_'+i+'" id="appellation_'+i+'"></input>';
        }
        else {
            appellation_group_html = appellation_group_html + '<input class="appellation_check '+appellations_with_check_status[appellation].searchType+'" type="checkbox" name="appellation_' + i + '" id="appellation_' + i + '"></input>';
        }


        appellation_group_html = appellation_group_html + '<label for="appellation_'+i+'">';
        appellation_group_html = appellation_group_html + '<span class="appellation_string">'+escape_html(appellation)+'</span>';
        appellation_group_html = appellation_group_html + ' <span class="references_count_by_appellation">('+ras_count+' autorité(s) et '+rcs_count+' point(s) d\'accès sans lien)</span>';
        appellation_group_html = appellation_group_html + '</label>';
        appellation_group_html = appellation_group_html + '</div>';

        if ( appellations_with_check_status[appellation].appellationCategory == 'sameLastname_sameFirstname'){
            $("#sameLastname_sameFirstname").append(appellation_group_html);
            $("#sameLastname_sameFirstname").addClass('Category_nonempty');
        }
        else if ( appellations_with_check_status[appellation].appellationCategory == 'sameLastname_matchingInitials'){
            $("#sameLastname_matchingInitials").append(appellation_group_html);
            $("#sameLastname_matchingInitials").addClass('Category_nonempty');
        }
        else if ( appellations_with_check_status[appellation].appellationCategory == 'sameLastname_similarFirstname'){
            $("#sameLastname_similarFirstname").append(appellation_group_html);
            $("#sameLastname_similarFirstname").addClass('Category_nonempty');
        }
        else if ( appellations_with_check_status[appellation].appellationCategory == 'similarLastname_sameFirstname'){
            $("#similarLastname_sameFirstname").append(appellation_group_html);
            $("#similarLastname_sameFirstname").addClass('Category_nonempty');
        }
        else if ( appellations_with_check_status[appellation].appellationCategory == 'similarLastname_similarFirstname'){
            $("#similarLastname_similarFirstname").append(appellation_group_html);
            $("#similarLastname_similarFirstname").addClass('Category_nonempty');
        }
        else {
            $("#similarLastname_similarFirstname").append(appellation_group_html);
            $("#similarLastname_similarFirstname").addClass('Category_nonempty');
        }


        //
    });


    $('#sameLastname_sameFirstname_only').click(function (event) {
        event.preventDefault();
        appellations_selector_check_only_exact_appellation();
    });


    // How many ras and rcs by appellation category
    $('.appellationCategory').each(function(i, appellationCategory) {
        //console.log('! AppellationCategory Checkbox change');
        const catLabel = $(appellationCategory).attr("id");
        // How many ras and rcs for this category ?
        const cat_ras_count = references.filter(item => item.appellationCategory === catLabel).filter(item => item.referenceType === 'ra').length
        const cat_rcs_count = references.filter(item => item.appellationCategory === catLabel).filter(item => item.referenceType === 'rc').filter(item => item.rcranow === 'orphanbox').length
        //alert(cat_ras_count);
        //alert(cat_rcs_count);
        document.getElementById(catLabel + '_references_count').innerText = '( '+ cat_ras_count + ' ras et ' + cat_rcs_count + ' rcs non liées )'
    });

        // Opens the appellations dialog
    $("#appellations_dialog").dialog('open');
    //$("#appellations_dialog").dialog( { width: 1200 });

    $('#appellations_validate').prop("disabled", false);
    $('#appellations_cancel_newsearch').prop("disabled", false);

    // Exception : if too many RAs with main_search
    // The selector opens automatically just after the search, because too many RAS to display
    // Only references from main_search are checked by default
    if ( specific_case == 'if_too_much_ras_check_all_mainsearch_appellations') {
        $('.main_search').prop("checked", true);
        let ra_search_main_ids_count = references.filter( item => item.referenceType === 'ra').filter( item => item.searchType === 'main_search').length;
        let rc_search_main_ids_count = references.filter( item => item.referenceType === 'rc').filter( item => item.searchType === 'main_search').length;
        ras_checked_global_count = ra_search_main_ids_count;
        rcs_checked_global_count = rc_search_main_ids_count;
        document.getElementById('ras_checked_global_count').innerText = ras_checked_global_count.toString();
        document.getElementById('rcs_checked_global_count').innerText = rcs_checked_global_count.toString();
        $('#appellations_validate').prop("disabled", true);
        $('#appellations_cancel_newsearch').show();
    }

    // check even without any check action
    check_if_toomuch_or_none_references_or_just_exact_after_appellations_checked(ras_checked_global_count, rcs_checked_global_count);


    // If all the appellations had been unchecked last time, the initial button will now be "check all"
    //appellations_checkall_or_not();

    // activates appellations_checkall_click() and none
    /*$('#appellations_checkall').click(function(event) {
        event.preventDefault();
        appellations_checkall(ras_global_count);
    });*/
    /*$('#appellations_checknone').click(function(event) {
        event.preventDefault();
        appellations_checknone();
    });*/


    // Check an appellation category (hence its children)
    $('.appellationCategory_check').change(function() {
        //console.log('! AppellationCategory Checkbox change');
        const appellationCategory = $(this).parent();
        const catLabel = appellationCategory.attr("id");
        //console.log(catLabel);
        let  cat_check_status = $(this).prop('checked');
        // How many ras and rcs for this category ?
        const cat_ras_count = references.filter( item => item.appellationCategory === catLabel).filter( item => item.referenceType === 'ra').length
        //console.log(".. cat_ras_count : " + cat_ras_count.toString());
        const cat_rcs_count = references.filter( item => item.appellationCategory === catLabel).filter( item => item.referenceType === 'rc').filter(item => item.rcranow === 'orphanbox').length
        //console.log(".. cat_rcs_count : " + cat_rcs_count.toString());
        //
        // for each appellation
        $(appellationCategory).children(".appellation_dialog").each(function(i, appellation) {
            const appellation_string = $(appellation).children("label").children(".appellation_string").text();
            const appellation_check = $(appellation).children("input");
            const rcs_count = appellations_with_check_status[appellation_string].rcs.length;
            const ras_count = appellations_with_check_status[appellation_string].ras.length;
            if (cat_check_status == false) {
                if (appellation_check.prop('checked') == true) {
                    appellation_check.prop('checked', false);
                    ras_checked_global_count = ras_checked_global_count - ras_count;
                    rcs_checked_global_count = rcs_checked_global_count - rcs_count;
                }
                ;
            }
            if (cat_check_status == true) {
                if (appellation_check.prop('checked') == false) {
                    appellation_check.prop('checked', true);
                    ras_checked_global_count = ras_checked_global_count + ras_count;
                    rcs_checked_global_count = rcs_checked_global_count + rcs_count;
                }
                ;
            }
        });

        // Display how many checked ras and rcs
        document.getElementById('ras_checked_global_count').innerText = ras_checked_global_count.toString();
        document.getElementById('rcs_checked_global_count').innerText = rcs_checked_global_count.toString();

        check_if_toomuch_or_none_references_or_just_exact_after_appellations_checked(ras_checked_global_count, rcs_checked_global_count);

        // to update the ratio checked_appellations/appellations for each category
        appellations_checkall_or_not();

    });

    // Check a single appellation
    $('.appellation_check').change(function() {
        //console.log('! Appellation Checkbox change');
        //
        //$.toast().reset('all');
        // update rcs_checked_global_count
        const appellation = this.parentElement.getElementsByClassName('appellation_string')[0].innerText;
        //console.log('. : '+appellation);
        if (this.checked == true){
            //console.log('.. check ');
            //console.log(appellations_with_check_status[appellation].rcs);
            //console.log(appellations_with_check_status[appellation].ras);
            ras_checked_global_count = ras_checked_global_count + appellations_with_check_status[appellation].ras.length
            rcs_checked_global_count = rcs_checked_global_count + appellations_with_check_status[appellation].rcs.length
        }
        else if (this.checked == false){
            //console.log('.. uncheck ');
            //console.log(appellations_with_check_status[appellation].rcs);
            //console.log(appellations_with_check_status[appellation].ras);
            ras_checked_global_count = ras_checked_global_count - appellations_with_check_status[appellation].ras.length
            rcs_checked_global_count = rcs_checked_global_count - appellations_with_check_status[appellation].rcs.length
        }
        // Display how many checked RAs
        //document.getElementById('rcs_checked_global_count').innerText = rcs_checked_global_count.toString();
        document.getElementById('ras_checked_global_count').innerText = ras_checked_global_count.toString();
        document.getElementById('rcs_checked_global_count').innerText = rcs_checked_global_count.toString();
        //


        //
        check_if_toomuch_or_none_references_or_just_exact_after_appellations_checked(ras_checked_global_count, rcs_checked_global_count);

        // to update the ratio checked_appellations/appellations for each category
        appellations_checkall_or_not();
    });


    $('#appellations_cancel_newsearch').click(function(event) {
        event.preventDefault();
        search_yes_or_no("Souhaitez-vous lancer une nouvelle recherche ? Vous perdrez vos actions non enregistrées.", "false")

    });

    $('#appellations_validate').click(function(event) {
        event.preventDefault();
        $('.appellations_selector_button').prop("disabled", true); // desactivates the button (to prevent new clicks before the dialog closes)
        appellations_dialog_close();
        //console.log(allReferences);
        document.querySelector("body").style.overflow = "auto";     //to enable the window scroll
    });

    appellations_checkall_or_not();

    // any empty appellation category is disabled : grey and no possible check
    /*$(".appellationCategory:not(:has('div'))").each(function(i, appellationCategory) {
        $(this).css('opacity', '0.4');
        $(this).children("input").attr('disabled', '');
    });*/

    // any empty appellation category is disabled : grey and no possible check

    $(".appellationCategory").each(function(i, appellationCategory) {
        if ($(this).hasClass('Category_nonempty')){
            console.log("1");
        }
        else {
            console.log("2");
            $(this).children("input").attr('disabled', 'disabled');
        }
        //$(this).css('opacity', '0.4');
        //$(this).children("input").attr('disabled', '');
    });

};




// Monitors if *all* the appellations have been checked or unchecked by the user
window.appellations_checkall_or_not = function(){
    console.log('appellations_checkall_or_not()');

    $('.appellationCategory_ratio').remove();

    $(".appellationCategory").each(function(i, appellationCategory){
        const appellations = $(appellationCategory).children(".appellation_dialog");
        const appellations_count = appellations.length;
        //console.log("appellations_count : "+ appellations_count.toString())
        const appellations_checked = $(appellationCategory).children(".appellation_dialog").children(":checked");
        const appellations_checked_count = appellations_checked.length;
        //console.log(appellations_checked_count)

        //console.log($(appellationCategory).children('label').text())
        $(appellationCategory).children('label').append('<span class="appellationCategory_ratio">  '+appellations_checked_count.toString()+'/'+appellations_count.toString()+'</span>');

        // if everything is checked
        if (appellations_checked_count == appellations_count && appellations_checked_count != 0) {
            //console.log('appellations_checked_count == appellations_count && appellations_checked_count != 0 ??')
            $(appellationCategory).children("input").prop("checked", true);
            //console.log('.. checks level appellationCategory')
            }
        else {
            $(appellationCategory).children("input").prop("checked", false);
            //console.log('.. unchecks level appellationCategory')
        }



    });
};


window.appellations_dialog_close = function() {

    $.toast().reset('all');

    // allReferences =  all references (rc or ra)
    let references = Object.values(allReferences); //array
    //console.log(allReferences);
    //console.log(references)

    let reference_ids = references.map(item => item.id);
    let references_displayed_before = references.filter( item => item.display === true)
    let reference_ids_displayed_before = references_displayed_before.map(item => item.id);

    // rcs without link to ra ( = orphan rcs)
    let rcs_orphans = references.filter( item => item.referenceType === 'rc').filter(item => item.rcranow === 'orphanbox');
    let rc_ids_allorphans = rcs_orphans.map(item => item.id);
    //console.log('rc_ids_allorphans : '+rc_ids_allorphans)
    // rcs without link to ra ( = orphan rcs) and displayed (display = true)
    let rcs_orphans_displayed_before = rcs_orphans.filter( item => item.display === true)
    let rc_orphans_ids_displayed_before = rcs_orphans_displayed_before.map(item => item.id);
    //console.log('rc_orphans_ids_displayed_before : '+rc_orphans_ids_displayed_before);

    // ras
    let ras = references.filter( item => item.referenceType === 'ra');
    let ra_ids = ras.map(item => item.id);
    //console.log('ras : '+ra_ids)
    // ras displayed (display = true)
    let ras_displayed_before = ras.filter( item => item.display === true)
    let ra_ids_displayed_before = ras_displayed_before.map(item => item.id);
    //console.log('ra_ids_displayed_before : '+ra_ids_displayed_before);

    // appellations_with_check_status
    //
    let appellations_with_check_status = {}
    // rc grouped by appellation
    appellations_with_check_status = references_by_appellation(references)[0];
    //console.log("appellations_with_check_status : ");
    //console.log(appellations_with_check_status);

    const unchecked_appellations_list = [];

    /*
     avant validation :
     nombre de RC affichées
     nombre de RA affichées

     au moment de dialog close
     nombre de RC cochées
     nombre de RA cochées

     ==> compter différences entre les comptes avant et après

     modifier allReferences en modifiant display
     => à partir de display, afficher ou montrer RC ou Ra
     - si référence load false, loas avant de d'afficher'

     */

    // empties appellations_with_check_status
    //appellations_with_check_status.length = 0;

    // listing the unchecked appellations => to remove
    $('#appellation_groups').children("div.appellationCategory").children("div.appellation_dialog").children("input").each(function(i, input) {
        var check_status = $(this).prop( "checked" );
        var appellation = $(this).next().children(".appellation_string").text();
        console.log('- checked ? : '+check_status);
        console.log('- '+appellation);
        // List : all appellations + check True or false
        //          appellations_with_check_status.push([appellation, check_status]);
        // List : only unchecked appellations
        if ( check_status == false ) {
            unchecked_appellations_list.push(appellation);
        }
    });
    //console.log('unchecked_appellations_list : '+JSON.stringify(unchecked_appellations_list));
    //console.log('appellations_with_check_status : '+JSON.stringify(appellations_with_check_status));

    const rc_ids_unchecked_appellations_list = [];
    const ra_ids_unchecked_appellations_list = [];
    unchecked_appellations_list.forEach(function(appellation) {
        //console.log(appellation)
        //console.log("appellation clean : "+appellation)
        appellations_with_check_status[appellation].rcs.forEach(function (rc_id) {
            rc_ids_unchecked_appellations_list.push(rc_id)
        });
        appellations_with_check_status[appellation].ras.forEach(function (ra_id) {
            ra_ids_unchecked_appellations_list.push(ra_id)
        });
    });
    //console.log('rc_ids_unchecked_appellations_list : '+rc_ids_unchecked_appellations_list);
    //console.log('ra_ids_unchecked_appellations_list : '+ra_ids_unchecked_appellations_list);

    /*si affiché avant :
        si coché => rien à faire
        si décoché => cacher
     si non affiché avant :
        si coché => afficher
        si décoché => rien à faire
    */

    // hide orphan rcs
    rc_ids_allorphans.forEach(function(id) {
        //console.log(id);
        if (rc_orphans_ids_displayed_before.includes(id)){                          //was displayed
            if (rc_ids_unchecked_appellations_list.includes(id)){               //unchecked
                //console.log('cacher '+id);
                allReferences[id].hide();
            }
            else {                                                              //checked
                //console.log('laisser '+id+' affiché')
            }
        }
        else {                                                              //was not displayed
            if (rc_ids_unchecked_appellations_list.includes(id)){               //unchecked
                //console.log('laisser '+id+' caché')
            }
            else {                                                              //checked
                //console.log('montrer '+id)
                allReferences[id].show();
            }
        }
    })

    // hide ras (and ipso facto its rcs)
    ra_ids.forEach(function(id) {
        console.log(id);
        if (ra_ids_displayed_before.includes(id)){                          //was displayed
            if (ra_ids_unchecked_appellations_list.includes(id)){               //unchecked
                //console.log('cacher '+id);
                allReferences[id].hide();
            }
            else {                                                              //checked
                //console.log('laisser '+id+' affiché')
            }
        }
        else {                                                              //was not displayed
            if (ra_ids_unchecked_appellations_list.includes(id)){               //unchecked
                                                                                //console.log('laisser '+id+' caché')
            }
            else {                                                              //checked
                //console.log('montrer '+id)
                allReferences[id].show();
            }
        }
    })

    // Necessity to reactivates all the events attached to the rc divs (because some have been just created (or recreated))
    rc_events_attach(); // colors, clicks, sort etc
    ra_events_attach();

    // close the dialog
    $("#appellations_dialog").dialog("close");
    $('#veil').hide();
    //$.toast().reset('all');
    //console.log(allReferences);

    // updates the number of orphan RCs
    rc_count_set('orphanbox');
    // updates the top coloured banner ("jauge"), because some RC may have been hidden or displayed
    colours_proportion();
    references_count_display();

};



window.rc_contextmenu = function(rc_id, e) {

    $('.contextMenu').remove();
    $('.ui-tooltip').remove();

    const rc = allReferences[rc_id];
    const rc_jq_object  =  $('#'+rc_id);
    const rc_db = rc.db

    var rc_contextmenu_html = '<ul class="contextMenu">';

    rc_contextmenu_html += '<li id="rc_save_rclick_info" class="contextMenu_action"></li>'; // dynamically filled by rc_save()
    rc_contextmenu_html += '<li  class="contextMenu_action"><a id="rc_validate" href="#">Ce point d\'accès est à sa place</a></li>';
    rc_contextmenu_html += '<li  class="contextMenu_action"><a id="rc_unvalidate"  href="#">Ce point d\'accès n\'est pas à sa place</a></li>';
    rc_contextmenu_html += '<li  class="contextMenu_action"><a id="rc_connector_unvalidate"  href="#">Le lien proposé n\'est pas le bon</a></li>';
    rc_contextmenu_html += '<li  class="contextMenu_action"><a id="rc_backhome"  href="#">Ramener ce point d\'accès à son état initial</a></li>';
    rc_contextmenu_html += '<hr>';
    rc_contextmenu_html += '<li  class="contextMenu_action"><a id="rc_new_ra_create" href="#">Créer une nouvelle autorité pour ce point d\'accès</a></li>';
    if (rc.why_attributes.length > 0) {
        rc_contextmenu_html += '<hr>';
        rc_contextmenu_html += '<li><b>Informations exploitées par Qualinka : </b>'+rc.why_attributes.join(', ')+' </li>';
    }

    rc_contextmenu_html += '</ul>';

    $('body').append(rc_contextmenu_html);

    var $contextMenu = $(".contextMenu");


    // shows the validation/invalidation buttons (because they may have been hidden by a previous event if the target was an orphan : an orphan RC should not have an in/validation button)
    $('#rc_unvalidate').show();
    $('#rc_validate').show();

    // sudoqual infos for debug purpose.
        /*
     $contextMenu.prepend('<li class="sudoqual_debug">impossiblelinks : '+rc.data("impossibleLinks")+'</li><hr>');
     $contextMenu.prepend('<li class="sudoqual_debug">suggestedlinks : '+rc.data("suggestedLinks")+'</li>');
     $contextMenu.prepend('<li class="sudoqual_debug">computedlink : '+rc.data("rcracomputed")+'</li>');
     $contextMenu.prepend('<li class="sudoqual_debug">case : '+rc.data("case")+'</li>');
     $contextMenu.prepend('<li class="sudoqual_debug">Validated : '+rc.data("validated")+'</li>');
     $contextMenu.prepend('<li class="sudoqual_debug">User set : '+rc.data("userset")+'</li>');
     $contextMenu.prepend('<li class="sudoqual_debug">New link saved : '+rc.data("rasaved")+'</li>');
     $contextMenu.prepend('<li class="sudoqual_debug">databaselink : '+rc.data("rcradatabase")+'</li>');
     $contextMenu.prepend('<li class="sudoqual_debug">initialink : '+rc.data("rcrainitial")+'</li><hr>');
     $contextMenu.prepend('<hr><li class="sudoqual_debug">rc id : '+rc_id+'</li>');
    */

    // To comment if debug mode
    /*if ( login_type != 'vip') {
        $('.sudoqual_debug').hide();
    }*/

    // displays message or link about saving in db
    rc_save(rc_id, 'rclick', rc_db); // TODO fonction à revoir, notamment son nom

    //
    var rc_rainitial = rc.rcrainitial;
    var rc_ranow = rc_jq_object.closest('.ra').attr("id");

    //console.log('rc_rainitial : ' + rc_rainitial);
    //console.log('rc_ranow : ' + rc_ranow);

    // An orphan RC should not have a validation or an invalidation button
    if ( rc_ranow ==  'orphanbox' ) {
        $('#rc_unvalidate').hide();
        $('#rc_validate').hide()
    }

    // An RC without connector *from_* it should not have the rc_connector_unvalidate button
    var connector_class = 'from_'+rc_id;
    if ( $('connection').hasClass(connector_class)) {
        //console.log('RC has a connector');
        $('#rc_connector_unvalidate').show();
    }
    else {
        //console.log('RC has NO connector');
        $('#rc_connector_unvalidate').hide();
    };

    // No validation/invalidation button if the RC has already been moved
    if ( rc_ranow != rc_rainitial) {
        $('#rc_unvalidate').hide();
        $('#rc_validate').hide()
    }
    // No Validation/Invalidation button if the RC has a 'save' button
    // Case = RC comes back home (initial RA) after modification of the RA saved in db
    if ( rc_jq_object.find('.tosave').length ) {
        $('#rc_unvalidate').hide();
        $('#rc_validate').hide();
        $('.contextMenu hr').remove();
    }

    // if RC still in its initial RA and if it has been neither validated nor validated
    // => no "go back home" button
    if ( rc_ranow == rc_rainitial  &&  rc.userset == false ) {
        //console.log('RC is still in its initial RA');
        $('#rc_backhome').hide();
    }
    else {
        //console.log('RC has moved away from its initial RA or has been (un)validated by user');
        $('#rc_backhome').show();
    }

    // Pour l'instant, pas de retour à l'état initial si l'orpheline a été liée (en vrai, dans la base)
    if ( rc_rainitial == 'orphanbox' && rc.rasaved == 'ok' ) {
        $('#rc_backhome').hide();
    }

    // If already validated, no Validate button
    if ( rc.validated == "ok" ){
        $('#rc_validate').hide();
    }
    // If already unvalidated, no UnValidate button
    if ( rc.validated == "ko" ){
        $('#rc_unvalidate').hide();
    }

    $contextMenu.attr('id', 'context_menu_id_'+rc_id);

    $contextMenu.css({
        display: "block",
        left: e.pageX,
        top: e.pageY,
        position: "absolute",
        backgroundColor: "black"
    });

    $( "#rc_backhome" ).click(function(event) {
        event.preventDefault();
        rc_backhome(rc_id, rc_ranow, rc_rainitial);
    });

    $( "#rc_new_ra_create" ).click(function() {
        // creates a new virtual RA (with an RC inside)
        new_ra_creator(rc_id);
        // updates the RC count and size of the start RA
        rc_count_set(rc_ranow);
        ra_resize(rc_ranow);
    });

    $( "#rc_validate" ).click(function(event) {
        event.preventDefault();
        rc_validate(rc_id, '', 'rightclick');
    });

    $( "#rc_unvalidate" ).click(function(event) {
        event.preventDefault();
        rc_unvalidate(rc_id);
    });

    $( "#rc_connector_unvalidate" ).click(function(event) {
        event.preventDefault();
        connector_unvalidate(rc_id);
    });

    $('html').click(function() {
        $('.contextMenu').remove();
    });

};


window.rc_sortable = function() {
    //console.log('FUNCTION sortableRC()');
    /*
     Special cases handled :
     . drag and drop interrupted (if drop outside a drop zone)
     . drop in the current RA : nothing happens
     . drop in the initial RA : rc_backhome() function
     . drop in the current database RA that is neither the current RA nor the initial RA
     */

    var start_ra_parent_id = '';
    var rc_id = '';

    $( ".rcs" ).sortable({
        connectWith: ".rcs",
        handle: ".rc_title",
        //cancel: ".rc_button",
        //tolerance: 'pointer',
        cursor: "move",
        start: function (event, ui) {
            $('.ui-tooltip').remove();
            rc_id = ui.item.attr('id');
            // start container id (as a global variable)
            start_ra_parent_id = ui.item.closest('.ra').attr('id');
            //console.log('dragged item RA at start : '+start_ra_parent_id);
            //
            $(ui.helper).find('.tooltip').hide();
            // desactivates ra scroll (overflow)
            $(".ra_wrap").css("overflow", "visible");

        },
        // when a RC is outside an .rcs, any drop brings the RC back to its origin
        out: function( event, ui ) {
            //console.log('out');
            $(this).sortable( "disable" );
            $(this).sortable( "enable" );
        },
        stop: function (event, ui) {
            console.log('Just moved : rc_id : '+rc_id);

            // reactivates ra scroll (overflow)
            $(".ra_wrap").css("overflow", "auto")

            const rc_jq_object = $('#'+rc_id);
            const rc = allReferences[rc_id];
            // stop container id
            var stop_ra_parent_id = ui.item.closest('.ra').attr('id');
            if ( stop_ra_parent_id == 'orphanbox' ){
                $(this).sortable('cancel');
            }
            else {
                // initial ra id
                //var rc_rainitial = rc.data('rcrainitial');
                const rc_rainitial = rc.rcrainitial
                // database ra
                const rc_rcradatabase = rc.rcradatabase;
                //console.log('dragged item RA at start : '+start_ra_parent_id);
                //console.log('dragged item RA at stop : '+stop_ra_parent_id);

                // if dragdrop inside of the same RA : no effect
                if ( start_ra_parent_id == stop_ra_parent_id ) {
                    //console.log('drop in the same ra => no effect');
                }
                // if the RC comes back to its initial RA (= where it was before user action)
                else if( stop_ra_parent_id == rc_rainitial) {
                    console.log('back home');
                    rc_backhome(rc_id, start_ra_parent_id, rc_rainitial);
                }
                /*
                 Drop in the current database RA that is neither the current RA nor the initial RA.
                 Typical sequence :
                 . At the begininng in RA1 (initial and database RA) ;
                 . then moved and saved to RA2 ;
                 . then moved to RA3 ;
                 . then current drag and drop operation to move to RA2
                 */
                // The RC comes back to where it has been linked+saved after a previous departure from initial RA
                else if( stop_ra_parent_id == rc_rcradatabase) {
                    console.log('The RC comes back to where it has been linked+saved after a previous departure from initial RA')
                    // moves the RC back to its linked/saved RA
                    $('#' + rc_rcradatabase + '_rcs').append($('#' + rc_id));
                    $('#console').children('samp').text('> Le point d\'accès ' + rc_id + ' est retourné à l\'autorité dans laquelle vous l\'aviez enregistrée ' + rc_rcradatabase);
                    //
                    $('#'+rc_id+'_tosave').remove(); // 'save 'icon not relevant here because the RC is already saved here
                    // removes arrow then preprend arrow (to avoid double arrow)
                    $('#'+rc_id+'_rc_title').children('span.move_marker').remove();
                    $('#'+rc_id+'_rc_title').prepend('<span id="'+rc_id+'_validation_marker" class="move_marker">&searr;</span>');
                    //
                    rc.rcranow = stop_ra_parent_id; // updates allReferences with the new rcranow (current parent ra)
                    rc.validated = "ok";
                    rc.userset = true;
                    rc_jq_object.fadeIn(200).fadeOut(200).fadeIn(200).fadeOut(200).fadeIn(200);
                    //Do not call rc_validate(rc_id)
                    // updates the displayed number of RC + size of RAs
                    rc_count_set(start_ra_parent_id);
                    rc_count_set(stop_ra_parent_id);
                    ra_resize(start_ra_parent_id);
                    ra_resize(stop_ra_parent_id);
                }
                // Ordinary case
                else {
                    console.log('** basic drag and drop case');
                    console.log(rc);
                    //
                    $('#'+rc_id+'_source_icon').hide();
                    // updates the displayed number of RC + size of RAs
                    rc_count_set(start_ra_parent_id);
                    rc_count_set(stop_ra_parent_id);
                    ra_resize(start_ra_parent_id);
                    ra_resize(stop_ra_parent_id);
                    //
                    rc_validate(rc_id, start_ra_parent_id, 'dragdrop');
                    console.log(rc);
                    console.log('**')
                }
                //initial_vs_computed();



            }
        }
    });
}




/*
 Resizing a RA according its number of RC.

 */
window.ra_resize = function(ra_id) {
    //console.log('FUNCTION ra_resize()');
    var ra = $('#'+ra_id);
    //var ra_appellation = ra.data("preferedform");
    var ra_wrap = $('#'+ra_id+'_wrap');
    var ra_name = ra.find('.ra_name');
    //console.log('name : '+ra_name.text())
    var ra_rcs = ra.children('.rcs');
    var count_rc = ra_rcs.children().length;

    if ( count_rc < 3) {
        /*.css("width","");

        ra_wrap.children(".ra").children(".rcs").css("width", "");
        ra_wrap.children(".ra").children(".rcs").css("height", "");
        ra_wrap.removeClass("size2");
        ra_wrap.removeClass("size3");
        ra_wrap.removeClass("size4");
        ra_wrap.removeClass("size5");
        //ra_wrap.addClass("size1" );
        ra_wrap.css("width", "320");*/
        ra_wrap.css("width", "320");

    }
    else if ( count_rc > 2 && count_rc < 5) {
        /*ra_wrap.css("width","");
        ra_wrap.children(".ra").children(".rcs").css("width", "");
        ra_wrap.children(".ra").children(".rcs").css("height", "");
        ra_wrap.removeClass("size1");
        ra_wrap.removeClass("size3");
        ra_wrap.removeClass("size4");
        ra_wrap.removeClass("size5");
        //ra_wrap.addClass("size2" );
        */
        ra_wrap.css("width", "320");
    }
    else if ( count_rc > 4 && count_rc < 9) {
        /*ra_wrap.css("width","");
        ra_wrap.children(".ra").children(".rcs").css("width", "");
        ra_wrap.children(".ra").children(".rcs").css("height", "");
        ra_wrap.removeClass("size1");
        ra_wrap.removeClass("size2");
        ra_wrap.removeClass("size4");
        ra_wrap.removeClass("size5");
        //ra_wrap.addClass("size3" );*/
        ra_wrap.css("width","600");
    }
    else if ( count_rc > 8 && count_rc < 37) {
        /*ra_wrap.removeClass("size1");
        ra_wrap.removeClass("size2");
        ra_wrap.removeClass("size3");
        ra_wrap.removeClass("size4");
        ra_wrap.removeClass("size5");*/
        //
        ra_wrap.css("width","600");
        //ra_wrap.children(".ra").children(".rcs").css("width", "568");
        // Dynamic height
        // min_height = '240'
        /*var additional_height_per_row = "96"
         var additional_rc = count_rc - 8;
         console.log('additional_rc : '+additional_rc);
         var additional_rows = Math.floor(additional_rc/4);
         console.log('additional_rows : '+additional_rows);
         var additional_height = parseInt(additional_height_per_row) * additional_rows;
         console.log('additional_height : '+additional_height);*/
        //ra_wrap.children(".ra").children(".rcs").css("height", 300 + additional_height);
    }
    else if ( count_rc > 36 && count_rc < 100) {
        /*ra_wrap.removeClass("size1");
        ra_wrap.removeClass("size2");
        ra_wrap.removeClass("size3");
        ra_wrap.removeClass("size4");
        ra_wrap.removeClass("size5");*/
        //
        ra_wrap.css("width","900");
    }
    else if ( count_rc > 99) {
        /*
        ra_wrap.removeClass("size1");
        ra_wrap.removeClass("size2");
        ra_wrap.removeClass("size3");
        ra_wrap.removeClass("size4");
        ra_wrap.removeClass("size5");
        */
        //
        ra_wrap.css("width","fit-content"); // as large as possible
    }
    /*
     else if ( count_rc > 8 && count_rc < 37) {
     ra_wrap.removeClass("size1");
     ra_wrap.removeClass("size2");
     ra_wrap.removeClass("size3");
     ra_wrap.removeClass("size5");
     ra_wrap.addClass("size4" );
     }
     else if ( count_rc > 36) {
     ra_wrap.removeClass("size1");
     ra_wrap.removeClass("size2");
     ra_wrap.removeClass("size3");
     ra_wrap.removeClass("size4");
     ra_wrap.addClass("size5" );
     }
     */
};


window.rc_validate_effects = function(rc_id, start_ra_parent_id, rc_ra_now, validated_state, validationMarker){
    //console.log('FUNCTION rc_validate_effects()');
    const rc = allReferences[rc_id];
    const rc_db = rc.db;
    const rc_jq_object = $('#'+rc_id);
    rc_jq_object.removeClass("red_core").removeClass("green_core").removeClass("orange_core").removeClass("sudoc_core");
    rc_jq_object.addClass("black_core");
    // keeps the connection if the action was an unvalidation ( validated_boolean param = false ) because what is unvalidated is
    // the current RA, not the computed RA (or the connection to this computed RA)
    if ( validated_state != 'false' ) {
        rc_jq_object.connections('remove');
    }
    $('#'+rc_id+'_tosave').remove();
    $('#'+rc_id+'_rc_title').children('span.validation_marker').remove();
    $('#'+rc_id+'_rc_title').children('span.move_marker').remove();
    $('#'+rc_id+'_rc_title').prepend('<span id="'+rc_id+'_move_marker" class="move_marker">'+validationMarker+'</span>');
    rc.rcranow = rc_ra_now; // updates allreferences !
    rc.userset = true;
    rc.validated = validated_state;
    //
    // specific 'save' icon until saved
    if (updatable_rc_databases.includes(rc_db)) {
                $('#'+rc_id+'_rc_title').prepend('<i id="'+rc_id+'_tosave" class="material-icons tosave">save</i>');
    }
    //
    // shows the title, not the buttons of the RC
    rc_jq_object.children(".rc_title").css("display", "block");
    rc_jq_object.fadeIn(200).fadeOut(200).fadeIn(200).fadeOut(200).fadeIn(200);
    // updates the displayed number of RC + size of RAs
    if (start_ra_parent_id != '') {
        rc_count_set(start_ra_parent_id);
    }
    rc_count_set(rc_ra_now);
    if (start_ra_parent_id != '') {
        ra_resize(start_ra_parent_id);
    }
    ra_resize(rc_ra_now);
    //resizable_check(rc_ra_now);  // RA not resizable if it has at least one RC with a connector
    colours_proportion();
};



// Validates an RC via right-click or via drag&drop
/* If via drag&drop, one needs to know the original RA ("start_ra_parent_id") 1/ to update its size and RC count
 and 2/ to undo the move if so decided */
window.rc_validate = function(rc_id, start_ra_parent_id, action) {

    //var rc = $('#'+rc_id);
    const rc = allReferences[rc_id];
    const rc_jq_object = $("#"+rc_id)   //jquery object, to manipulate dom

    // No tooltip please !
    $('.ui-tooltip').remove();

    // the computed RA
    var rc_racomputed = rc.rcracomputed;
    //console.log('rc_racomputed : '+rc_racomputed);


    // the current RA
    var rc_ra_now = rc_jq_object.closest('.ra').attr('id');

    var actionMarker = '';
    if ( action == 'dragdrop' ||  action == 'newra'){
        actionMarker = '&searr;'    // arrow
    }
    else {
        actionMarker = '&#10003';   // check mark
    }

    // if ra_computed exists
    if (rc_racomputed) {
        console.log('rc_racomputed exists');
        // and if rc_racomputed == rc_ra_now
        if (rc_racomputed == rc_ra_now) {
            console.log('rc_racomputed == rc_ra_now');
            rc_validate_effects(rc_id, start_ra_parent_id, rc_ra_now, 'ok', actionMarker);
            $('#console').children('samp').text('> ');
            if ( action == 'dragdrop') {
                $('#console').children('samp').text('> Vous venez de confirmer le déplacement de ce point d\'accès vers une autre autorité');
            }
            else if ( action == "rightclick") {
                $('#console').children('samp').text('> Vous venez de confirmer que cette autorité est bien à sa place');
            }
            else {
                // other actions : backhome, newra
            }
        }
        // and if rc_racomputed != rc_ra_now :
        else {
            console.log('rc_racomputed != rc_ra_now');
            // Dialog
            $("#validation_dialog_box").html('Voulez-vous vraiment aller à l\'encontre de l\'analyse de Qualinka ?');
            $("#validation_dialog_box").dialog({
                resizable: false,
                modal: true,
                //title: "OUI ou NON",
                title: "",
                height: 320,
                width: 450,
                // In case the impossible RAs of this RC are currently opacified
                // (we force the removing of this style because the dialog box opening prevents the mouseout)
                open: function( event, ui ) {
                    $('.ra_wrap').removeClass('impossibleRA');
                    document.querySelector("body").style.overflow = "hidden";   // disable window scroll
                },
                close : function( event, ui ) {
                    document.querySelector("body").style.overflow = "auto";   // enable window scroll
                },
                buttons: {
                    "Oui": function () {
                        $(this).dialog('close');
                        console.log('OUI : on force la validation en ignorant les calculs');
                        rc_validate_effects(rc_id, start_ra_parent_id, rc_ra_now, 'ok', actionMarker);
                        // console html
                        if ( action == 'dragdrop') {
                            $('#console').children('samp').text('> Vous venez de confirmer le déplacement de ce point d\'accès vers une autre autorité (malgré le diagnostic contraire)');
                        }
                        else if ( action == "rightclick") {
                            $('#console').children('samp').text('> Vous venez de confirmer que cette autorité est bien à sa place (malgré le diagnostic contraire)');
                        }
                        else {
                            // other actions : backhome, newra
                        }
                    },
                    "Non": function () {
                        $(this).dialog('close');
                        console.log('NON');
                        // no validation => The RC goes back to its previous RA
                        if (start_ra_parent_id != '') {
                            $('#' + rc_id).prependTo('#' + start_ra_parent_id + '_rcs');
                        };
                        // console html
                        $('#console').children('samp').text('> Finalement, vous renoncez à contredire le diagnostic');
                        rc_jq_object.css("animation", "blinker 1s linear 1");
                        // shows the title, not the buttons of the RC
                        rc_jq_object.children(".rc_title").css("display", "block");

                        // updates the displayed number of RC + size of RAs
                        // (no start RA after a right click : only the current RA)
                        if (start_ra_parent_id != '') {
                            rc_count_set(start_ra_parent_id);
                            ra_resize(start_ra_parent_id);
                        }
                        rc_count_set(rc_ra_now);
                        ra_resize(rc_ra_now);
                    }
                }
            });
        }
    }
    // RC without ra_computed
    else {
        //console.log('rc without rc_racomputed validated');
        //console.log('rc_ra_now : '+rc_ra_now);
        //if ( rc.hasClass( "red_core" ) ) {
        if (impossibleRA(rc_id, rc_ra_now) == true) {
            //console.log('if the current RA is an impossible link for the current RC');
            // Dialog
            $("#validation_dialog_box").html('Voulez-vous vraiment aller à l\'encontre de l\'analyse de Qualinka ?');
            $("#validation_dialog_box").dialog({
                resizable: false,
                modal: true,
                title: "OUI ou NON",
                height: 300,
                width: 450,
                // In case the impossible RAs of this RC are currently opacified
                // (we force the removing of this style because the dialog box opening prevents the mouseout)
                open: function( event, ui ) {
                    $('.ra_wrap').removeClass('impossibleRA');
                    document.querySelector("body").style.overflow = "hidden";   // disable window scroll
                },
                close : function( event, ui ) {
                    document.querySelector("body").style.overflow = "auto";   // enable window scroll
                },
                buttons: {
                    "Oui": function () {
                        $(this).dialog('close');
                        // rc_validate_effects() removes the connections, althoug irrelevant here
                        rc_validate_effects(rc_id, start_ra_parent_id, rc_ra_now, 'ok', actionMarker);
                        // console html
                        if ( action == 'dragdrop') {
                            $('#console').children('samp').text('> Vous venez de confirmer le déplacement de ce point d\'accès vers une autre autorité (malgré le diagnostic qui considère cette dernière comme impossible)');
                        }
                        else if ( action == "rightclick") {
                            $('#console').children('samp').text('> Vous venez de confirmer que cette autorité est bien à sa place (malgré le diagnostic contraire)');
                        }
                        else {
                            // other actions : backhome, newra
                        }
                    },
                    "Non": function () {
                        $(this).dialog('close');
                        // no validation => The RC goes back to its previous RA
                        if (start_ra_parent_id != '') {
                            $('#' + rc_id).prependTo('#' + start_ra_parent_id + '_rcs');
                        };
                        $('#console').children('samp').text('> Finalement, vous renoncez à contredire le diagnostic');
                        rc_jq_object.css("animation", "blinker 1s linear 1");

                        // updates the displayed number of RC + size of RAs
                        // (no start RA after a right click : only the current RA)
                        if (start_ra_parent_id != '') {
                            rc_count_set(start_ra_parent_id);
                            ra_resize(start_ra_parent_id);
                        }
                        rc_count_set(rc_ra_now);
                        ra_resize(rc_ra_now);
                    }
                }
            });
            // Hides the 'close' default button, to force user to choose
            $('.ui-dialog-titlebar-close').hide();
        }
        else {
            // rc_validate_effects() removes the connections, although irrelevant here
            rc_validate_effects(rc_id, start_ra_parent_id, rc_ra_now, 'ok', actionMarker);
            // console html
            if ( action == 'dragdrop') {
                $('#console').children('samp').text('> Vous avez déplacé ce point d\'accès vers une autre autorité');
            }
            else if ( action == "rightclick") {
                $('#console').children('samp').text('> Selon vous, ce point d\'accès est bien placé');
            }
            else {
                // other actions : backhome, newra
            }

        }
    }

    // jauge : proportions of green orange red
    colours_proportion();
};

// Invalidate function
// the RC PPN is passed as id of the context menu
window.rc_unvalidate= function(rc_id) {
    //console.log('FUNCTION unvalidate()');

    const rc = allReferences[rc_id];
    const rc_jq_object = $("#"+rc_id)   //jquery object, to manipulate dom

    // No tooltip please !
    $('.ui-tooltip').remove();

    // the computed RA
    const rc_racomputed = rc.rcracomputed;
    //console.log('rc_racomputed : '+rc_racomputed);
    // the current RA
    var rc_ra_now = rc_jq_object.closest('.ra').attr('id');;
    //console.log('rc_ra_now : '+rc_ra_now);

    // if ra_computed exists
    if (rc_racomputed) {
        //console.log('rc_racomputed exists');
        // and if rc_racomputed != rc_ra_now
        if (rc_racomputed != rc_ra_now) {
            //console.log('rc_racomputed != rc_ra_now');
            // @todo comment exprimer que le second param est null car non pertinent ici : pas de invalidation vrai drag/drop
            rc_validate_effects(rc_id, '', rc_ra_now, 'ko', 'x');
            // console html
            $('#console').children('samp').text('> Vous venez de confirmer que ce point d\'accès n\'est pas à sa place');
        }

        // and if rc_racomputed == rc_ra_now
        else {
            //console.log('rc_racomputed == rc_ra_now');
            // Dialog
            $("#validation_dialog_box").html('Voulez-vous vraiment aller à l\'encontre de l\'analyse de Qualinka ?');
            $("#validation_dialog_box").dialog({
                resizable: false,
                modal: true,
                title: "OUI ou NON",
                height: 300,
                width: 450,
                open: function( event, ui ) {
                    document.querySelector("body").style.overflow = "hidden";   // disable window scroll
                },
                close : function( event, ui ) {
                    document.querySelector("body").style.overflow = "auto";   // enable window scroll
                },
                buttons: {
                    "Oui": function () {
                        $(this).dialog('close');
                        //console.log('OUI');
                        rc_validate_effects(rc_id, '', rc_ra_now, 'ko', 'x');
                        // console html
                        $('#console').children('samp').text('> Selon vous, ce point d\'accès est mal placé (malgré le diagnostic contraire)')

                    },
                    "Non": function () {
                        $(this).dialog('close');
                        //console.log('NON');
                        // no validation => nothing happens
                        // shows the title, not the buttons of the RC
                        rc_jq_object.children(".rc_title").css("display", "block");
                        rc_jq_object.css("animation", "blinker 1s linear 1");
                        // console html
                        $('#console').children('samp').text('> Finalement, comme le diagnostic, ce point d\'accès vous semble bien placé')
                    }
                }
            });
        }
    }
    // RC without ra_computed
    else {
        //console.log('rc without rc_racomputed validated');
        //console.log('rc_ra_now : '+rc_ra_now);
        //
        rc_validate_effects(rc_id, '', rc_ra_now, 'ko', 'x');
        // console html
        $('#console').children('samp').text('> Selon vous, ce point d\'accès est mal placé')
    }
    colours_proportion()
}

// RC back home function : moves an RC back to its inital RA (= where it was before user action)
window.rc_backhome = function(rc_id, start_ra_parent_id, rc_rainitial) {
    console.log('FUNCTION rc_backhome');
    console.log('.. rc_id '+rc_id);
    console.log('.. start_ra_parent_id '+start_ra_parent_id);
    console.log('.. rc_rainitial '+rc_rainitial);

    var login = getCookie('login');

    const rc = allReferences[rc_id];
    var rc_jq_object = $('#'+rc_id);

    var rc_rcradatabase = rc.rcradatabase;
    var search_appellation = lastname + ', ' + firstname;
    var rc_appellation = rc.features.appellation;
    var nom = rc_appellation.split(',')[0];
    var prenom = appellation_firstname_get(rc_appellation)


    $('#'+rc_id+'_tosave').remove();

    //
    $('#'+rc_id+'_source_icon').show();

    // if, between initial state and come back home, a link to another RA has been saved
    // Then the disk icon is visible
    if ( rc_rainitial != rc_rcradatabase) {
        console.log('if, between initial state and come back home, a link to another RA has been saved. Then the disk icon is visible');
        // moves the RC back home
        $('#' + rc_rainitial + '_rcs').prepend($('#' + rc_id));
        $('#console').children('samp').text('> Le point d\'accès ' + rc_id + ' est retourné à son autorité d\'origine ' + rc_rainitial);
        // specific 'save' icon until saved
        $('#'+rc_id+'_rc_title').prepend('<i id="'+rc_id+'_tosave" class="material-icons tosave">save</i>');
    }
    // back to initial place or state, without 'save' icon
    else {
        console.log('2');
        if (start_ra_parent_id != rc_rainitial) {       // back to the initial RA, not only initial state
            console.log('2a');
            // moves the RC back home
            $('#' + rc_rainitial + '_rcs').prepend($('#' + rc_id));
            // console html
            $('#console').children('samp').text('> Le point d\'accès ' + rc_id + ' est retourné à son autorité d\'origine ' + rc_rainitial);
        }
        // just changes the state (validation marker + @data-validated and @data_userset)
        else {
            console.log('2b');
            $('#console').children('samp').text('> Le point d\'accès ' + rc_id + ' a retrouvé son état initial.');
        }
    }
    $('#' + rc_id + '_rc_title').children('span.move_marker').remove();   // no arrow because the movement has been cancelled
    // as if the user had done nothing :
    rc.validated = "neutral";
    rc.userset = false;  // if userset=true, initial_vs_computed() will ignore this RC, hence no Qka color or connector
    rc.rcranow = rc_rainitial; // Met à jour la RA courante dans le modèle de données
    rc_jq_object.fadeIn(200).fadeOut(200).fadeIn(200).fadeOut(200).fadeIn(200);
    //
    initial_vs_computed(rc_id);
    // updates the count and size of the new RA after move
    rc_count_set(rc_rainitial);
    ra_resize(rc_rainitial);
    // updates the count and size of the RA before move
    rc_count_set(start_ra_parent_id);
    ra_resize(start_ra_parent_id);


};

// Link Invalidate function
// the RC PPN is passed as id of the context menu
window.connector_unvalidate = function(rc_id) {

    //console.log('FUNCTION connector_unvalidate');

    // gets the RC PPN from the context menu div.
    /*var rc_id = $(this).closest('.contextMenu').attr('id');
     console.log('rc_id : '+rc_id);
     rc_id = rc_id.substring(16);
     console.log('rc_id : '+rc_id);*/

    // Dialog
    $("#validation_dialog_box").html('Voulez-vous vraiment aller à l\'encontre de l\'analyse de Qualinka ?');
    $("#validation_dialog_box").dialog({
        resizable: false,
        modal: true,
        title: "OUI ou NON",
        height: 300,
        width: 450,
        open: function( event, ui ) {
            document.querySelector("body").style.overflow = "hidden";   // disable window scroll
        },
        close : function( event, ui ) {
            document.querySelector("body").style.overflow = "auto";   // enable window scroll
        },
        buttons: {
            "Oui": function () {
                $(this).dialog('close');
                //console.log('OUI');
                // removes the connections
                $('#'+rc_id).connections('remove');
                // console html
                $('#console').children('samp').text('> Selon vous, le lien proposé n\'était pas le bon');
            },
            "Non": function () {
                $(this).dialog('close');
                //console.log('NON');
                // no validation => nothing happens
                // console html
                $('#console').children('samp').text('> Finalement, comme le diagnostic, ce point d\'accès vous semble bien placée')
            }
        }
    });
};

// Sorts RA A-Z (by appellation)
// Works as intended only if all the RA appellations have been loaded (ajax async)
window.ra_sort_by_appellation = function() {
    //console.log('FUNCTION ra_sort_by_appellation()');

    var ras_container = $('#ras');
    var ras_array = $('.ra_wrap');

    ras_array.sort(function(a,b){
        //var an = a.children('.ra').children('.header').children('.ra_name').data('title')
        var aid = a.id;
        var bid = b.id;
        var aname = $('#'+aid).children('.ra').data('preferedform');
        var bname = $('#'+bid).children('.ra').data('preferedform');
        //console.log('aname : '+aname);
        //console.log('bname : '+bname);

        if(aname > bname) {
            return 1;
        }
        if(aname < bname) {
            return -1;
        }
        else {
            return 0;
        }

    });
    //console.log(JSON.stringify(ras_array));
    ras_array.detach().appendTo(ras_container);

    $('#console').children('samp').text('> Autorités triées de A à Z')

}

// Sort RCS by colour, for a given RA
/*
 Order :
 1. red
 2. red + ?
 3. orange
 4. green + ?
 5. green
 */
// @todo : reprendre. classer par cas sudoqual ou bien état après modifications de la partition par utilisateur ?
window.rc_sort_bycolour = function() {
    //console.log('FUNCTION rc_sort_bycolour() : start');
    $('.ra').each(function(i, ra) {
        //console.log($(ra).attr('id')+' to process');
        var rcs_array = [];
        $(ra).children('.rcs').children('div[data-case="1"].rc.green_core').each(function(ii, rc) {
            //console.log($(rc).attr('id')+' to process');
            rcs_array.push(rc);
            rc.remove();
        });
        $(ra).children('.rcs').children('div[data-case="6"].rc.green_core').each(function(ii, rc) {
            //console.log($(rc).attr('id')+' to process');
            rcs_array.push(rc);
            rc.remove();
        });
        // orange > case 7
        $(ra).children('.rcs').children('.rc.orange_core').each(function(ii, rc) {
            //console.log($(rc).attr('id')+' to process');
            rcs_array.push(rc);
            rc.remove();
        });
        $(ra).children('.rcs').children('div[data-case="8"].rc.red_core').each(function(ii, rc) {
            //console.log($(rc).attr('id')+' to process');
            rcs_array.push(rc);
            rc.remove();
        });
        $(ra).children('.rcs').children('div[data-case="2"].rc.red_core').each(function(ii, rc) {
            //console.log($(rc).attr('id')+' to process');
            rcs_array.push(rc);
            rc.remove();
        });
        // updates dom
        $(rcs_array).each(function(iii, rc) {
            $(ra).children('.rcs').prepend(rc);
        });
    });
    $('#console').children('samp').text('> Affichage du diagnostic de Qualinka')
    //console.log('FUNCTION rc_sort_bycolour() : end')

}




// sets the number of RC for a RA
window.rc_count_set = function(ra_id) {
    //console.log('FUNCTION rc_count_set()');
    var ra = $('#'+ra_id);
    //console.log(ra);
    var count_rc = ra.children('.rcs').children('.rc:visible').length;
    //alert(count_rc.toString() + " selon count dom")
    let references = Object.values(allReferences); //array
    //console.log(allReferences);
    //console.log(references)

    let ccount_rcs = references.filter( item => item.referenceType === 'rc').filter( item => item.rcranow === ra_id).length;
    //alert(ccount_rcs.toString() + " selon count allreferences")

    //console.log('How many RC for the RA '+ra_id+' : '+count_rc);
    ra.children('.header').children('div').children('.count_rc').text(ccount_rcs);
}

// jauge : proportions of green orange red
window.colours_proportion = function() {
    //console.log('FUNCTION colours_proportion()');
    //if ($('.rc.black_core').length == 0) {
    var ccount_rc = 0;
    var ccount_validated_check_rc = 0;
    var ccount_validated_cross_rc = 0;
    var ccount_sudocorphan_rc = 0;
    var ccount_green_rc = 0;
    var ccount_orange_rc = 0;
    var ccount_red_rc = 0;
    var ratio_validated_check_rc = 0;
    var ratio_validated_cross_rc = 0;
    var ratio_sudocorphan_rc = 0;
    var ratio_green_rc = 0;
    var ratio_orange_rc = 0;
    var ratio_red_rc = 0;

    ccount_rc = $('.rc:visible').length;
    //console.log('ccount_rc : ' + ccount_rc);

    ccount_validated_check_rc = $('.rc:visible[data-validated="ok"]').length; // TODO utiliser allreferences
    //console.log('ccount_validated_check_rc : ' + ccount_validated_check_rc);
    /*
     ccount_validated_cross_rc = $('.rc.black_core').length
     console.log('ccount_green_rc : ' + ccount_green_rc)
     */

    ccount_sudocorphan_rc = $('.rc:visible.sudoc_core').length;
    //console.log('ccount_sudocorphan_rc : ' + ccount_sudocorphan_rc);

    ccount_green_rc = $('.rc.green_core').length;
    //console.log('ccount_green_rc : ' + ccount_green_rc);
    ccount_orange_rc = $('.rc.orange_core').length;
    //console.log('ccount_orange_rc : ' + ccount_orange_rc);
    ccount_red_rc = $('.rc:visible.red_core').length;
    //console.log('ccount_red_rc : ' + ccount_red_rc);

    ratio_orange_rc = Math.floor((ccount_orange_rc / ccount_rc) * 100);
    //console.log('ratio_orange_rc : ' + ratio_orange_rc);
    ratio_red_rc = Math.floor((ccount_red_rc / ccount_rc) * 100);
    /*if ( ccount_red_rc > 0) {
     ratio_red_rc = ratio_red_rc + 5 ;
     };*/
    //console.log('ratio_red_rc : ' + ratio_red_rc);
    ratio_green_rc = Math.floor((ccount_green_rc / ccount_rc) * 100);
    //console.log('ratio_green_rc : ' + ratio_green_rc);
    ratio_sudocorphan_rc = Math.floor((ccount_sudocorphan_rc / ccount_rc) * 100);
    /*if ( ccount_sudocorphan_rc > 0) {
     ratio_sudocorphan_rc = ratio_sudocorphan_rc + 5
     };*/
    //console.log('ratio_sudocorphan_rc : ' + ratio_sudocorphan_rc);
    //
    ratio_validated_check_rc = 100 - (ratio_orange_rc + ratio_red_rc + ratio_green_rc + ratio_sudocorphan_rc);
    //console.log('ratio_validated_check_rc : ' + ratio_validated_check_rc);

    // sets color + percentage for each section of the jauge

    // this section of the jauge is the default one : the less orange/red/orange/orphan, the more of this one
    $('#jauge1').css('width', ratio_validated_check_rc + '%');
    $('#jauge1').attr('title', ccount_validated_check_rc + ' biblio(s) validée(s) par l\'utilisateur');
    //
    $('#jauge2').css('width', ratio_green_rc + '%');
    $('#jauge2').removeClass('black_core');
    $('#jauge2').addClass('green_core');
    $('#jauge2').attr('title', ccount_green_rc + ' biblios en vert : tout va bien');
    //
    $('#jauge3').css('width', ratio_orange_rc + '%');
    $('#jauge3').removeClass('black_core');
    $('#jauge3').addClass('orange_core');
    $('#jauge3').attr('title', ccount_orange_rc + ' biblios en orange : dans le doute...');
    //
    $('#jauge4').css('width', ratio_sudocorphan_rc + '%');
    $('#jauge4').removeClass('black_core');
    $('#jauge4').addClass('sudoc_core');
    $('#jauge4').attr('title', ccount_sudocorphan_rc + ' orpheline(s) : il y a un problème');
    //
    $('#jauge5').css('width', ratio_red_rc + '%');
    $('#jauge5').removeClass('black_core');
    $('#jauge5').addClass('red_core');
    $('#jauge5').attr('title', ccount_red_rc + ' biblio(s) en rouge : il y a un problème')
    //}
};
