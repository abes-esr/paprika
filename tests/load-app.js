// Loads the application files in the same order as the webpack bundle (webpack.common.js),
// so that the window.* functions they publish can call each other.
import '../src/paprika.js';
import '../src/sudoc.js';
import '../src/idref.js';
import '../src/openalex.js';
import '../src/orcidabes.js';
import '../src/orcidapi.js';
import '../src/data.js';
import '../src/sudoqual.js';
import '../src/utilities.js';
import '../src/hal.js';
import '../src/mysource.js';
import '../src/dataidref.js';
