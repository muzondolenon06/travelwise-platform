/**
 * Automated Verification Test Suite for Master Database & Platform Log Sheet
 */

const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("       STARTING TRAVELWISE MASTER DATABASE & LOG SHEET TEST SUITE");
console.log("================================================================================");

// Mock DOM & Storage Environment
const localStorageData = {};
global.localStorage = {
    getItem: (key) => localStorageData[key] || null,
    setItem: (key, val) => { localStorageData[key] = String(val); },
    removeItem: (key) => { delete localStorageData[key]; },
    clear: () => { Object.keys(localStorageData).forEach(k => delete localStorageData[k]); }
};

global.document = {
    getElementById: (id) => {
        if (!global._elements) global._elements = {};
        if (!global._elements[id]) {
            global._elements[id] = {
                id: id,
                value: '',
                textContent: '',
                innerText: '',
                innerHTML: '',
                children: [],
                style: {},
                classList: {
                    _classes: new Set(),
                    add: function(c) { this._classes.add(c); },
                    remove: function(c) { this._classes.delete(c); },
                    contains: function(c) { return this._classes.has(c); },
                    toggle: function(c, force) {
                        if (force !== undefined) {
                            if (force) this._classes.add(c); else this._classes.delete(c);
                        } else {
                            if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c);
                        }
                    }
                },
                dataset: {},
                appendChild: function(child) {},
                parentNode: { insertBefore: function() {} }
            };
        }
        return global._elements[id];
    },
    querySelectorAll: (selector) => [],
    addEventListener: (evt, fn) => {},
    createElement: (tag) => ({
        tagName: tag,
        value: '',
        textContent: '',
        innerText: '',
        style: {},
        innerHTML: '',
        appendChild: function() {},
        click: function() {},
        classList: { add: function(){}, remove: function(){} }
    })
};

global.window = {
    scrollTo: () => {}
};

global.alert = (msg) => { /* console.log("[MOCK ALERT]:", msg); */ };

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
let total = 0;

function assert(cond, name) {
    total++;
    if (cond) {
        console.log(`[PASS] ${name}`);
        passed++;
    } else {
        console.error(`[FAIL] ${name}`);
        process.exitCode = 1;
    }
}

// -------------------------------------------------------------
// TEST 1: Master Database Object & Methods Integrity
// -------------------------------------------------------------
console.log("\n--- TEST 1: Master Database API Structure ---");
assert(typeof masterDbApp !== 'undefined', "masterDbApp object is defined globally");
assert(typeof masterDbApp.init === 'function', "masterDbApp.init is a function");
assert(typeof masterDbApp.switchTab === 'function', "masterDbApp.switchTab is a function");
assert(typeof masterDbApp.renderActiveSheet === 'function', "masterDbApp.renderActiveSheet is a function");
assert(typeof masterDbApp.saveModalRecord === 'function', "masterDbApp.saveModalRecord is a function");
assert(typeof masterDbApp.deleteRecord === 'function', "masterDbApp.deleteRecord is a function");
assert(typeof masterDbApp.downloadMasterBackup === 'function', "masterDbApp.downloadMasterBackup is a function");

// -------------------------------------------------------------
// TEST 2: Admin-Only Access Restriction
// -------------------------------------------------------------
console.log("\n--- TEST 2: Admin-Only Access Enforcement ---");
// Non-admin user (Bus Company)
authApp.currentUser = { username: "eagle_liner", role: "Bus Company", name: "Eagle Liner" };
const nonAdminInit = masterDbApp.init();
assert(nonAdminInit === false, "Non-admin (Bus Company) access to Master Database is rejected");

// Traveler user
authApp.currentUser = { username: "traveler_demo", role: "Traveler", name: "Demo Traveler" };
const travelerInit = masterDbApp.init();
assert(travelerInit === false, "Traveler access to Master Database is rejected");

// Admin user
authApp.currentUser = { username: "admin", role: "Admin", name: "System Admin" };
const adminInit = masterDbApp.init();
assert(adminInit === true, "System Administrator access to Master Database is granted");

// -------------------------------------------------------------
// TEST 3: All 6 Directory Sheets Recording & Metric Counters
// -------------------------------------------------------------
console.log("\n--- TEST 3: All Directory Log Sheets Data Verification ---");
masterDbApp.updateKPICounters();
const routesCount = parseInt(document.getElementById('kpi-routes-count').textContent);
const schedulesCount = parseInt(document.getElementById('kpi-schedules-count').textContent);
const pricingCount = parseInt(document.getElementById('kpi-pricing-count').textContent);
const fleetCount = parseInt(document.getElementById('kpi-fleet-count').textContent);
const companiesCount = parseInt(document.getElementById('kpi-companies-count').textContent);
const usersCount = parseInt(document.getElementById('kpi-users-count').textContent);

