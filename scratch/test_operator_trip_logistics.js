/**
 * Test Suite for Operator Portal: Trip Logistics, T1/T2 Selection, and Requirements 1-7
 */

const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("    STARTING OPERATOR TRIP LOGISTICS & T1/T2 SELECTION VERIFICATION");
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
                children: [],
                scrollIntoView: () => {}
            };
        }
        return global._elements[id];
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
};

global.window = global;
global.app = {
    showToast: (msg) => { /* mock toast */ },
    showScreen: (id) => { /* mock showScreen */ }
};

// Load codebases
const databaseJs = fs.readFileSync(path.join(__dirname, '../database.js'), 'utf8');
const adminJs = fs.readFileSync(path.join(__dirname, '../admin.js'), 'utf8');
const authJs = fs.readFileSync(path.join(__dirname, '../auth.js'), 'utf8');

eval(databaseJs.replace('const LOCAL_DB', 'global.LOCAL_DB').replace('const CROSSBORDER_DB', 'global.CROSSBORDER_DB').replace('const COMPANY_DB', 'global.COMPANY_DB'));
eval(adminJs.replace('const adminApp', 'global.adminApp'));
eval(authJs.replace('const authApp', 'global.authApp'));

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

console.log("--- TEST 1: Trip Database Structure & Data Fidelity ---");
assert(!!authApp.tripDatabase, "authApp.tripDatabase exists");
const bbyo = authApp.tripDatabase['Harare to Bulawayo'];
assert(!!bbyo, "Harare to Bulawayo route exists in tripDatabase");
const t1 = bbyo['T1'];
assert(!!t1, "Trip T1 exists for Harare to Bulawayo");

// Requirement 1: Total passengers statement
console.log("\n--- TEST 2: Requirement 1 - Total Number of Passengers Statement ---");
assert(t1.totalPassengers === 64, "T1 total passengers is 64", `got: ${t1.totalPassengers}`);
assert(typeof t1.statement === 'string' && t1.statement.includes('64 passengers'), "T1 statement includes '64 passengers'");
assert(t1.statement.includes('Trip T1'), "T1 statement identifies Trip T1");

// Requirement 2: Table 1 - Depart Point Log (Image 1)
console.log("\n--- TEST 3: Requirement 2 - Terminal Point / Depart Point Log (Image 1) ---");
assert(Array.isArray(t1.departPointsLog), "t1.departPointsLog is an array");
const hreDepart = t1.departPointsLog.find(d => d.departPoint === 'Harare');
assert(!!hreDepart, "Harare depart point exists");
assert(hreDepart.terminals.find(t => t.name === 'Mbare' && t.count === 10), "Harare -> Mbare = 10");
assert(hreDepart.terminals.find(t => t.name === 'Boka' && t.count === 15), "Harare -> Boka = 15");
assert(hreDepart.terminals.find(t => t.name === 'Market Square' && t.count === 10), "Harare -> Market Square = 10");

const kadomaDepart = t1.departPointsLog.find(d => d.departPoint === 'Kadoma');
assert(!!kadomaDepart, "Kadoma depart point exists");
assert(kadomaDepart.terminals.find(t => t.name === 'Rank' && t.count === 5), "Kadoma -> Rank = 5");
assert(kadomaDepart.terminals.find(t => t.name === 'Rimuka' && t.count === 3), "Kadoma -> Rimuka = 3");

const gweruDepart = t1.departPointsLog.find(d => d.departPoint === 'Gweru');
assert(gweruDepart.terminals.find(t => t.name === 'Camden' && t.count === 10), "Gweru -> Camden = 10");
assert(gweruDepart.terminals.find(t => t.name === 'Rank' && t.count === 7), "Gweru -> Rank = 7");

const kwekweDepart = t1.departPointsLog.find(d => d.departPoint === 'Kwekwe');
assert(kwekweDepart.terminals.find(t => t.name === 'Mbizo' && t.count === 2), "Kwekwe -> Mbizo = 2");
assert(kwekweDepart.terminals.find(t => t.name === 'Redcliff' && t.count === 5), "Kwekwe -> Redcliff = 5");

// Requirement 3: Table 2 - Arrivals at Drop Points (Image 2)
console.log("\n--- TEST 4: Requirement 3 - Arrivals at Drop Points (Image 2) ---");
assert(Array.isArray(t1.dropPointsArrivals), "t1.dropPointsArrivals is an array");
const kadomaDrop = t1.dropPointsArrivals.find(a => a.arrivalPoint === 'Kadoma');
assert(kadomaDrop.terminals.find(t => t.name === 'Rimuka' && t.count === 4), "Kadoma drop -> Rimuka = 4");
assert(kadomaDrop.terminals.find(t => t.name === 'Rank' && t.count === 2), "Kadoma drop -> Rank = 2");

