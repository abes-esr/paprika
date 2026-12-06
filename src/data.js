
//
window.ra_details_ui = function(ra_id) {

    //console.log('FUNCTION ra_details_ui()');
    //console.log('*** Displays RA attributes ***');

    const ra_jq_object = $('#'+ra_id);

    const ra = allReferences[ra_id];
    const ra_ppn = ra.features.record_id;

    const db = ra.db;

    //var ra_appellation = $('#'+ra_id).data("preferedform");
    const ra_appellation = ra.features.preferedform
    let ra_detail_element = $();  //jquery object

    const ra_cfg = ra_databases_config[db];
    const ra_raw_id = ra_cfg ? ra_id_strip(ra_id, db) : ra_id;
    const ra_href = ra_cfg ? ra_cfg.public_url.replace('{raw_id}', ra_raw_id) : '#';
    const ra_logo_src = (ra_cfg && ra_cfg.logo) ? ra_cfg.logo : '/images/' + db + 'Logo_small.png';

    let ra_detail = '';
    ra_detail = ra_detail + '<div id="' + ra_id + '_detail" class="ra_detail">';
    ra_detail = ra_detail + '<a href="#" id="reference_detail_close"><i class="material-icons md-36">close</i></a>';
    //ra_detail = ra_detail + '<a href="#" id="reference_detail_fullscreen"><i class="material-icons md-36">fullscreen</i></a>';
    ra_detail = ra_detail + '<div class="reference_detail_appellation">'+escape_html(ra_appellation);
    ra_detail = ra_detail + '<a class="ra_detail_link" target="_blank" href="'+escape_html(ra_href)+'" title="'+escape_html(ra_appellation)+'"><img alt="logo '+db+'" src="'+ra_logo_src+'"></a>';
    ra_detail = ra_detail + '</div>';
    ra_detail = ra_detail + '<div id="'+ra_id+'_ra_hint_detail" class="ra_hint ra_hint_detail">Écrivez un pense-bête...</div>';
    ra_detail = ra_detail + '<div id="'+ra_id+'_reference_tabs" class="ra_tabs">';
    ra_detail = ra_detail + '<ul class="reference_in_box_tabs"><li><a href="#'+ra_id+'_reference_tabs-1">Synthèse</a></li><li><a href="#'+ra_id+'_reference_tabs-2">Bibliographie</a></li></ul>';
    ra_detail = ra_detail + '<div id="'+ra_id+'_reference_tabs-1" class="r_tab"><table class="reference_details_table"><tbody></tbody></table></div>';
    ra_detail = ra_detail + '<div id="'+ra_id+'_reference_tabs-2" class="r_tab"><table class="reference_details_table"><tbody></tbody></table></div>';
    ra_detail = ra_detail + '</div>';
    ra_detail = ra_detail + '</div>';
    //console.log('ra_detail : '+ra_detail);
    $('body').append(ra_detail);
    $('#veil').show();

    // copy+paste ra_hint content from main screen to detail screen
    $('#'+ra_id+'_ra_hint_detail').html($('#'+ra_id+'_ra_hint_normal').text());
    $('#'+ra_id+'_ra_hint_detail').attr('title', $('#'+ra_id+'_ra_hint_normal').text());

    $('.ra_hint_detail').click(function () {
        var hint = $(this);
        ra_hint_prompt(hint);
    });

    ra_detail_element = $('#' + ra_id + '_detail');

    $('#reference_detail_close').click(function(event) {
        event.preventDefault();
        $('#veil').hide();
        // copy+paste ra_hint content from detail screen to main screen
        var ra_hint_detail = $('#'+ra_id+'_ra_hint_detail').html();
        //console.log(ra_hint_detail);
        $('#'+ra_id+'_ra_hint_normal').html(ra_hint_detail);
        $('#'+ra_id+'_ra_hint_normal').attr('title', ra_hint_detail);
        $('.detail_solo').remove();
        // Unopacify #ras, #orphanbox
        $('#ras, #orphanbox').fadeTo( "fast", 1 );
        ra_jq_object.fadeIn(200).fadeOut(200).fadeIn(200).fadeOut(200).fadeIn(200);
    });

    // Opens the full screen with RA on the right and RCs on the right
    $('#reference_detail_fullscreen').click(function(event) {
        event.preventDefault();
        $('#veil').hide();
        reference_detail_container('ra');
        // sends the ra_detail to the full screen
        $('#reference_detail_container').append(ra_detail_element);
        ra_detail_element.removeClass("detail_solo").addClass("detail_both");
        $('#reference_detail_fullscreen').remove()
        $('#reference_detail_close').remove();
        alert

        // First child RC
        var rc_id = $('#'+ra_id+' .rc:last-child').attr('id');
        //console.log('rc_id : '+rc_id);
        // creates the rc_detail
        rc_details_ui(rc_id);
        var rc_detail_element = $('#' + rc_id + '_detail');
        // moves the rc_detail into the fullpage container
        $('#reference_detail_container').prepend(rc_detail_element);
        //rc_detail_element.removeClass("detail_solo");
        $('#reference_detail_fullscreen').remove();
        $('#reference_detail_close').remove();

        reference_detail_attribute_highlight();
    })

    $( '#'+ra_id+'_reference_tabs' ).tabs();

    //$( '#'+ra_id+'_detail').children('#'+ra_id+'_reference_tabs').children('#'+ra_id+'_reference_tabs-1').prepend('<p>id : '+ra_id+'</p>');
    // RA id
    attribute_display(ra_id, 'single_reference', 'record_id', 'Identifiant', 'singleline', 'tabs-1');
    // variantforms
    attribute_display(ra_id, 'single_reference', 'variantforms', 'Formes rejetées', 'list', 'tabs-1');
    // roles (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'roles_fr', 'Rôles', 'tagcloud', 'tabs-1');
    // sources
    attribute_display(ra_id, 'single_reference', 'sources', 'Source', 'list', 'tabs-1');
    //bioNote
    attribute_display(ra_id, 'single_reference', 'bioNote', 'Note bio.', 'list', 'tabs-1');
    //noteGen
    attribute_display(ra_id, 'single_reference', 'noteGen', 'Note', 'list', 'tabs-1');
    // cocontribs (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'cocontribs', 'Co-contributeurs dans le Sudoc', 'tagcloud', 'tabs-1');
    // corporateBodies (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'corporateBodies', 'Collectivités associées dans le Sudoc', 'tagcloud', 'tabs-1');
    // domains (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'subjects', 'Sujets', 'tagcloud', 'tabs-1');
    attribute_display(ra_id, 'aggregated_reference', 'domains', 'Domaines', 'tagcloud', 'tabs-1');
    attribute_display(ra_id, 'aggregated_reference', 'deweys', 'Dewey', 'tagcloud', 'tabs-1');
    attribute_display(ra_id, 'aggregated_reference', 'meshs', 'MeSH', 'tagcloud', 'tabs-1');
    // citations (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'citation', 'Réf. bibl.', 'list', 'tabs-2');
    // publicationDates (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'publicationDate', 'Dates de publication', 'tagcloud', 'tabs-1');
    // originalPublicationDates (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'originalPublicationDate', 'Dates de publication d\'origine', 'tagcloud', 'tabs-1');
    // docLangs (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'docLang', 'Langues', 'tagcloud', 'tabs-1');
    // publishers (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'publisher', 'Editeurs', 'tagcloud', 'tabs-1');
    // publisherPlace (aggregation of RC attributes)
    attribute_display(ra_id, 'aggregated_reference', 'publisherPlace', 'Lieux d\'édition', 'tagcloud', 'tabs-1');

    // add icon to copy the reference id
    reference_copyButton_add(ra_id, ra_ppn, 'ra');

};
"use strict";

