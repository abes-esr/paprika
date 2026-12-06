"use strict";

// Dedicated config for Paprika
import CONFIG from './paprika.config.js';

const levenshtein = require('js-levenshtein');


// Partition cleans, after new search or erasing the previous search
window.partition_clean = function() {
    // if new search before closing the reference detail display
    $('.detail_solo').remove();
    //
    $("#orphanbox_rcs").empty();
    $("#orphanbox").hide();
    // empties and resets #ras appearance : not opacified
    $("#ras").empty().fadeTo( "fast", 1 );

    $('#gobal_header_references_count').text('');

    // réinitialise la jauge
    $('#jauge2').removeClass('green_core').addClass('black_core');
    $('#jauge3').removeClass('orange_core').addClass('black_core');
    $('#jauge4').removeClass('red_core').addClass('black_core');
    $('#jauge5').removeClass('sudoc_core').addClass('black_core');

    $('#console').children('samp').html('');

    $('#global_buttons').hide();
    $('#global_buttons_login').hide();
    $('#appellations_selector').hide();

    history.pushState(null, '', '/');
    document.title = 'paprika';

    // resets
    variant_searches_done = new Set();

};

window.search_display_ras = function(ra_search_main_ids) {
    $.each(ra_search_main_ids, function(i, ra) {
        const ra_id = ra.id;
        allReferences[ra_id].show();
    });

    // activates the .ra events
    ra_events_attach()
    //
    //references_count_display();
    //
}

window.search_display_rcs = function(rc_search_main_ids) {

    var orphanbox = $('#orphanbox');
    orphanbox.show();
    // resets, if a focus event has opacified the orphanbox
    orphanbox.css('opacity', '1');

    $.each(rc_search_main_ids, function(i, rc) {
        const rc_id = rc.id;
        allReferences[rc_id].show();
    });

    // activates the .ra events
    //rc_events_attach()
    //
    //references_count_display();
}


/*
Decides when to display the results, according to the number of RA and non-linked RC found,
which are known only when all searches are finished.
That is why one must wait for all searches to be finished.

If all searches are finished:
    - If main RCs exist:
        - If <51 main RAs: show RCs, then RAs
        - Else: show appellations selector
    - Else (no main RCs):
        - If main RAs:
            - If <51: show RAs
            - Else: show appellations selector
        - Else:
            - If background results: show appellations selector
            - Else: show "No result" toast
Else:
    - Do nothing (wait for all searches)

*/

window.search_display_according_results_count = function() {
    console.log('search_display_according_results_count');

    if ( ra_running_searches.length == 0 && rc_running_searches.length == 0 ) {

        console.log('no more searches running, so we can display the results');

        $.toast().reset('all');     //hides "recherche en cours" pop up

        const references = Object.values(allReferences); //array
        let ra_search_main_ids        = [];
        let ra_search_background_ids  = [];
        let rc_search_main_ids        = [];
        let rc_search_background_ids  = [];
        ra_search_main_ids        = references.filter( item => item.referenceType === 'ra').filter( item => item.searchType === 'main_search');
        ra_search_background_ids  = references.filter( item => item.referenceType === 'ra').filter( item => item.searchType === 'background_search');
        rc_search_main_ids        = references.filter( item => item.referenceType === 'rc').filter( item => item.searchType === 'main_search');
        rc_search_background_ids  = references.filter( item => item.referenceType === 'rc').filter( item => item.searchType === 'background_search');        

        if ( rc_search_main_ids.length > 0 ) {
            if ( ra_search_main_ids.length < 51 ){
                search_display_rcs(rc_search_main_ids);
                //alert('on affiche les rc')
                if ( ra_search_main_ids.length > 0 ){
                    //alert('on affiche les ra')
                    search_display_ras(ra_search_main_ids);
                    if ( ra_search_background_ids.length > 0 || rc_search_background_ids.length > 0){
                        console.log('DISPLAY RED LIGHT next SELECTOR Button');
                        //document.getElementById('appellations_selector').classList.add("blink_long");
                    }
                }
            }
            else {
                appellations_selector('Sélectionner des appellations', 'if_too_much_ras_check_all_mainsearch_appellations');
                //DISPLAY SELECTOR with MESSAGE 'blabla'
            }
        }
        else if ( rc_search_main_ids.length == 0 ){
            if ( ra_search_main_ids.length > 0){
                if ( ra_search_main_ids.length < 51 ){
                    search_display_ras(ra_search_main_ids);
                }
                if ( ra_search_main_ids.length > 51 ){
                    appellations_selector('Sélectionner des appellations', 'if_too_much_ras_check_all_mainsearch_appellations');
                }
            }
            else if ( ra_search_main_ids.length == 0 ){
                if ( ra_search_background_ids.length > 0 || rc_search_background_ids.length > 0 ) {
                    appellations_selector('Sélectionner des appellations', '');
                }
                else {
                    $.toast({
                        text: 'Aucun résultat : essayer une autre appellation',
                        icon: 'info',
                        position: 'mid-center',
                        allowToastClose: true,
                        hideAfter: false
                    });
                }
            }
            /*else if ( ra_search_main_ids.length > 50 ){
                appellations_selector('Réduire la recherche en décochant des appellations (maximum 50 autorités)', 'if_too_much_ras_check_all_mainsearch_appellations');
                //DISPLAY SELECTOR with MESSAGE 'blabla'
            }*/
            }
            else {
            $.toast({
                text: 'Aucun résultat : essayer une autre appellation',
                icon: 'info',
                position: 'mid-center',
                allowToastClose: true,
                hideAfter: false
            });
            }
        }
    else {
        console.log('recherche pas finie côté rc ou ra')
    }
}


