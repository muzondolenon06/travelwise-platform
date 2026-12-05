const fs = require('fs');
const dummyEl = { classList: { toggle: () => {}, add: () => {}, remove: () => {} }, innerHTML: '', style: {}, appendChild: () => {}, scrollIntoView: () => {} };
global.document = { 
    getElementById: () => dummyEl, 
    querySelectorAll: () => [],
    createElement: () => dummyEl
};
global.localStorage = { getItem: () => null, setItem: () => {} };
eval(fs.readFileSync('database.js', 'utf8').replace('const LOCAL_DB', 'global.LOCAL_DB').replace('const CROSSBORDER_DB', 'global.CROSSBORDER_DB').replace('const COMPANY_DB', 'global.COMPANY_DB'));
eval(fs.readFileSync('admin.js', 'utf8').replace('const adminApp', 'global.adminApp'));
eval(fs.readFileSync('auth.js', 'utf8').replace('const authApp', 'global.authApp'));
eval(fs.readFileSync('company.js', 'utf8').replace('const companyApp', 'global.companyApp'));

let code = fs.readFileSync('master_db.js', 'utf8');
code = code.replace(
    "${encodeURIComponent(JSON.stringify(item))}'",
    "${encodeURIComponent(JSON.stringify({route:item.route,company:item.company,busId:item.busId,reg:item.reg,days:item.days,departureTimes:item.departureTimes,waypoints:item.waypoints,arrival:item.arrival}))}'"
);
code = code.replace(
    "${encodeURIComponent(JSON.stringify(item))}'",
    "${encodeURIComponent(JSON.stringify({route:item.route,company:item.company,busId:item.busId}))}'"
);

eval(code.replace('var masterDbApp', 'global.masterDbApp'));
authApp.currentUser = { username: 'admin', role: 'Admin' };
masterDbApp.init();

const t0 = Date.now();
masterDbApp.renderTimetablesSheet(dummyEl);
const t1 = Date.now();
console.log('Without rawBus, timetables took: ' + (t1 - t0) + 'ms, HTML chars: ' + dummyEl.innerHTML.length);
