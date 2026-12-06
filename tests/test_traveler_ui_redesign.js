const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("   STARTING GENERAL USER (TRAVELLER) UI REDESIGN & 15 REQUIREMENTS VERIFICATION");
console.log("================================================================================\n");

// 1. Read HTML & CSS
const htmlContent = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cssContent = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

// 2. Build Mock DOM & Browser Environment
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
        querySelectorAll() { return []; }
    };
    return el;
};

// Pre-populate IDs from index.html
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

let lastToastMessage = '';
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
loadScript('app.js', ['app', 'travelerApp', 'ACTIVE_DB', 'travelRegion']);

// Hook showToast to capture toast notifications
const origShowToast = app.showToast.bind(app);
app.showToast = (msg, isError) => {
    lastToastMessage = msg;
    origShowToast(msg, isError);
};

let passed = 0;
let failed = 0;
function assert(condition, label) {
    if (condition) {
        console.log(`[PASS] ${label}`);
        passed++;
    } else {
        console.error(`[FAIL] ${label}`);
        failed++;
    }
}

// Initialize app & travelerApp
app.loadDatabase();
authApp.init();
travelerApp.init();

console.log("--- TEST SUITE 1: Visual Sketch Layout & Driver/Conductor Theme Alignment ---");
assert(cssContent.includes('.traveler-chassis-wrapper') && cssContent.includes('#0d1a2d'), "Outer chassis uses Driver/Conductor #0d1a2d theme");
assert(cssContent.includes('.traveler-chassis-inner') && cssContent.includes('#e4f1f5'), "Inner canvas uses Driver/Conductor #e4f1f5 ice-teal background");
assert(cssContent.includes('.traveler-hero-banner') && cssContent.includes('#004d61'), "Hero status banner uses #004d61 teal gradient");
assert(htmlContent.includes('id="btn-traveler-account-settings"') && htmlContent.includes('id="btn-traveler-notifications"'), "Top circular Account Settings and Notification Bell buttons exist");
assert(elementsById['traveler-recent-date'].innerText === 'No trips yet', "Hero card displays clean-slate 'No trips yet' when travel history is empty");
assert(elementsById['traveler-recent-route'].innerText === '—', "Hero card displays clean-slate '—' route when travel history is empty");
assert(elementsById['traveler-recent-metrics'].innerText === '—', "Hero card displays clean-slate '—' metrics when travel history is empty");
assert(elementsById['traveler-pending-count'].innerText === '0', "Hero card displays 'Pending Journeys: 0' cleanly with no seeded demo trips");
assert(travelerApp.getAllBookings().length === 0 && travelerApp.getUserNotifications().length === 0, "Clean-slate initialization leaves 0 demo bookings and 0 demo notifications");

console.log("\n--- TEST SUITE 2: Requirement 1 - 'Switch to Cross-border' Database Toggle ---");
assert(travelRegion === 'Local' && ACTIVE_DB === LOCAL_DB, "Initial database is LOCAL_DB");
assert(elementsById['traveler-network-mode-badge'].innerText === 'LOCAL', "Hero badge initially reads LOCAL");
travelerApp.toggleNetworkRegion();
assert(travelRegion === 'CrossBorder' && ACTIVE_DB === CROSSBORDER_DB, "Toggling switches ACTIVE_DB reference to CROSSBORDER_DB");
assert(elementsById['traveler-network-mode-badge'].innerText === 'CROSS-BORDER', "Hero badge updates to CROSS-BORDER");
assert(Boolean(ACTIVE_DB['Harare'] && ACTIVE_DB['Harare'].destinations['Johannesburg']), "CROSSBORDER_DB contains Harare -> Johannesburg route");
travelerApp.toggleNetworkRegion();
assert(travelRegion === 'Local' && ACTIVE_DB === LOCAL_DB, "Toggling again restores LOCAL_DB");

console.log("\n--- TEST SUITE 3: Requirement 2 - 'New Journey' Interactive 3-Step Express Form ---");
travelerApp.openNewJourney();
assert(elementsById['traveler-new-journey-screen'].classList.contains('active'), "New Journey screen opens");
assert(elementsById['traveler-new-journey-container'].innerHTML.includes('Step 1: Route, Terminus & Trip Details'), "Step 1 consolidates City, Boarding/Drop-off Terminuses on Page 1");
assert(elementsById['traveler-new-journey-container'].innerHTML.includes('nj-dep-station') && elementsById['traveler-new-journey-container'].innerHTML.includes('nj-arr-station'), "Step 1 includes both Departure and Arrival Terminus selectors on the same page");

// Verification of Renamed Section & Journey Type Restriction
const step1HTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(step1HTML.includes('Schedule &amp; Passenger Tier') || step1HTML.includes('Schedule & Passenger Tier'), "Section renamed to 'Schedule & Passenger Tier'");
assert(!step1HTML.includes('Schedule, Passenger Tier &amp; Traveller Details') && !step1HTML.includes('Schedule, Passenger Tier & Traveller Details'), "Old section title 'traveller details' removed from Step 1");
assert(step1HTML.includes('One-Way Ticket') && !step1HTML.includes('Return Trip (Round Journey)'), "Only One-Way ticket option is available (Return trip removed)");