/*window.check_if_ra_search_noresult = function() {
    console.log('FUNCTION check_if_ra_search_noresult()')
    console.log('ra_search_main_done : '+ra_search_main_done)
    console.log('ra_search_main_count : '+ra_search_main_count)
    if (ra_search_main_done == 'done' && ra_search_main_count == 0 ){
        console.log('1')
        if (ra_search_background_done == 'not launched'){
            console.log('1.1')
            //appellations_selector();
            alert('Recherche bredouille')
        }
        else if (ra_search_background_done == 'done') {
            console.log('1.2')
            if (ra_search_background_count > 0){
                console.log('1.2.1')
                appellations_selector();
            }
            else if (ra_search_background_count == 0){
                console.log('1.2.2')
                alert('Recherche bredouille')
            }
        }
        else {
            console.log('1.3')
        }
    }
}*/

/*window.check_if_toomuch_ras_from_search = function() {
    console.log('FUNCTION check_if_toomuch_ras_from_search()')
    console.log('ra_search_main_done : '+ra_search_main_done)
    console.log('ra_search_main_count : '+ra_search_main_count)
    if (ra_search_main_done == 'done' && ra_search_main_count > 19 ){
        // do not open the appellations selector if the background search is running
        if (ra_search_background_done == 'not launched' || ra_search_background_done == 'done'){
            appellations_selector();
        }
    }
}*/

window.check_if_toomuch_or_none_references_or_just_exact_after_appellations_checked = function(ras_checked_global_count, rcs_checked_global_count) {
    //console.log('check_if_toomuch_or_none_references_or_just_exact_after_appellations_checked()');

    /*
    . If more than 50 ras :
        . if only exact appellation checked => Validation possible
        . otherwise => Validation impossible + Info message
    . If 0 ras => Validation impossible + Info message
    . Otherwise => Validation possible

     */

    $.toast().reset('all');

    var height = $(window).height();
    var top_ = height*0.11;
    var width = $(window).width();
    var left_ = width*0.45;

    if (ras_checked_global_count > 49 ) {
        if ($('#sameLastname_sameFirstname').find('div').find('input:checked').length > 0   // if exact appellation checked
            && $('#sameLastname_matchingInitials').find('div').find('input:checked').length == 0
            && $('#sameLastname_similarFirstname').find('div').find('input:checked').length == 0
            && $('#similarLastname_sameFirstname').find('div').find('input:checked').length == 0
            && $('#similarLastname_similarFirstname').find('div').find('input:checked').length == 0
        ) {
            $('#appellations_validate').prop("disabled", false);
            //$('#appellations_cancel_newsearch').hide();
            $('#ras_checked_global_count').css('color', 'black');
            $('#rcs_checked_global_count').css('color', 'black');
        }
        else {
            $('#appellations_validate').prop("disabled", true);
            //$('#appellations_cancel_newsearch').show();
            //console.log('trop de ras');
            $('#ras_checked_global_count').css('color', '#a94442');
            $('#rcs_checked_global_count').css('color', '#a94442');
            $.toast({
                text: 'Pour pouvoir valider, il ne doit pas y avoir plus de 49 autorités.<br>Sauf si vous  <a id="sameLastname_sameFirstname_check_link" href="#" style="font-size: 100%;">cochez seulement l\'appellation exacte</a>.',
                icon: 'error',
                position: {
                    left: left_,
                    top: top_
                },
                allowToastClose: false,
                hideAfter: false
            });
            // Check only the exact appellation > "Validate" button will appear even if more than 49 appellations

        }
    }
    else if (ras_checked_global_count == 0 && rcs_checked_global_count == 0 ){
        $('#appellations_validate').prop("disabled", true);
        //$('#appellations_cancel_newsearch').show();
        //console.log('0 ra et 0 rc');
        $('#ras_checked_global_count').css('color', '#a94442');
        $('#rcs_checked_global_count').css('color', '#a94442');
        $.toast({
            text: 'Sélectionnez au moins une appellation',
            icon: 'error',
            position: {
                left: left_,
                top: top_
            },
            allowToastClose: false,
            hideAfter: false
        })
    }
    else {
        $('#appellations_validate').prop("disabled", false);
        //$('#appellations_cancel_newsearch').hide();
        $('#ras_checked_global_count').css('color', 'black');
        $('#rcs_checked_global_count').css('color', 'black');
    }

    // Click to uncheck all but exact appellation
    $('#sameLastname_sameFirstname_check_link').click(function (event) {
        event.preventDefault();
        appellations_selector_check_only_exact_appellation();
    });
}

window.appellations_selector_check_only_exact_appellation = function() {

        //$.toast().reset('all');
        $.toast({
            text: 'Attends !',
            icon: 'info',
            position: 'mid-center',
            allowToastClose: false,
            hideAfter: false
        })
        $(".appellationCategory_check").each(function (i, tocheck) {
            //if ( $(tocheck).prop("checked") == true ) {
            $(tocheck).prop("checked", false);
            $(tocheck).change();
            //}
        });
        const zero = 0;
        document.getElementById('ras_checked_global_count').innerText = zero.toString();
        document.getElementById('rcs_checked_global_count').innerText = zero.toString();
        $('#sameLastname_sameFirstname_check').prop("checked", true);
        $('#sameLastname_sameFirstname_check').change();
        $.toast().reset('all');
};

/*
 FUNCTION check_if_rcs_toload_at_zero()

As long as some RC has no attributes, no terminal action :
. no display of the global button
. no storing of the partition_before (for sqal benchmark)
. no generation of a Sqal JSON file on the disk ... if window.save_file == 'ok'
 */
