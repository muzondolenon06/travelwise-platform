// =============================================================================
// TRAVELWISE TEST SUITE: PRIVATE HIRE 4-SECTION WIZARD & OPERATOR NEGOTIATION
// =============================================================================

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("   STARTING PRIVATE HIRE 4-SECTION WIZARD & OPERATOR NEGOTIATION TESTS");
console.log("================================================================================\n");

// Read files
const htmlContent = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cssContent = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

// Build Mock DOM
const elementsById = {};
const createMockEl = (id = '') => {
    const el = {
        id,
        innerHTML: '',
        innerText: '',
        textContent: '',
        value: '',
        style: {},
        dataset: {},
        children: [],
        parentNode: null,
        classList: {
            _set: new Set(),
            add(c) { this._set.add(c); },
            remove(c) { this._set.delete(c); },
            toggle(c, force) {
                if (force === undefined) {
                    if (this._set.has(c)) { this._set.delete(c); return false; }
                    this._set.add(c); return true;
                }
                if (force) this._set.add(c); else this._set.delete(c);
                return Boolean(force);
            },
            contains(c) { return this._set.has(c); }
        },
        appendChild(child) {
            if (child) child.parentNode = el;
            this.children.push(child);
        },
        insertBefore(child) {
            if (child) child.parentNode = el;
            this.children.push(child);
        },
        scrollIntoView() {},
        focus() {},
        setSelectionRange() {},
        querySelector() { return createMockEl(); },
        querySelectorAll() { return []; },
        addEventListener() {},
        removeEventListener() {},
        setAttribute(k, v) { this[k] = v; },
        getAttribute(k) { return this[k] || null; },
        removeAttribute(k) { delete this[k]; },
        click() {}
    };
    return el;
};

const mockLocalStorage = {
    _data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null; },
    setItem(k, v) { this._data[k] = String(v); },
    removeItem(k) { delete this._data[k]; },
    clear() { this._data = {}; }
};

const domWindow = {
    localStorage: mockLocalStorage,
    addEventListener() {},
    removeEventListener() {},
    location: { reload() {}, href: 'http://localhost/' },
    innerWidth: 1024,
    innerHeight: 768,
    scroll() {},
    scrollTo() {},
    prompt(msg, def) { return def || '$460.00'; }
};

const mockDocument = {
    getElementById(id) {
        if (!elementsById[id]) {
            elementsById[id] = createMockEl(id);
        }
        return elementsById[id];
    },
    querySelector(sel) {
        if (sel.startsWith('#')) return this.getElementById(sel.slice(1));
        return createMockEl();
    },
    querySelectorAll() { return []; },
    createElement(tag) { return createMockEl(tag); },
    body: createMockEl('body'),
    documentElement: createMockEl('html'),
    addEventListener() {},
    removeEventListener() {}
};

global.window = domWindow;
global.document = mockDocument;
global.localStorage = mockLocalStorage;
global.navigator = { userAgent: 'NodeTest', clipboard: { writeText: () => Promise.resolve() } };
global.prompt = domWindow.prompt;

// Pre-create standard IDs
[
    'traveler-private-hire-screen',
    'traveler-private-hire-container',
    'company-dashboard-screen',
    'company-content-area',
    'ph-chat-modal-container',
    'ph-chat-messages',
    'ph-chat-input',
    'ph-camera-modal-container',
    'ph-camera-video',
    'ph-camera-canvas',
    'ph-camera-status',
    'ph-passengers',
    'ph-origin',
    'ph-destination',
    'ph-travel-date',
    'ph-return-date',
    'ph-rep-name',
    'ph-rep-contact',
    'ph-rep-email',
    'ph-rep-id',
    'ph-rep-address',
    'ph-custom-purpose',
    'ph-org-leader',
    'ph-fam-leader'
].forEach(id => {
    mockDocument.getElementById(id);
});

// Load Platform Scripts
const loadScript = (filename, exportsList) => {
    let code = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
    exportsList.forEach(sym => {
        code = code.replace(new RegExp(`(const|let|var)\\s+${sym}\\s*=`, 'g'), `global.${sym} =`);
    });
    eval(code);
};