// Verification of 3-Choice Selection Poll
assert(step1HTML.includes('Buy for self'), "Selection poll contains 'Buy for self'");
assert(step1HTML.includes('Buy for other (Individual)'), "Selection poll contains 'Buy for other (Individual)'");
assert(step1HTML.includes('Buy Multiple Tickets'), "Selection poll contains 'Buy Multiple Tickets'");

// STEP 2: Traveller Details (Buy for Self)
travelerApp.setNewJourneyPurchaseMode('self');
travelerApp.proceedNewJourneyToStep2();
assert(travelerApp.newJourneyDraft.step === 2, "Proceeds to Step 2: Traveller Details");
const selfHTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(selfHTML.includes('id="nj-self-name"'), "Step 2 Buy for Self displays Passenger Name");
assert(selfHTML.includes('id="nj-self-age"'), "Step 2 Buy for Self displays Age");
assert(selfHTML.includes('id="nj-self-gender"'), "Step 2 Buy for Self displays Gender");
assert(selfHTML.includes('id="nj-self-email"'), "Step 2 Buy for Self displays Email");
assert(selfHTML.includes('id="nj-self-phone"'), "Step 2 Buy for Self displays Phone Number");
assert(selfHTML.includes('id="nj-self-tier"'), "Step 2 Buy for Self displays Passenger Tier");
assert(selfHTML.includes('id="nj-self-username"'), "Step 2 Buy for Self displays TravelWise Username");
assert(selfHTML.includes('id="nj-self-tw-id"'), "Step 2 Buy for Self displays TravelWise ID");
assert(selfHTML.includes('id="nj-self-seats"'), "Step 2 Buy for Self sets Number of Seats to 1");

// STEP 2: Buy for other (Individual)
travelerApp.setNewJourneyPurchaseMode('other');
const otherHTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(otherHTML.includes('id="nj-other-name"'), "Step 2 Buy for Other displays Passenger Name");
assert(otherHTML.includes('id="nj-other-id-num"'), "Step 2 Buy for Other displays ID Number");
assert(otherHTML.includes('id="nj-other-tier"'), "Step 2 Buy for Other displays Passenger Tier");
assert(otherHTML.includes('Optional for Child') || otherHTML.includes('National ID or N/A'), "ID number supports N/A and is optional for child");
travelerApp.onOtherUsernameInput('tendai_test');
assert(elementsById['traveler-new-journey-container'].innerHTML.includes('tendai_test') || travelerApp.newJourneyDraft.otherPassenger.username === 'tendai_test', "Prepares to sync ticket notification to recipient TravelWise account");

// STEP 2: Buy Multiple Tickets
travelerApp.setNewJourneyPurchaseMode('multiple');
const multiHTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(multiHTML.includes('Include myself as Passenger 1'), "Buy Multiple Tickets allows user to select themselves as Passenger 1");
assert(multiHTML.includes('nj-multi-name-0') && multiHTML.includes('nj-multi-name-1'), "Buy Multiple Tickets displays multiple passenger input sections");
travelerApp.addMultiplePassenger();
assert(travelerApp.newJourneyDraft.multiplePassengers.length === 3 && travelerApp.newJourneyDraft.seatCount === 3, "Adding passenger increments seats count to 3");

// Verification: No limit on number of passengers per booking
for (let pIdx = 4; pIdx <= 15; pIdx++) {
    travelerApp.addMultiplePassenger();
}
assert(travelerApp.newJourneyDraft.multiplePassengers.length === 15 && travelerApp.newJourneyDraft.seatCount === 15, "No limit on number of passengers per booking (successfully added 15 passengers)");
while (travelerApp.newJourneyDraft.multiplePassengers.length > 3) {
    travelerApp.removeMultiplePassenger(travelerApp.newJourneyDraft.multiplePassengers.length - 1);
}
assert(travelerApp.newJourneyDraft.multiplePassengers.length === 3, "Reset to 3 passengers for booking confirmation test");

// STEP 3: Tabular Coach Selection, Schedule Slot & Proceed to Payment
travelerApp.proceedNewJourneyToStep3();
assert(travelerApp.newJourneyDraft.step === 3, "Proceeds to Step 3: Select Coach & Schedule");
const step3HTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(step3HTML.includes('traveler-coaches-table'), "Step 3 features a tabular display of available coaches (Reference Image 1.01 alignment)");
assert(step3HTML.includes('Daily Trip') && step3HTML.includes('traveler-table-time-select'), "Step 3 table displays number of trips alongside time slot selector");
assert(step3HTML.includes('Passenger Fare (Selected Tier)'), "Step 3 table displays pricing offers based on selected tiers");
assert(step3HTML.includes('traveler-coach-select-btn') && step3HTML.includes('selectNewJourneyCoach'), "Step 3 table includes button to select coach by toggle without exiting page");
assert(!step3HTML.includes('nj-seat-select') && !step3HTML.includes('Preferred Seat Number') && !step3HTML.includes('Preferred seat number'), "Section 2 strictly removes 'Preferred seat number' option");
assert(step3HTML.includes('Proceed to Payment'), "Button changed from 'Confirm & Issue Ticket Now' to 'Proceed to Payment'");