window.check_if_rcs_toload_at_zero = function() {
    //console.log('FUNCTION check_if_rcs_toload_at_zero');
    //console.log('rcs_toload in check_if_rcs_toload_at_zero() : '+window.rcs_toload)

    //console.log('nb de RC : '+$('.rc').length);
    //var rc_notloaded_count = $('.rc[data-load="false"]').length;
    //console.log('nb de RC not loaded : '+rc_notloaded_count);

    if( window.rcs_toload == 0 ) {
        console.log('FUNCTION check_if_rcs_toload_at_zero = 0');
        $('#global_buttons').css('display', 'block');
        // #ra_maximize button hidden (until #ra_minimize clicked)
        $('#ra_minimize').show();
        $('#ra_maximize').hide();
        //
        if (auth_selected) {
            $('#global_buttons_login').show();
        }
        $('#appellations_selector').show();

        // global buttons display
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
            // sudoqual2 button visibility depending on the default setting
            // if sudoqual2_button_default_visibility == true, always shows the button
            // this setting is set in config.js
            if (sudoqual2_button_default_visibility == true) {
                $('#sudoqual2_button').show();      
            }
            else {
                $('#sudoqual2_button').hide();  
            }
            $('#sudoqual2_clusters_button').hide();
            $('#sudoqual2_benchmark_button').hide();
        }

        partition_events_attach();  //activation of global buttons...

        rc_events_attach(); // colors, clicks, sort etc

        // Hides RC and RA whose appellation does not match the search terms (searched appellation)
        //reference_hidden_if_not_match_referenceAppellation_searchAppellation();


        //
        //check_if_ra_search_noresult();

        //
        references_count_display();

        // Shows the RC whose bibliographic record is the 'source' of the RA
        // source here = the bib record from which the authority record has been created
        $('#ras').find('.rc').each(function() {
            var rc_id = $(this).attr('id');
            var rc_title = allReferences[rc_id].features.title;
            var ra_parent_id = $(this).closest('.ra').attr("id");
            if (ra_parent_id != 'orphanbox') {
                var ra_sources = allReferences[ra_parent_id].features.sources;
                //console.log('*** titres RC, RA');
                //console.log('' + rc_title);
                //console.log('' + ra_sources);
                if (source_check(ra_sources, rc_title)) {
                    allReferences[rc_id].source = true; // not in features, because not a descriptive property
                    $('#' + rc_id + '_source_icon').remove();
                    $('#' + rc_id + '_rc_title').prepend('<i id="' + rc_id + '_source_icon" title="Source de l\'autorité" class="material-icons md-14 source_marker_normal">home</i>');
                    $(this).closest('.rcs').prepend($('#' + rc_id));  // moves the source rc at the first place
                }
                else {
                    //alert(ra_parent_id)
                }
            }
        });


        // Focus on references identified by the values from url param 'ppns'
        // Ex : http://localhost:3000/?lastname=nicolas&firstname=yann&ppns=23241355X,233778136
        $( ppns_focus ).each(function(i,ppn) {

            $('.ra,.rc')
                .filter(function( index ) {
                return $( this ).attr( "id" ).replace(ra_id_build('', default_ra_database), '').replace('sudoc', '').substring(0, 9) == ppn;   // 9 first characters because RC have "-{position}" after the ppn, as in 23241355X-1
                }).each(function(i, reference) {
                    const reference_id = reference.id
                    const rc_type = allReferences[reference_id].referenceType
                    if ( rc_type == 'rc'){
                        var rcs = $(reference).closest('.rcs');
                        var ra_wrap = $(reference).closest('.ra_wrap');
                        $(reference).children(".rc_title").children(".rc_title_string").addClass('focus_reference');
                        rcs.prepend($(reference));                  // moves the focused rc at the first place
                        $('#ras').prepend(ra_wrap);                 // moves the ra of the focused rc at the first place
                    }
                    if ( rc_type == 'ra' ){
                        $(reference).children(".header").children(".ra_name").addClass('focus_reference');
                        $('#ras').prepend($('#'+reference_id+'_wrap'));      // moves the focused ra at the first place
                    }
            });
        });

        // for benchmark generation
        // sudoqual2_partition() returns JSON, so one has to convert JSON to Object

        partition_before = JSON.parse(sudoqual2_partition('sudoc-rc-ra'));
        //var sudoqual2_partition_json = sudoqual2_partition('sudoc-rc-ra')
        //partition_before = JSON.parse(sudoqual2_partition_json);

        //if (window.save_file == 'ok'){ sudoqual2_partition_save_to_file(sudoqual2_partition_json, lastname, firstname, ''); }
    }
    else {
        $('#global_buttons').css('display', 'none');
        // #ra_maximize button hidden (until #ra_minimize clicked)
        $('#ra_minimize').hide();
        $('#ra_maximize').hide();
        //
        $('#global_buttons_login').hide();
        $('#appellations_selector').hide();
    }
};

// Saves the current sudoqual2 partition to a JSON file');
window.sudoqual2_partition_save_to_file = function(sudoqual2_partition_json, lastname, firstname, file_name_end) {
    console.log('save current sudoqual2 partition to file');
    var sudoqual2_partition_json_pretty = JSON.stringify(JSON.parse(sudoqual2_partition_json), null, 1 )    // parse the json string, then stringify+indent
    var FileSaver = require('file-saver');
    var blob = new Blob([sudoqual2_partition_json_pretty], {type: "text/plain;charset=utf-8"});
    FileSaver.saveAs(blob, lastname+"_"+firstname+file_name_end+".json");
}


// Console > how many RC and RA ?
window.references_count_display = function() {
    console.log("references_count_display")
    let ccount_ra = 0;
    let ccount_rc = 0;

    let references = Object.values(allReferences); //array
    //console.log(allReferences);
    //console.log(references)

    ccount_ra = references.filter( item => item.referenceType === 'ra').filter( item => item.display === true).length;
    ccount_rc = references.filter( item => item.referenceType === 'rc').filter( item => item.display === true).length;

    //ccount_ra = $('.ra').length - 1; // to exclude orphanbox
    //ccount_rc = $('.rc').length;

    let string1 = "";
    let string2 = "";
    // Plural or not
    if (ccount_ra > 1){
        string1 = "autorités";
    }
    else {
        string1 = "autorité";
    }
    if (ccount_rc > 1){
        string2 = "points";
    }
    else {
        string2 = "point";
    }
    const message = ccount_ra+' '+string1+' et  '+ccount_rc+' ' +string2+' d\'accès à l\'écran';
    $('#gobal_header_references_count').text(message);
    //
    $('#console').children('samp').text("> Affichage des autorités et des points d\'accès");
};

