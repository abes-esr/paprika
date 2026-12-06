
// Shared global config for paprika
// values can be setup from webpack.xxxx.js
//   wsBaseUrl: is used to make usable WS from the local dev environment
//   env: is used to know where paprika is running (can be used for "feature flag")
let CONFIG = {};

CONFIG.env       = PAPRIKA_ENV; // local, dev, test, or prod
CONFIG.wsBaseUrl = PAPRIKA_WS_BASE_URL;

module.exports = CONFIG;

// DO NOT EDIT BELOW THIS LINE
// even if theoretically you could, to override these default values
// but more testing is needed
//window.default_ra_database = 'orcidapi';
//window.default_ra_database = 'orcidabes'
window.default_ra_database = 'idref'
window.default_rc_database = 'sudoc';

// RA databases accepted in the url param 'targets'.
// openalex, orcidapi and orcidabes (beyond_idref) are experimental : Qualinka and the Sudoc save
// only handle IdRef authorities, so they stay disabled.
window.enabled_ra_databases = ['idref'];

// Configuration for each RA (authority) database.
// Add a new entry here to support a new authority referential.
window.ra_databases_config = {
    'idref': {
        id_prefix:              'idref',
        public_url:             'https://www.idref.fr/{raw_id}',
        logo:                   '/images/idrefLogo_small.png',
        // API endpoints (relative to CONFIG.wsBaseUrl)
        api_ra_search:          '/data/find-ra-idref/api/v2/req',
        api_ra_attributes:      '/data/attrra/api/v2/req',
        api_linked_rc_sudoc:    '/data/linked-rc-idref-sudoc/api/v2/req',
        // SPARQL (used by hal.js and dataidref.js)
        sparql_endpoint:        'https://data.idref.fr/sparql',
        uri_pattern:            'http://www.idref.fr/{raw_id}/id',
    },
    'openalex': {
        id_prefix:          'openalex',
        public_url:         'https://openalex.org/{raw_id}',
        logo:               '/images/openalexLogo_small.png',
        api_ra_search:      'https://api.openalex.org/authors',
        api_ra_attributes:  'https://api.openalex.org/authors',
        // No api_linked_rc_sudoc (no such service for OpenAlex)
        // No sparql_endpoint (hal/dataidref will skip automatically)
    },
    'orcidabes': {
        id_prefix:   'orcidabes',
        public_url:  'https://orcid.org/{raw_id}',
        logo:        '/images/orcidabesLogo_small.png',
        uri_pattern: 'https://orcid.org/{raw_id}',
        // SPARQL endpoint handled internally in orcidabes.js (idrefplus mirror)
        // No sparql_endpoint here to avoid conflicts with hal.js / dataidref.js
        // No api_linked_rc_sudoc (no such service for ORCID)
    },
    'orcidapi': {
        id_prefix:  'orcidapi',
        public_url: 'https://orcid.org/{raw_id}',
        logo:       '/images/orcidapiLogo_small.png',
        // Uses the ORCID public REST API v3.0 (CORS-enabled)
        // No sparql_endpoint, no api_linked_rc_sudoc
    }
    // Add other referentials here, e.g.:
    // 'viaf': { id_prefix: 'viaf', public_url: 'https://viaf.org/viaf/{raw_id}', ... }
};

// if true, the sudoqual2 button is always visible
// if false, the sudoqual2 button is visible only when the user is connected
sudoqual2_button_default_visibility = true;


/*
Authentication and RC update configuration
    - updatable_rc_databases : List of RC databases for which the user is authorized to update references (ex : ['mysource'])
    - rc_database_auth_map : mapping between the database name and the authentication system, which is the suffix
        of the login/logout functions : for 'mysource': 'mysource', Paprika calls login_mysource() and logout_mysource()
        (see src/mySource.js). The login function sets `login` and `login_type = login_check(login)`, then calls
        login_success_effects() or login_failure_effects(error).
    - vip_logins, coraut_logins : logins with more features (login_check() in utilities.js).
        coraut : Qualinka columns in the history. vip : the same, plus the first Qualinka engine, clusters and benchmark.

For instance, to update the RCs of mysource after a login on its own system :
    - window.updatable_rc_databases = ['mysource']
    - window.rc_database_auth_map = { 'mysource': 'mysource' }
*/
// This version cannot save links : no updatable database, hence no authentication.
window.updatable_rc_databases = [];
window.rc_database_auth_map = {
    'mysource': 'mysource'
};
// Contact address sent to the OpenAlex API (experimental 'openalex' RA source), none here
window.openalex_mailto = '';

// Search API of HAL (source 'hal')
window.hal_api_url = 'https://api.archives-ouvertes.fr/search/';

window.vip_logins = [];
window.coraut_logins = [];

// Et donc, quel système d'authentification ?
window.auth_selected = ""

// 1. On récupère les valeurs uniques en une seule ligne
// .map() transforme les clés en valeurs, new Set() élimine les doublons, [...] convertit en tableau
const auths = [...new Set(updatable_rc_databases.map(db => rc_database_auth_map[db]))];

// 2. Logique de décision
const count = auths.length;

if (count === 0) {
    auth_selected = null;       // read only
} else if (count === 1) {
    auth_selected = auths[0];
    //alert(`Une seule database modifiable : ${auth_selected}`);
} else {
    alert('Plusieurs databases modifiables : la modification sera impossible.');
    auth_selected = null;

}