assert(routesCount > 0, `Routes Log Sheet recorded ${routesCount} routes`);
assert(schedulesCount > 0, `Timetables Log Sheet recorded ${schedulesCount} scheduled departure slots`);
assert(pricingCount > 0, `Pricing Log Sheet recorded ${pricingCount} coach tariff configurations`);
assert(fleetCount > 0, `Fleet Vehicles Log Sheet recorded ${fleetCount} fleet buses across companies`);
assert(companiesCount >= 11, `Bus Companies Directory recorded ${companiesCount} bus companies`);
assert(usersCount >= 10, `Users & Credentials Registry recorded ${usersCount} system user accounts`);

// -------------------------------------------------------------
// TEST 4: Sheet Switching & Rendering
// -------------------------------------------------------------
console.log("\n--- TEST 4: Sheet Switching & Tab Content Generation ---");
const sheetContainer = document.getElementById('master-db-sheet-container');

masterDbApp.switchTab('routes');
assert(masterDbApp.activeTab === 'routes', "Switched to Routes & Stations sheet");
assert(sheetContainer.innerHTML.includes('Corridor (Origin ➔ Dest)'), "Routes sheet rendered correct table headers");

companyApp.getOrGenerateRouteTimetable('CAG Tours', { start: 'Harare', dest: 'Masvingo' });
masterDbApp.switchTab('timetables');
assert(masterDbApp.activeTab === 'timetables', "Switched to Timetables & Schedules sheet");
assert(sheetContainer.innerHTML.includes('Operating Company') && sheetContainer.innerHTML.includes('Departure Times'), "Timetables sheet rendered departure matrix headers");

// Verification of Multiple Timelines (T1, T2) under Departure Times
assert(sheetContainer.innerHTML.includes('06:00 AM') && sheetContainer.innerHTML.includes('04:00 PM'), "Bus A displays both T1 (06:00 AM) and T2 (04:00 PM) departure timeline badges");
assert(sheetContainer.innerHTML.includes('10:00 AM') && sheetContainer.innerHTML.includes('01:00 PM'), "Bus D displays both T1 (10:00 AM) and T2 (01:00 PM) departure timeline badges");
assert(sheetContainer.innerHTML.includes('10:30 AM, 08:00 PM'), "Bus A displays both arrival timelines (10:30 AM, 08:00 PM)");
assert(sheetContainer.innerHTML.includes('02:00 PM, 05:00 PM'), "Bus D displays both arrival timelines (02:00 PM, 05:00 PM)");

masterDbApp.switchTab('pricing');
assert(masterDbApp.activeTab === 'pricing', "Switched to Fares & Tariffs sheet");
assert(sheetContainer.innerHTML.includes('Route Corridor') && sheetContainer.innerHTML.includes('Bus Operator'), "Pricing sheet rendered route corridor and operator headers");
assert(!sheetContainer.innerHTML.includes('<th>Network</th>'), "Redundant coach Network column removed from pricing table headers");
assert(sheetContainer.innerHTML.includes('col-grouped-route'), "Fares grouped by Route Corridor using col-grouped-route");
assert(sheetContainer.innerHTML.includes('badge-local">Local</span>'), "Route-level Local network badge displayed on route corridor");
assert(sheetContainer.innerHTML.includes('Harare ➔ Masvingo'), "Route corridor title displayed on grouped cell");

masterDbApp.switchTab('fleet');
assert(masterDbApp.activeTab === 'fleet', "Switched to Fleet & Vehicles sheet");
assert(sheetContainer.innerHTML.includes('Assigned Route Corridor') && sheetContainer.innerHTML.includes('Operating Company'), "Fleet sheet rendered corridor and company headers");
assert(sheetContainer.innerHTML.includes('col-grouped-route'), "Fleet vehicles grouped by Route Corridor using col-grouped-route");
assert(sheetContainer.innerHTML.includes('col-grouped-company'), "Fleet vehicles grouped by Operating Company using col-grouped-company");
assert(sheetContainer.innerHTML.includes('Vehicle Make & Model') && sheetContainer.innerHTML.includes('Assigned Driver'), "Fleet sheet rendered vehicle & crew headers");

masterDbApp.switchTab('companies');
assert(masterDbApp.activeTab === 'companies', "Switched to Bus Companies sheet");
assert(sheetContainer.innerHTML.includes('Transport License') && sheetContainer.innerHTML.includes('Commission %'), "Companies sheet rendered directory headers");