// text sync between the .ra_hint and its prompt window
window.ra_hint_prompt = function(hint) {
    var prompt_in = hint.text();
    var prompt_out = prompt('Écrivez un pense-bête :', prompt_in);
    // If prompt empty/null, we keep the text of the hint as before the prompt opening.
    // Important because if you click on 'cancel' from the prompt, it sends back NULL
    if ( prompt_out == '' || prompt_out == null ){
        prompt_out = prompt_in;
    }
    hint.text(prompt_out);
    hint.attr("title", prompt_out);
};


// Sync highlightning of attributes in RC/RA comparison (detail fullscreen)
window.reference_detail_attribute_highlight = function() {
    $('#reference_detail_container').find('.reference_details_table').find('tr')
        .mouseenter(function() {
            var attribute = $( this ).attr('class');
            $('tr').not('[class="'+attribute+'"]').stop( true, true ).delay(100).fadeTo( "fast", 0.33 );
        })
        .mouseleave(function() {
            var attribute = $( this ).attr('class');
            $('tr').not('[class="'+attribute+'"]').stop( true, true ).fadeTo( "fast", 1 );
        });
};

// Is this RA computed as impossibleLink for this Rc ?
// Exemple : Pascal Ollivier (RC "la jungle..." et RA (1980-...)
// Is this RA an impossible link for this RC, according to Qualinka ?
// (impossibleLinks is filled by sudoqual_add_to_ui())
window.impossibleRA = function(rc_id, ra_id) {
    const impossible_ras = allReferences[rc_id].impossibleLinks || [];
    return impossible_ras.includes(ra_id);
};

// Type of a login : 'vip', 'coraut' or 'basic' (the lists are in paprika.config.js)
window.login_check = function(login) {
    if ( vip_logins.includes(login) ) {
        return 'vip';
    }
    else if ( coraut_logins.includes(login) ) {
        return 'coraut';
    }
    else {
        return 'basic';
    }
};

// Cookies handling

// Escapes a text coming from a source (title, name, server message...) before it goes into HTML
window.escape_html = function(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
};

window.getCookie = function(name) {
    var v = document.cookie.match('(^|;) ?' + name + '=([^;]*)(;|$)');
    return v ? v[2] : null;
}


// RA not resizable if it has at least one RC with a connector
// If the .rcs div of the RA is resized, the RA (.ra_wrap) is also resized.
window.resizable_check = function(ra_id) {
    console.log('FUNCTION resizable_check');
    console.log("ra_id : "+ra_id);
    var ra = $('#'+ra_id);
    var ra_wrap = $('#'+ra_id+'_wrap');
    if ( sudoqual_done == "true" ) {
        console.log("ra_has_connected_rc(ra_id) : "+ra_has_connected_rc(ra_id));
        if ( ra_has_connected_rc(ra_id) == true) {
            ra_wrap.css("resize", "none").css("height", "");
            ra_wrap.addClass("noresizable");
        }
        else {
            //ra_wrap.resizable();
            /*ra_wrap.find('.rcs').resizable({
             resize: function( event, ui ) {alert("jagrandis")}
             });*/
            ra_wrap.css("resize", "both");

        }
    }
};

window.ra_has_connected_rc = function(ra_id) { // ne marche pas : ra_has_connected_rc('idref15278389X')
    var rc_with_connector = [];
    $('#'+ra_id).find('.rc').each(function() {
        var rc_id = $( this ).attr("id");
        //console.log(rc_id)
        var rc = $('#'+rc_id);
        var rc_radatabase = rc.attr("data-rcradatabase");
        var rc_racomputed = rc.attr("data-rcracomputed");
        //console.log(rc_racomputed)
        var rc_userset = rc.attr("data-userset");
        if ( rc_radatabase != rc_racomputed && rc_userset != 'true') {
            rc_with_connector.push(rc_id);
        }
    });
    console.log("rc_with_connector : "+rc_with_connector)
    if ( rc_with_connector.length > 0 ){
        return true;
    }
    else {
        return false;
    }

};

// generated random color (to get one and unique color for all RC of the same cluster)
// + last value  == transparency ==> RGBa
window.colorGen1 = function() {
    const r = Math.floor(Math.random() * 256);
    const g = Math.floor(Math.random() * 256);
    const b = Math.floor(Math.random() * 256);
    return "rgb(" + r + "," + g + "," + b + ",0.3)";
}

// extracts the first name from the appellation
// blank if no firstname in appellation
window.appellation_firstname_get = function(appellation) {
    var fname = '';
    if (appellation.split(', ').length > 1)
    {
        fname = appellation.split(',')[1].split('(')[0].trim();  // after comma, before parenthesis, trim spaces
    }
    else {
        fname = '';
    }
    return fname;
}

//
window.allReferences_add_appellations = function(reference_id, lastName, firstName) {


    if (firstName === null) {
        firstName = '';
    }
    else {
        firstName = firstName;
    }

    allReferences[reference_id].lastName = lastName;
    allReferences[reference_id].firstName = firstName;

    let appellation = '';
    if (firstName === '') {
        appellation = lastName;
    }
    else {
        appellation = lastName + ', ' + firstName;
    }
    allReferences[reference_id].appellation = appellation;

    // poorer version of the appellation to make easier the sorting (in appellations_selector) or the comparison with the search terms
    const lastName_raw = removeDiacritics(lastName.toLowerCase());
    let firstName_raw = '';
    if (firstName === '') {
        firstName_raw = '';
    }
    else {
        firstName_raw = removeDiacritics(firstName.toLowerCase()).trim().replaceAll('.', '');
        ;
    }

    let appellation_raw = '';
    if (firstName === '') {
        appellation_raw = lastName_raw;
    }
    else {
        appellation_raw = lastName_raw + ', ' + firstName_raw;
    }
    allReferences[reference_id].appellation_raw = appellation_raw;
};

