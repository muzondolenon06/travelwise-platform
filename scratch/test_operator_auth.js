/**
 * Test Suite for Driver & Conductor National ID and Reconstructed User ID (nationalId-busId)
 */

const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("       STARTING DRIVER & CONDUCTOR NATIONAL ID & AUTH VERIFICATION");
console.log("================================================================================\n");

// Mock browser environment
const localStorageData = {};
global.localStorage = {
    getItem: (key) => localStorageData[key] || null,
    setItem: (key, val) => { localStorageData[key] = String(val); },
    removeItem: (key) => { delete localStorageData[key]; },
    clear: () => { Object.keys(localStorageData).forEach(k => delete localStorageData[k]); }
};

global._elements = {};
global.document = {
    getElementById: (id) => {
        if (!global._elements[id]) {
            global._elements[id] = {
                id: id,
                value: '',
                textContent: '',
                innerText: '',
                innerHTML: '',
                classList: {
                    _classes: new Set(),
                    add: function(c) { this._classes.add(c); },
                    remove: function(c) { this._classes.delete(c); },
                    contains: function(c) { return this._classes.has(c); }
                },
                style: {},
                dataset: {},
                children: []
            };
        }
        return global._elements[id];
    },
    querySelector: (sel) => {
        if (sel === '.nav-links') {
            if (!global._elements['nav-links']) {
                global._elements['nav-links'] = { innerHTML: '' };
            }
            return global._elements['nav-links'];
        }
        return null;
    },
    querySelectorAll: () => [],
    addEventListener: () => {}
};

global.window = global;
global.alert = (msg) => { /* mock alert */ };