loadScript('database.js', ['LOCAL_DB', 'CROSSBORDER_DB', 'COMPANY_DB']);
loadScript('admin.js', ['adminApp']);
loadScript('auth.js', ['authApp', 'USERS_KEY', 'AUTH_KEY']);
loadScript('company.js', ['companyApp']);
loadScript('app.js', ['app', 'travelerApp', 'ACTIVE_DB', 'travelRegion', 'TRAVELER_HIRE_KEY']);

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`[PASS] ${name}`);
        passed++;
    } catch (err) {
        console.error(`[FAIL] ${name}: ${err.message}`);
        failed++;
    }
}

// -----------------------------------------------------------------------------
// TEST SUITE 1: Initialization & Step 1 (Representative Details)
// -----------------------------------------------------------------------------
console.log("--- TEST SUITE 1: Initialization & Representative Profile ---");

test("travelerApp.openPrivateHire() initializes phState and renders Section 1", () => {
    travelerApp.openPrivateHire(true);
    assert(travelerApp.phState !== null, "phState should be initialized");
    assert.strictEqual(travelerApp.phState.currentStep, 1, "Default step is Step 1");
    const container = mockDocument.getElementById('traveler-private-hire-container');
    assert(container.innerHTML.includes('Personal Details of the Representative'), "Section 1 rendered");
});

test("Representative profile autofill populates from active logged-in user", () => {
    authApp.currentUser = {
        name: "Farai Chitepo",
        phone: "+263 77 123 4567",
        email: "farai@travelwise.co.zw",
        nationalId: "63-987654-B-42",
        address: "14 Samora Machel Ave, Harare"
    };

    travelerApp.phAutofillRepresentative();
    assert.strictEqual(travelerApp.phState.representative.fullName, "Farai Chitepo");
    assert.strictEqual(travelerApp.phState.representative.contactNumber, "+263 77 123 4567");
    assert.strictEqual(travelerApp.phState.representative.nationalId, "63-987654-B-42");
    assert(travelerApp.phState.representative.autofilled === true);
});

// -----------------------------------------------------------------------------
// TEST SUITE 2: Section 2 (Purpose for Hiring & Bus Calculator)
// -----------------------------------------------------------------------------
console.log("\n--- TEST SUITE 2: Purpose for Hiring & Coach Fleet Auto-Calculator ---");

test("Purpose chips selection updates purpose type and custom field toggle", () => {
    travelerApp.phSetStep(2);
    travelerApp.phSelectPurpose('Wedding');
    assert.strictEqual(travelerApp.phState.purpose.type, 'Wedding');
    assert.strictEqual(travelerApp.phState.purpose.customType, '');

    travelerApp.phSelectPurpose('Other');
    assert.strictEqual(travelerApp.phState.purpose.type, 'Other');
});

test("Journey type toggle supports One-Way and Return with return date", () => {
    travelerApp.phToggleTripType('return');
    assert.strictEqual(travelerApp.phState.purpose.tripType, 'return');
    travelerApp.phToggleTripType('oneway');
    assert.strictEqual(travelerApp.phState.purpose.tripType, 'oneway');
});

test("Passenger count automatically calculates 65-seat luxury coaches needed", () => {
    const inputPax = mockDocument.getElementById('ph-passengers');
    inputPax.value = "130";
    travelerApp.phRecalcBuses();
    assert.strictEqual(travelerApp.phState.purpose.busesNeeded, 2, "130 passengers need 2 65-seater coaches");

    inputPax.value = "195";
    travelerApp.phRecalcBuses();
    assert.strictEqual(travelerApp.phState.purpose.busesNeeded, 3, "195 passengers need 3 65-seater coaches");

    travelerApp.phAdjustBusCount(1);
    assert.strictEqual(travelerApp.phState.purpose.busesNeeded, 4, "Manual adjustment increments bus count");
    travelerApp.phAdjustBusCount(-1);
    assert.strictEqual(travelerApp.phState.purpose.busesNeeded, 3, "Manual adjustment decrements bus count");
});