// STEP 4: Suggestive Payment Channel Interfaces
travelerApp.proceedToPaymentStep();
assert(travelerApp.newJourneyDraft.step === 4, "Proceeds to Step 4: Payment & Checkout page");
const step4HTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(step4HTML.includes('pay-ecocash-phone') && step4HTML.includes('EcoCash USD Express Checkout'), "Step 4 renders suggestive payment interface for EcoCash USD");
travelerApp.switchPaymentChannel('Innbucks');
const innbucksHTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(innbucksHTML.includes('pay-innbucks-otac') && innbucksHTML.includes('InnBucks In-Transit Checkout'), "Step 4 renders suggestive payment interface for InnBucks with OTAC");
travelerApp.switchPaymentChannel('VISA / MasterCard');
const cardHTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(cardHTML.includes('pay-card-number') && cardHTML.includes('pay-card-cvv'), "Step 4 renders suggestive payment interface for VISA / MasterCard");
travelerApp.switchPaymentChannel('TravelWise Wallet');
const walletHTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(walletHTML.includes('pay-wallet-pin') && walletHTML.includes('Available Wallet Balance'), "Step 4 renders suggestive payment interface for TravelWise Wallet");
travelerApp.switchPaymentChannel('Cash at Terminus');
const cashHTML = elementsById['traveler-new-journey-container'].innerHTML;
assert(cashHTML.includes('pay-cash-terminus') && cashHTML.includes('Cash Payment at Departure Terminus'), "Step 4 renders suggestive payment interface for Cash at Terminus");

// CONFIRMATION & INDIVIDUAL TICKET GENERATION
const beforePending = travelerApp.getScheduledBookings().length;
travelerApp.confirmNewJourneyBooking();
const afterPending = travelerApp.getScheduledBookings().length;
assert(afterPending === beforePending + 3, "Multiple Tickets purchase creates individual tickets for each passenger");

console.log("\n--- TEST SUITE 4: Requirement 3 - Multi-Package & Multi-Category 'Send Parcel' System ---");
// Step 0: Instruction Manual Gate before Parcel Categorization
travelerApp.openSendParcel();
assert(travelerApp.parcelOrderDraft.step === 0, "Clicking Send Parcel opens Step 0 (Instruction Manual) first");
const manualHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(manualHtml.includes('INSTRUCTION MANUAL FOR THE USER') && manualHtml.includes('PROCEED TO PARCEL CATEGORIZATION'), "Instruction Manual displays user operating guide and PROCEED TO PARCEL CATEGORIZATION button");

// Step 1: Parcel Categorization (7 Categories, Multi-Package, Multi-Category per Package, Templates & Hybrid Pricing)
travelerApp.proceedToParcelCategorization();
assert(travelerApp.parcelOrderDraft.step === 1, "Proceed button transitions from Instruction Manual to Section 1: Parcel Categorization");
const catInitialHtml = elementsById['traveler-send-parcel-container'].innerHTML;
const expectedCategories = [
    'Gadgets and electronics',
    'Groceries and Farm produce',
    'Documents and Stationery',
    'Motor spares and Machinery',
    'Furniture and building material',
    'Pharmaceuticals',
    'Other'
];
expectedCategories.forEach(catName => {
    assert(catInitialHtml.includes(catName), `Section 1 displays standardized category: ${catName}`);
});
assert(catInitialHtml.includes('type="checkbox"'), "Section 1 uses checkboxes so user can select multiple categories per parcel package");

// Multi-package setup: 2 packages under a single parcel ticket
travelerApp.setParcelPackageCount(2);
assert(travelerApp.parcelOrderDraft.packages.length === 2, "Multi-package selector creates 2 individual packages under one parcel ticket");

// Package 1: Select MORE THAN ONE category (Motor spares and Machinery + Groceries and Farm produce)
travelerApp.togglePackageCategory(0, 'Motor spares and Machinery');
travelerApp.togglePackageCategory(0, 'Groceries and Farm produce');
assert(travelerApp.parcelOrderDraft.packages[0].categories.length === 2, "Package 1 simultaneously holds 2 selected categories");
const pkg1MultiCatHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(
    pkg1MultiCatHtml.includes('Motor Spares and Machinery — Specific Identification Guide') &&
    pkg1MultiCatHtml.includes('Groceries and Farm Produce — Specific Identification Guide') &&
    pkg1MultiCatHtml.includes('FAILURE TO DESCRIBE THE ITEM IN DETAIL MAY LEAD TO THE ITEM BEING LOST!!!!'),
    "Selecting multiple categories renders tailored description templates and anti-loss warning for every selected category"
);

