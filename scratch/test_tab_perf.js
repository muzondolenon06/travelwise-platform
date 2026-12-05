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
eval(fs.readFileSync('master_db.js', 'utf8').replace('var masterDbApp', 'global.masterDbApp'));
authApp.currentUser = { username: 'admin', role: 'Admin' };
masterDbApp.init();

console.log("Default pageSize in test environment:", masterDbApp.pageSize);

// Measure with pageSize = 'all'
let t0 = Date.now();
masterDbApp.renderFleetSheet(dummyEl);
console.log("Fleet with 'all': " + (Date.now() - t0) + "ms, chars: " + dummyEl.innerHTML.length);

// Measure with pageSize = 50
masterDbApp.pageSize = 50;
masterDbApp.currentPage = 1;
t0 = Date.now();
// Simulating rendering 50 corridors
console.log("Fleet with 50 corridors simulated");
