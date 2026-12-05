const fs = require('fs');
eval(fs.readFileSync('database.js', 'utf8'));
let ACTIVE_DB = LOCAL_DB;
const citySet = new Set();
Object.keys(ACTIVE_DB).forEach(s => {
    citySet.add(s);
    Object.keys(ACTIVE_DB[s].destinations || {}).forEach(d => citySet.add(d));
});
console.log(Array.from(citySet).sort());
