//import * as hal from './hal.js';

class RA {
    constructor(id, db) {
        this.id = id;
        this.firstName = '';
        this.lastName = '';
        this.db = db;
        this.referenceType = '';
        this.searchType = [];
        this.attributesLoad = false;
        this.linkedRCs_retrieved = false;
        this.display = false;
    };
    show() {
        //console.log('... ra show() '+this.id+' ?')
        /*si display déjà à true > erreur !!!
         create html box et position où ? avec quelle effet (blink)
         si load == false, load attributes, et load à true
         display à true*/
        const raw_ra_id = ra_id_strip(this.id, this.db)
        //console.log("!! allReferences[this.id].attributesLoad : "+allReferences[this.id].attributesLoad )
        //console.log("!! allReferences[this.id].display : "+allReferences[this.id].display )

        if (allReferences[this.id].display == true || allReferences[this.id].display == "true"){
            //console.log('pb ! on ne peut pas faire show() sur une ra déjà affichée : '+this.id)
        }
        else {
            ra_build_and_display(this.id, this.db);

            // Do not reload RA attributes and linked RC
            if (allReferences[this.id].attributesLoad == false || allReferences[this.id].attributesLoad == "false") {
                //console.log(this.id + " : not loaded")

                reference_attributes_load(raw_ra_id, 'ra', this.db);

                // retrieve and load linked rcs (only for displayed RAs)
                sudoc_rc_get_linked(raw_ra_id, this.db);

                // RC native au référentiel RA (ex : openalex_rc_get_linked, orcid_rc_get_linked)
                var ra_db_ref = this.db; // capture before entering callback where 'this' changes
                var native_rc_fn = ra_db_ref + '_rc_get_linked';
                if (window[native_rc_fn]) { window[native_rc_fn](raw_ra_id, ra_db_ref); }

                // Linked RC beyond Sudoc
                if (extra_rc_databases.length != 0) {
                    $(extra_rc_databases).each(function (i, db) {
                        var function_to_call = db + '_rc_get_linked';                               //ex : hal
                        if (window[function_to_call]) { window[function_to_call](raw_ra_id, ra_db_ref); }   // not every source can list linked RCs
                    });
                }
            }
            else {
                //console.log(this.id + " : loaded")
                // displays appellation in the ra html div
                ra_html_display_appellation(this.id); // no call to attributes web service one again, but display appellation of the RA in the RA box

                // get and display linked rcs (only for displayed RAs)
                sudoc_rc_get_linked(raw_ra_id, this.db);

                // RC native au référentiel RA
                var ra_db_ref = this.db; // capture before entering callback where 'this' changes
                var native_rc_fn = ra_db_ref + '_rc_get_linked';
                if (window[native_rc_fn]) { window[native_rc_fn](raw_ra_id, ra_db_ref); }

                // Linked RC beyond Sudoc
                if (extra_rc_databases.length != 0) {
                    $(extra_rc_databases).each(function (i, db) {
                        var function_to_call = db + '_rc_get_linked';                               //ex : hal
                        if (window[function_to_call]) { window[function_to_call](raw_ra_id, ra_db_ref); }   // not every source can list linked RCs
                    });
                }
            }

            //
            this.display = true;

        }

    };
    hide() {
        if (this.display == false){
            console.log('pb ! on ne peut pas faire hide() sur une ra déjà cachée : ' + this.id)
        }
        else {
            $('#'+this.id+'_wrap').fadeOut('slow', function(){ $(this).remove();});
            this.display = false;

            // set linked rcs as display=false
            const references = Object.values(allReferences); //array
            const rcs_id = references.filter( item => item.referenceType === 'rc').filter(item => item.rcranow === this.id).map(item => item.id);
            rcs_id.forEach(function(rc_id) {
                allReferences[rc_id].display = false;
            });

        }

    };
    // Categorizes ans appellation by proximity with the search parameters lastname and firstname
    appellation_categorize() {
        reference_appellation_categorize(this.id, this.lastName, this.firstName);
    }

};

//module.exports = { RC, RA };

export default RA;