window.rc_details_ui = function(rc_id) {

    console.log('FUNCTION rc_details_ui()');
    //console.log('*** Displays RC attributes ***');

    //var rc = $('#'+rc_id); à virer
    const rc = allReferences[rc_id];
    const rc_jq_object = $("#"+rc_id)

    const rc_ppn = rc.features.record_id;
    const rc_pos = rc.id;
    const record_url = rc.features.record_url;

    const rc_db = rc.db;

    const rc_appellation = rc.features.appellation;
    let rc_role = "";
    if (rc.features.roles_fr.length == 0){
        rc_role = '[Fonction à préciser]';
    }
    else {
        rc_role = rc.features.roles_fr.join(", ");
    }

    const rc_ranow = rc.rcranow;

    // parent RA
    //const ra_id = $("#"+rc_id).closest('.ra').attr('id');

    // Header + empty table
    let rc_detail ='';
    rc_detail = rc_detail + '<div id="' + rc_id + '_detail" class="rc_detail">';
    rc_detail = rc_detail + '<a href="#" id="reference_detail_close"><i class="material-icons">close</i></a>';
    // no extended display RC+RA (fullscreen) if the RA does not exist (orphan RC) or the RA is new (not yet saved in idref db)
    if ( rc_ranow != 'orphanbox' && !$('#'+rc_ranow).hasClass('new_ra') ) {
        rc_detail = rc_detail + '<a href="#" id="reference_detail_fullscreen" title="Comparer avec l\'autorité liée"><i class="material-icons">fullscreen</i></a>';
    }
    rc_detail = rc_detail + '<div rc_detail_block>';
    rc_detail = rc_detail + '<div class="reference_detail_appellation">'+escape_html(rc_appellation)+'</div>';
    rc_detail = rc_detail + '<div class="rc_detail_contrib">'+escape_html(rc_role)+' de</div>';
    rc_detail = rc_detail + '<div id="'+rc_id+'_detail_biblio" class="rc_detail_biblio">'+escape_html(rc.features.citation)+' ';
    if ( rc.features.record_id_star ){
        //rc_detail = rc_detail + '<a class="db_logo_link" target="_blank" href="https://www.sudoc.fr/'+rc_ppn+'" title="'+rc.record_id_star+'"><img alt="logo Star" src="/images/star_medium.png"></a>';
        rc_detail = rc_detail + '<a class="record_link" target="_blank" href="'+escape_html(record_url)+'" title="'+escape_html(rc.features.record_id_star)+'"><img alt="logo Star" src="/images/star_medium.png"></a>';

    }
    else {
        //rc_detail = rc_detail + '<a class="db_logo_link" target="_blank" href="https://www.sudoc.fr/'+rc_ppn+'" title="'+rc_ppn+'"><img alt="logo Sudoc" src="/images/Sudoc-Logo-Medium_large.png"></a>';
        rc_detail = rc_detail + '<a class="record_link" target="_blank" href="'+escape_html(record_url)+'" title="'+escape_html(rc_ppn)+'"><img alt="logo '+rc_db+'" src="/images/'+rc_db+'.jpg"></a>';
    }
    rc_detail = rc_detail + '</div>';
    rc_detail = rc_detail + '</div>';
    rc_detail = rc_detail + '<table class="reference_details_table"><tbody></tbody></table>';
    rc_detail = rc_detail + '</div>';
    $('body').append(rc_detail);
    $('#veil').show();

    const rc_detail_element = $('#'+rc_id+'_detail');

    $('#reference_detail_close').click(function(event) {
        event.preventDefault();
        $('#veil').hide();
        $('.detail_solo').remove();
        // Unopacify #ras, #orphanbox
        $('#ras, #orphanbox').fadeTo( "fast", 1 );
        rc_jq_object.fadeIn(200).fadeOut(200).fadeIn(200).fadeOut(200).fadeIn(200);
    });


    // rc_detail inherits classes from rc (except the .rc class !)
    var rc_classes = rc_jq_object.attr('class');
    rc_detail_element.addClass(rc_classes).removeClass('rc');

    // If the bib record is a source for the RA
    if (rc.source == true){
        $('#'+rc_id+'_detail_biblio').append('<i title="Source de l\'autorité" class="material-icons source_marker_detail">home</i>');

    }

    // Opens the full screen with RC on the left and RAs on the right
    $('#reference_detail_fullscreen').click(function(event) {
        const rc_ranow = allReferences[rc_id].rcranow;  // TODO pourquoi faut-il redéclarer cette variable ?
        event.preventDefault();
        reference_detail_container('rc', rc_id);
        const reference_detail_container_element = $('#reference_detail_container')
        // sends the rc_detail to the fullscreen
        reference_detail_container_element.append(rc_detail_element);
        rc_detail_element.removeClass("detail_solo").addClass("detail_both");
        $('#reference_detail_fullscreen').remove()
        $('#reference_detail_close').remove();

        // creates the ra_detail
        ra_details_ui(rc_ranow);
        var ra_detail_element = $('#' + rc_ranow + '_detail');
        // moves the ra_detail into the fullpage container
        reference_detail_container_element.append(ra_detail_element);
        //ra_detail_element.removeClass("detail_solo");
        $('#reference_detail_fullscreen').remove();
        $('#reference_detail_close').remove();

        reference_detail_attribute_highlight();

        $('#veil').hide();

    })

    // Populates the attributes table
    //displays RC id
    attribute_display(rc_id, 'single_reference', 'record_id', 'Identifiant', 'singleline', '');
    //displays title
    attribute_display(rc_id, 'single_reference', 'title', 'Titre', 'singleline', '');
    //displays thesisNote
    attribute_display(rc_id, 'single_reference', 'thesisNote', 'Note de thèse', 'singleline', '');
    // displays cocontribs
    attribute_display(rc_id, 'single_reference', 'cocontribs', 'Co-contributeurs', 'list', '');
    // displays coroporateBodies
    attribute_display(rc_id, 'single_reference', 'corporateBodies', 'Collectivités', 'list', '');
    // displays subjects and domains
    attribute_display(rc_id, 'single_reference', 'subjects', 'Sujets', 'tagcloud', '');
    attribute_display(rc_id, 'single_reference', 'domains', 'Domaines', 'tagcloud', '');
    attribute_display(rc_id, 'single_reference', 'deweys', 'Dewey', 'tagcloud', '');
    attribute_display(rc_id, 'single_reference', 'meshs', 'MeSH', 'tagcloud', '');
    // displays publicationDate
    attribute_display(rc_id, 'single_reference', 'publicationDate', 'Date de publication', 'singleline', '');
    // displays originalPublicationDate
    attribute_display(rc_id, 'single_reference', 'originalPublicationDate', 'Date de publication d\'origine', 'singleline', '');
    // displays docLang
    attribute_display(rc_id, 'single_reference', 'docLang', 'Langue', 'singleline', '');
    // displays originalDocLang
    attribute_display(rc_id, 'single_reference', 'originalDocLang', 'Langue originale', 'singleline', '');
    // displays publisher
    attribute_display(rc_id, 'single_reference', 'publisher', 'Editeur', 'list', '');
    // displays publisherPlace
    attribute_display(rc_id, 'single_reference', 'publisherPlace', 'Lieu d\'édition', 'list', '');

    // add icon to copy the reference id
    reference_copyButton_add(rc_id, rc_ppn, 'rc');

}