masterDbApp.switchTab('users');
assert(masterDbApp.activeTab === 'users', "Switched to Users & Credentials sheet");
assert(sheetContainer.innerHTML.includes('Account ID') && sheetContainer.innerHTML.includes('System Role'), "Users sheet rendered credentials registry headers");

masterDbApp.switchTab('backup');
assert(masterDbApp.activeTab === 'backup', "Switched to Master Ledger & Sync Console");
assert(sheetContainer.innerHTML.includes('Master Platform Backup') && sheetContainer.innerHTML.includes('Audit Log'), "Backup sheet rendered sync console & audit trail");

// -------------------------------------------------------------
// TEST 5: Master DB Editing & Cross-Directory Synchronization
// -------------------------------------------------------------
console.log("\n--- TEST 5: Master DB Editing & Cross-Directory Synchronization ---");

// 5a. Route editing & persistence
masterDbApp._modalContext = { type: 'routes', params: ['Local', 'Harare', 'Masvingo', 0] };
document.getElementById('m-route-reg').value = 'Local';
document.getElementById('m-route-start').value = 'Harare';
document.getElementById('m-route-dest').value = 'Masvingo';
document.getElementById('m-route-via').value = 'Via Beatrice, Chivhu, Mvuma (Updated in Master DB)';
document.getElementById('m-route-start-stations').value = 'Mbare Musika, Roadport, Showgrounds, Boka South';
document.getElementById('m-route-dest-stations').value = 'Masvingo Main, Exor Station';
document.getElementById('m-route-coaches').value = 'Inter Africa, CAG Tours, ZUPCO';
masterDbApp.saveModalRecord();

assert(LOCAL_DB['Harare'].destinations['Masvingo'].routes[0].via.includes('Updated in Master DB'), "Route edit saved to LOCAL_DB in memory");
assert(LOCAL_DB['Harare'].stations.includes('Boka South'), "Origin stations updated in LOCAL_DB");
assert(localStorage.getItem('travelwise_v3_local_db').includes('Updated in Master DB'), "Route edit persisted to localStorage (travelwise_v3_local_db)");

// 5b. Pricing tariff editing
masterDbApp._modalContext = { type: 'pricing', params: ['Local', 'Harare', 'Masvingo', 0, 'Inter Africa'] };
document.getElementById('m-price-adult').value = '14.50';
document.getElementById('m-price-child').value = '10.00';
document.getElementById('m-price-senior').value = '11.50';
document.getElementById('m-price-doc').value = '6.00';
document.getElementById('m-price-pkg-base').value = '12.00';
document.getElementById('m-price-pkg-kg').value = '2.50';
masterDbApp.saveModalRecord();

const updatedPricing = LOCAL_DB['Harare'].destinations['Masvingo'].routes[0].coaches['Inter Africa'].pricing;
assert(updatedPricing.passenger.Adult === 14.50, "Adult fare updated to $14.50 in master database");
assert(updatedPricing.parcel.docPrice === 6.00, "Parcel doc rate updated to $6.00 in master database");
assert(localStorage.getItem('travelwise_v3_local_db').includes('14.5'), "Tariff update persisted across platform storage");

// 5c. Fleet vehicle editing
masterDbApp._modalContext = { type: 'fleet', params: ['Inter Africa', 'Inter Africa::BUS-001'] };
document.getElementById('m-fleet-company').value = 'Inter Africa';
document.getElementById('m-fleet-id').value = 'BUS-001';
document.getElementById('m-fleet-plate').value = 'AFG 9999';
document.getElementById('m-fleet-capacity').value = '70';
document.getElementById('m-fleet-make').value = 'Scania';
document.getElementById('m-fleet-model').value = 'Touring HD';
document.getElementById('m-fleet-route').value = 'Harare to Masvingo';
document.getElementById('m-fleet-status').value = 'assigned';
document.getElementById('m-fleet-driver').value = 'Captain John Driver';
document.getElementById('m-fleet-driver-phone').value = '0772999888';
document.getElementById('m-fleet-cond').value = 'Senior Conductor Mike';
document.getElementById('m-fleet-cond-phone').value = '0712999888';
masterDbApp.saveModalRecord();

const updatedFleet = companyApp.getCompanyFleet('Inter Africa');
const updatedBus = updatedFleet.find(b => b.id === 'BUS-001');
assert(updatedBus.plate === 'AFG 9999', "Bus plate updated to AFG 9999 in fleet storage");
assert(updatedBus.capacity === 70, "Bus capacity updated to 70 in fleet storage");
assert(updatedBus.driver === 'Captain John Driver', "Driver updated in fleet storage");

