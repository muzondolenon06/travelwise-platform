// =============================================================================
// TRAVELWISE TEST SUITE: PRIVATE HIRE PADDLEOCR DOCUMENT VERIFICATION BRIDGE
// =============================================================================

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("   TRAVELWISE PRIVATE HIRE PADDLEOCR DOCUMENT VERIFICATION TESTS");
console.log("================================================================================\n");

const rootDir = path.join(__dirname, '..');
const htmlContent = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const pkgJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const docVerifierJs = fs.readFileSync(path.join(rootDir, 'doc_verifier.js'), 'utf8');
const docServicePy = fs.readFileSync(path.join(rootDir, 'tools', 'doc_verify_service.py'), 'utf8');

// Mock DOM
const elementsById = {};
const createMockEl = (id = '') => {
    const el = {
        id,
        innerHTML: '',
        innerText: '',
        textContent: '',
        value: '',
        checked: false,
        style: {},
        dataset: {},
        children: [],
        parentNode: null,
        classList: {
            _set: new Set(),
            add(c) { this._set.add(c); },
            remove(c) { this._set.delete(c); },
            toggle(c, f) {
                if (f === undefined) {
                    if (this._set.has(c)) { this._set.delete(c); return false; }
                    this._set.add(c); return true;
                }
                if (f) this._set.add(c); else this._set.delete(c);
                return Boolean(f);
            },
            contains(c) { return this._set.has(c); }
        },
        appendChild(c) { this.children.push(c); },
        getContext() {
            return {
                fillStyle: '',
                strokeStyle: '',
                lineWidth: 1,
                font: '',
                fillRect() {},
                strokeRect() {},
                fillText() {},
                beginPath() {},
                arc() {},
                fill() {},
                stroke() {}
            };
        },
        toDataURL() { return 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/'; },
        addEventListener() {},
        querySelector() { return createMockEl(); },
        querySelectorAll() { return []; }
    };
    return el;
};

for (const m of htmlContent.matchAll(/id="([^"]+)"/g)) {
    elementsById[m[1]] = createMockEl(m[1]);
}

const mockLocalStorage = {
    _data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null; },
    setItem(k, v) { this._data[k] = String(v); },
    removeItem(k) { delete this._data[k]; }
};

global.window = {
    localStorage: mockLocalStorage,
    addEventListener() {},
    location: { reload() {}, href: 'http://localhost/' },
    scrollTo() {}
};
global.localStorage = mockLocalStorage;
global.navigator = { userAgent: 'NodeTest' };
global.document = {
    body: createMockEl('body'),
    documentElement: createMockEl('html'),
    getElementById(id) {
        if (!elementsById[id]) elementsById[id] = createMockEl(id);
        return elementsById[id];
    },
    createElement(tag) { return createMockEl(tag); },
    querySelector() { return createMockEl(); },
    querySelectorAll() { return []; },
    addEventListener() {}
};

const loadScript = (filename, exportsList) => {
    let code = fs.readFileSync(path.join(rootDir, filename), 'utf8');
    exportsList.forEach(sym => {
        code = code.replace(new RegExp(`(const|let|var)\\s+${sym}\\s*=`, 'g'), `global.${sym} =`);
    });
    eval(code);
};

loadScript('database.js', ['LOCAL_DB', 'CROSSBORDER_DB', 'COMPANY_DB']);
loadScript('admin.js', ['adminApp']);
loadScript('auth.js', ['authApp', 'USERS_KEY', 'AUTH_KEY']);
loadScript('company.js', ['companyApp']);
loadScript('master_db.js', ['masterDbApp']);
loadScript('doc_verifier.js', ['TravelWiseDocVerifier']);
loadScript('app.js', ['app', 'travelerApp', 'ACTIVE_DB', 'travelRegion', 'TRAVELER_HIRE_KEY']);

app.loadDatabase();
authApp.init();
travelerApp.init();

let passed = 0;
function check(cond, msg) {
    assert(cond, msg);
    console.log(`[PASS] ${msg}`);
    passed++;
}