// Size-dependent pricing check: pressing OKAY before photo analysis is blocked and prompts for package photo
travelerApp.onPackageDescriptionInput(0, '1.5HP Submersible borehole pump in wooden crate + 30kg white sack of rice');
const prematureOkay = travelerApp.confirmPackageOkay(0);
assert(prematureOkay === false && lastToastMessage.includes('take or upload a picture'), "Size-dependent categories require package photo size analysis before advancing");

// Analyze Package 1 image and press OKAY -> advances automatically to Package 2
travelerApp.captureSamplePackageImage(0, 'submersible_pump');
const pkg1Okay = travelerApp.confirmPackageOkay(0);
assert(pkg1Okay === true && travelerApp.parcelOrderDraft.activePackageIdx === 1, "Confirming Package 1 with OKAY after image size analysis advances to Package 2");

// Package 2: Select MORE THAN ONE fixed-price category (Gadgets and electronics + Documents and Stationery)
travelerApp.togglePackageCategory(1, 'Gadgets and electronics');
travelerApp.togglePackageCategory(1, 'Documents and Stationery');
const pkg2Html = elementsById['traveler-send-parcel-container'].innerHTML;
assert(
    pkg2Html.includes('If it is a Gadget, specify:') &&
    pkg2Html.includes('DELL Inspiron 15') &&
    pkg2Html.includes('Otherwise if it is an Electronic item, specify:') &&
    pkg2Html.includes('Fixed Category Pricing Active'),
    "Package 2 displays Gadget/Electronic dual sub-template and activates Fixed Category Pricing (no photo needed)"
);
travelerApp.onPackageDescriptionInput(1, 'Silver DELL Inspiron 15 laptop in padded sleeve + sealed brown A4 transcript envelope');
const pkg2Okay = travelerApp.confirmPackageOkay(1);
assert(pkg2Okay === true && travelerApp.parcelOrderDraft.step === 2, "Confirming final package with OKAY advances to Section 2: Route, Terminus and Coach Carrier");

// Section 2: Route, Terminus, Cargo Capability Filtering, Company Pricing & Nearby Date Fallback
travelerApp.onParcelOriginChange('Harare');
travelerApp.onParcelDestChange('Masvingo');
travelerApp.onParcelDateChange('2026-11-06'); // Friday: both Inter Africa & Stallion Cruise operate
const sec2FridayHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(sec2FridayHtml.includes('Cargo Capability Filter Active') && sec2FridayHtml.includes('CAG Tours'), "Section 2 filters out carriers that do not transport heavy Motor spares and Machinery (CAG Tours excluded)");
const iaQuoteObj = travelerApp.calculateConsignmentQuoteForCarrier('Inter Africa');
const scQuoteObj = travelerApp.calculateConsignmentQuoteForCarrier('Stallion Cruise');
const zupcoQuoteObj = travelerApp.calculateConsignmentQuoteForCarrier('ZUPCO');
assert(
    iaQuoteObj.itemQuotes[0].fee === 10 && scQuoteObj.itemQuotes[0].fee === 8 &&
    iaQuoteObj.itemQuotes[1].fee === 8 && scQuoteObj.itemQuotes[1].fee === 10 &&
    iaQuoteObj.totalFee !== zupcoQuoteObj.totalFee,
    "Different bus companies quote distinct company-specific fixed and size-analyzed service prices"
);

// Nearby Date Fallback: Wednesday 2026-11-04 (Stallion Cruise off Wednesdays -> shown in Nearby Dates)
travelerApp.onParcelDateChange('2026-11-04');
const sec2WedHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(sec2WedHtml.includes('Buses Available on Dates Close to 04/11/2026') && sec2WedHtml.includes('Stallion Cruise'), "Section 2 surfaces buses operating on nearby dates when a carrier does not operate on the exact date");
travelerApp.selectParcelCarrier('Stallion Cruise', '2026-11-05', '06:00');
assert(travelerApp.parcelOrderDraft.selectedCoach === 'Stallion Cruise' && travelerApp.parcelOrderDraft.dispatchDate === '2026-11-05', "Selecting a nearby-date carrier updates selected coach and dispatch date");

// Section 3: Sender and Receiver Details in strict chronological order
travelerApp.proceedToParcelPartiesStep();
assert(travelerApp.parcelOrderDraft.step === 3, "Proceeds to Section 3: Sender and Receiver Details");
const sec3Html = elementsById['traveler-send-parcel-container'].innerHTML;
const senderIdx = sec3Html.indexOf('<legend>1. Sender Details');
const receiverIdx = sec3Html.indexOf('<legend>2. Receiver Details');
assert(senderIdx > -1 && receiverIdx > senderIdx, "Sender Details section appears first before Receiver Details");