// 5d. Bus Company profile editing & credentials sync
masterDbApp._modalContext = { type: 'companies', params: ['Inter Africa'] };
document.getElementById('m-co-name').value = 'Inter Africa';
document.getElementById('m-co-parent').value = 'Mukumba Brothers Global Holdings';
document.getElementById('m-co-coaches').value = 'Inter Africa, Blue Horizon, Executive Luxury';
document.getElementById('m-co-license').value = 'OL-99999';
document.getElementById('m-co-address').value = 'Stand 999, Harare Central';
document.getElementById('m-co-contact').value = 'admin@interafrica.co.zw';
document.getElementById('m-co-bank').value = 'Stanbic - 99887766';
document.getElementById('m-co-merchant').value = 'INT-9999';
document.getElementById('m-co-commission').value = '4.5';
document.getElementById('m-co-status').value = 'Active';
masterDbApp.saveModalRecord();

const comps = adminApp.loadCompanies();
assert(comps['Inter Africa'].license === 'OL-99999', "Company license updated to OL-99999 in master directory");
assert(comps['Inter Africa'].commissionRate === 4.5, "Commission rate updated to 4.5% in master directory");

// 5e. System User editing
masterDbApp._modalContext = { type: 'users', params: ['eagle_liner'] };
document.getElementById('m-u-id').value = 'CT-EAGLE-001';
document.getElementById('m-u-username').value = 'eagle_liner';
document.getElementById('m-u-name').value = 'Eagle Liner Executive Operations';
document.getElementById('m-u-role').value = 'Bus Company';
document.getElementById('m-u-email').value = 'dispatch@eagleliner.co.zw';
document.getElementById('m-u-phone').value = '+263772111222';
document.getElementById('m-u-password').value = 'eagleSecurePass';
document.getElementById('m-u-status').value = 'Active';
masterDbApp.saveModalRecord();

const allUsers = authApp.getUsers();
assert(allUsers['eagle_liner'].password === 'eagleSecurePass', "User credentials updated in auth registry");
assert(allUsers['eagle_liner'].email === 'dispatch@eagleliner.co.zw', "User email updated in auth registry");

// -------------------------------------------------------------
// TEST 6: Adding New Records across directories
// -------------------------------------------------------------
console.log("\n--- TEST 6: Creating New Master DB Records ---");
// New bus company registration
masterDbApp._modalContext = { type: 'companies', params: ['NEW'] };
document.getElementById('m-co-name').value = 'Royal Express Lines';
document.getElementById('m-co-parent').value = 'Royal Group Zimbabwe';
document.getElementById('m-co-coaches').value = 'Royal Express';
document.getElementById('m-co-license').value = 'OL-77777';
document.getElementById('m-co-address').value = 'Bulawayo Terminus';
document.getElementById('m-co-contact').value = 'royal@express.co.zw';
document.getElementById('m-co-bank').value = 'CABS - 55566677';
document.getElementById('m-co-merchant').value = 'ROY-777';
document.getElementById('m-co-commission').value = '5.0';
document.getElementById('m-co-status').value = 'Active';
masterDbApp.saveModalRecord();

const compsAfterAdd = adminApp.loadCompanies();
assert(!!compsAfterAdd['Royal Express Lines'], "New company registered in master directory");
const usersAfterAdd = authApp.getUsers();
assert(!!usersAfterAdd['royal_express_lines'], "Auth account automatically provisioned for new company");

// New system user registration
masterDbApp._modalContext = { type: 'users', params: ['NEW'] };
document.getElementById('m-u-id').value = 'CT-OPERATOR-99';
document.getElementById('m-u-username').value = 'station_manager_mutare';
document.getElementById('m-u-name').value = 'Mutare Station Terminal Manager';
document.getElementById('m-u-role').value = 'Bus Company';
document.getElementById('m-u-email').value = 'mutare@station.co.zw';
document.getElementById('m-u-phone').value = '+263773000111';
document.getElementById('m-u-password').value = 'mutarePass123';
document.getElementById('m-u-status').value = 'Active';
masterDbApp.saveModalRecord();

const usersAfterAdd2 = authApp.getUsers();
assert(!!usersAfterAdd2['station_manager_mutare'], "New user registered in master auth registry");

// -------------------------------------------------------------
// TEST 7: Audit Log Recording
// -------------------------------------------------------------
console.log("\n--- TEST 7: Master Database Audit Trail ---");
assert(masterDbApp.auditLogs.length > 5, `Audit log recorded ${masterDbApp.auditLogs.length} master operations`);
const recentLog = masterDbApp.auditLogs[0];
assert(recentLog.time && recentLog.action && recentLog.entity, "Audit log entries contain timestamp, action, and entity");

