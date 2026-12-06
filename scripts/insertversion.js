// Called by `npm version` : writes the new package version into the docker image tags
// (abes/paprika:x.y.z) of docker-compose*.yml and README.md.
const fs = require('fs');
const { version } = require('../package.json');

const files = fs.readdirSync('.').filter((f) => /^docker-compose.*\.yml$/.test(f)).concat('README.md');
for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, text.replace(/(abes\/paprika:)[.a-z0-9]+/g, '$1' + version));
}