// removes diacritics
window.removeDiacritics = function(str) {

    var defaultDiacriticsRemovalMap = [
        {'base':'A', 'letters':/[\u0041\u24B6\uFF21\u00C0\u00C1\u00C2\u1EA6\u1EA4\u1EAA\u1EA8\u00C3\u0100\u0102\u1EB0\u1EAE\u1EB4\u1EB2\u0226\u01E0\u00C4\u01DE\u1EA2\u00C5\u01FA\u01CD\u0200\u0202\u1EA0\u1EAC\u1EB6\u1E00\u0104\u023A\u2C6F]/g},
        {'base':'AA','letters':/[\uA732]/g},
        {'base':'AE','letters':/[\u00C6\u01FC\u01E2]/g},
        {'base':'AO','letters':/[\uA734]/g},
        {'base':'AU','letters':/[\uA736]/g},
        {'base':'AV','letters':/[\uA738\uA73A]/g},
        {'base':'AY','letters':/[\uA73C]/g},
        {'base':'B', 'letters':/[\u0042\u24B7\uFF22\u1E02\u1E04\u1E06\u0243\u0182\u0181]/g},
        {'base':'C', 'letters':/[\u0043\u24B8\uFF23\u0106\u0108\u010A\u010C\u00C7\u1E08\u0187\u023B\uA73E]/g},
        {'base':'D', 'letters':/[\u0044\u24B9\uFF24\u1E0A\u010E\u1E0C\u1E10\u1E12\u1E0E\u0110\u018B\u018A\u0189\uA779]/g},
        {'base':'DZ','letters':/[\u01F1\u01C4]/g},
        {'base':'Dz','letters':/[\u01F2\u01C5]/g},
        {'base':'E', 'letters':/[\u0045\u24BA\uFF25\u00C8\u00C9\u00CA\u1EC0\u1EBE\u1EC4\u1EC2\u1EBC\u0112\u1E14\u1E16\u0114\u0116\u00CB\u1EBA\u011A\u0204\u0206\u1EB8\u1EC6\u0228\u1E1C\u0118\u1E18\u1E1A\u0190\u018E]/g},
        {'base':'F', 'letters':/[\u0046\u24BB\uFF26\u1E1E\u0191\uA77B]/g},
        {'base':'G', 'letters':/[\u0047\u24BC\uFF27\u01F4\u011C\u1E20\u011E\u0120\u01E6\u0122\u01E4\u0193\uA7A0\uA77D\uA77E]/g},
        {'base':'H', 'letters':/[\u0048\u24BD\uFF28\u0124\u1E22\u1E26\u021E\u1E24\u1E28\u1E2A\u0126\u2C67\u2C75\uA78D]/g},
        {'base':'I', 'letters':/[\u0049\u24BE\uFF29\u00CC\u00CD\u00CE\u0128\u012A\u012C\u0130\u00CF\u1E2E\u1EC8\u01CF\u0208\u020A\u1ECA\u012E\u1E2C\u0197]/g},
        {'base':'J', 'letters':/[\u004A\u24BF\uFF2A\u0134\u0248]/g},
        {'base':'K', 'letters':/[\u004B\u24C0\uFF2B\u1E30\u01E8\u1E32\u0136\u1E34\u0198\u2C69\uA740\uA742\uA744\uA7A2]/g},
        {'base':'L', 'letters':/[\u004C\u24C1\uFF2C\u013F\u0139\u013D\u1E36\u1E38\u013B\u1E3C\u1E3A\u0141\u023D\u2C62\u2C60\uA748\uA746\uA780]/g},
        {'base':'LJ','letters':/[\u01C7]/g},
        {'base':'Lj','letters':/[\u01C8]/g},
        {'base':'M', 'letters':/[\u004D\u24C2\uFF2D\u1E3E\u1E40\u1E42\u2C6E\u019C]/g},
        {'base':'N', 'letters':/[\u004E\u24C3\uFF2E\u01F8\u0143\u00D1\u1E44\u0147\u1E46\u0145\u1E4A\u1E48\u0220\u019D\uA790\uA7A4]/g},
        {'base':'NJ','letters':/[\u01CA]/g},
        {'base':'Nj','letters':/[\u01CB]/g},
        {'base':'O', 'letters':/[\u004F\u24C4\uFF2F\u00D2\u00D3\u00D4\u1ED2\u1ED0\u1ED6\u1ED4\u00D5\u1E4C\u022C\u1E4E\u014C\u1E50\u1E52\u014E\u022E\u0230\u00D6\u022A\u1ECE\u0150\u01D1\u020C\u020E\u01A0\u1EDC\u1EDA\u1EE0\u1EDE\u1EE2\u1ECC\u1ED8\u01EA\u01EC\u00D8\u01FE\u0186\u019F\uA74A\uA74C]/g},
        {'base':'OI','letters':/[\u01A2]/g},
        {'base':'OO','letters':/[\uA74E]/g},
        {'base':'OU','letters':/[\u0222]/g},
        {'base':'P', 'letters':/[\u0050\u24C5\uFF30\u1E54\u1E56\u01A4\u2C63\uA750\uA752\uA754]/g},
        {'base':'Q', 'letters':/[\u0051\u24C6\uFF31\uA756\uA758\u024A]/g},
        {'base':'R', 'letters':/[\u0052\u24C7\uFF32\u0154\u1E58\u0158\u0210\u0212\u1E5A\u1E5C\u0156\u1E5E\u024C\u2C64\uA75A\uA7A6\uA782]/g},
        {'base':'S', 'letters':/[\u0053\u24C8\uFF33\u1E9E\u015A\u1E64\u015C\u1E60\u0160\u1E66\u1E62\u1E68\u0218\u015E\u2C7E\uA7A8\uA784]/g},
        {'base':'T', 'letters':/[\u0054\u24C9\uFF34\u1E6A\u0164\u1E6C\u021A\u0162\u1E70\u1E6E\u0166\u01AC\u01AE\u023E\uA786]/g},
        {'base':'TZ','letters':/[\uA728]/g},
        {'base':'U', 'letters':/[\u0055\u24CA\uFF35\u00D9\u00DA\u00DB\u0168\u1E78\u016A\u1E7A\u016C\u00DC\u01DB\u01D7\u01D5\u01D9\u1EE6\u016E\u0170\u01D3\u0214\u0216\u01AF\u1EEA\u1EE8\u1EEE\u1EEC\u1EF0\u1EE4\u1E72\u0172\u1E76\u1E74\u0244]/g},
        {'base':'V', 'letters':/[\u0056\u24CB\uFF36\u1E7C\u1E7E\u01B2\uA75E\u0245]/g},
        {'base':'VY','letters':/[\uA760]/g},
        {'base':'W', 'letters':/[\u0057\u24CC\uFF37\u1E80\u1E82\u0174\u1E86\u1E84\u1E88\u2C72]/g},
        {'base':'X', 'letters':/[\u0058\u24CD\uFF38\u1E8A\u1E8C]/g},
        {'base':'Y', 'letters':/[\u0059\u24CE\uFF39\u1EF2\u00DD\u0176\u1EF8\u0232\u1E8E\u0178\u1EF6\u1EF4\u01B3\u024E\u1EFE]/g},
        {'base':'Z', 'letters':/[\u005A\u24CF\uFF3A\u0179\u1E90\u017B\u017D\u1E92\u1E94\u01B5\u0224\u2C7F\u2C6B\uA762]/g},
        {'base':'a', 'letters':/[\u0061\u24D0\uFF41\u1E9A\u00E0\u00E1\u00E2\u1EA7\u1EA5\u1EAB\u1EA9\u00E3\u0101\u0103\u1EB1\u1EAF\u1EB5\u1EB3\u0227\u01E1\u00E4\u01DF\u1EA3\u00E5\u01FB\u01CE\u0201\u0203\u1EA1\u1EAD\u1EB7\u1E01\u0105\u2C65\u0250]/g},
        {'base':'aa','letters':/[\uA733]/g},
        {'base':'ae','letters':/[\u00E6\u01FD\u01E3]/g},
        {'base':'ao','letters':/[\uA735]/g},
        {'base':'au','letters':/[\uA737]/g},
        {'base':'av','letters':/[\uA739\uA73B]/g},
        {'base':'ay','letters':/[\uA73D]/g},
        {'base':'b', 'letters':/[\u0062\u24D1\uFF42\u1E03\u1E05\u1E07\u0180\u0183\u0253]/g},
        {'base':'c', 'letters':/[\u0063\u24D2\uFF43\u0107\u0109\u010B\u010D\u00E7\u1E09\u0188\u023C\uA73F\u2184]/g},
        {'base':'d', 'letters':/[\u0064\u24D3\uFF44\u1E0B\u010F\u1E0D\u1E11\u1E13\u1E0F\u0111\u018C\u0256\u0257\uA77A]/g},
        {'base':'dz','letters':/[\u01F3\u01C6]/g},
        {'base':'e', 'letters':/[\u0065\u24D4\uFF45\u00E8\u00E9\u00EA\u1EC1\u1EBF\u1EC5\u1EC3\u1EBD\u0113\u1E15\u1E17\u0115\u0117\u00EB\u1EBB\u011B\u0205\u0207\u1EB9\u1EC7\u0229\u1E1D\u0119\u1E19\u1E1B\u0247\u025B\u01DD]/g},
        {'base':'f', 'letters':/[\u0066\u24D5\uFF46\u1E1F\u0192\uA77C]/g},
        {'base':'g', 'letters':/[\u0067\u24D6\uFF47\u01F5\u011D\u1E21\u011F\u0121\u01E7\u0123\u01E5\u0260\uA7A1\u1D79\uA77F]/g},
        {'base':'h', 'letters':/[\u0068\u24D7\uFF48\u0125\u1E23\u1E27\u021F\u1E25\u1E29\u1E2B\u1E96\u0127\u2C68\u2C76\u0265]/g},
        {'base':'hv','letters':/[\u0195]/g},
        {'base':'i', 'letters':/[\u0069\u24D8\uFF49\u00EC\u00ED\u00EE\u0129\u012B\u012D\u00EF\u1E2F\u1EC9\u01D0\u0209\u020B\u1ECB\u012F\u1E2D\u0268\u0131]/g},
        {'base':'j', 'letters':/[\u006A\u24D9\uFF4A\u0135\u01F0\u0249]/g},
        {'base':'k', 'letters':/[\u006B\u24DA\uFF4B\u1E31\u01E9\u1E33\u0137\u1E35\u0199\u2C6A\uA741\uA743\uA745\uA7A3]/g},
        {'base':'l', 'letters':/[\u006C\u24DB\uFF4C\u0140\u013A\u013E\u1E37\u1E39\u013C\u1E3D\u1E3B\u017F\u0142\u019A\u026B\u2C61\uA749\uA781\uA747]/g},
        {'base':'lj','letters':/[\u01C9]/g},
        {'base':'m', 'letters':/[\u006D\u24DC\uFF4D\u1E3F\u1E41\u1E43\u0271\u026F]/g},
        {'base':'n', 'letters':/[\u006E\u24DD\uFF4E\u01F9\u0144\u00F1\u1E45\u0148\u1E47\u0146\u1E4B\u1E49\u019E\u0272\u0149\uA791\uA7A5]/g},
        {'base':'nj','letters':/[\u01CC]/g},
        {'base':'o', 'letters':/[\u006F\u24DE\uFF4F\u00F2\u00F3\u00F4\u1ED3\u1ED1\u1ED7\u1ED5\u00F5\u1E4D\u022D\u1E4F\u014D\u1E51\u1E53\u014F\u022F\u0231\u00F6\u022B\u1ECF\u0151\u01D2\u020D\u020F\u01A1\u1EDD\u1EDB\u1EE1\u1EDF\u1EE3\u1ECD\u1ED9\u01EB\u01ED\u00F8\u01FF\u0254\uA74B\uA74D\u0275]/g},
        {'base':'oi','letters':/[\u01A3]/g},
        {'base':'ou','letters':/[\u0223]/g},
        {'base':'oo','letters':/[\uA74F]/g},
        {'base':'p','letters':/[\u0070\u24DF\uFF50\u1E55\u1E57\u01A5\u1D7D\uA751\uA753\uA755]/g},
        {'base':'q','letters':/[\u0071\u24E0\uFF51\u024B\uA757\uA759]/g},
        {'base':'r','letters':/[\u0072\u24E1\uFF52\u0155\u1E59\u0159\u0211\u0213\u1E5B\u1E5D\u0157\u1E5F\u024D\u027D\uA75B\uA7A7\uA783]/g},
        {'base':'s','letters':/[\u0073\u24E2\uFF53\u00DF\u015B\u1E65\u015D\u1E61\u0161\u1E67\u1E63\u1E69\u0219\u015F\u023F\uA7A9\uA785\u1E9B]/g},
        {'base':'t','letters':/[\u0074\u24E3\uFF54\u1E6B\u1E97\u0165\u1E6D\u021B\u0163\u1E71\u1E6F\u0167\u01AD\u0288\u2C66\uA787]/g},
        {'base':'tz','letters':/[\uA729]/g},
        {'base':'u','letters':/[\u0075\u24E4\uFF55\u00F9\u00FA\u00FB\u0169\u1E79\u016B\u1E7B\u016D\u00FC\u01DC\u01D8\u01D6\u01DA\u1EE7\u016F\u0171\u01D4\u0215\u0217\u01B0\u1EEB\u1EE9\u1EEF\u1EED\u1EF1\u1EE5\u1E73\u0173\u1E77\u1E75\u0289]/g},
        {'base':'v','letters':/[\u0076\u24E5\uFF56\u1E7D\u1E7F\u028B\uA75F\u028C]/g},
        {'base':'vy','letters':/[\uA761]/g},
        {'base':'w','letters':/[\u0077\u24E6\uFF57\u1E81\u1E83\u0175\u1E87\u1E85\u1E98\u1E89\u2C73]/g},
        {'base':'x','letters':/[\u0078\u24E7\uFF58\u1E8B\u1E8D]/g},
        {'base':'y','letters':/[\u0079\u24E8\uFF59\u1EF3\u00FD\u0177\u1EF9\u0233\u1E8F\u00FF\u1EF7\u1E99\u1EF5\u01B4\u024F\u1EFF]/g},
        {'base':'z','letters':/[\u007A\u24E9\uFF5A\u017A\u1E91\u017C\u017E\u1E93\u1E95\u01B6\u0225\u0240\u2C6C\uA763]/g}
    ];

    for(var i=0; i<defaultDiacriticsRemovalMap.length; i++) {
        str = str.replace(defaultDiacriticsRemovalMap[i].letters, defaultDiacriticsRemovalMap[i].base);
    }

    return str;

}


