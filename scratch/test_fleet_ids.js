/**
 * Verification Test Suite for TravelWise Bus Fleet Identifier Re-Assignment
 * Format: (first letter of first word of coach name, first letter of second word of coach name)-D0(registration order)-CT
 * Example: Inter Africa 38th registered bus -> IA-D038-CT
 */

const fs = require('fs');
const path = require('path');

// Mock browser environment
const localStorageData = {};
global.localStorage = {
    getItem: (key) => localStorageData[key] || null,
    setItem: (key, val) => { localStorageData[key] = String(val); },
    removeItem: (key) => { delete localStorageData[key]; },
    clear: () => { Object.keys(localStorageData).forEach(k => delete localStorageData[k]); }
};

global.document = {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => []
};
global.window = global;

// Load database and company scripts into global
const dbCode = fs.readFileSync(path.join(__dirname, '../database.js'), 'utf8');
eval(dbCode.replace('const LOCAL_DB', 'global.LOCAL_DB').replace('const CROSSBORDER_DB', 'global.CROSSBORDER_DB').replace('const COMPANY_DB', 'global.COMPANY_DB'));

const companyCode = fs.readFileSync(path.join(__dirname, '../company.js'), 'utf8');
eval(companyCode.replace('const companyApp', 'global.companyApp'));

let passed = 0;
let failed = 0;

function assert(condition, testName, details = '') {
    if (condition) {
        console.log(`[PASS] ${testName}`);
        passed++;
    } else {
        console.error(`[FAIL] ${testName} - ${details}`);
        failed++;
    }
}

console.log('================================================================================');
console.log('       STARTING FLEET IDENTIFIER FORMAT VERIFICATION TEST SUITE');
console.log('================================================================================\n');

// TEST 1: Direct formatFleetId unit tests
console.log('--- TEST 1: formatFleetId Unit Tests ---');
const formatter = global.formatFleetId || companyApp.formatFleetId;
assert(typeof formatter === 'function', 'formatFleetId function exists');
assert(formatter('Inter Africa', 38) === 'IA-D038-CT', 'Inter Africa 38th bus is IA-D038-CT', `got: ${formatter('Inter Africa', 38)}`);
assert(formatter('Inter Africa', 1) === 'IA-D001-CT', 'Inter Africa 1st bus is IA-D001-CT', `got: ${formatter('Inter Africa', 1)}`);
assert(formatter('CAG Tours', 5) === 'CT-D005-CT', 'CAG Tours 5th bus is CT-D005-CT', `got: ${formatter('CAG Tours', 5)}`);
assert(formatter('Eagle Liner', 12) === 'EL-D012-CT', 'Eagle Liner 12th bus is EL-D012-CT', `got: ${formatter('Eagle Liner', 12)}`);
assert(formatter('Mukumba Brothers', 99) === 'MB-D099-CT', 'Mukumba Brothers 99th bus is MB-D099-CT', `got: ${formatter('Mukumba Brothers', 99)}`);
assert(formatter('City Link', 10) === 'CL-D010-CT', 'City Link 10th bus is CL-D010-CT', `got: ${formatter('City Link', 10)}`);
assert(formatter('Stallion Cruise', 2) === 'SC-D002-CT', 'Stallion Cruise 2nd bus is SC-D002-CT', `got: ${formatter('Stallion Cruise', 2)}`);
assert(formatter('Rimbi Tours', 4) === 'RT-D004-CT', 'Rimbi Tours 4th bus is RT-D004-CT', `got: ${formatter('Rimbi Tours', 4)}`);
assert(formatter('Local Minibus', 15) === 'LM-D015-CT', 'Local Minibus 15th bus is LM-D015-CT', `got: ${formatter('Local Minibus', 15)}`);

// Single word company tests
assert(formatter('ZUPCO', 7) === 'ZP-D007-CT', 'ZUPCO 7th bus is ZP-D007-CT', `got: ${formatter('ZUPCO', 7)}`);
assert(formatter('Intercape', 3) === 'IC-D003-CT', 'Intercape 3rd bus is IC-D003-CT', `got: ${formatter('Intercape', 3)}`);
assert(formatter('Greyhound', 100) === 'GH-D0100-CT', 'Greyhound 100th bus is GH-D0100-CT', `got: ${formatter('Greyhound', 100)}`);

// TEST 2: Static COMPANY_DB Buses
console.log('\n--- TEST 2: Static COMPANY_DB Buses ---');
const primaryBuses = ['IA-D001-CT', 'IA-D002-CT', 'IA-D003-CT'];
primaryBuses.forEach(bId => {
    assert(!!global.COMPANY_DB.buses[bId], `COMPANY_DB has ${bId}`);
    assert(global.COMPANY_DB.buses[bId].id === bId, `Bus object ID matches ${bId}`);
});

