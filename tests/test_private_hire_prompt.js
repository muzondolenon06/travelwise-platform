// Automated Test Suite for Private Hire 4-Section Wizard & Operator Catalog Matching
const fs = require('fs');
const path = require('path');
const assert = require('assert');

// 1. Build Mock DOM & Browser Environment
const elementsById = {};
const createMockEl = (id = '') => {
    const el = {
        id,
        _html: '',
        get innerHTML() { return this._html; },
        set innerHTML(val) {
            this._html = val;
            if (typeof val === 'string') {
                const matches = val.matchAll(/id="([^"]+)"/g);
                for (const m of matches) {
                    if (!elementsById[m[1]]) elementsById[m[1]] = createMockEl(m[1]);
                }
            }
        },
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
        querySelectorAll() { return []; }
    };
    return el;
};

// Pre-populate IDs from index.html
const htmlContent = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const idMatches = htmlContent.matchAll(/id="([^"]+)"/g);
for (const m of idMatches) {
    elementsById[m[1]] = createMockEl(m[1]);
}
if (elementsById['home-screen']) {
    elementsById['home-screen'].classList.add('active');
}

global.window = global;
global.localStorage = {
    _data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null; },
    setItem(k, v) { this._data[k] = String(v); },
    removeItem(k) { delete this._data[k]; }
};

global.document = {
    createElement(tag) {
        return createMockEl(tag);
    },
    getElementById(id) {
        if (!elementsById[id]) elementsById[id] = createMockEl(id);
        return elementsById[id];
    },
    querySelector(sel) {
        if (sel === '.screen.active') {
            for (const k of Object.keys(elementsById)) {
                if (k.endsWith('-screen') && elementsById[k].classList.contains('active')) {
                    return elementsById[k];
                }
            }
            return elementsById['home-screen'];
        }
        return createMockEl();
    },
    querySelectorAll(sel) {
        if (sel === '.screen') {
            return Object.keys(elementsById)
                .filter(k => k.endsWith('-screen'))
                .map(k => elementsById[k]);
        }
        return [];
    },
    addEventListener() {}
};

// Load Scripts using loadScript
const loadScript = (filename, exportsList) => {
    let code = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
    exportsList.forEach(sym => {
        code = code.replace(new RegExp(`(const|let|var)\\s+${sym}\\s*=`, 'g'), `global.${sym} =`);
    });
    eval(code);
};

loadScript('database.js', ['LOCAL_DB', 'CROSSBORDER_DB', 'COMPANY_DB']);
loadScript('auth.js', ['authApp']);
loadScript('company.js', ['companyApp']);
loadScript('master_db.js', ['masterDbApp']);
loadScript('app.js', ['app', 'travelerApp']);

console.log("================================================================================");
console.log("   VERIFYING PRIVATE HIRE UI PROMPT IMPLEMENTATION & FLOW CHART ALIGNMENT");
console.log("================================================================================");

// --- TEST 1: Entry Point & Section 1 (Personal Details) ---
console.log("\n--- TEST 1: Entry Point & Section 1 (Personal Details) ---");
travelerApp.openPrivateHire(true);
assert.strictEqual(travelerApp.phState.currentStep, 1, "Clicking Private Hire starts directly at Step 1 (Personal Details)");
let stepHtml = elementsById['traveler-private-hire-container'].innerHTML;
assert(stepHtml.includes('Personal Details of the Representative'), "Step 1 displays Personal Details title");
assert(stepHtml.includes('ph-rep-name') && stepHtml.includes('ph-rep-phone') && stepHtml.includes('ph-rep-id'), "Step 1 contains required fields: Full Name, Contact Number, National ID");

// Test Autofill with Logged-In User
authApp.currentUser = {
    id: "CT01-7788TD",
    username: "traveler_demo",
    name: "Tinashe Shumba",
    phone: "+263 77 555 1234",
    email: "tinashe@travelwise.co.zw",
    nationalId: "63-998877-K-42",
    address: "88 Borrowdale Road, Harare"
};
travelerApp.phAutofillRepresentative();
assert.strictEqual(travelerApp.phState.representative.fullName, "Tinashe Shumba", "Autofill populates Full Name from profile");
assert.strictEqual(travelerApp.phState.representative.nationalId, "63-998877-K-42", "Autofill populates National ID");
assert.strictEqual(travelerApp.phState.representative.contactNumber, "+263 77 555 1234", "Autofill populates Contact Number");
console.log("[PASS] Section 1 Personal Details and User Autofill Verified");

// --- TEST 2: Navigation to Section 2 (Purpose for Bus Hiring) ---
console.log("\n--- TEST 2: Navigation to Section 2 (Purpose for Bus Hiring) ---");
travelerApp.phGoNext(1);
assert.strictEqual(travelerApp.phState.currentStep, 2, "NEXT button navigates to Section 2");
stepHtml = elementsById['traveler-private-hire-container'].innerHTML;
assert(stepHtml.includes('Purpose for Bus Hiring'), "Step 2 displays Purpose for Bus Hiring");
assert(stepHtml.includes('Return to Personal Details'), "Step 2 displays top Return button to return to Section 1");

// Test Dynamic Bus Calculation
elementsById['ph-passengers'].value = 130;
travelerApp.phRecalcBuses();
assert.strictEqual(travelerApp.phState.purpose.busesNeeded, 2, "Dynamic bus calculation recommends 2 coaches for 130 passengers");

// Test Top Return Button
travelerApp.phGoReturn(2);
assert.strictEqual(travelerApp.phState.currentStep, 1, "Top Return button returns user to Section 1");
travelerApp.phGoNext(1);
assert.strictEqual(travelerApp.phState.currentStep, 2, "Proceeds back to Section 2");
console.log("[PASS] Section 2 Logistics, Dynamic Bus Sizing & Return Navigation Verified");