const kwekweDrop = t1.dropPointsArrivals.find(a => a.arrivalPoint === 'Kwekwe');
assert(kwekweDrop.terminals.find(t => t.name === 'Mbizo' && t.count === 2), "Kwekwe drop -> Mbizo = 2");
assert(kwekweDrop.terminals.find(t => t.name === 'Redcliff' && t.count === 3), "Kwekwe drop -> Redcliff = 3");

const gweruDrop = t1.dropPointsArrivals.find(a => a.arrivalPoint === 'Gweru');
assert(gweruDrop.terminals.find(t => t.name === 'Camden' && t.count === 4), "Gweru drop -> Camden = 4");
assert(gweruDrop.terminals.find(t => t.name === 'Rank' && t.count === 3), "Gweru drop -> Rank = 3");

const byoDrop = t1.dropPointsArrivals.find(a => a.arrivalPoint === 'Bulawayo');
assert(byoDrop.terminals.find(t => t.name === 'Filabusi' && t.count === 10), "Bulawayo drop -> Filabusi = 10");
assert(byoDrop.terminals.find(t => t.name === 'Egodini' && t.count === 15), "Bulawayo drop -> Egodini = 15");

// Requirement 4: Table 3 - Passenger Volume O-D (Image 3)
console.log("\n--- TEST 5: Requirement 4 - Passenger Volume O-D (Image 3) ---");
assert(Array.isArray(t1.passengerVolumeOD), "t1.passengerVolumeOD is an array");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Harare' && p.dest === 'Kadoma' && p.count === 4), "Harare -> Kadoma = 4");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Harare' && p.dest === 'Kwekwe' && p.count === 6), "Harare -> Kwekwe = 6");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Harare' && p.dest === 'Gweru' && p.count === 10), "Harare -> Gweru = 10");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Harare' && p.dest === 'Bulawayo' && p.count === 20), "Harare -> Bulawayo = 20");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Kadoma' && p.dest === 'Kwekwe' && p.count === 3), "Kadoma -> Kwekwe = 3");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Kadoma' && p.dest === 'Gweru' && p.count === 4), "Kadoma -> Gweru = 4");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Kadoma' && p.dest === 'Bulawayo' && p.count === 4), "Kadoma -> Bulawayo = 4");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Kwekwe' && p.dest === 'Gweru' && p.count === 2), "Kwekwe -> Gweru = 2");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Kwekwe' && p.dest === 'Bulawayo' && p.count === 6), "Kwekwe -> Bulawayo = 6");
assert(t1.passengerVolumeOD.find(p => p.origin === 'Gweru' && p.dest === 'Bulawayo' && p.count === 5), "Gweru -> Bulawayo = 5");

// Requirement 5: Table 4 - Ticket Prices O-D (Image 4)
console.log("\n--- TEST 6: Requirement 5 - Ticket Prices O-D (Image 4) ---");
assert(Array.isArray(t1.ticketPricesOD), "t1.ticketPricesOD is an array");
const hrePrices = t1.ticketPricesOD.find(p => p.origin === 'Harare');
assert(hrePrices.dests.find(d => d.dest === 'Kadoma' && d.price === '$8'), "Harare -> Kadoma price is $8");
assert(hrePrices.dests.find(d => d.dest === 'Kwekwe' && d.price === '$10'), "Harare -> Kwekwe price is $10");
assert(hrePrices.dests.find(d => d.dest === 'Gweru' && d.price === '$12'), "Harare -> Gweru price is $12");
assert(hrePrices.dests.find(d => d.dest === 'Bulawayo' && d.price === '$15'), "Harare -> Bulawayo price is $15");

const kadomaPrices = t1.ticketPricesOD.find(p => p.origin === 'Kadoma');
assert(kadomaPrices.dests.find(d => d.dest === 'Kwekwe' && d.price === '$3'), "Kadoma -> Kwekwe price is $3");
assert(kadomaPrices.dests.find(d => d.dest === 'Gweru' && d.price === '$5'), "Kadoma -> Gweru price is $5");
assert(kadomaPrices.dests.find(d => d.dest === 'Bulawayo' && d.price === '$10'), "Kadoma -> Bulawayo price is $10");

const kwekwePrices = t1.ticketPricesOD.find(p => p.origin === 'Kwekwe');
assert(kwekwePrices.dests.find(d => d.dest === 'Gweru' && d.price === '$2'), "Kwekwe -> Gweru price is $2");
assert(kwekwePrices.dests.find(d => d.dest === 'Bulawayo' && d.price === '$8'), "Kwekwe -> Bulawayo price is $8");

const gweruPrices = t1.ticketPricesOD.find(p => p.origin === 'Gweru');
assert(gweruPrices.dests.find(d => d.dest === 'Bulawayo' && d.price === '$5'), "Gweru -> Bulawayo price is $5");

