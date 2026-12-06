//Autorités
//Pour connaître les filtres disponibles et les valeurs retournées par IdRef
//Voir : http://documentation.abes.fr/aideidrefdeveloppeur/ch04.html


import RA from '../reference_classes_ra.js';
import RC from '../reference_classes_rc.js';

//"use strict";




var proxy;
var idAutorite="";
var remoteClientExist=false;
var oFrame;
var idrefinit=false;

var new_ra_provisional_id = '';

var serializer = {

    stringify: function(data){
        var message = "";
        for (var key in data) {
            if (data.hasOwnProperty(key)) {
                message += key + "=" + escape(data[key]) + "&";
            }
        }
        return message.substring(0, message.length - 1);
    },

    parse: function(message){
        var data = {};
        var d = message.split("&");
        var pair, key, value;
        for (var i = 0, len = d.length; i < len; i++) {
            pair = d[i];
            key = pair.substring(0, pair.indexOf("="));
            value = pair.substring(key.length + 1);
            data[key] = unescape(value);
        }
        return data;
    }
};

window.envoiClient = function(index1,index1Value,index2,index2Value,filtre1,filtre1Value,filtre2,filtre2Value,zones, provisional_id){

    new_ra_provisional_id = provisional_id
    console.log('new_ra_provisional_id : ' + new_ra_provisional_id);

    index1Value = index1Value.replace(/'/g,"\\\'");
	// a commenter pour votre application
	//$('#resultat').html("");
	//$('#resultat').hide();	
	
    if (initClient()==0) {};
    oFrame = document.getElementById("popupFrame");
    // the IdRef page is loaded on the first use only (not when Paprika opens) : the messages wait for it
    if (!oFrame.getAttribute('src')) {
        oFrame.onload = function () {
            oFrame.onload = null;
            sendToIdref(index1,index1Value,index2,index2Value,filtre1,filtre1Value,filtre2,filtre2Value,zones);
        };
        oFrame.src = gDefaultPage;
        return;
    }
    sendToIdref(index1,index1Value,index2,index2Value,filtre1,filtre1Value,filtre2,filtre2Value,zones);
}

function sendToIdref(index1,index1Value,index2,index2Value,filtre1,filtre1Value,filtre2,filtre2Value,zones){
    if (!idrefinit){
        oFrame.contentWindow.postMessage(serializer.stringify({Init:"true"}), "*"); 
        idrefinit=false;
    }
	//TODO : il faut mettre le nom de votre application cliente à la place de la valeur : NomDeVotreApplication
    try{            
        if (zones!=null)
            eval('oFrame.contentWindow.postMessage(serializer.stringify({Index1:\''+index1+'\',Index1Value:\''+index1Value+'\',Index2:\''+index2+'\',Index2Value:\''+index2Value+'\',Filtre1:\''+filtre1+"/"+filtre1Value+'\',Filtre2:\''+filtre2+"/"+filtre2Value+'\','+zones+',fromApp:\'Qualinca\',AutoClick:\'z\'}), "*"); ');
        if (filtre2!=null)
            eval('oFrame.contentWindow.postMessage(serializer.stringify({Index1:\''+index1+'\',Index1Value:\''+index1Value+'\',Index2:\''+index2+'\',Index2Value:\''+index2Value+'\',Filtre1:\''+filtre1+"/"+filtre1Value+'\',Filtre2:\''+filtre2+"/"+filtre2Value+'\',fromApp:\'Qualinca\',AutoClick:\'false\'}), "*"); ');
        else if (filtre1!=null)
            eval('oFrame.contentWindow.postMessage(serializer.stringify({Index1:\''+index1+'\',Index1Value:\''+index1Value+'\',Index2:\''+index2+'\',Index2Value:\''+index2Value+'\',Filtre1:\''+filtre1+"/"+filtre1Value+'\',fromApp:\'Qualinca\',AutoClick:\'false\'}), "*"); ');
        else if (index2!=null)
            eval('oFrame.contentWindow.postMessage(serializer.stringify({Index1:\''+index1+'\',Index1Value:\''+index1Value+'\',Index2:\''+index2+'\',Index2Value:\''+index2Value+'\',fromApp:\'Qualinca\',AutoClick:\'false\'}), "*"); ');
        else
            eval('oFrame.contentWindow.postMessage(serializer.stringify({Index1:\''+index1+'\',Index1Value:\''+index1Value+'\',fromApp:\'Qualinca\',AutoClick:\'false\'}), "*"); ');                        
    }
    catch(e){
            alert("oFrame.contentWindow Failed? " + e);
    }          
}

function initClient(){
    if (remoteClientExist){
        showPopWin("", screen.width*0.89, screen.height*0.74, null);
        return 0;
    }
	
    showPopWin("", screen.width*0.89, screen.height*0.74, null);	
    remoteClientExist=true;
    if (document.addEventListener){
        window.addEventListener("message", function(e){
            traiteResultat(e);
        });
    }
    else {
        window.attachEvent('onmessage', function(e){                                
            traiteResultat(e);
        }); 
    }
    return 0;
}

function traiteResultat(e){
    console.log('traiteResultat()');
//partie à adapter pour votre client
	var data = serializer.parse(e.data);

    const date = new Date();

    let day = date.getDate();
    let month = date.getMonth() + 1;
    let year = date.getFullYear();
	
	if (data["g"]!=null){
		var new_ra_database_id = data['b'];
		console.log(typeof new_ra_database_id);
        console.log(new_ra_database_id);
		//var new_ra = $('#'+new_ra_database_id);
		var appellation = data['e'];
        var nom = appellation.split(',')[0];
        var prenom = appellation_firstname_get(appellation); // '' if no firstname



		// TODO récupérer la source		
		/*var resHtml = "<ul>";
		resHtml += "<li>data['a'] : "+data['a']+"</li>";
		resHtml += "<li>data['b'] : "+data['b']+"</li>";
		resHtml += "<li>data['c'] : "+data['c']+"</li>";
		resHtml += "<li>data['d'] : "+data['d']+"</li>";
		resHtml += "<li>data['e'] : "+data['e']+"</li>";
		resHtml += "<li>data['f'] : "+escapeHtml(data['f'])+"</li>";
		resHtml += "<li>data['g'] : "+data['g']+"</li>";
		resHtml += "</ul>";
		$('#resultat').html(resHtml);
		$('#resultat').show();*/						
		hidePopWin(null);

		// nouvelle méthode
        const new_ra_full_id = ra_id_build(new_ra_database_id, default_ra_database);
        var newRA = new RA(new_ra_full_id, default_ra_database);
        allReferences[new_ra_full_id] = newRA;
        allReferences[new_ra_full_id].searchType = 'background_search';
        allReferences_add_appellations(new_ra_full_id, nom, prenom);
        allReferences[new_ra_full_id].appellation_categorize();
        allReferences[new_ra_full_id].referenceType = 'ra';
        const date = new Date();

        let day = date.getDate();
        let month = date.getMonth() + 1;
        let year = date.getFullYear();
        allReferences[new_ra_full_id].features = {}
        allReferences[new_ra_full_id].features["dateCreationNotice"] = year.toString() + month.toString().padStart(2, '0') + day.toString().padStart(2, '0');
        //
        allReferences[new_ra_full_id].show(); // which automatically calls the ra attributes web service, but it will retrieve nothing : it needs more time to get the new data from the IdRef database, sorry

		// global variable : new_ra_provisional_id
		// cuts/pastes RC from provisional RA to newly created RA
		$('#'+new_ra_provisional_id).children('.rcs').children('.rc').each(function () {
			var rc_ppn = $(this).attr("id");
			$('#'+new_ra_full_id+'_rcs').prepend($('#'+rc_ppn));
            rc_validate(rc_ppn, new_ra_provisional_id, 'newra');
		});

		// removes the provisional RA from the DOM and from the Js object allReferences
        // TODO : vérifier si vide de RC
		$('#'+new_ra_provisional_id+'_wrap').remove();
        delete allReferences[ra_id_build(new_ra_provisional_id, default_ra_database)];

        rc_count_set(new_ra_full_id);
        ra_events_attach();     // TODO ajouter param ra_id à ra_events_attach() (au lieu de l'appliquer à toutes les RA)

        $('#console').children('samp').html('');
        $.toast().reset('all');
        $.toast({
            text: 'Nouvelle autorité',
            icon: 'info',
            position: 'mid-center',
            allowToastClose: false,
            hideAfter: 2000,
            loader: false
        });

	}
}

function escapeHtml(texte) {
    return texte
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
 }