window.reference_appellation_categorize = function(reference_id, reference_lastname, reference_firstname) {
    //console.log('reference_appellation_categorize : '+reference_id);
    const search_firstname = firstname;
    const search_lastname_raw = removeDiacritics(lastname.toLowerCase()) ;
    const search_firstname_raw = removeDiacritics(firstname.toLowerCase()) ;
    const reference_lastname_raw = removeDiacritics(reference_lastname.toLowerCase());
    const reference_firstname_raw = removeDiacritics(reference_firstname.toLowerCase().split('(')[0].trim());
    const initial_match = appellation_initial_match(search_firstname, reference_firstname);     //true or false

    if( reference_lastname_raw == search_lastname_raw &&
        reference_firstname_raw == search_firstname_raw )
    {
        allReferences[reference_id].appellationCategory = 'sameLastname_sameFirstname';
    }
    else if( reference_lastname_raw == search_lastname_raw &&
             appellation_initial_match(search_firstname, reference_firstname)
             && reference_firstname.length < 4)
    {
        allReferences[reference_id].appellationCategory = 'sameLastname_matchingInitials';
    }
    else if( reference_lastname_raw == search_lastname_raw &&
             reference_firstname_raw != search_firstname_raw )
    {
        allReferences[reference_id].appellationCategory = 'sameLastname_similarFirstname';
    }
    else if( reference_lastname_raw != search_lastname_raw &&
             reference_firstname_raw == search_firstname_raw )
    {
        allReferences[reference_id].appellationCategory = 'similarLastname_sameFirstname';
    }
    else if( reference_lastname_raw != search_lastname_raw &&
             reference_firstname_raw != search_firstname_raw )
    {
        allReferences[reference_id].appellationCategory = 'similarLastname_similarFirstname';
    }
    else {
        allReferences[reference_id].appellationCategory = 'NULL';
    }
};