// Load codebases
const databaseJs = fs.readFileSync(path.join(__dirname, '../database.js'), 'utf8');
const adminJs = fs.readFileSync(path.join(__dirname, '../admin.js'), 'utf8');
const authJs = fs.readFileSync(path.join(__dirname, '../auth.js'), 'utf8');
const companyJs = fs.readFileSync(path.join(__dirname, '../company.js'), 'utf8');
const masterDbJs = fs.readFileSync(path.join(__dirname, '../master_db.js'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');

// Evaluate in global context
eval(databaseJs.replace('const LOCAL_DB', 'global.LOCAL_DB').replace('const CROSSBORDER_DB', 'global.CROSSBORDER_DB').replace('const COMPANY_DB', 'global.COMPANY_DB'));
eval(adminJs.replace('const adminApp', 'global.adminApp'));
eval(authJs.replace('const authApp', 'global.authApp'));
eval(companyJs.replace('const companyApp', 'global.companyApp'));
eval(masterDbJs.replace('var masterDbApp', 'global.masterDbApp'));
eval(appJs.replace('const app =', 'global.app ='));

let passed = 0;
let failed = 0;

function assert(cond, name, details = '') {
    if (cond) {
        console.log(`[PASS] ${name}`);
        passed++;
    } else {
        console.error(`[FAIL] ${name} ${details ? '- ' + details : ''}`);
        failed++;
    }
}

// TEST 1: Database Driver/Conductor Details and National IDs
console.log("--- TEST 1: Database Operator Records & National IDs ---");
const ops = global.COMPANY_DB.operators;
assert(!!ops["22357183W21-IA-D038-CT"], "Joseph Mpofu operator record exists with key '22357183W21-IA-D038-CT'");
const jm = ops["22357183W21-IA-D038-CT"];
assert(jm && jm.name === "Joseph Mpofu", "Operator name is Joseph Mpofu");
assert(jm && jm.nationalId === "22357183W21", "Operator nationalId is 22357183W21", `got: ${jm?.nationalId}`);
assert(jm && jm.assignedBus === "IA-D038-CT", "Operator assignedBus is IA-D038-CT", `got: ${jm?.assignedBus}`);
assert(jm && jm.id === "22357183W21-IA-D038-CT", "Operator user ID matches '22357183W21-IA-D038-CT'", `got: ${jm?.id}`);

// Check other operators have national IDs and reconstructed user IDs
assert(!!ops["63124589X04-IA-D001-CT"], "John Driver has reconstructed user ID '63124589X04-IA-D001-CT'");
assert(ops["63124589X04-IA-D001-CT"].nationalId === "63124589X04", "John Driver national ID is present");
assert(!!ops["63987412K04-IA-D001-CT"], "Mike Conductor has reconstructed user ID '63987412K04-IA-D001-CT'");
assert(ops["63987412K04-IA-D001-CT"].nationalId === "63987412K04", "Mike Conductor national ID is present");

// Backward compatibility check
assert(!!ops["OP-101"], "Legacy alias OP-101 exists");
assert(!!ops["OP-102"], "Legacy alias OP-102 exists");

// TEST 2: User ID Generation Logic for Bus Operators
console.log("\n--- TEST 2: authApp.generateUserID() Format Verification ---");
global.authApp.registrationData = {
    role: "Bus Operator",
    fname: "Joseph",
    lname: "Mpofu",
    nationalId: "22357183W21",
    coach: "Inter Africa",
    busId: "IA-D038-CT",
    assignedBus: "IA-D038-CT"
};
const genId = global.authApp.generateUserID();
assert(genId === "22357183W21-IA-D038-CT", "Generated User ID is exactly '22357183W21-IA-D038-CT'", `got: ${genId}`);

// Unassigned fallback test
global.authApp.registrationData.busId = "";
global.authApp.registrationData.assignedBus = "";
const genIdUnassigned = global.authApp.generateUserID();
assert(genIdUnassigned === "22357183W21-UNASSIGNED", "Generated User ID for unassigned operator is '22357183W21-UNASSIGNED'", `got: ${genIdUnassigned}`);

// TEST 3: Default Seeded Accounts & Login Verification
console.log("\n--- TEST 3: Default Accounts & Login Authentication ---");
global.authApp.initializeDB();
const users = global.authApp.getUsers();
assert(!!users["22357183W21-IA-D038-CT"], "Seeded account exists for '22357183W21-IA-D038-CT'");
const userAcc = users["22357183W21-IA-D038-CT"];
assert(userAcc.nationalId === "22357183W21", "User account contains nationalId: '22357183W21'");
assert(userAcc.assignedBus === "IA-D038-CT", "User account contains assignedBus: 'IA-D038-CT'");
assert(userAcc.password === "password123", "User account password is 'password123'");

// Test login with reconstructed User ID
document.getElementById('login-username').value = '22357183W21-IA-D038-CT';
document.getElementById('login-password').value = 'password123';

let activeScreenId = '';
const originalShowScreen = global.app.showScreen;
global.app.showScreen = (screenId) => {
    activeScreenId = screenId;
};

global.authApp.login();
assert(activeScreenId === 'operator-dashboard-screen', "Login with driver credentials redirected to 'operator-dashboard-screen'", `got: ${activeScreenId}`);
assert(global.authApp.currentUser && global.authApp.currentUser.id === '22357183W21-IA-D038-CT', "Active session currentUser set to Joseph Mpofu");

// TEST 4: Operator Dashboard Screen Rendering
console.log("\n--- TEST 4: Operator Dashboard UI Accreditation ---");
global.authApp.renderOperatorDashboard();
const opScreen = document.getElementById('operator-dashboard-screen');
assert(opScreen.innerHTML.includes('22357183W21-IA-D038-CT'), "Operator dashboard renders reconstructed User ID '22357183W21-IA-D038-CT'");
assert(opScreen.innerHTML.includes('22357183W21'), "Operator dashboard renders National ID '22357183W21'");
assert(opScreen.innerHTML.includes('IA-D038-CT'), "Operator dashboard renders Assigned Bus 'IA-D038-CT'");
assert(opScreen.innerHTML.includes('Joseph Mpofu'), "Operator dashboard renders Name 'Joseph Mpofu'");
assert(opScreen.innerHTML.includes('Inter Africa'), "Operator dashboard renders Company 'Inter Africa'");

// TEST 5: HTML File Verification (Inputs & Quick-Login Buttons)
console.log("\n--- TEST 5: index.html UI Verification ---");
const htmlContent = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
assert(htmlContent.includes('id="reg-operator-national-id"'), "index.html contains #reg-operator-national-id input field");
assert(htmlContent.includes('id="operator-dashboard-screen"'), "index.html contains #operator-dashboard-screen section");
assert(htmlContent.includes('22357183W21-IA-D038-CT'), "index.html contains quick-login button for Joseph Mpofu (22357183W21-IA-D038-CT)");

// TEST 6: Fleet Vehicles Include National IDs
console.log("\n--- TEST 6: getCompanyFleet() Verification ---");
const iaFleet = global.companyApp.getCompanyFleet('Inter Africa');
const bus38 = iaFleet.find(b => b.id === 'IA-D038-CT');
assert(!!bus38, "Bus IA-D038-CT found in Inter Africa fleet");
assert(bus38 && bus38.driver === "Joseph Mpofu", "Bus IA-D038-CT driver is Joseph Mpofu");
assert(bus38 && bus38.driverNationalId === "22357183W21", "Bus IA-D038-CT driverNationalId is '22357183W21'", `got: ${bus38?.driverNationalId}`);
assert(bus38 && !!bus38.conductorNationalId, "Bus IA-D038-CT conductorNationalId is present");

// Check all buses have driverNationalId
let allHaveNid = true;
iaFleet.slice(0, 50).forEach(b => {
    if (!b.driverNationalId || !b.conductorNationalId) {
        allHaveNid = false;
    }
});
assert(allHaveNid, "First 50 buses all have both driverNationalId and conductorNationalId");

// TEST 7: Master DB Fleet Form & Save with National IDs
console.log("\n--- TEST 7: masterDbApp Fleet Form & Save with National IDs ---");
const dummyContainer = { innerHTML: '' };
global.masterDbApp.buildFleetForm(dummyContainer, false, ['Inter Africa', 'IA-D038-CT']);
assert(dummyContainer.innerHTML.includes('id="m-fleet-driver-nid"'), "buildFleetForm contains #m-fleet-driver-nid");
assert(dummyContainer.innerHTML.includes('id="m-fleet-cond-nid"'), "buildFleetForm contains #m-fleet-cond-nid");

console.log("\n================================================================================");
console.log(`       TEST SUMMARY: ${passed} / ${passed + failed} TESTS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log("================================================================================\n");

if (failed > 0) {
    process.exit(1);
}