const checkChronologicalOrder = (sliceStr, partyLabel) => {
    const f1 = sliceStr.indexOf('1. Full name');
    const f2 = sliceStr.indexOf('2. ID Number');
    const f3 = sliceStr.indexOf('3. Dedicated parcel ID number');
    const f4 = sliceStr.indexOf('4. Email address');
    const f5 = sliceStr.indexOf('5. Phone number');
    const f6 = sliceStr.indexOf('6. User ID');
    assert(f1 > -1 && f2 > f1 && f3 > f2 && f4 > f3 && f5 > f4 && f6 > f5, `${partyLabel} fields follow strict chronological order (Full name -> ID Number -> Dedicated parcel ID -> Email -> Phone -> User ID)`);
};
checkChronologicalOrder(sec3Html.slice(senderIdx, receiverIdx), 'Sender');
checkChronologicalOrder(sec3Html.slice(receiverIdx), 'Receiver');
assert(sec3Html.includes('Proceed to Payment'), "Section 3 displays 'Proceed to Payment' submit action");

// Populate Receiver Details & Proceed to Step 4 Payment
travelerApp.parcelOrderDraft.receiver = {
    fullName: 'Nomsa Dube',
    idNumber: '08-291044-B-21',
    dedicatedParcelId: travelerApp.parcelOrderDraft.sender.dedicatedParcelId,
    email: 'nomsa.dube@example.com',
    phone: '+263 71 890 3312',
    userId: 'N/A'
};
const movedToPolicy = travelerApp.proceedToParcelPaymentStep();
assert(movedToPolicy === true && travelerApp.parcelOrderDraft.parcelPolicyModalOpen === true && travelerApp.parcelOrderDraft.step === 3, "Completing Sender & Receiver chronological fields opens Pre-Payment Policy Notice modal");
const parcelModalHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(
    parcelModalHtml.includes('parcel-policy-notice-modal') &&
    parcelModalHtml.includes('Cancellation is only possible before the parcel has been received by the driver or conductor') &&
    parcelModalHtml.includes('100% cancellation fee for cancelling after the parcel has been received by driver or conductor') &&
    parcelModalHtml.includes('20% cancellation fee before the parcel has been received by the driver or conductor') &&
    parcelModalHtml.includes('>Proceed<') &&
    !parcelModalHtml.includes('Flexi'),
    "Parcel Policy Notice modal displays USD price, exact 3 cancellation messages (no Flexi), and 'Proceed' button"
);
travelerApp.confirmParcelPolicyAndProceed();
assert(travelerApp.parcelOrderDraft.step === 4, "Clicking Proceed advances to Step 4 Payment Checkout");
const parcelPayHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(parcelPayHtml.includes('Choose Payment Method') && parcelPayHtml.includes('EcoCash USD Express Checkout') && parcelPayHtml.includes('gateway-rect-card'), "Step 4 renders New Journey style 5-gateway Checkout with Parcel Consignment Summary");

// Submit & Issue Waybill
const parcelsBefore = JSON.parse(localStorage.getItem('travelwise_v3_parcels') || '[]').length;
const issuedParcel = travelerApp.submitParcelBooking();
const savedParcelsList = JSON.parse(localStorage.getItem('travelwise_v3_parcels') || '[]');
assert(savedParcelsList.length === parcelsBefore + 1, "Submitting Send Parcel generates a new Waybill #PCL-XXXX and syncs with Driver Parcel Manifest");
assert(
    issuedParcel.packageCount === 2 &&
    issuedParcel.packages[0].categories.includes('Motor spares and Machinery') &&
    issuedParcel.packages[0].categories.includes('Groceries and Farm produce') &&
    issuedParcel.packages[1].categories.includes('Gadgets and electronics') &&
    issuedParcel.packages[1].categories.includes('Documents and Stationery'),
    "Issued Waybill preserves all packages and multiple selected categories per package"
);