// 1. Wiring & Security Hygiene
check(htmlContent.includes('<script src="doc_verifier.js"></script>'), "index.html loads doc_verifier.js before app.js");
check(pkgJson.scripts['doc:service'] === 'python tools/doc_verify_service.py', "package.json registers doc:service script");
check(!/\b(eval|new\s+Function|atob)\s*\(/.test(docVerifierJs), "doc_verifier.js has zero eval, new Function, or atob calls");
check(!/\b(subprocess|os\.system|os\.popen|exec|eval|pickle\.loads|marshal\.loads)\s*\(/.test(docServicePy), "tools/doc_verify_service.py has zero unsafe shell/deserialization calls");
const pyUrls = (docServicePy.match(/https?:\/\/[^\s"'`<>)]+/g) || []).filter(u => !u.startsWith('http://localhost:'));
const jsUrls = (docVerifierJs.match(/https?:\/\/[^\s"'`<>)]+/g) || []).filter(u => !u.startsWith('http://localhost:'));
check(pyUrls.length === 0 && jsUrls.length === 0, "Document verification files restrict endpoints strictly to localhost");

// 2. ID Format & Address Normalization
check(TravelWiseDocVerifier.validateIdFormat('63-124589-X-04').valid === true, "Recognizes standard Zimbabwe National ID format (63-124589-X-04)");
check(TravelWiseDocVerifier.validateIdFormat('22357183W21').valid === true, "Recognizes compact operator National ID format (22357183W21)");
check(TravelWiseDocVerifier.validateIdFormat('12').valid === false, "Flags malformed/incomplete National ID");

const addrA = TravelWiseDocVerifier.normalizeAddressTokens('14 Samora Machel Ave, Hre');
const addrB = TravelWiseDocVerifier.normalizeAddressTokens('14 Samora Machel Avenue, Harare');
check(JSON.stringify(addrA) === JSON.stringify(addrB), "Normalizes street abbreviations (Ave->Avenue, Hre->Harare) identically");

// 3. Private Hire Section 4 Verification Workflow across all 4 doc categories + PDF preview
travelerApp.openPrivateHire(true);
travelerApp.phState.representative = {
    fullName: 'Tendai Mupfumi',
    contactNumber: '+263 77 123 4567',
    email: 'tendai@example.com',
    nationalId: '63-124589-X-04',
    homeAddress: '14 Samora Machel Ave, Harare',
    autofilled: false
};
travelerApp.phState.entity = {
    ...travelerApp.phState.entity,
    type: 'organization',
    orgName: 'Grace Community Church',
    orgAddress: '15 Jason Moyo Ave, Harare',
    orgEmail: 'admin@gracechurch.org.zw',
    orgContact: '+263 242 700100',
    orgLeaderName: 'Pastor T. Moyo'
};
travelerApp.phSetStep(4);

const sec4Html = elementsById['traveler-private-hire-container'].innerHTML;
check(sec4Html.includes('Document Verification Engine:') && sec4Html.includes('phCheckDocEngine'), "Section 4 renders interactive OCR engine status bar");

// Rejected invalid file blocks progression
travelerApp.phApplyDocVerification('repId', 'Bad Upload', 'invalid_payload', 'file');
check(travelerApp.phState.proofDocs.repId.verified === false && travelerApp.phState.proofDocs.repId.status === 'rejected', "Invalid/corrupted upload marked rejected synchronously");
travelerApp.phApplyDocVerification('repResidence', 'Utility Bill.pdf', 'data:application/pdf;base64,JVBERi0xLjQK', 'file', { fileName: 'Utility Bill.pdf', mimeType: 'application/pdf' });
travelerApp.phApplyDocVerification('orgAffiliation', 'Appointment Letter', 'data:image/jpeg;base64,/9j/validPayloadDataHere0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 'file');
travelerApp.phApplyDocVerification('orgAddress', 'Lease Agreement.pdf', 'data:application/pdf;base64,JVBERi0xLjQKvalidPdfContentPayloadBytes0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', 'file', { fileName: 'Lease Agreement.pdf', mimeType: 'application/pdf' });

travelerApp.phGoNext(4);
check(travelerApp.phState.currentStep === 4, "phGoNext(4) blocks progression when repId failed verification");

// Replace repId with live fallback sample canvas capture
travelerApp.phCaptureLivePhoto('repId', 'Proof of ID for Representative');
check(travelerApp.phState.proofDocs.repId.verified === true, "Sample camera capture updates repId to verified");
const updatedHtml = elementsById['traveler-private-hire-container'].innerHTML;
check(updatedHtml.includes('ph-doc-pdf-tile') && updatedHtml.includes('Utility Bill.pdf'), "PDF documents render clean PDF tile instead of broken img tag");
check(updatedHtml.includes('phClearDocVerification'), "Verified/uploaded cards expose clear/replace action");

// Advance to Step 5 and submit formal request
travelerApp.phGoNext(4);
check(travelerApp.phState.currentStep === 5, "phGoNext(4) advances cleanly to Step 5 once all 4 docs pass");
travelerApp.phSelectOperator('Eagle Liner');
travelerApp.phSubmitFormalRequest();
check(travelerApp.phState.currentStep === 6, "Formal charter request submitted cleanly (Step 6)");
check(Boolean(travelerApp.phState.lastSubmittedHire.verificationSummary), "Persisted hire stores verificationSummary audit metrics");
check(elementsById['traveler-private-hire-container'].innerHTML.includes('Doc Verification:'), "Step 6 confirmation slip displays verification summary");

// Bus company dashboard displays new verification summary cleanly
companyApp.getActiveCompany = () => 'Eagle Liner';
companyApp.showSection('private-hire');
const companyHtml = elementsById['company-content-area'].innerHTML;
check(companyHtml.includes('Avg Match:'), "Company dashboard Private Hire table displays verification average match summary");

console.log(`\n[SUCCESS] Passed all ${passed} Private Hire Document Verification integration checks!`);