// Displays attributes as a single line, a list or a tagcloud
window.attribute_display = function(reference_id, reference_type, attribute_name, attribute_label, html_structure, tabs_number) {
    //console.log('FUNCTION attribute_display()');
    var attribute;
    var attribute_html;

    /**/
    console.log('. '+reference_id);
    console.log('.. reference_type : '+reference_type);
    console.log('.. html_structure : '+html_structure);
    console.log('.. attribute_name : '+attribute_name);

    // Not displaying attributes if blank ( '' for 'single_reference' type and [] for 'aggregated_reference' type]
    //if ( $( '#'+reference_id).data(attribute_name) != [] && $( '#'+reference_id).data(attribute_name) != '' )
    if ( allReferences[reference_id]["features"][attribute_name] != []
        && allReferences[reference_id]["features"][attribute_name] != ''
        // aggregated attributes are not stored on the RA : they are computed from its RCs below
        && (allReferences[reference_id]["features"][attribute_name] != undefined || reference_type == 'aggregated_reference'))
    {
        //console.log('not blank');

        // attribute value = string or array
        if (reference_type == 'single_reference') {
            attribute = allReferences[reference_id]["features"][attribute_name];
            console.log('.. attribute value : '+attribute);

        }
        else if (reference_type == 'aggregated_reference') {
            attribute = get_ra_rcattributes(reference_id, attribute_name);
            console.log('.. attribute value : '+attribute);
        }
        else {

        }
        ;


        // Builds the HTML that renders the attribute
        if (html_structure == 'singleline') {
            attribute_html = '<span>' + escape_html(attribute) + '</span>';
        }
        else if (html_structure == 'list') {
            attribute_html = attributes_from_array_to_list(attribute)
        }
        else if (html_structure == 'tagcloud') {
            attribute_html = attributes_from_array_to_tagcloud(attribute)
        }
        else {
            //console.log('Wrong or missing attribute data_structure. Must be singleline, list or tagcloud');
        }

        // injects attributes in HTML (if HTML to inject not empty)
        if (attribute_html != '<span>undefined</span>' && attribute_html != '<ul></ul>' && attribute_html != '<ul class="tagcloud"></ul>') {
            if (tabs_number == '') {
                $('#' + reference_id + '_detail').children('table').children('tbody').append('<tr class="' + attribute_name + '"><td class="reference_details_label">' + attribute_label + '</td><td class="reference_details_value">' + attribute_html + '</td></tr>');
            }
            else {
                $('#' + reference_id + '_detail').children('#' + reference_id + '_reference_tabs').children('#' + reference_id + '_reference_' + tabs_number).children('table').children('tbody').append('<tr class="' + attribute_name + '"><td class="reference_details_label">' + attribute_label + '</td><td class="reference_details_value">' + attribute_html + '</td></tr>');

            }
        }
    }
    else {
        // console.log("blank value");
    }
}

