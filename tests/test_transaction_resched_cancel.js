/**
 * Automated Verification Suite for Transaction Handling, Payment Gateways,
 * Pre-Payment/Private-Hire Policy Modals, Journey Rescheduling & Cancellation/Refund Portal
 */
const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("   STARTING TRANSACTION, RESCHEDULING & CANCELLATION VERIFICATION SUITE");
console.log("================================================================================\n");

let passed = 0;
let failed = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`[PASS] ${message}`);
        passed++;
    } else {
        console.error(`[FAIL] ${message}`);
        failed++;
    }
}

const ROOT_DIR = path.join(__dirname, '..');
const htmlContent = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

const elementsById = {};
const createMockEl = (id = '') => ({
    id,
    innerHTML: '',
    innerText: '',
    textContent: '',
    value: '',
    checked: false,
    style: {},
    dataset: {},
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
    appendChild() {},
    removeChild() {},
    remove() {},
    setAttribute() {},
    getAttribute() { return null; },
    querySelector() { return createMockEl(); },
    querySelectorAll() { return []; }
});

const idRegex = /id="([^"]+)"/g;
let m;
while ((m = idRegex.exec(htmlContent)) !== null) {
    elementsById[m[1]] = createMockEl(m[1]);
}
if (elementsById['auth-modal']) elementsById['auth-modal'].classList.add('hidden');