// -------------------------------------------------------------
// TEST 8: Full Master Database Export
// -------------------------------------------------------------
console.log("\n--- TEST 8: Master Platform Backup Export ---");
let downloadTriggered = false;
global.Blob = function(parts, opts) { this.parts = parts; this.opts = opts; };
global.URL = {
    createObjectURL: () => "blob:mock-url",
    revokeObjectURL: () => {}
};
global.document.body = {
    appendChild: (el) => {},
    removeChild: (el) => {}
};
masterDbApp.downloadMasterBackup();
assert(masterDbApp.auditLogs[0].action === "Platform Backup Downloaded", "Platform backup creation logged in audit trail");


// -------------------------------------------------------------
// TEST 9: Operator View Delegation & Seamless Navigation
// -------------------------------------------------------------
console.log("\n--- TEST 9: Operator View Delegation & Screen Transition ---");
let activeScreen = '';
app.showScreen = (screenId) => { activeScreen = screenId; };
global.confirm = () => true;

// 9a. Trigger Operator View from Master DB Bus Companies sheet
masterDbApp.openOperatorView('CAG Tours');
assert(companyApp.isAdminDelegated === true, "Admin Delegated Mode activated via masterDbApp.openOperatorView");
assert(companyApp.adminDelegatedCompany === 'CAG Tours', "Admin Delegated company set to CAG Tours");
assert(companyApp.adminDelegatedSourceScreen === 'admin-database-screen', "Source screen recorded as admin-database-screen");
assert(activeScreen === 'company-dashboard-screen', "Screen transitioned to company-dashboard-screen");

// 9b. Exit operator view and verify return to Master DB
companyApp.exitAdminDelegation();
assert(companyApp.isAdminDelegated === false, "Admin Delegated Mode deactivated upon exit");
assert(activeScreen === 'admin-database-screen', "Admin cleanly returned to admin-database-screen");

// 9c. Verify adminApp.openOperatorView also exists and functions
adminApp.openOperatorView('Inter Africa');
assert(companyApp.isAdminDelegated === true, "Admin Delegated Mode activated via adminApp.openOperatorView");
assert(companyApp.adminDelegatedCompany === 'Inter Africa', "Admin Delegated company set to Inter Africa");
assert(activeScreen === 'company-dashboard-screen', "Screen transitioned to company-dashboard-screen");
companyApp.exitAdminDelegation();

// -------------------------------------------------------------
// TEST 10: High-Performance Tab Switching & Pagination Engine
// -------------------------------------------------------------
console.log("\n--- TEST 10: High-Performance Tab Transitions & Pagination Engine ---");

// 10a. Pagination controls & Page Size selection
masterDbApp.setPageSize(25);
assert(masterDbApp.pageSize === 25, "Page size successfully set to 25 records per view");
assert(masterDbApp.currentPage === 1, "Page counter set to page 1");

masterDbApp.switchTab('routes');
assert(sheetContainer.innerHTML.includes('master-db-pagination-bar'), "Routes sheet rendered pagination navigation bar");
assert(sheetContainer.innerHTML.includes('Page <strong style="color:#ffffff;">1</strong>'), "Pagination bar indicates Page 1");

// 10b. Page navigation
masterDbApp.setPage(2);
assert(masterDbApp.currentPage === 2, "Page successfully advanced to Page 2");
assert(sheetContainer.innerHTML.includes('Page <strong style="color:#ffffff;">2</strong>'), "Pagination bar dynamically updated to Page 2");

// 10c. Tab switching resets page and renders instantly
masterDbApp.switchTab('fleet');
assert(masterDbApp.currentPage === 1, "Switching to Fleet tab automatically resets page counter to 1");
assert(sheetContainer.innerHTML.includes('col-grouped-route'), "Fleet sheet rendered route corridor groups on Page 1");

// 10d. Dataset caching & instant invalidation
assert(Array.isArray(masterDbApp._cachedFleet) && masterDbApp._cachedFleet.length > 0, "Fleet dataset successfully cached in memory");
masterDbApp.invalidateCache();
assert(masterDbApp._cachedFleet === null, "Cache invalidation successfully purges stale fleet records");

// 10e. Restore full view mode
masterDbApp.setPageSize('all');
assert(masterDbApp.pageSize === 'all', "Page size restored to 'all' for unpaginated log review");

console.log("\n================================================================================");
console.log(`       TEST SUMMARY: ${passed} / ${total} TESTS PASSED (${((passed/total)*100).toFixed(1)}%)`);
console.log("================================================================================");