// TODO retrieve the RCs to use by querying the AllReferences object, not the DOM (.rcs).
// gets and agregates the attributes of RC linked to an RA
    // . all RC when no SudoQual diagnostic
    // . only green RC when SudoQual diagnostic
window.get_ra_rcattributes = function(ra_id, attribute_name) {
    console.log('FUNCTION get_ra_rcattributes() ');
    let attributes_array = []
    $('#'+ra_id).children('.rcs').children('.rc.black_core, .rc.green_core').each(function () {
        const rc_id = this.id;
        const attribute_value = allReferences[rc_id]["features"][attribute_name];
        console.log('attribute to aggregate : '+attribute_name)
        console.log('an array ?'+Array.isArray(attribute_value))
        //console.log(this)
        console.log(attribute_name + ' de ' + this.id + ' : ' + attribute_value)
        // if the attribute value is an array => loop on each item
        if (Array.isArray(attribute_value)) {
            if (attribute_value.length) {                                   // non empty array
                $(attribute_value).each(function () {
                    const attribute_value_item = this
                    ////console.log(attribute_type + 'de ' + this.id + ' : ' + attribute_value_item)
                    attributes_array.push(attribute_value_item);
                });
            }
        }
        else {
            if ( attribute_value != '' &&  typeof attribute_value != 'undefined') {        // non empty string
                attributes_array.push(attribute_value);
            }
        }
    });
    return attributes_array
}