console.log("\n--- TEST SUITE 5: Requirement 4 - 'Scheduled Journeys' Full Listing ---");
// Inject deterministic in-test fixture bookings (replacing removed production demo seed)
const fixtureBookings = travelerApp.getAllBookings();
fixtureBookings.push(
    {
        ticketId: 'TW-BK-8801',
        ownerUsername: 'traveler_demo',
        passengerName: 'Test Traveler',
        passengerPhone: '+263 77 200 1001',
        region: 'Local',
        origin: 'Harare',
        destination: 'Bulawayo',
        departureStation: 'Roadport',
        arrivalStation: 'City Hall',
        via: 'Harare - Gweru - Bulawayo',
        date: '2026-10-23',
        displayDate: '23/10/2026',
        departureTime: '08:00',
        arrivalTime: '12:00',
        distanceKm: 287,
        durationText: '4 Hours',
        coach: 'Inter Africa',
        busId: 'IA-038-BYO',
        busPlate: 'AGZ-4412',
        seat: '10A',
        seatCount: 1,
        passengerTier: 'Adult',
        unitFare: 20,
        totalPaid: 20,
        paymentMethod: 'EcoCash USD',
        status: 'Completed',
        isCurrentActive: false
    },
    {
        ticketId: 'TW-BK-9012',
        ownerUsername: 'traveler_demo',
        passengerName: 'Test Traveler',
        passengerPhone: '+263 77 200 1001',
        region: 'Local',
        origin: 'Harare',
        destination: 'Bulawayo',
        departureStation: 'Roadport',
        arrivalStation: 'City Hall',
        via: 'Harare - Gweru - Bulawayo',
        date: '2026-12-10',
        displayDate: '10/12/2026',
        departureTime: '08:00',
        arrivalTime: '13:00',
        distanceKm: 439,
        durationText: '5 Hours',
        coach: 'Inter Africa',
        busId: 'IA-038-BYO',
        busPlate: 'AGZ-4412',
        seat: '14A',
        seatCount: 1,
        passengerTier: 'Adult',
        unitFare: 20,
        totalPaid: 20,
        paymentMethod: 'EcoCash USD',
        status: 'Scheduled',
        isCurrentActive: false
    },
    {
        ticketId: 'TW-BK-9045',
        ownerUsername: 'traveler_demo',
        passengerName: 'Test Traveler',
        passengerPhone: '+263 77 200 1001',
        region: 'Local',
        origin: 'Harare',
        destination: 'Masvingo',
        departureStation: 'Mbare Musika',
        arrivalStation: 'Mucheke Terminus',
        via: 'Harare - Beatrice - Masvingo',
        date: '2026-11-12',
        displayDate: '12/11/2026',
        departureTime: '09:30',
        arrivalTime: '13:30',
        distanceKm: 292,
        durationText: '4 Hours',
        coach: 'CAG Travellers',
        busId: 'CAG-104-MSV',
        busPlate: 'AGL-2190',
        seat: '8C',
        seatCount: 1,
        passengerTier: 'Adult',
        unitFare: 15,
        totalPaid: 15,
        paymentMethod: 'Innbucks',
        status: 'Scheduled',
        isCurrentActive: false
    }
);
travelerApp.saveAllBookings(fixtureBookings);

travelerApp.openScheduledJourneys();
const schedHtml = elementsById['traveler-scheduled-journeys-container'].innerHTML;
assert(schedHtml.includes('Scheduled Journeys (Booked & Upcoming)'), "Scheduled Journeys page renders header");
assert(schedHtml.includes('TW-BK-9012') && schedHtml.includes('Harare (Roadport) ➔ Bulawayo (City Hall)'), "Scheduled Journeys displays full booked journey details");

console.log("\n--- TEST SUITE 6: Requirement 5 - 'Price Listings and Bus Schedules' ---");
travelerApp.openPriceAndSchedules('Harare', 'Bulawayo');
const priceHtml = elementsById['traveler-prices-schedules-container'].innerHTML;
assert(priceHtml.includes('id="price-schedule-origin-input"'), "Features input section where user enters/selects start location");
assert(priceHtml.includes('id="price-schedule-dest-tabs"'), "Features destination tabs bar directly below origin input");
assert(priceHtml.includes('id="price-schedule-table-container"') && priceHtml.includes('Inter Africa'), "Displays table below destination tabs with bus coaches, prices and daily schedules");
travelerApp.selectPriceDestinationTab('Mutare');
assert(travelerApp.priceScheduleState.selectedDestination === 'Mutare', "Selecting a destination tab switches the table to that destination");
assert(elementsById['traveler-prices-schedules-container'].innerHTML.includes('Route Schedule & Fare Table: Harare ➔ Mutare'), "Table updates to show Harare ➔ Mutare coaches, fares and daily schedules");

console.log("\n--- TEST SUITE 7: Requirement 6 - 'View Current Journey' & 'Food Order' ---");
// First ensure no current journey is active
const allBookings = travelerApp.getAllBookings();
allBookings.forEach(b => { b.isCurrentActive = false; });
travelerApp.saveAllBookings(allBookings);
app.showScreen('home-screen');
const openedWhenEmpty = travelerApp.openCurrentJourney();
assert(openedWhenEmpty === false, "When no current journey is active, openCurrentJourney returns false and does not navigate away");
assert(lastToastMessage === 'No current journeys at the moment', "Displays notification 'No current journeys at the moment' when no active trip exists");
assert(elementsById['home-screen'].classList.contains('active'), "Stays on current screen when no active journey exists");

// Now board a scheduled journey and test active state + Food Order
travelerApp.activateBookingAsCurrentJourney('TW-BK-9012');
assert(elementsById['traveler-current-journey-screen'].classList.contains('active'), "When a current journey is active, navigates to Current Journey screen");
const curJourneyHtml = elementsById['traveler-current-journey-container'].innerHTML;
assert(curJourneyHtml.includes('TW-BK-9012') && curJourneyHtml.includes('Food Order'), "Active Current Journey displays full journey details and 'Food Order' button");
assert(!curJourneyHtml.includes('Placeholder Interface') && !curJourneyHtml.includes('traveler-placeholder-banner'), "Food Order section removes all Placeholder Interface bars");
travelerApp.adjustFoodCart('FOOD-01', 2);
travelerApp.submitInTransitFoodOrder();
const foodOrders = JSON.parse(localStorage.getItem('travelwise_v3_food_orders') || '[]');
assert(foodOrders.length >= 1 && foodOrders[0].ticketId === 'TW-BK-9012', "Food order is processed and saved for active ticket");
const operatorFoodHtml = authApp.renderOperatorFoodView();
assert(operatorFoodHtml.includes(foodOrders[0].orderId), "Traveller Food Order is synced directly into Bus Driver/Conductor Food Orders view");