window.appellation_initial_match = function(search_firstname, reference_firstname) {
    //console.log('search_firstname : ' + search_firstname);
    //console.log('reference_firstname : ' + reference_firstname);
    const reference_firstname_firstblock_lower = reference_firstname.split(' ')[0].toLocaleLowerCase();
    const search_firstname_firstblock_lower = search_firstname.split(' ')[0].toLocaleLowerCase();
    //console.log("reference_firstname_firstblock_lower : "+reference_firstname_firstblock_lower);
    //console.log("search_firstname_firstblock_lower : "+search_firstname_firstblock_lower)

    if (/-/g.test(search_firstname_firstblock_lower)){       //tiret donc deux composants

        const el1 = search_firstname_firstblock_lower.split('-')[0];
        const el2 = search_firstname_firstblock_lower.split('-')[1];

        const search_firstname_firstblock_lower_initials = [];

        const search_firstname_firstblock_lower_initials_el1 = [];
        search_firstname_firstblock_lower_initials_el1.push(el1.slice(0,1));
        search_firstname_firstblock_lower_initials_el1.push(el1.slice(0,1).concat('.'));
        search_firstname_firstblock_lower_initials_el1.push(el1.slice(0,2).concat('.'));
        //
        search_firstname_firstblock_lower_initials.push.apply(search_firstname_firstblock_lower_initials, search_firstname_firstblock_lower_initials_el1)

        const search_firstname_firstblock_lower_initials_el2 = [];
        search_firstname_firstblock_lower_initials_el2.push(el2.slice(0,1));
        search_firstname_firstblock_lower_initials_el2.push(el2.slice(0,1).concat('.'));
        search_firstname_firstblock_lower_initials_el2.push(el2.slice(0,2).concat('.'));
        //

        for (var i = 0, len = search_firstname_firstblock_lower_initials_el1.length; i < len; i++) {
            for (var ii = 0, len = search_firstname_firstblock_lower_initials_el2.length; ii < len; ii++) {
                search_firstname_firstblock_lower_initials.push(search_firstname_firstblock_lower_initials_el1[i]+'-'+search_firstname_firstblock_lower_initials_el2[ii]);
                search_firstname_firstblock_lower_initials.push(el1+'-'+search_firstname_firstblock_lower_initials_el2[ii]);
            }
        }

        console.log(search_firstname_firstblock_lower_initials)

        if (search_firstname_firstblock_lower_initials.includes(reference_firstname_firstblock_lower)){
            console.log('initials match : true')
            return true
        }
        else {
            console.log('initials match : false')
            return false
        }
    }
    else {          // pas de tiret donc un seul composant

        const search_firstname_firstblock_lower_initials = [];
        search_firstname_firstblock_lower_initials.push(search_firstname_firstblock_lower.slice(0,1));
        search_firstname_firstblock_lower_initials.push(search_firstname_firstblock_lower.slice(0,1).concat('.'))
        search_firstname_firstblock_lower_initials.push(search_firstname_firstblock_lower.slice(0,2).concat('.'))

        //console.log("search_firstname_firstblock_lower_initials : "+search_firstname_firstblock_lower_initials)

        if (search_firstname_firstblock_lower_initials.includes(reference_firstname_firstblock_lower)){
            //console.log('initials match : true')
            return true
        }
        else {
            //console.log('initials match : false')
            return false
        }
    }
}