// Check operators assigned bus
const op101 = global.COMPANY_DB.operators['OP-101'];
const op102 = global.COMPANY_DB.operators['OP-102'];
const op103 = global.COMPANY_DB.operators['OP-103'];
assert(op101 && op101.assignedBus === 'IA-D001-CT', 'OP-101 assigned to IA-D001-CT', `got: ${op101 ? op101.assignedBus : 'none'}`);
assert(op102 && op102.assignedBus === 'IA-D001-CT', 'OP-102 assigned to IA-D001-CT (crew pair)', `got: ${op102 ? op102.assignedBus : 'none'}`);
assert(op103 && op103.assignedBus === 'IA-D002-CT', 'OP-103 assigned to IA-D002-CT', `got: ${op103 ? op103.assignedBus : 'none'}`);

// TEST 3: Timetable Matrix Default Buses
console.log('\n--- TEST 3: Timetable Matrix Default Buses ---');
const matrixBuses = global.COMPANY_DB.timetableMatrix[0].buses;
assert(matrixBuses.length >= 4, 'Timetable matrix has at least 4 default buses');
matrixBuses.forEach((b, idx) => {
    const expected = `IA-D00${idx + 1}-CT`;
    assert(b.busId === expected, `Matrix bus ${idx + 1} has ID ${expected}`, `got: ${b.busId}`);
});

// TEST 4: getCompanyFleet across all companies
console.log('\n--- TEST 4: getCompanyFleet() Verification Across Companies ---');
const testCompanies = [
    'Inter Africa', 'CAG Tours', 'Eagle Liner', 'Mukumba Brothers',
    'City Link', 'Stallion Cruise', 'Rimbi Tours', 'Local Minibus',
    'ZUPCO', 'Intercape', 'Greyhound'
];

const fleetRegex = /^[A-Z]{2}-D0\d+-CT$/;

testCompanies.forEach(comp => {
    const fleet = global.companyApp.getCompanyFleet(comp);
    assert(fleet && fleet.length > 0, `${comp} fleet generated with ${fleet ? fleet.length : 0} buses`);
    
    let allMatch = true;
    let failedBus = null;
    fleet.forEach(b => {
        if (!fleetRegex.test(b.id)) {
            allMatch = false;
            failedBus = b.id;
        }
    });
    assert(allMatch, `All buses in ${comp} match format /^[A-Z]{2}-D0\\d+-CT$/`, `failed on: ${failedBus}`);
});

// Specifically check Inter Africa's 38th bus
const iaFleet = global.companyApp.getCompanyFleet('Inter Africa');
assert(iaFleet.length >= 38, `Inter Africa has at least 38 buses (count: ${iaFleet.length})`);
const bus38 = iaFleet[37]; // 0-indexed, so 37 is 38th bus
assert(bus38 && bus38.id === 'IA-D038-CT', '38th bus in Inter Africa fleet is IA-D038-CT', `got: ${bus38 ? bus38.id : 'none'}`);

// Check that Standby buses also follow the standard
const standbyBuses = iaFleet.filter(b => b.status === 'unassigned' || b.route === 'Unassigned');
assert(standbyBuses.length > 0, `Inter Africa has ${standbyBuses.length} standby/unassigned buses`);
let allStandbyValid = true;
standbyBuses.forEach(b => {
    if (!fleetRegex.test(b.id)) allStandbyValid = false;
});
assert(allStandbyValid, 'All standby/unassigned buses follow fleet ID format');

// TEST 5: Timetable route schedule generation
console.log('\n--- TEST 5: Route Timetable Bus ID Format ---');
const testRouteInfo = {
    start: 'Harare',
    dest: 'Bulawayo',
    routeKey: 'Harare to Bulawayo',
    originStations: ['Mbare Musika', 'Showgrounds']
};
const tt = global.companyApp.getOrGenerateRouteTimetable('Inter Africa', testRouteInfo);
assert(tt && tt.buses && tt.buses.length === 4, 'Route timetable generated 4 buses');
let allRouteBusesValid = true;
tt.buses.forEach((b, i) => {
    if (!fleetRegex.test(b.busId)) {
        allRouteBusesValid = false;
    }
});
assert(allRouteBusesValid, 'All route timetable busIds match format /^[A-Z]{2}-D0\\d+-CT$/');

console.log('\n================================================================================');
console.log(`       FLEET ID TEST SUMMARY: ${passed} / ${passed + failed} TESTS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log('================================================================================\n');

if (failed > 0) {
    process.exit(1);
}