console.log("\n--- TEST SUITE 8: Requirement 7 - 'Private Hire' (No Placeholder Bar) ---");
travelerApp.openPrivateHire();
const hireHtml = elementsById['traveler-private-hire-container'].innerHTML;
assert(!hireHtml.includes('Placeholder Interface') && !hireHtml.includes('traveler-placeholder-banner'), "Private Hire contains no Placeholder Interface banners");
assert(hireHtml.includes('Charter Buses & Cargo Trailers'), "Private Hire supports hiring both buses and trailers");
const hiresBefore = JSON.parse(localStorage.getItem('travelwise_v3_private_hires') || '[]').length;
travelerApp.submitPrivateHireRequest();
const hiresAfter = JSON.parse(localStorage.getItem('travelwise_v3_private_hires') || '[]').length;
assert(hiresAfter === hiresBefore + 1, "Submitting Private Hire charter request creates a new reservation");

console.log("\n--- TEST SUITE 9: Requirement 9 - 'Journey Rescheduling' (No Placeholder Bar) ---");
travelerApp.openRescheduling('TW-BK-9012');
const reschedHtml = elementsById['traveler-rescheduling-container'].innerHTML;
assert(!reschedHtml.includes('Placeholder Interface') && !reschedHtml.includes('traveler-placeholder-banner'), "Journey Rescheduling contains no Placeholder Interface banners");
elementsById['resched-new-date'] = { value: '2026-12-01' };
elementsById['resched-new-coach'] = { value: 'Extra City' };
elementsById['resched-new-time'] = { value: '14:00' };
travelerApp.submitJourneyReschedule();
const reschedTicket = travelerApp.getAllBookings().find(b => b.ticketId === 'TW-BK-9012');
assert(reschedTicket.displayDate === '01/12/2026' && reschedTicket.coach === 'Extra City', "Rescheduling updates travel date and coach for the same route");

console.log("\n--- TEST SUITE 10: Requirement 10 - 'Travel History' ---");
travelerApp.openTravelHistory();
const histHtml = elementsById['traveler-history-container'].innerHTML;
assert(histHtml.includes('TW-BK-8801') && histHtml.includes('23/10/2026') && histHtml.includes('287 km'), "Travel History lists completed journeys recorded by the system");

console.log("\n--- TEST SUITE 11: Requirement 11 - 'Ticket Resale' (Ownership Transfer, $0 Revenue Impact) ---");
travelerApp.openTicketResale('TW-BK-9045');
const resaleHtml = elementsById['traveler-resale-container'].innerHTML;
assert(!resaleHtml.includes('Placeholder Interface') && !resaleHtml.includes('traveler-placeholder-banner'), "Ticket Resale contains no Placeholder Interface banners");
elementsById['resale-recipient-username'] = { value: 'nyasha_k' };
elementsById['resale-recipient-name'] = { value: 'Nyasha Kambanje' };
elementsById['resale-recipient-phone'] = { value: '+263 77 800 5544' };
travelerApp.submitTicketResaleTransfer();
const transferredBooking = travelerApp.getAllBookings().find(b => b.ticketId === 'TW-BK-9045');
assert(transferredBooking.ownerUsername === 'nyasha_k' && transferredBooking.passengerName === 'Nyasha Kambanje', "Ticket Resale transfers ownership of booked journey to recipient TravelWise user");
assert(transferredBooking.totalPaid === 15 && transferredBooking.status === 'Scheduled', "Ticket Resale does not request refund or reduce revenue collection");

console.log("\n--- TEST SUITE 12: Requirement 8 - 'Journey Cancellation and Refund' (No Placeholder Bar) ---");
travelerApp.openCancellationRefund('TW-BK-9012');
const cancelHtml = elementsById['traveler-cancellation-container'].innerHTML;
assert(!cancelHtml.includes('Placeholder Interface') && !cancelHtml.includes('traveler-placeholder-banner'), "Cancellation & Refund contains no Placeholder Interface banners");
travelerApp.submitCancellationAndRefund();
const cancelledBooking = travelerApp.getAllBookings().find(b => b.ticketId === 'TW-BK-9012');
assert(cancelledBooking.status === 'Cancelled', "Cancelling updates ticket status to Cancelled");
const refundsList = JSON.parse(localStorage.getItem('travelwise_v3_refunds') || '[]');
assert(refundsList.some(r => r.ticketId === 'TW-BK-9012'), "Cancellation records refund claim synced with Admin Refund Portal");