// -----------------------------------------------------------------------------
// TEST SUITE 3: Section 3 (Entity Classification & Leadership Toggle)
// -----------------------------------------------------------------------------
console.log("\n--- TEST SUITE 3: Entity Classification & Leadership Toggle ---");

test("Entity classification branches between Organisation and Friends/Family", () => {
    travelerApp.phSetStep(3);
    travelerApp.phSelectEntity('family');
    assert.strictEqual(travelerApp.phState.entity.type, 'family');

    travelerApp.phSelectEntity('organization');
    assert.strictEqual(travelerApp.phState.entity.type, 'organization');
});

test("Toggle representative as leader synchronizes leader credentials", () => {
    travelerApp.phState.representative.fullName = "Farai Chitepo";
    travelerApp.phState.representative.contactNumber = "+263 77 123 4567";
    travelerApp.phState.representative.email = "farai@travelwise.co.zw";
    travelerApp.phState.representative.homeAddress = "14 Samora Machel Ave, Harare";

    travelerApp.phToggleRepAsLeader('organization', true);
    assert.strictEqual(travelerApp.phState.entity.orgRepIsLeader, true);
    assert.strictEqual(mockDocument.getElementById('ph-org-leader').value, "Farai Chitepo");

    travelerApp.phToggleRepAsLeader('family', true);
    assert.strictEqual(travelerApp.phState.entity.famRepIsLeader, true);
    assert.strictEqual(mockDocument.getElementById('ph-fam-leader').value, "Farai Chitepo");
});

// -----------------------------------------------------------------------------
// TEST SUITE 4: Section 4 (Proof of Details & Verification Modal)
// -----------------------------------------------------------------------------
console.log("\n--- TEST SUITE 4: Proof of Details & Verification ---");

test("Section 4 lists required verification cards", () => {
    travelerApp.phSetStep(4);
    const container = mockDocument.getElementById('traveler-private-hire-container');
    assert(container.innerHTML.includes('Proof of Representative ID') || container.innerHTML.includes('National ID'), "Rep ID verification card rendered");
    assert(container.innerHTML.includes('Proof of Residence') || container.innerHTML.includes('Utility Bill') || container.innerHTML.includes('Residential Address'), "Rep Address card rendered");
});

test("Document verification through simulated snapshot or canvas generation", () => {
    const verifiedBefore = travelerApp.phCountVerifiedDocs();
    travelerApp.phApplyDocVerification('repId', 'Proof of Representative ID', 'data:image/png;base64,mockImage', 'live');
    assert.strictEqual(travelerApp.phState.proofDocs.repId.verified, true);
    assert.strictEqual(travelerApp.phState.proofDocs.repId.title, 'Proof of Representative ID');
    assert(travelerApp.phCountVerifiedDocs() >= verifiedBefore + 1);
});

// -----------------------------------------------------------------------------
// TEST SUITE 5: Section 5 (Matching Coach Catalog & Budget Guide)
// -----------------------------------------------------------------------------
console.log("\n--- TEST SUITE 5: Matching Coach Catalog & Budget Guide ---");

test("phGetMatchingOperators() returns verified bus operators with indicative prices", () => {
    travelerApp.phSetStep(5);
    const matches = travelerApp.phGetMatchingOperators();
    assert(matches.length > 0, "Should return available coach companies");
    const firstMatch = matches[0];
    assert(firstMatch.company, "Company name present");
    assert(firstMatch.dailyRate > 0, "Daily rate present");
    assert(firstMatch.priceMin > 0 && firstMatch.priceMax >= firstMatch.priceMin, "Indicative price range present");
});

test("Selecting operator updates selectedOperator in phState", () => {
    const matches = travelerApp.phGetMatchingOperators();
    if (matches.length > 1) {
        const targetCo = matches[1].company;
        travelerApp.phSelectOperator(targetCo);
        assert.strictEqual(travelerApp.phState.selectedOperator, targetCo);
    }
});

// -----------------------------------------------------------------------------
// TEST SUITE 6: Formal Charter Submission & Confirmation Slip
// -----------------------------------------------------------------------------
console.log("\n--- TEST SUITE 6: Formal Charter Submission & Reservation Slip ---");