// Generic function to convert an array of attributes into a list of attributes
// Pas une très jolie manière de créer les <li> dans <ul> : @todo à améliorer
window.attributes_from_array_to_list = function(attributes_array) {
    console.log('FUNCTION attributes_from_array_to_list() ');
    console.log(attributes_array)
    attributes_array = attributes_array.sort(function (a, b) {
        return a.localeCompare(b);
    });
    var attributes_list = '<ul>'
    $(attributes_array).each(function (i, attribute) {
        //console.log('attribute : '+attribute)
        attributes_list = attributes_list +'<li>'+escape_html(attribute)+'</li>'
    });
    attributes_list = attributes_list + '</ul>'
    //console.log('attributes_list : '+attributes_list)
    return attributes_list
}


window.attributes_from_array_to_tagcloud = function(attributes_array) {

    // random colour generator => for each tagcloud
    var randomColor = (function () {
        var randomInt = function (min, max) {
          return Math.floor(Math.random() * (max - min + 1)) + min;
        };
        return function () {
          var h = randomInt(0, 360);
          var s = randomInt(42, 98);
          var l = randomInt(38, 90);
          return "hsl(" + h + "," + s + "%," + l + "%)";
        };
    })();

    //var color = randomColor()
    //var color = 'white';

    // gets array ready for tagcloud (occurrences per term)
    var attributes_tagcloud_array = attributes_from_array_to_tagcloud_array(attributes_array)
    //console.log('attributes_tagcloud_array : '+JSON.stringify(attributes_tagcloud_array))

    // gets tagcloud as html snippet

    var attributes_tagcloud_html = '<ul class="tagcloud">'

    for (var k in attributes_tagcloud_array){
        var tag_size = ''

        if (attributes_tagcloud_array[k] < 3) {
            tag_size = "tag_size_small"
        }
        else if (attributes_tagcloud_array[k] > 2 && attributes_tagcloud_array[k] < 10) {
            tag_size = "tag_size_medium"
        }
        else {
            tag_size = "tag_size_big"
        }
        attributes_tagcloud_html = attributes_tagcloud_html +'<li class="tag '+tag_size+'">'+escape_html(k)+'</li>'
        //alert("Key is " + k + ", value is" + attributes_tagcloud_array[k]);
    }
    attributes_tagcloud_html = attributes_tagcloud_html + '</ul>'

    return attributes_tagcloud_html
}