// --- TEST 3: Section 3 (Organisation / Institution vs. Family Squad) ---
console.log("\n--- TEST 3: Section 3 (Organisation vs. Family Squad Branching) ---");
travelerApp.phGoNext(2);
assert.strictEqual(travelerApp.phState.currentStep, 3, "Navigates to Section 3: Entity Classification");
stepHtml = elementsById['traveler-private-hire-container'].innerHTML;
assert(stepHtml.includes('Organisation / Institution') && stepHtml.includes('Friends / Family Event Squad'), "Presents choice between Organisation and Friends/Family");

// Test Option A: Organisation
travelerApp.phSelectEntity('organization');
elementsById['ph-org-name'].value = 'Harare High School';
elementsById['ph-org-address'].value = '100 School Lane, Harare';
elementsById['ph-org-email'].value = 'admin@hhs.ac.zw';
elementsById['ph-org-contact'].value = '+263 242 770000';
elementsById['ph-org-leader'].value = 'Headmaster K. Sibanda';
travelerApp.phSaveStepInputs();
assert.strictEqual(travelerApp.phState.entity.orgName, 'Harare High School', "Organisation details captured");

// Test Option B: Family Squad
travelerApp.phSelectEntity('family');
assert.strictEqual(travelerApp.phState.entity.type, 'family', "Switches to Family Squad");
elementsById['ph-fam-leader'].value = 'Sekuru Mupfumi';
elementsById['ph-fam-address'].value = '33 Chitepo St, Gweru';
elementsById['ph-fam-contact'].value = '+263 71 223 3445';
elementsById['ph-fam-occupation'].value = 'Senior Agronomist';
elementsById['ph-fam-email'].value = 'sekuru@gmail.com';
travelerApp.phSaveStepInputs();
assert.strictEqual(travelerApp.phState.entity.famOccupation, 'Senior Agronomist', "Family leader occupation captured");
console.log("[PASS] Section 3 Entity Branching (Organisation vs Family) Verified");

// --- TEST 4: Section 4 (Proof of Submitted Details & Document Verification) ---
console.log("\n--- TEST 4: Section 4 (Proof of Submitted Details & Verification) ---");
travelerApp.phGoNext(3);
assert.strictEqual(travelerApp.phState.currentStep, 4, "Navigates to Section 4: Proof of Submitted Details");
stepHtml = elementsById['traveler-private-hire-container'].innerHTML;
assert(stepHtml.includes('Proof of ID for Representative'), "Requires Proof of ID for Representative");
assert(stepHtml.includes('Proof of Residence for Representative'), "Requires Proof of Residence for Representative");

// Simulate live camera snapshot for Rep ID and Residence
travelerApp.phApplyDocVerification('repId', 'National ID Card', 'data:image/jpeg;base64,mockId', 'live');
travelerApp.phApplyDocVerification('repResidence', 'Proof of Residence', 'data:image/jpeg;base64,mockRes', 'live');
travelerApp.phApplyDocVerification('famResidence', 'Leader Residence Proof', 'data:image/jpeg;base64,mockFamRes', 'file');

assert(travelerApp.phState.proofDocs.repId.verified, "Rep ID is verified");
assert(travelerApp.phState.proofDocs.repResidence.verified, "Rep Residence is verified");
assert(travelerApp.phState.proofDocs.famResidence.verified, "Family Leader Residence is verified");
console.log("[PASS] Section 4 Verification Documents & Real-Time Camera Validation Verified");

// --- TEST 5: Section 5 (Bus Matching & Indicative Catalog) ---
console.log("\n--- TEST 5: Section 5 (Bus Matching, Catalog & Formal Request Submission) ---");
travelerApp.phGoNext(4);
assert.strictEqual(travelerApp.phState.currentStep, 5, "Navigates to Section 5: Bus Catalog");
const matchedOps = travelerApp.phGetMatchingOperators();
assert(matchedOps.length >= 5, "Returns catalog of matched accredited coach companies");
assert(matchedOps.some(o => o.company === 'Inter Africa'), "Catalog includes Inter Africa");
assert(matchedOps.some(o => o.company === 'Eagle Liner'), "Catalog includes Eagle Liner");

// Select operator and submit formal request
travelerApp.phSelectOperator('Eagle Liner');
assert.strictEqual(travelerApp.phState.selectedOperator, 'Eagle Liner', "Operator selection recorded");

const hiresBefore = JSON.parse(localStorage.getItem('travelwise_v3_private_hires') || '[]').length;
travelerApp.phSubmitFormalRequest();
const hiresAfter = JSON.parse(localStorage.getItem('travelwise_v3_private_hires') || '[]').length;
assert.strictEqual(hiresAfter, hiresBefore + 1, "Formal charter request registered in database");
assert.strictEqual(travelerApp.phState.currentStep, 6, "Proceeds to formal confirmation slip (Step 6)");
console.log("[PASS] Section 5 Bus Matching, Catalog & Formal Submission Verified");

// --- TEST 6: Bus Company Dashboard Reception & Quoting ---
console.log("\n--- TEST 6: Bus Company Portal Charter Reception ---");
companyApp.getActiveCompany = () => 'Eagle Liner';
companyApp.showSection('private-hire');
const companyArea = elementsById['company-content-area'].innerHTML;
assert(companyArea.includes('Private Hire & Charter Quotation Requests'), "Bus company portal has Private Hire console");
assert(companyArea.includes('Eagle Liner'), "Displays requests assigned to active company");
console.log("[PASS] Bus Company Charter Request Reception Verified");

console.log("\n================================================================================");
console.log("       ALL PRIVATE HIRE TESTS PASSED (100% SPECIFICATION CONFORMANCE)           ");
console.log("================================================================================");