console.log("\n--- TEST SUITE 13: Requirement 12 & 13 - Fixed Bottom Panel & Account Settings/Notifications ---");
travelerApp.onUserLogin();
assert(elementsById['home-screen'].classList.contains('active') && elementsById['hex-tab-home'].classList.contains('active'), "Home tab is automatically selected upon login");
travelerApp.navigateBottomTab('chat');
assert(elementsById['traveler-chat-screen'].classList.contains('active') && elementsById['hex-tab-chat'].classList.contains('active'), "Bottom CHAT button opens Chat screen");
assert(!elementsById['traveler-chat-container'].innerHTML.includes('Placeholder Interface') && !elementsById['traveler-chat-container'].innerHTML.includes('traveler-placeholder-banner'), "Chat screen removes Placeholder Interface bar");
travelerApp.navigateBottomTab('map');
assert(elementsById['map-view-screen'].classList.contains('active') && elementsById['hex-tab-map'].classList.contains('active'), "Bottom Map view button opens Interactive Map screen");
travelerApp.navigateBottomTab('emergency');
assert(elementsById['traveler-emergency-screen'].classList.contains('active') && elementsById['hex-tab-emergency'].classList.contains('active'), "Bottom Emergency Contacts button opens Emergency Contacts screen");
assert(!elementsById['traveler-emergency-container'].innerHTML.includes('Placeholder Interface') && !elementsById['traveler-emergency-container'].innerHTML.includes('traveler-placeholder-banner'), "Emergency Contacts screen removes Placeholder Interface bar");
travelerApp.navigateBottomTab('search');
assert(elementsById['traveler-search-screen'].classList.contains('active') && elementsById['hex-tab-search'].classList.contains('active'), "Bottom Search button opens Global Search screen");
assert(!elementsById['traveler-search-container'].innerHTML.includes('Placeholder Interface') && !elementsById['traveler-search-container'].innerHTML.includes('traveler-placeholder-banner'), "Global Search screen removes Placeholder Interface bar");
travelerApp.openAccountSettings('profile');
assert(elementsById['traveler-account-screen'].classList.contains('active'), "Account Settings & Notifications button opens Account Settings screen");
assert(!elementsById['traveler-account-container'].innerHTML.includes('Placeholder Interface') && !elementsById['traveler-account-container'].innerHTML.includes('traveler-placeholder-banner'), "Account Settings screen removes Placeholder Interface bar");

console.log("\n--- TEST SUITE 14: Bottom Panel Role & Login Screen Visibility Protection ---");
// Simulate user on login page
elementsById['auth-modal'].classList.remove('hidden');
travelerApp.syncBottomNavForScreen('home-screen');
assert(elementsById['traveler-bottom-nav'].classList.contains('hidden'), "Bottom panel is strictly hidden on the login page (auth-modal visible)");

// Simulate user logged in as Admin
elementsById['auth-modal'].classList.add('hidden');
authApp.currentUser = { username: 'admin', role: 'Admin' };
travelerApp.syncBottomNavForScreen('admin-dashboard-screen');
assert(elementsById['traveler-bottom-nav'].classList.contains('hidden'), "Bottom panel is hidden when user logs in as Admin");

// Simulate user logged in as Bus Company
authApp.currentUser = { username: 'bus_demo', role: 'Bus Company' };
travelerApp.syncBottomNavForScreen('company-dashboard-screen');
assert(elementsById['traveler-bottom-nav'].classList.contains('hidden'), "Bottom panel is hidden when user logs in as Bus Company");

// Simulate user logged in as Bus Operator / Driver
authApp.currentUser = { username: 'driver_demo', role: 'Bus Operator', busId: 'IA-038' };
travelerApp.syncBottomNavForScreen('operator-dashboard-screen');
assert(elementsById['traveler-bottom-nav'].classList.contains('hidden'), "Bottom panel is hidden when user logs in as Bus Operator");

// Simulate user logged in as a Traveler
authApp.currentUser = { username: 'traveler_demo', role: 'Traveler' };
travelerApp.syncBottomNavForScreen('home-screen');
assert(!elementsById['traveler-bottom-nav'].classList.contains('hidden'), "Bottom panel is ONLY visible when user logs in as a Traveller on traveller screens");

// Test: Top navbar removes Home and Interactive Map buttons for traveller
authApp.updateNavbar();
const navLinksEl = document.querySelector('.nav-links');
assert(!navLinksEl.innerHTML.includes('Home') && !navLinksEl.innerHTML.includes('Interactive Map'), "Top navbar removes redundant Home and Interactive Map buttons for traveller");

// Simulate logout
authApp.logout();
assert(elementsById['traveler-bottom-nav'].classList.contains('hidden'), "Bottom panel is immediately hidden upon user logout");

console.log("\n================================================================================");
console.log(`       TEST SUMMARY: ${passed} / ${passed + failed} TESTS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log("================================================================================\n");

if (failed > 0) process.exit(1);