test("phSubmitFormalRequest() persists charter and displays Printable Slip (Step 6)", () => {
    const hiresCountBefore = JSON.parse(mockLocalStorage.getItem(TRAVELER_HIRE_KEY) || '[]').length;
    travelerApp.phSubmitFormalRequest();
    const hires = JSON.parse(mockLocalStorage.getItem(TRAVELER_HIRE_KEY) || '[]');
    assert.strictEqual(hires.length, hiresCountBefore + 1, "New charter reservation persisted in localStorage");

    const latest = hires[0];
    assert(latest.hireId.startsWith('PH-'), "Charter ID has PH- prefix");
    assert.strictEqual(latest.status, "Pending Operator Review");
    assert(latest.operatorResponses && latest.operatorResponses.length > 0, "Initial dispatch greeting recorded");

    const container = mockDocument.getElementById('traveler-private-hire-container');
    assert(container.innerHTML.includes('Formal Private Hire Request Submitted'), "Step 6 confirmation rendered");
    assert(container.innerHTML.includes('window.print()') || container.innerHTML.includes('Print'), "Print action available");
});

// -----------------------------------------------------------------------------
// TEST SUITE 7: Operator Portal & Real-time Quotation Response
// -----------------------------------------------------------------------------
console.log("\n--- TEST SUITE 7: Operator Portal Quotation Management ---");

test("companyApp.showSection('private-hire') displays incoming charter requests", () => {
    companyApp.setAdminDelegatedMode(true);
    companyApp.showSection('private-hire');
    const area = mockDocument.getElementById('company-content-area');
    assert(area.innerHTML.includes('Private Hire & Charter Quotation Requests'), "Area contains Private Hire header");
    assert(area.innerHTML.includes('Approve & Quote'), "Area contains Approve & Quote button");
});

test("companyApp.respondToHire() approves charter and appends formal quote", () => {
    const hires = JSON.parse(mockLocalStorage.getItem(TRAVELER_HIRE_KEY) || '[]');
    const targetHireId = hires[0].hireId;

    global.prompt = () => "$460.00";
    companyApp.respondToHire(targetHireId, 'approve');

    const updatedHires = JSON.parse(mockLocalStorage.getItem(TRAVELER_HIRE_KEY) || '[]');
    const approvedHire = updatedHires.find(h => h.hireId === targetHireId);
    assert(approvedHire.status.includes('Approved & Quoted ($460.00)'), "Status updated with approved quote");
    assert(approvedHire.operatorResponses.some(r => r.text.includes('APPROVED at the negotiated rate of $460.00')));
});

// -----------------------------------------------------------------------------
// TEST SUITE 8: Real-Time Direct Negotiation Chat Modal
// -----------------------------------------------------------------------------
console.log("\n--- TEST SUITE 8: Direct Negotiation Chat Modal ---");

test("phOpenNegotiationChat() opens negotiation modal and phSendChatMessage() posts reply", () => {
    const hires = JSON.parse(mockLocalStorage.getItem(TRAVELER_HIRE_KEY) || '[]');
    const targetHireId = hires[0].hireId;

    travelerApp.phOpenNegotiationChat(targetHireId);
    const chatModal = mockDocument.getElementById('ph-chat-modal-container');
    assert(chatModal && !chatModal.classList.contains('hidden'), "Chat modal is visible");

    const input = mockDocument.getElementById('ph-chat-input');
    input.value = "Can we negotiate for a 5% discount on 3 buses?";
    travelerApp.phSendChatMessage(targetHireId);

    const updatedHires = JSON.parse(mockLocalStorage.getItem(TRAVELER_HIRE_KEY) || '[]');
    const chatHire = updatedHires.find(h => h.hireId === targetHireId);
    assert(chatHire.operatorResponses.some(r => r.text.includes('discount on 3 buses')), "Traveller message appended to charter thread");
});

console.log("\n================================================================================");
console.log(`       TEST SUMMARY: ${passed} / ${passed + failed} TESTS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log("================================================================================\n");

if (failed > 0) process.exit(1);