// Generic function to convert an array of attributes into an array of attributes + number of occurrences by item
window.attributes_from_array_to_tagcloud_array = function(attributes_array) {
    //console.log('FUNCTION attributes_from_array_to_tagcloud() ');

    attributes_array = attributes_array.sort(function (a, b) {
        return a.localeCompare(b);
    });

    // create map for word counts
    var tagcloud_object_array = {};
    /*
      tagcloud_object_array = {
        'Oh': 2,
        'Feelin': 1,
        ...
      }
    */
    attributes_array.forEach(function (key) {
        if (tagcloud_object_array.hasOwnProperty(key)) {
            tagcloud_object_array[key]++;
        } else {
            tagcloud_object_array[key] = 1;
        }
    });

    //console.log('tagcloud_object_array : '+JSON.stringify(tagcloud_object_array))

    return tagcloud_object_array
}

/*
 Generic function that triggers consequences of a successful save in a db (bibliographic source, as sudoc).
 The consequences are:
 - displays a success message
 - removes the 'save' icon  
 - updates the history table
 - updates the properties of the RC in the allReferences object ("rasaved" and "rcradatabase")
 */
window.db_update_link_OK = function(rc_id, rc_ranow, rc_ranow_appellation){
    const rc = allReferences[rc_id];
    const history_row = $('#history_'+rc_id);
    const history_save_status = history_row.find('td.history_rc_useraction');
    history_save_status.html('Enregistrement OK');
    history_row.removeClass("to_validate_check to_update_check error_check").addClass('done_check');
    $('#veil').show();
    $.toast({
        text: 'Enregistrement OK',
        icon: 'success',
        position: 'mid-center',
        loader: false,
        hideAfter: 2000
    });
    $('#veil').hide();
    rc.rasaved = "ok";
    rc.rcradatabase = rc_ranow;
    // removes 'save' icon
    $('#' + rc_id + '_tosave').remove();
    // updates the table
    history_row.find('td.history_rc_radatabase').html('<span>' + rc_ranow + '</span>  <span>' + escape_html(rc_ranow_appellation) + '</span>');
    history_row.children('.history_rc_raselected, .history_rc_rarejected').addClass('history_RA_gray');
    // updates the history_stats
    $('#history_title').after(history_statistics());
}

// Keyboard navigation through the RCs of an RA (next or previous)
//@todo traiter les cas où un élément est le dernier ou le premier
// @todo keydown est trop général, non ?
$(document).keydown(function(e) {
    // only in the full page detail : elsewhere the arrows keep their usual behaviour
    if ( $('#reference_detail_container:visible').length > 0 ) {

        var reference_type = $('#reference_detail_container:visible').data('focusreference');
        //console.log('reference_type : '+reference_type);
        var detail_class_to_scan = '';
        if (reference_type == 'rc') {
            var ra_count = $('.ra:not(#orphanbox)').length;
            //console.log('ra_count : '+ra_count);
            var current_ra_id = $('#reference_detail_container').children('.ra_detail').prop('id').split('_')[0];
            //console.log('current_ra_id : '+current_ra_id);
        }
        else if (reference_type == 'ra') {
            var current_rc_id = $('#reference_detail_container').children('.rc_detail').prop('id').split('_')[0];
            //console.log('current_rc_id : '+current_rc_id);
        }
        switch (e.which) {
            case 37: // left
                if (reference_type == 'rc') {
                    var prev_ra_id = $('#'+current_ra_id+'_wrap').prev('.ra_wrap').prop('id').split('_')[0];
                    //console.log('prev_ra_id : '+prev_ra_id);
                    var prev_ra_position = $('#'+prev_ra_id+'_wrap').index() + 1;
                    //console.log('prev_ra_position : '+prev_ra_position);
                    $( '#'+current_ra_id+'_detail').remove();
                    ra_details_ui(prev_ra_id);
                    $('#'+prev_ra_id+'_detail').prepend('<div>'+prev_ra_position+'/'+ra_count+'</div>');
                    $('#reference_detail_fullscreen').remove();
                    // moves the ra_detail into the fullpage container
                    $('#reference_detail_container').append($('#' + prev_ra_id + '_detail'));
                    //@todo relationship_evaluate(rc_id, ra_id )
                }
                else if (reference_type == 'ra') {
                    var prev_rc_id = $('#'+current_rc_id).prev('.rc').prop('id');
                    //console.log('prev_rc_id : '+prev_rc_id);
                    $( '#'+current_rc_id+'_detail').remove();
                    rc_details_ui(prev_rc_id);
                    $('#reference_detail_fullscreen').remove();
                    // moves the rc_detail into the fullpage container
                    $('#reference_detail_container').prepend($('#' + prev_rc_id + '_detail'));
                    //@todo relationship_evaluate(rc_id, ra_id )
                }
                break;

            case 38: // up
                break;

            case 39: // right
                var next_rc_id = $('#'+reference_id).next('.rc').prop('id');
                //console.log('next RC : '+next_rc_id);
                $( '#'+reference_id+'_dialog').dialog('close');
                $('#'+next_rc_id+'_zoom_in_rc > a.reference_dialog_button').click();
                break;

            case 40: // down
                break;

            default:
                return; // exit this handler for other keys
        }
        //
        e.preventDefault(); // prevent the default action (scroll / move caret)
    };
});