// tests if a JSON string is valid or not
window.IsValidJSONString = function(str) {
    try {
        JSON.parse(str);
    } catch (e) {
        return false;
    }
    return true;
}

// Titles comparison with levenshtein similarity
// An RA may have several sources.
window.source_check = function(ra_sources, rc_title) {

    var source_match = 0;

    $(ra_sources).each(function(i, ra_source) {

        var ra_title = ra_source.split('/')[0].toLowerCase();
        rc_title = rc_title.toLowerCase();
        var rc_maintitle = rc_title.split(' : ')[0];

        var titles_distance = levenshtein(ra_title, rc_title);
        var titles_maxlength = Math.max(ra_title.length, rc_title.length);
        var titles_levenshtein_ratio = 1 - (titles_distance / titles_maxlength);

        var maintitles_distance = levenshtein(ra_title, rc_maintitle);
        var maintitles_maxlength = Math.max(ra_title.length, rc_maintitle.length)
        var maintitles_levenshtein_ratio = 1 - (maintitles_distance / maintitles_maxlength)

        //console.log('titles_levenshtein_ratio : '+ titles_levenshtein_ratio.toString());
        //console.log('maintitles_levenshtein_ratio : '+maintitles_levenshtein_ratio.toString());

        if (titles_levenshtein_ratio >= 0.6 || maintitles_levenshtein_ratio >= 0.8) {
            //console.log(Modèles économiques des musées et bibliothèques)
            source_match = source_match +1
        }
        else {
            //console.log('Titres trop éloignés : '+titles_levenshtein_ratio)
        }
    });

    if (source_match > 0){          // one matching source is enough
        return true
    }

}

//
window.update_all = function() {
    console.log('FUNCTION update_all()');
    const rc_to_update = Object.values(allReferences).filter( item => item.referenceType === "rc").filter( item => item.rcrainitial != item.rcranow).filter( item => item.rasaved == "neutral").map(item => item.id);
    console.log(rc_to_update);
    rc_to_update.forEach((rc_id, index) => {
        const rc_ranow = allReferences[rc_id].rcranow;
        console.log(rc_ranow)
        const rc_radatabase = allReferences[rc_id].rcradatabase;
        console.log(rc_radatabase)
        const db = allReferences[rc_id].db;
        console.log(db)
        const function_to_call = db + '_update_link';
        window[function_to_call](rc_id, rc_radatabase, rc_ranow, "");

    })
};

// RA ID utilities — use these everywhere instead of hardcoded 'idref'
window.ra_id_build = function(raw_id, ra_db) {
    var prefix = (ra_databases_config[ra_db] && ra_databases_config[ra_db].id_prefix) ? ra_databases_config[ra_db].id_prefix : ra_db;
    return prefix + raw_id;
};
window.ra_id_strip = function(full_id, ra_db) {
    var prefix = (ra_databases_config[ra_db] && ra_databases_config[ra_db].id_prefix) ? ra_databases_config[ra_db].id_prefix : ra_db;
    return full_id.replace(prefix, '');
};

// test deploiement 2