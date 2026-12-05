const fs = require('fs');
eval(fs.readFileSync('database.js', 'utf8'));
let ACTIVE_DB = LOCAL_DB;

let crashed = false;
try {
    Object.keys(ACTIVE_DB).forEach(startCity => {
        const dests = ACTIVE_DB[startCity].destinations;
        if (!dests) return;
        Object.keys(dests).forEach(destCity => {
            const routes = dests[destCity].routes || [];
            routes.forEach((route, idx) => {
                let depsHtml = '';
                const coaches = Object.keys(route.coaches);
                coaches.forEach(c => {
                    const data = route.coaches[c];
                    let p = data.pricing?.passenger || {Adult: 'TBD'};
                    if (data.price && !data.pricing) p = {Adult: data.price};
                });
            });
        });
    });
} catch (e) {
    crashed = true;
    console.error("Crash!", e);
}

console.log(crashed ? "CRASHED" : "SUCCESS");