window.ra_html_display_appellation = function(ra_id) {
    // RA name (prefered form) into RA HTML
    const ra_preferedform = allReferences[ra_id].preferedform;
    $('#'+ra_id+'_ra_name_string').text(ra_preferedform);
    $('#'+ra_id+'_ra_name_string').attr('title', ra_preferedform);

    // @todo à remettre :
    // RA without appellation are deleted
    /*if (  typeof ra_preferedform == 'undefined' || ra_preferedform == '' ){
        $('#'+ra_id+'_wrap').remove();
        // updates the count of RA
        references_count_display();
    }*/
};

window.rc_html_display_appellation = function(rc_id, title, role, db, location=true, corpus='') {
    //console.log('rc_html_display_appellation : '+rc_id)
    const rc = allReferences[rc_id];

    // if no corpus sent as parameter, take the db parameter instead
    if (corpus == ''){
        corpus = db
    }

    let title_tooltip = '';
    role_to_display = ""
    if (role.length == 0){          // if no role
        role_to_display = '[Fonction à préciser]';
    }
    else {
        role_to_display = role.join(", ");
    }

    // location parameter for RCs from a libray catalogue
    // if location = false => no holding 
    // => 1. class noLocation (greyed in CSS)
    // => 2. title tooltip precising "Aucun exemplaire dans [db]"
    if (location==false){
        title_tooltip = '[Aucun exemplaire dans '+db+']\n' + role_to_display + ' de :\n' + title;
        document.getElementById(rc_id).classList.add("noLocation"); // greyed
    }
    else {
        title_tooltip = role_to_display + ' de :\n' + title;
        document.getElementById(rc_id).classList.add("withLocation"); // not greyed
    }

    //console.log('... title_tooltip de ' + rc_id + ' : ' + title_tooltip);
    // if no title in html, insert the title in the @title and in the visible html content
    if (document.getElementById(rc_id).title == '') {
            // nice tag before the title to indicate the source corpus (not the db of the corpus)
            var db_tag = ''
            if (db != default_rc_database){                         // ex : 'sudoc''
                db_tag = '<span class="rc_db">'+escape_html(corpus)+'</span>'
            }
            else {
                db_tag = ''
            }
            document.getElementById(rc_id).querySelector('.rc_title_string').innerHTML  = db_tag + escape_html(title);
            document.getElementById(rc_id).title = title_tooltip;
        }
    else {
        console.log(rc_id + " avait déjà un title !")
    }
    
};

window.reference_copyButton_add = function(reference_id, reference_ppn, reference_type) {

    const element_id = 'id_copy_'+reference_type

    $('#'+element_id).remove();     // reinits copy button

    const reference_copypaste = '<a href="#" id="'+element_id+'" class ="id_copy" title="Copier l\'identifiant de la notice"><i class="material-icons">content_copy</i></a>';

    $('#'+reference_id+'_detail .record_id').children('.reference_details_value').append(reference_copypaste);


    $('#'+element_id).click(function(event) {
        navigator.clipboard.writeText(reference_ppn);

        const element = document.getElementById(element_id);

        const rect = element.getBoundingClientRect();

        // the position related to the viewport
        const x = rect.x;
        const y = rect.y;

        $.toast({
            text: 'Identifiant de notice copié',
            icon: 'success',
            position: {
                left: x,
                top: y
            },
            loader: false,
            hideAfter: 1000
        });
    });



}