// Requirement 6: Parcel section showing different destinations and in-progress status
console.log("\n--- TEST 7: Requirement 6 - Parcel Section (Destinations & In Progress Notice) ---");
assert(Array.isArray(t1.parcels) && t1.parcels.length >= 4, "t1.parcels has multiple parcels");
const parcelDestinations = new Set(t1.parcels.map(p => p.destination));
assert(parcelDestinations.size >= 4, "Parcels show multiple distinct destination depots", `count: ${parcelDestinations.size}`);
assert(t1.parcels.some(p => p.destination.includes('Kadoma')), "Parcel with Kadoma destination exists");
assert(t1.parcels.some(p => p.destination.includes('Kwekwe')), "Parcel with Kwekwe destination exists");
assert(t1.parcels.some(p => p.destination.includes('Gweru')), "Parcel with Gweru destination exists");
assert(t1.parcels.some(p => p.destination.includes('Bulawayo')), "Parcel with Bulawayo destination exists");

// Requirement 7: Passenger Details List (Name, Age, Gender)
console.log("\n--- TEST 8: Requirement 7 - Booked Passengers List (Name, Age, Gender) ---");
assert(Array.isArray(t1.passengers) && t1.passengers.length >= 10, "t1.passengers has booked passengers list");
const allHaveRequiredFields = t1.passengers.every(p => p.name && typeof p.age === 'number' && (p.gender === 'Male' || p.gender === 'Female'));
assert(allHaveRequiredFields, "All passengers contain Name, Age, and Gender fields");

// TEST 9: Interactive T1 / T2 Trip Selection
console.log("\n--- TEST 9: Interactive T1 / T2 Selection via authApp.selectTrip ---");
authApp.selectTrip('Harare to Bulawayo', 'T2');
assert(authApp._selectedTrip === 'T2', "authApp._selectedTrip updated to 'T2'");
const currT2 = authApp.getSelectedTripData();
assert(currT2.tripId === 'T2', "getSelectedTripData returns T2");
assert(currT2.totalPassengers === 52, "T2 total passengers is 52");

authApp.selectTrip('Harare to Bulawayo', 'T1');
assert(authApp._selectedTrip === 'T1', "authApp._selectedTrip updated back to 'T1'");
const currT1 = authApp.getSelectedTripData();
assert(currT1.tripId === 'T1', "getSelectedTripData returns T1");
assert(currT1.totalPassengers === 64, "T1 total passengers is 64");

// TEST 10: HTML Rendering Verification
console.log("\n--- TEST 10: UI HTML Rendering & Component Verification ---");
const schedHTML = authApp.renderScheduleTableHTML();
assert(schedHTML.includes('trip-col-header'), "Schedule table contains trip-col-header");
assert(schedHTML.includes("authApp.selectTrip('Harare to Bulawayo', 'T1'"), "Schedule table has T1 onclick trigger");
assert(schedHTML.includes("authApp.selectTrip('Harare to Bulawayo', 'T2'"), "Schedule table has T2 onclick trigger");
assert(schedHTML.includes("clickable-trip-cell"), "Schedule table has clickable-trip-cell items");

const detailsHTML = authApp.renderTripDetailsView();
assert(detailsHTML.includes("trip-statement-card"), "Trip details contains trip-statement-card (Req 1)");
assert(detailsHTML.includes("TERMINAL POINT / DEPART POINT LOG"), "Trip details contains Depart Point Log (Req 2 / Image 1)");
assert(detailsHTML.includes("TOTAL ARRIVALS AT EACH ARRIVAL / DROP POINT"), "Trip details contains Arrivals Log (Req 3 / Image 2)");
assert(detailsHTML.includes("NUMBER OF PASSENGERS FOR SPECIFIC DEPARTURE &amp; ARRIVAL PAIR"), "Trip details contains Volume O-D Log (Req 4 / Image 3)");
assert(detailsHTML.includes("TICKET PRICES FOR SPECIFIC ORIGIN &amp; DESTINATION PAIRS"), "Trip details contains Ticket Prices Log (Req 5 / Image 4)");
assert(detailsHTML.includes("PARCEL SECTION IN PROGRESS (NOT FULLY DEVELOPED)"), "Trip details contains Parcel In Progress notice (Req 6)");
assert(detailsHTML.includes("BOOKED PASSENGERS LIST"), "Trip details contains Booked Passengers Manifest (Req 7)");
assert(detailsHTML.includes("Gender Breakdown"), "Trip details includes Gender breakdown info");

const homeHTML = authApp.renderOperatorHomeView();
assert(homeHTML.includes('id="operator-schedule-table-container"'), "Home view contains operator-schedule-table-container");
assert(homeHTML.includes('id="operator-trip-details-container"'), "Home view contains operator-trip-details-container");

console.log("\n================================================================================");
console.log(`       TEST SUMMARY: ${passed} / ${passed + failed} TESTS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log("================================================================================\n");

if (failed > 0) process.exit(1);
