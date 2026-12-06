
class RC {
    constructor(id, db) {
        this.id = id;
        this.firstName = '';
        this.lastName = '';
        this.db = db;
        this.referenceType = '';
        this.searchType = [];
        this.attributesLoad = false;
        this.display = false;
        this.rcranow = '';
        this.rcradatabase = '';
        this.rcrainitial = '';
        this.rasaved = "neutral"; // values : neutral, ok, ko, error, error_final, nomodif
        this.userset = false;
        this.validated = "neutral";
        // Sudoqual
        this.case = '';
        this.rcracomputed = '';
        this.suggestedLinks = [];
        this.impossibleLinks = [];
        this.why_attributes = [];

    };
    show() {
        //console.log(' ! rc show() : ' + this.id)
        //console.log(' ! show() : ' + this.id + ' from ' + this.db)
        /*si display déjà à true > erreur !!!
         create html box et position où ? avec quelle effet (blink)
         si load == false, load attributes, et load à true
         display à true*/
        if (this.display == true) {
            console.log('pb ! on ne peut pas faire show() sur une rc déjà affichée : ' + this.id);
        }
        else {
            var rc_content = rc_content_build(this.id, this.rcranow, this.rcranow, 'sudoc', 'rc');
            $('#'+this.rcranow+'_rcs').prepend(rc_content);
            //$('#orphanbox_rcs').prepend('<div id="' + rc_id + '" data-rcrainitial="orphanbox" data-rcradatabase="orphanbox" class="rc" data-load="false" data-db="sudoc" data-rasaved="false" data-userset="false" data-validated="neutral"></div>');

            // TODO data() à supprimer
            $('#'+this.id).data('id', this.id);
            // adds Sudoqual properties (empty)
            $('#'+this.id).data('case', '');
            $('#'+this.id).data('rcracomputed', '');
            $('#'+this.id).data('suggestedLinks', []);
            $('#'+this.id).data('impossibleLinks', [])

            initial_vs_computed(this.id);      // colors and connections, even before sudoqual

            // Changing the orphans div size according to the number of its RC.
            // At the document loading, but also (cf further) after drag/drop of RC (cf sortable)
            ra_resize('orphanbox');
            // How many orphans RC ? Displays it in span.count_rc
            rc_count_set('orphanbox');
            // retrieves and load attributes

            //console.log("!! allReferences[this.id].attributesLoad : "+allReferences[this.id].attributesLoad )

            if (allReferences[this.id].attributesLoad == false || allReferences[this.id].attributesLoad == "false"){
                //console.log(this.id + " : not loaded")
                window.rcs_toload += 1;
                reference_attributes_load(this.id, 'rc', this.db);
            }
            else {
                //console.log(this.id + " : loaded")
                // displays appellation in the rc html div
                const title = allReferences[this.id].features.title;
                const db = allReferences[this.id].db;
                // corpus
                let corpus = allReferences[this.id].features.corpus;   
                const role = allReferences[this.id].features.roles_fr;
                const location = allReferences[this.id].location;
                //rc_html_display_appellation(this.id, title, role, db, location);
                rc_html_display_appellation(this.id, title, role, db, location, corpus);
            }

            //
            this.display = true;
            //
            //rc_events_attach();
        }

    };
    hide() {
        if (this.display == false){
            console.log('pb ! on ne peut pas faire hide() sur une rc déjà cachée : ' + this.id)
        }
        else {
            // The RC disappears + updates the number of orphan RC
            $('#'+this.id).fadeOut('slow', function(){
                $(this).remove();
                rc_count_set('orphanbox');
            });
            this.display = false;
        }
    };
    // Categorizes ans appellation by proximity with the search parameters lastname and firstname
    appellation_categorize() {
        reference_appellation_categorize(this.id, this.lastName, this.firstName);
    }
};

//module.exports = { RC, RA };

export default RC;