const storage = {};
global.localStorage = {
    getItem: (k) => (k in storage ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: (k) => { delete storage[k]; },
    clear: () => { for (const k in storage) delete storage[k]; }
};

global.window = global;
global.navigator = { geolocation: null };

let lastToastMessage = '';
global.document = {
    body: createMockEl('body'),
    getElementById: (id) => {
        if (!elementsById[id]) elementsById[id] = createMockEl(id);
        return elementsById[id];
    },
    querySelector: (sel) => {
        if (sel.startsWith('#')) return global.document.getElementById(sel.slice(1));
        if (sel === '.screen.active') return elementsById['home-screen'];
        return createMockEl(sel);
    },
    querySelectorAll: () => [],
    createElement: (tag) => {
        if (tag === 'canvas') {
            return {
                width: 640,
                height: 420,
                getContext: () => ({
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
                }),
                toDataURL: () => 'data:image/jpeg;base64,MOCK_IMAGE'
            };
        }
        return createMockEl(tag);
    },
    addEventListener: () => {}
};

const loadScript = (filename, exportsList) => {
    let code = fs.readFileSync(path.join(ROOT_DIR, filename), 'utf8');
    exportsList.forEach(sym => {
        code = code.replace(new RegExp(`(const|let|var)\\s+${sym}\\s*=`, 'g'), `global.${sym} =`);
    });
    eval(code);
};

loadScript('database.js', ['LOCAL_DB', 'CROSSBORDER_DB', 'COMPANY_DB']);
loadScript('admin.js', ['adminApp']);
loadScript('auth.js', ['authApp', 'USERS_KEY', 'AUTH_KEY']);
loadScript('app.js', ['app', 'travelerApp', 'ACTIVE_DB', 'travelRegion']);

const origShowToast = app.showToast.bind(app);
app.showToast = (msg, isErr) => {
    lastToastMessage = msg;
    origShowToast(msg, isErr);
};
app.showScreen = (screenId) => {
    Object.values(elementsById).forEach(el => el.classList.remove('active'));
    const target = global.document.getElementById(screenId);
    target.classList.add('active');
    travelerApp.syncBottomNavForScreen(screenId);
};

app.loadDatabase();
authApp.init();
travelerApp.init();

// ============================================================================
// 1. NEW JOURNEY STEP 3: EXPANDED COACH ROW & PRE-PAYMENT POLICY NOTICE MODAL
// ============================================================================
console.log("\n--- 1. Step 3 Expanded Coach Row & Pre-Payment Policy Notice Modal ---");
travelerApp.openNewJourney({ origin: 'Harare', destination: 'Bulawayo', coach: 'Inter Africa' });
travelerApp.proceedNewJourneyToStep2();
travelerApp.proceedNewJourneyToStep3();

const step3Html = elementsById['traveler-new-journey-container'].innerHTML;
assert(step3Html.includes('selected-coach-expanded-row') && step3Html.includes('Proceed to Payment ($'),
    "Selected bus coach row expands in Step 3 table showing 'Proceed to Payment ($...)' in dollars");
assert(!step3Html.includes('2. Departure Time & Payment Method'),
    "Irrelevant section '2. Departure Time & Payment Method' is removed from Step 3");

const actualFare = travelerApp.calculateTotalNewJourneyFare(travelerApp.newJourneyDraft.selectedCoach);
travelerApp.openJourneyPolicyNoticeModal(actualFare);
const modalStep3Html = elementsById['traveler-new-journey-container'].innerHTML;
assert(modalStep3Html.includes('journey-policy-notice-modal') && modalStep3Html.includes(`$${actualFare}`),
    "Clicking Proceed to Payment opens Flexi-style Policy Notice Modal with price in dollars at top");
assert(
    modalStep3Html.includes('100% cancellation option before departure') &&
    modalStep3Html.includes('20% cancellation fee for cancelling before departure') &&
    modalStep3Html.includes('100% cancellation fee for cancelling after departure or in less than 12 hours before departure') &&
    modalStep3Html.includes('Refunds are processed within 24 hours') &&
    modalStep3Html.includes('>Proceed<') &&
    !modalStep3Html.includes('Select &amp; Continue'),
    "Pre-payment notice modal contains strictly the 4 required cancellation/refund items and 'Proceed' button"
);

travelerApp.confirmJourneyPolicyAndProceed();
assert(travelerApp.newJourneyDraft.step === 4, "Clicking 'Proceed' advances to Step 4 (Choose Payment Method)");

// ============================================================================
// 2. STEP 4: CHOOSE PAYMENT METHOD, 5 BRAND CARDS, ECOCASH, ONEMONEY & WALLET
// ============================================================================
console.log("\n--- 2. Step 4 Payment Gateways, Brand Cards & Wallet Zero-Negative-Balance ---");
const step4Html = elementsById['traveler-new-journey-container'].innerHTML;
assert(step4Html.includes('Choose Payment Method') && step4Html.includes('gateway-rect-card'),
    "Step 4 displays 'Choose Payment Method' heading and rectangular payment brand cards");
assert(
    step4Html.includes('gw-logo-ecocash') &&
    step4Html.includes('gw-logo-innbucks') &&
    step4Html.includes('gw-logo-card') &&
    step4Html.includes('gw-logo-wallet') &&
    step4Html.includes('gw-logo-onemoney'),
    "All 5 payment gateways (EcoCash, InnBucks, Visa Card, TravelWise Wallet, OneMoney) render with brand logos/trademarks"
);

// EcoCash: Registered Subscriber Name removed
travelerApp.switchPaymentChannel('EcoCash USD');
const ecoHtml = elementsById['traveler-new-journey-container'].innerHTML;
assert(ecoHtml.includes('pay-ecocash-phone') && !ecoHtml.includes('Registered Subscriber Name') && !ecoHtml.includes('pay-ecocash-name'),
    "EcoCash USD checkout removes 'Registered Subscriber Name' field while keeping mobile number, Back & Authorize buttons");

// OneMoney
travelerApp.switchPaymentChannel('OneMoney');
const oneMoneyHtml = elementsById['traveler-new-journey-container'].innerHTML;
assert(oneMoneyHtml.includes('OneMoney Express Checkout') && oneMoneyHtml.includes('pay-onemoney-phone'),
    "OneMoney renders dedicated NetOne OneMoney Express Checkout form");

// TravelWise Wallet: Zero-negative-balance & Deduct and Top up when balance < totalFare
const partialWallet = +(actualFare - 8).toFixed(2);
travelerApp.setWalletBalance(partialWallet); // Set wallet balance $8.00 below actualFare
travelerApp.switchPaymentChannel('TravelWise Wallet');
const lowWalletHtml = elementsById['traveler-new-journey-container'].innerHTML;
assert(!lowWalletHtml.includes('$-') && lowWalletHtml.includes('$0.00 USD'),
    "TravelWise Wallet never displays a negative remaining balance (clamped to $0.00 USD)");
assert(lowWalletHtml.includes('wallet-topup-alert') && lowWalletHtml.includes('$8.00 USD') && lowWalletHtml.includes(`$${partialWallet.toFixed(2)} USD`),
    "Displays notification under TravelWise Stored Value Wallet stating top-up needed ($8.00 USD) and balance available");
assert(lowWalletHtml.includes('Deduct and Top up'),
    "Button title changes to 'Deduct and Top up' when wallet balance is below journey price");

travelerApp.deductWalletAndPromptTopUp(actualFare);
assert(travelerApp.getWalletBalance() === 0 && travelerApp.newJourneyDraft.walletTopUpNeeded === 8,
    "Clicking 'Deduct and Top up' uses up wallet balance ($0.00 remaining) and prompts for $8.00 top-up via the other 4 gateways");

// Reset wallet balance to $150.00
travelerApp.setWalletBalance(150.00);

// ============================================================================
// 3. PRIVATE HIRE SECTION 5: EXPANDED OPERATOR & PRE-SUBMISSION NOTICE MODAL
// ============================================================================
console.log("\n--- 3. Private Hire Section 5 Expanded Operator & Pre-Submission Notice Modal ---");
travelerApp.openPrivateHire();
travelerApp.phState.currentStep = 5;
travelerApp.phSelectOperator('Eagle Liner');
const phSec5Html = elementsById['traveler-private-hire-container'].innerHTML;
assert(phSec5Html.includes('SELECTED BUS OPERATOR') && phSec5Html.includes('Eagle Liner Charter Fleet') && phSec5Html.includes('phOpenSubmitNoticeModal'),
    "Selecting a company in Private Hire Section 5 expands the Selected Bus Operator bar and Submit Formal Request button");

travelerApp.phOpenSubmitNoticeModal();
const phModalHtml = elementsById['traveler-private-hire-container'].innerHTML;
assert(
    phModalHtml.includes('ph-policy-notice-modal') &&
    phModalHtml.includes('100% cancellation of requested private hire before payment') &&
    phModalHtml.includes('Cancellations are initiated and handled by company if payment was made') &&
    phModalHtml.includes('>Proceed<') &&
    !phModalHtml.includes('Select &amp; Continue'),
    "Private Hire pre-submission notice modal displays price in dollars, strictly the 2 required items, and 'Proceed' button"
);

// ============================================================================
// 4. CANCELLATION & REFUND PORTAL: 3 CATEGORIES, 20% FEE, WALLET 0% FEE & FAINT BAR
// ============================================================================
console.log("\n--- 4. Cancellation & Refund Portal: 3 Categories, 20% Fee, 0% Wallet Fee & Ineligible Bar ---");
// Create test scheduled booking, parcel & private hire fixtures cleanly since production clean-slate has 0 demo items
travelerApp.saveAllBookings([{
    ticketId: 'TW-BK-TEST-01',
    ownerUsername: 'traveler_demo',
    passengerName: 'Test Traveler',
    passengerPhone: '+263 77 200 1001',
    region: 'Local',
    origin: 'Harare',
    destination: 'Bulawayo',
    departureStation: 'Roadport',
    arrivalStation: 'City Hall',
    date: '2026-12-10',
    displayDate: '10/12/2026',
    departureTime: '08:00',
    coach: 'Inter Africa',
    seat: '10A',
    seatCount: 1,
    totalPaid: 20,
    status: 'Scheduled'
}]);
travelerApp.saveJSON('travelwise_v3_parcels', [{
    waybillId: 'PCL-TEST-01',
    ownerUsername: 'traveler_demo',
    origin: 'Harare',
    destination: 'Bulawayo',
    coach: 'Inter Africa',
    dispatchDate: '2026-12-10',
    totalFee: 15.25,
    status: 'Booked for Dispatch'
}]);
travelerApp.saveJSON('travelwise_v3_private_hires', [{
    hireId: 'PH-TEST-01',
    ownerUsername: 'traveler_demo',
    origin: 'Harare',
    destination: 'Nyanga',
    preferredCompany: 'Inter Africa',
    pickupDate: '2026-12-15',
    estimatedQuote: 1450,
    status: 'Pending Operator Review'
}]);
travelerApp.openCancellationRefund();
const cancelPortalHtml = elementsById['traveler-cancellation-container'].innerHTML;
assert(cancelPortalHtml.includes('Journey, Private Hire &amp; Parcel Cancellation and Refund Portal') &&
       cancelPortalHtml.includes('Cancel booked journeys, private hires or parcels and process automated refund requests'),
    "Cancellation portal displays updated heading and subtitle");
assert(cancelPortalHtml.includes('Booked Journey') && cancelPortalHtml.includes('Private Hire') && cancelPortalHtml.includes('Parcel'),
    "Cancellation portal renders 3 category cards (Booked Journey, Private Hire, Parcel)");
assert(cancelPortalHtml.includes('Payout Option') && cancelPortalHtml.includes('20% cancellation fee'),
    "Cancellation portal renames channel to 'Payout Option' and applies '20% cancellation fee'");

// Switch to Parcel category
travelerApp.selectCancelCategory('parcel');
const cancelParcelHtml = elementsById['traveler-cancellation-container'].innerHTML;
assert(cancelParcelHtml.includes('Select booked ticket for parcel'),
    "Selecting Parcel category updates section title to 'Select booked ticket for parcel'");

// Switch to Private Hire category
travelerApp.selectCancelCategory('private-hire');
const cancelHireHtml = elementsById['traveler-cancellation-container'].innerHTML;
assert(cancelHireHtml.includes('Select booked ticket for private hire'),
    "Selecting Private Hire category updates section title to 'Select booked ticket for private hire'");

// Switch back to Booked Journey & test TravelWise Wallet 0% fee
travelerApp.selectCancelCategory('journey');
travelerApp.selectedCancelPayout = 'TravelWise Wallet';
travelerApp.renderCancellationScreen();
const walletPayoutHtml = elementsById['traveler-cancellation-container'].innerHTML;
assert(walletPayoutHtml.includes('0% cancellation fee (TravelWise Wallet)'),
    "Selecting TravelWise Wallet as Payout Option charges 0% cancellation fee (100% refund)");

// Test ineligible journey (< 12 hours before departure) -> faint and unclickable bar
const bookingsList = travelerApp.getAllBookings();
const schedTicket = bookingsList.find(b => b.status === 'Scheduled');
schedTicket.hoursBeforeDeparture = 6; // Less than 12 hours before departure
travelerApp.saveAllBookings(bookingsList);
travelerApp.selectedCancelTicketId = schedTicket.ticketId;
travelerApp.selectedCancelPayout = 'EcoCash USD';
travelerApp.renderCancellationScreen();
const ineligibleHtml = elementsById['traveler-cancellation-container'].innerHTML;
assert(ineligibleHtml.includes('faint-disabled-bar') && ineligibleHtml.includes('Net Refund: <strong>$0.00</strong> (Cancellation not possible)'),
    "When cancellation is not eligible (< 12 hours before departure), red bar and button are faint/unclickable and show Net Refund: $0.00");

// Restore eligibility
delete schedTicket.hoursBeforeDeparture;
travelerApp.saveAllBookings(bookingsList);

// ============================================================================
// 5. JOURNEY RESCHEDULING: SECTION 2 REMOVED, WALLET CREDIT & AUTO-REROUTE
// ============================================================================
console.log("\n--- 5. Journey Rescheduling: Section 2 Removed, Wallet Credit & Auto-Reroute ---");
travelerApp.openRescheduling(schedTicket.ticketId);
const reschedScreenHtml = elementsById['traveler-rescheduling-container'].innerHTML;
assert(!reschedScreenHtml.includes('2. Choose New Date & Same or Different Coach'),
    "Section '2. Choose New Date & Same or Different Coach' is removed from Journey Rescheduling Console");

global.document.getElementById('resched-ticket-select').value = schedTicket.ticketId;
travelerApp.submitJourneyReschedule();
assert(elementsById['traveler-new-journey-screen'].classList.contains('active') &&
       travelerApp.newJourneyDraft.isRescheduleFlow === true &&
       travelerApp.getWalletBalance() === Number(schedTicket.totalPaid),
    "Confirming reschedule credits ticket amount to TravelWise Wallet and automatically reroutes user to New Journey UI");

// Verify Reschedule Auto-Authorization when new journey price equals previous ticket price ($20 == $20)
travelerApp.proceedNewJourneyToStep2();
travelerApp.proceedNewJourneyToStep3();
const scheduledBeforeAuto = travelerApp.getScheduledBookings().length;
travelerApp.openJourneyPolicyNoticeModal(20);
travelerApp.confirmJourneyPolicyAndProceed();
const scheduledAfterAuto = travelerApp.getScheduledBookings().length;
assert(scheduledAfterAuto === scheduledBeforeAuto + 1 && elementsById['traveler-scheduled-journeys-screen'].classList.contains('active'),
    "When rescheduled new journey price equals previous price in TravelWise Wallet, payment is authorized and completed without going to the payment methods page");

// ============================================================================
// 6. PARCEL SYSTEM: PRE-PAYMENT POLICY NOTICE MODAL & 5-GATEWAY TRANSACTION UI
// ============================================================================
console.log("\n--- 6. Parcel Policy Notice Modal & New Journey-Aligned Transaction Handling ---");
travelerApp.setWalletBalance(150.00);
travelerApp.openSendParcel();
travelerApp.proceedToParcelCategorization();
travelerApp.togglePackageCategory(0, 'Gadgets and electronics');
travelerApp.onPackageDescriptionInput(0, 'Silver DELL laptop in padded sleeve');
travelerApp.confirmPackageOkay(0);
travelerApp.onParcelOriginChange('Harare');
travelerApp.onParcelDestChange('Bulawayo');
travelerApp.selectParcelCarrier('Inter Africa', '2026-11-06', '08:00');
travelerApp.proceedToParcelPartiesStep();

travelerApp.parcelOrderDraft.receiver = {
    fullName: 'Nomsa Dube',
    idNumber: '08-291044-B-21',
    dedicatedParcelId: travelerApp.parcelOrderDraft.sender.dedicatedParcelId,
    email: 'nomsa@example.com',
    phone: '+263 71 890 3312',
    userId: 'N/A'
};

const pclExpectedTotal = travelerApp.calculateConsignmentQuoteForCarrier('Inter Africa', travelerApp.parcelOrderDraft.packages).totalFee;
travelerApp.proceedToParcelPaymentStep();
const pclModalHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(
    pclModalHtml.includes('parcel-policy-notice-modal') &&
    pclModalHtml.includes(`$${pclExpectedTotal.toFixed(2)}`) &&
    !pclModalHtml.includes('Flexi') &&
    !pclModalHtml.includes('R840') &&
    !pclModalHtml.includes('2 bags up to 20kg'),
    "Parcel Proceed to Payment opens Policy Notice modal with USD price on top and without Flexi/unrelated details"
);
assert(
    pclModalHtml.includes('Cancellation is only possible before the parcel has been received by the driver or conductor') &&
    pclModalHtml.includes('100% cancellation fee for cancelling after the parcel has been received by driver or conductor') &&
    pclModalHtml.includes('20% cancellation fee before the parcel has been received by the driver or conductor') &&
    pclModalHtml.includes('>Proceed<') &&
    !pclModalHtml.includes('Select &amp; Continue'),
    "Parcel Policy Notice modal displays strictly the 3 required parcel cancellation items and 'Proceed' button"
);

travelerApp.confirmParcelPolicyAndProceed();
assert(travelerApp.parcelOrderDraft.step === 4, "Clicking 'Proceed' in Parcel modal advances to Step 4 Payment & Waybill");

const pclStep4Html = elementsById['traveler-send-parcel-container'].innerHTML;
assert(
    pclStep4Html.includes('Choose Payment Method') &&
    pclStep4Html.includes('gw-logo-ecocash') &&
    pclStep4Html.includes('gw-logo-innbucks') &&
    pclStep4Html.includes('gw-logo-card') &&
    pclStep4Html.includes('gw-logo-wallet') &&
    pclStep4Html.includes('gw-logo-onemoney'),
    "Parcel Step 4 renders all 5 rectangular payment gateway brand cards matching New Journey"
);

const payPanelPos = pclStep4Html.indexOf('class="traveler-payment-panel"');
const summaryPanelPos = pclStep4Html.indexOf('class="traveler-payment-summary-card"');
assert(
    payPanelPos > -1 && summaryPanelPos > payPanelPos &&
    pclStep4Html.includes('Official Parcel Consignment Summary') &&
    pclStep4Html.includes('TOTAL PARCEL FEE'),
    "Parcel Step 4 places Payment Panel on Left and Official Parcel Consignment Summary on Right with parcel labels preserved"
);

// EcoCash, Card, OneMoney, Wallet split-tender top-up
assert(pclStep4Html.includes('pcl-pay-ecocash-phone') && !pclStep4Html.includes('Registered Subscriber Name'),
    "Parcel EcoCash checkout matches New Journey (no Registered Subscriber Name)");

travelerApp.switchParcelPaymentChannel('VISA / MasterCard');
const pclCardHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(pclCardHtml.includes('pcl-pay-card-expiry') && pclCardHtml.includes('pcl-pay-card-cvv'),
    "Parcel Card checkout includes Expiry Date and Security CVV fields matching New Journey");

travelerApp.switchParcelPaymentChannel('OneMoney');
const pclOneMoneyHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(pclOneMoneyHtml.includes('OneMoney Express Checkout') && pclOneMoneyHtml.includes('pcl-pay-onemoney-phone'),
    "Parcel OneMoney renders NetOne OneMoney Express Checkout form");

const lowBal = Math.max(0, +(pclExpectedTotal - 2).toFixed(2));
travelerApp.setWalletBalance(lowBal);
travelerApp.switchParcelPaymentChannel('TravelWise Wallet');
const pclWalletHtml = elementsById['traveler-send-parcel-container'].innerHTML;
assert(!pclWalletHtml.includes('$-') && pclWalletHtml.includes('$0.00 USD') && pclWalletHtml.includes('wallet-topup-alert') && pclWalletHtml.includes('Deduct and Top up'),
    "Parcel TravelWise Wallet clamps remaining balance to $0.00 USD and shows 'Deduct and Top up' when balance is insufficient");

travelerApp.deductParcelWalletAndPromptTopUp(pclExpectedTotal);
assert(travelerApp.getWalletBalance() === 0 && travelerApp.parcelOrderDraft.walletTopUpNeeded === 2 && travelerApp.parcelOrderDraft.paymentMethod === 'EcoCash USD',
    "Parcel 'Deduct and Top up' deducts wallet to $0.00 and prompts for remaining $2.00 top-up via EcoCash/InnBucks/Card/OneMoney");

travelerApp.setWalletBalance(150.00);

console.log("\n================================================================================");
console.log(`   VERIFICATION SUMMARY: ${passed} / ${passed + failed} CHECKS PASSED`);
console.log("================================================================================");

if (failed > 0) process.exit(1);
