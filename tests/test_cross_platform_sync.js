/**
 * Comprehensive Cross-Portal, Database & Directory Synchronization Test Suite
 * Verifies end-to-end bi-directional synchronization across:
 *   1. Traveller Portal (app.js / travelerApp)
 *   2. Bus Company Portal (company.js / companyApp)
 *   3. Driver / Conductor Operator Portal (auth.js / authApp)
 *   4. Master Admin & Master Database Log Sheet (admin.js / master_db.js)
 *   5. Parcel Dimension Scanner Bridge (parcel_scanner.js)
 *   6. Web & Android Bundle Asset Directories (root, www/, android/app/src/main/assets/public/)
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

console.log("================================================================================");
console.log("   STARTING TRAVELWISE CROSS-PORTAL & DIRECTORY SYNCHRONIZATION AUDIT SUITE");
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

// =============================================================================
// MOCK BROWSER & DOM HARNESS (Shared Across All 6 Platform Modules)
// =============================================================================
const elementsById = {};
const createMockEl = (id = '') => {
    const attrs = {};
    const el = {
        id,
        tagName: 'DIV',
        innerHTML: '',
        innerText: '',
        textContent: '',
        value: '',
        checked: false,
        style: {},
        dataset: {},
        children: [],
        parentNode: null,
        setAttribute(k, v) { attrs[k] = String(v); },
        getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
        removeAttribute(k) { delete attrs[k]; },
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
            return child;
        },
        insertBefore(child) {
            if (child) child.parentNode = el;
            this.children.push(child);
            return child;
        },
        removeChild(child) {
            this.children = this.children.filter(c => c !== child);
        },
        remove() {},
        click() {},
        scrollIntoView() {},
        focus() {},
        setSelectionRange() {},
        closest() { return createMockEl(); },
        querySelector(sel) {
            if (this._subQueryMap && this._subQueryMap[sel]) return this._subQueryMap[sel];
            return createMockEl();
        },
        querySelectorAll(sel) {
            if (this._subQueryAllMap && this._subQueryAllMap[sel]) return this._subQueryAllMap[sel];
            return [];
        }
    };
    return el;
};

// Pre-populate element IDs from index.html
for (const m of htmlContent.matchAll(/id="([^"]+)"/g)) {
    elementsById[m[1]] = createMockEl(m[1]);
}
if (elementsById['home-screen']) elementsById['home-screen'].classList.add('active');

global.window = global;
global.localStorage = {
    _data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null; },
    setItem(k, v) { this._data[k] = String(v); },
    removeItem(k) { delete this._data[k]; },
    clear() { this._data = {}; }
};

let customQueryAllHandlers = {};
global.document = {
    body: createMockEl('body'),
    createElement(tag) {
        const e = createMockEl(tag);
        e.tagName = String(tag).toUpperCase();
        return e;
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
        if (customQueryAllHandlers[sel]) return customQueryAllHandlers[sel]();
        if (sel === '.screen') {
            return Object.keys(elementsById)
                .filter(k => k.endsWith('-screen'))
                .map(k => elementsById[k]);
        }
        return [];
    },
    addEventListener() {}
};

global.alert = () => {};
global.confirm = () => true;
global.prompt = () => 'Admin Audit Verified';
global.scrollTo = () => {};
let lastBlobContent = '';
global.Blob = class MockBlob {
    constructor(parts, opts) {
        this.parts = parts;
        this.type = opts && opts.type;
        lastBlobContent = parts.join('');
    }
};
global.URL = {
    createObjectURL() { return 'blob:travelwise-master-backup'; },
    revokeObjectURL() {}
};

// Load all platform scripts into unified global context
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
loadScript('company.js', ['companyApp']);
loadScript('master_db.js', ['masterDbApp']);
loadScript('parcel_scanner.js', ['TravelWiseParcelScanner']);
loadScript('app.js', ['app', 'travelerApp', 'ACTIVE_DB', 'travelRegion']);

// Initialize core databases & default traveler session
authApp.init();
app.loadDatabase();
authApp.currentUser = {
    id: 'CT01-7788TD',
    username: 'demo_traveler',
    fullName: 'Demo Traveler',
    name: 'Demo Traveler',
    role: 'Traveler',
    phone: '+263 77 200 1001',
    email: 'demo.traveler@travelwise.co.zw'
};
localStorage.setItem(AUTH_KEY, JSON.stringify(authApp.currentUser));
travelerApp.init();

// =============================================================================
// SUITE 1: DIRECTORY & ANDROID/WEB ASSET BYTE-FOR-BYTE PARITY
// =============================================================================
console.log("--- SUITE 1: Multi-Directory Web & Android Bundle Byte-for-Byte Parity ---");
const CORE_WEB_FILES = [
    'index.html',
    'styles.css',
    'style.css',
    'app.js',
    'auth.js',
    'admin.js',
    'company.js',
    'database.js',
    'master_db.js',
    'parcel_scanner.js',
    'sample_chair_a4.jpg'
];

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

CORE_WEB_FILES.forEach(fname => {
    const rootPath = path.join(ROOT_DIR, fname);
    const wwwPath = path.join(ROOT_DIR, 'www', fname);
    const androidPath = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'assets', 'public', fname);

    const existsAll = fs.existsSync(rootPath) && fs.existsSync(wwwPath) && fs.existsSync(androidPath);
    assert(existsAll, `${fname} exists in root, www/, and android/app/src/main/assets/public/`);
    if (existsAll) {
        const hRoot = sha256File(rootPath);
        const hWww = sha256File(wwwPath);
        const hAndroid = sha256File(androidPath);
        assert(hRoot === hWww && hRoot === hAndroid, `${fname} SHA-256 hash is 100% identical across root, www/, and Android public assets`);
    }
});

// =============================================================================
// SUITE 2: BUS COMPANY -> TRAVELLER TARIFF & TIMETABLE SYNCHRONIZATION
// =============================================================================
console.log("\n--- SUITE 2: Bus Company Portal -> Traveller Portal Tariff & Schedule Sync ---");

companyApp._activeCompanyOverride = 'Inter Africa';
companyApp.isAdminDelegated = true;

// 2A. Update Local Route Prices via companyApp.savePrices('Harare', 'Bulawayo', ..., 'Local')
document.getElementById('edit-pr-p1').value = '27.5';  // Adult
document.getElementById('edit-pr-p2').value = '19.0';  // Child
document.getElementById('edit-pr-p3').value = '22.0';  // Senior
document.getElementById('edit-pr-doc').value = '6.5';
document.getElementById('edit-pr-g-base').value = '14.0';
document.getElementById('edit-pr-g-kg').value = '3.0';
document.getElementById('edit-pr-e-base').value = '11.0';
document.getElementById('edit-pr-e-kg').value = '2.0';
document.getElementById('edit-pr-p-base').value = '15.0';
document.getElementById('edit-pr-p-kg').value = '3.5';

companyApp.savePrices('Harare', 'Bulawayo', '', 'Local');

travelerApp.setNetworkRegion('Local');
travelerApp.newJourneyDraft.origin = 'Harare';
travelerApp.newJourneyDraft.destination = 'Bulawayo';
assert(travelerApp.getUnitFareForTier('Inter Africa', 'Adult') === 27.5, "Company tariff edit immediately updates Traveller Adult fare ($27.50) on Harare -> Bulawayo");
assert(travelerApp.getUnitFareForTier('Inter Africa', 'Child') === 19.0, "Company tariff edit immediately updates Traveller Child fare ($19.00) on Harare -> Bulawayo");
assert(travelerApp.getUnitFareForTier('Inter Africa', 'Senior') === 22.0, "Company tariff edit immediately updates Traveller Senior fare ($22.00) on Harare -> Bulawayo");

// 2B. Update Cross-Border Route Prices via companyApp.savePrices('Harare', 'Johannesburg', ..., 'CrossBorder')
document.getElementById('edit-pr-p1').value = '65.0';  // Economy / Adult
document.getElementById('edit-pr-p2').value = '48.0';  // Second Class / Child
document.getElementById('edit-pr-p3').value = '80.0';  // First Class / Senior
companyApp.savePrices('Harare', 'Johannesburg', '', 'CrossBorder');

travelerApp.setNetworkRegion('CrossBorder');
travelerApp.newJourneyDraft.origin = 'Harare';
travelerApp.newJourneyDraft.destination = 'Johannesburg';
assert(travelerApp.getUnitFareForTier('Inter Africa', 'Adult') === 65.0, "Cross-Border Economy ($65) maps seamlessly to Traveller Adult tier without NaN or fallback");
assert(travelerApp.getUnitFareForTier('Inter Africa', 'Child') === 48.0, "Cross-Border Second Class ($48) maps seamlessly to Traveller Child tier");
assert(travelerApp.getUnitFareForTier('Inter Africa', 'Senior') === 80.0, "Cross-Border First Class ($80) maps seamlessly to Traveller Senior tier");

// Restore Local network
travelerApp.setNetworkRegion('Local');

// 2C. Update Timetable Matrix via companyApp.saveMatrixSchedule('Harare to Bulawayo')
document.getElementById('edit-route-arrival-station').value = 'City Hall Rank';
document.getElementById('edit-bus-id-0').value = 'IA-D038-CT';
document.getElementById('edit-bus-reg-0').value = 'AGZ 4412';

const mockPointRow = createMockEl('point-row-0');
mockPointRow._subQueryMap = {
    '.point-name-0': { value: 'Roadport' },
    '.point-t-0[data-t-index="1"]': { value: '06:15 AM' },
    '.point-t-0[data-t-index="2"]': { value: '04:45 PM' }
};
const mockBusCard = createMockEl('bus-edit-card-0');
mockBusCard.setAttribute('data-timeline-count', '2');
mockBusCard._subQueryMap = {
    '.edit-arr-0[data-t-index="1"]': { value: '11:45 AM' },
    '.edit-arr-0[data-t-index="2"]': { value: '10:00 PM' }
};
mockBusCard._subQueryAllMap = {
    '.edit-day-cb-0': [{ value: 'Mon', checked: true }, { value: 'Wed', checked: true }, { value: 'Fri', checked: true }],
    '.bus-point-row-0': [mockPointRow]
};
customQueryAllHandlers['[id^="bus-edit-card-"]'] = () => [mockBusCard];

companyApp.saveMatrixSchedule('Harare to Bulawayo');
delete customQueryAllHandlers['[id^="bus-edit-card-"]'];

// Verify Traveller Step 3 & Price Listings reflect the exact flat departure slots from Company Matrix!
travelerApp.openNewJourney({ origin: 'Harare', destination: 'Bulawayo', coach: 'Inter Africa' });
travelerApp.newJourneyDraft.step = 3;
travelerApp.renderNewJourneyScreen();
const njStep3Html = document.getElementById('traveler-new-journey-container').innerHTML;
assert(njStep3Html.includes('06:15 AM') && njStep3Html.includes('04:45 PM'), "Company timetable update ('06:15 AM', '04:45 PM') syncs directly into Traveller Step 3 Coach Schedule Table");

travelerApp.openPriceAndSchedules('Harare', 'Bulawayo');
const priceTableHtml = document.getElementById('traveler-prices-schedules-container').innerHTML;
assert(priceTableHtml.includes('06:15 AM') && priceTableHtml.includes('04:45 PM'), "Company timetable update ('06:15 AM', '04:45 PM') syncs directly into Traveller Price Listings & Bus Schedules");
assert(!priceTableHtml.includes('Via Via '), "Price Listings & Bus Schedules displays clean corridor names with zero 'Via Via' duplication");

// =============================================================================
// SUITE 3: MASTER DATABASE LOG SHEET -> TRAVELLER & COMPANY SYNC
// =============================================================================
console.log("\n--- SUITE 3: Master Database Log Sheet -> Traveller & Company Sync ---");

const adminSessionBackup = authApp.currentUser;
authApp.currentUser = { username: 'admin', role: 'Master Admin', name: 'Master Admin' };
masterDbApp.openEditModal('pricing', 'Local', 'Harare', 'Bulawayo', 0, 'Inter Africa');
document.getElementById('m-price-adult').value = '25';
document.getElementById('m-price-child').value = '17';
document.getElementById('m-price-senior').value = '20';
document.getElementById('m-price-doc').value = '7';
document.getElementById('m-price-pkg-base').value = '16';
document.getElementById('m-price-pkg-kg').value = '4';

masterDbApp.saveModalRecord();
authApp.currentUser = adminSessionBackup;

assert(travelerApp.getUnitFareForTier('Inter Africa', 'Adult') === 25, "Master DB tariff edit updates Traveller Adult fare ($25.00)");

// Verify Traveller Send Parcel quote uses Master DB parcel base ($16) + 2.5kg * $4/kg = $26.00
travelerApp.openSendParcel();
document.getElementById('pcl-origin').value = 'Harare';
document.getElementById('pcl-dest').value = 'Bulawayo';
document.getElementById('pcl-coach').value = 'Inter Africa';
document.getElementById('pcl-category').value = 'Gadgets';
document.getElementById('pcl-weight').value = '2.5';
const computedParcelFee = travelerApp.recalcParcelQuote();
assert(computedParcelFee === 26, `Master DB parcel tariff edit (objBase=16, objPerKg=4) syncs to Traveller recalcParcelQuote ($${computedParcelFee.toFixed(2)} === $26.00)`);

const coPricing = companyApp.getRoutePricing('Inter Africa', 'Harare', 'Bulawayo');
assert(coPricing.passenger.Adult === 25 && coPricing.parcel.docPrice === 7, "Master DB tariff edit syncs to Bus Company Portal getRoutePricing()");

// =============================================================================
// SUITE 4: ADMIN COMPANY SUSPENSION -> TRAVELLER PORTAL FILTERING + PRIVATE HIRE
// =============================================================================
console.log("\n--- SUITE 4: Master Admin Company Suspension -> Traveller Filtering & Private Hire ---");

travelerApp.openPrivateHire();
travelerApp.phSetStep(5);
const phInitialHtml = document.getElementById('traveler-private-hire-container').innerHTML;
assert(phInitialHtml.includes('Inter Africa') && !phInitialHtml.includes('<option value="operators">') && !phInitialHtml.includes('<option value="timetables">'),
    "Private Hire operator dropdown lists real registered Bus Companies (never COMPANY_DB schema keys like 'operators'/'timetables')");

// Suspend CAG Tours in Admin Company Registry
const allComps = adminApp.loadCompanies();
if (!allComps['CAG Tours']) {
    allComps['CAG Tours'] = { name: 'CAG Tours', operatingCoaches: 'CAG Tours', status: 'Active' };
}
allComps['CAG Tours'].status = 'Suspended';
adminApp.saveCompanies(allComps);

assert(app.isCompanySuspended('CAG Tours') === true, "app.isCompanySuspended('CAG Tours') returns true when suspended in Admin Portal");

travelerApp.openNewJourney({ origin: 'Harare', destination: 'Bulawayo' });
travelerApp.newJourneyDraft.step = 3;
travelerApp.renderNewJourneyScreen();
const step3SuspendedHtml = document.getElementById('traveler-new-journey-container').innerHTML;
assert(!step3SuspendedHtml.includes('CAG Tours'), "Suspended company ('CAG Tours') is hidden from Traveller New Journey Step 3 Coach Table");

travelerApp.openPrivateHire();
const phSuspendedHtml = document.getElementById('traveler-private-hire-container').innerHTML;
assert(!phSuspendedHtml.includes('<option value="CAG Tours">'), "Suspended company ('CAG Tours') is hidden from Traveller Private Hire operator dropdown");

// Re-activate CAG Tours and verify immediate restoration
allComps['CAG Tours'].status = 'Active';
adminApp.saveCompanies(allComps);
assert(app.isCompanySuspended('CAG Tours') === false, "Re-activating 'CAG Tours' in Admin Portal immediately lifts suspension");

// =============================================================================
// SUITE 5: TRAVELLER BOOKING -> OPERATOR T1/T2, SEARCH, COMPANY REVENUE, ADMIN & RECIPIENT SYNC
// =============================================================================
console.log("\n--- SUITE 5: Traveller Booking -> Operator Manifest, Company Sales, Admin & Recipient Sync ---");

// Reset transactional stores for deterministic ledger math (keep 1 Completed seed so ensureSeedData doesn't re-seed)
localStorage.setItem('travelwise_v3_bookings', JSON.stringify([
    { ticketId: 'TW-HIST-001', ownerUsername: 'demo_traveler', coach: 'ZUPCO', origin: 'Harare', destination: 'Mutare', totalPaid: 15, status: 'Completed' }
]));
localStorage.setItem('travelwise_v3_parcels', JSON.stringify([]));
localStorage.setItem('travelwise_v3_private_hires', JSON.stringify([]));
travelerApp.syncPlatformDatabases();

// Verify Operator Mod fractional occupancy constants remain untouched before & after sync
const t1Before = authApp.tripDatabase['Harare to Bulawayo']['T1'];
const t2Before = authApp.tripDatabase['Harare to Bulawayo']['T2'];
assert(t1Before.totalPassengers === 64 && t2Before.totalPassengers === 52, "Operator Harare->Bulawayo T1 (64/65) and T2 (52/65) fractional occupancy baselines intact");

// Book a ticket via 'Buy for other (Individual)' targeting @sarah_ndlovu on morning T1 slot ('06:15 AM')
travelerApp.openNewJourney({ origin: 'Harare', destination: 'Bulawayo', coach: 'Inter Africa' });
travelerApp.setNewJourneyPurchaseMode('other');
travelerApp.newJourneyDraft.travelDate = '2026-11-20';
travelerApp.newJourneyDraft.otherPassenger = {
    name: 'Sarah Ndlovu',
    age: '26',
    gender: 'Female',
    idNumber: '63-998877-B-12',
    tier: 'Adult',
    username: '@sarah_ndlovu',
    phone: '+263 77 555 1212'
};
travelerApp.newJourneyDraft.selectedCoach = 'Inter Africa';
travelerApp.newJourneyDraft.selectedTime = '06:15 AM';
travelerApp.newJourneyDraft.paymentMethod = 'EcoCash USD';
travelerApp.confirmNewJourneyBooking();

const scheduledAfterBuy = travelerApp.getScheduledBookings();
assert(scheduledAfterBuy.length === 1, "New Journey checkout persisted 1 Scheduled ticket to travelwise_v3_bookings");
const bookedTicket = scheduledAfterBuy[0];

// 5A. Verify Operator T1 Manifest Sync
const t1SyncedPass = authApp.tripDatabase['Harare to Bulawayo']['T1'].passengers.find(p => p.ticket === bookedTicket.ticketId);
assert(Boolean(t1SyncedPass), "Morning Harare->Bulawayo booking synced into authApp.tripDatabase['Harare to Bulawayo']['T1'].passengers");
assert(t1SyncedPass && typeof t1SyncedPass.age === 'number' && t1SyncedPass.gender === 'Female', "Synced Operator passenger entry preserves numeric age and valid gender for demographic counters");
assert(authApp.tripDatabase['Harare to Bulawayo']['T1'].totalPassengers === 64, "Syncing live bookings does NOT overwrite verified Operator T1 fractional occupancy (64/65)");

// 5B. Verify Operator Global Search View Sync
const opSearchHtml = authApp.renderOperatorSearchView();
assert(opSearchHtml.includes(bookedTicket.ticketId) && opSearchHtml.includes('Sarah Ndlovu'), "Operator Search View displays live Traveller booking by Ticket ID & Passenger Name");

// 5C. Verify Bus Company Monitoring -> Ticket Sales Live Revenue Ledger
companyApp._activeCompanyOverride = 'Inter Africa';
companyApp.showMonitoringTab('ticket-sales');
const coSalesHtml = document.getElementById('monitoring-sub-area').innerHTML;
assert(coSalesHtml.includes('LIVE PASSENGER TICKETS') && coSalesHtml.includes('$25.00'), "Bus Company Ticket Sales ledger displays live Traveller ticket revenue ($25.00)");

// 5D. Verify Admin Customer Support Portal -> Global Ticket Database
adminApp.showSupportTab('ticket-db');
const adminTicketHtml = document.getElementById('support-content-area').innerHTML;
assert(adminTicketHtml.includes(bookedTicket.ticketId) && adminTicketHtml.includes('EcoCash USD'), "Admin Support Ticket Database displays live ticket with payment channel ('EcoCash USD')");

// 5E. Verify Recipient (@sarah_ndlovu) Cross-User Visibility & Notification Sync
const origUser = authApp.currentUser;
authApp.currentUser = { username: 'sarah_ndlovu', fullName: 'Sarah Ndlovu', role: 'Traveler' };
const sarahBookings = travelerApp.getUserBookings();
const sarahNotifs = travelerApp.getUserNotifications();
assert(sarahBookings.some(b => b.ticketId === bookedTicket.ticketId), "Recipient user (@sarah_ndlovu) sees ticket bought for her in her own Scheduled Journeys");
assert(sarahNotifs.some(n => n.title.includes(bookedTicket.ticketId)), "Recipient user (@sarah_ndlovu) receives targeted booking notification in her Notification Center");

// Recipient activates ticket as her Current Journey
travelerApp.activateBookingAsCurrentJourney(bookedTicket.ticketId);
assert(travelerApp.getCurrentActiveJourney()?.ticketId === bookedTicket.ticketId, "Recipient user (@sarah_ndlovu) can activate gifted booking as her Current Active Journey");
authApp.currentUser = origUser;

// =============================================================================
// SUITE 6: TRAVELLER PARCEL, IN-TRANSIT FOOD ORDER & PRIVATE HIRE SYNC
// =============================================================================
console.log("\n--- SUITE 6: Parcel Waybill, Food Order & Private Hire Cross-Portal Sync ---");

// 6A. Parcel Waybill -> Operator T1 Parcel Manifest & Company Ticket Sales
travelerApp.openSendParcel();
document.getElementById('pcl-origin').value = 'Harare';
document.getElementById('pcl-dest').value = 'Bulawayo';
document.getElementById('pcl-coach').value = 'Inter Africa';
document.getElementById('pcl-category').value = 'Gadgets';
document.getElementById('pcl-weight').value = '2.5';
document.getElementById('pcl-receiver-name').value = 'BlessingSibanda';
travelerApp.submitParcelBooking();

const latestParcel = JSON.parse(localStorage.getItem('travelwise_v3_parcels'))[0];
const t1SyncedParcel = authApp.tripDatabase['Harare to Bulawayo']['T1'].parcels.find(p => p.id === `#${latestParcel.waybillId}` || p.id === latestParcel.waybillId);
assert(Boolean(t1SyncedParcel) && t1SyncedParcel.recipient.includes('BlessingSibanda'), "Traveller Parcel Waybill syncs into Operator T1 Parcel Manifest");

companyApp.showMonitoringTab('ticket-sales');
const coAfterParcelHtml = document.getElementById('monitoring-sub-area').innerHTML;
assert(coAfterParcelHtml.includes('$26.00') && coAfterParcelHtml.includes('1 Dispatched Waybills'),
    "Bus Company Ticket Sales ledger aggregates new Parcel Waybill ($26.00 across 1 waybill with clean slate)");

// 6B. In-Transit Food Order -> Operator Food Orders Console
travelerApp.activateBookingAsCurrentJourney(bookedTicket.ticketId);
travelerApp.adjustFoodCart('FOOD-01', 1);
document.getElementById('food-order-stop').value = 'Gweru Transit Stop';
document.getElementById('food-order-payment').value = 'EcoCash USD';
travelerApp.submitInTransitFoodOrder();

const latestFood = JSON.parse(localStorage.getItem('travelwise_v3_food_orders'))[0];
const opFoodHtml = authApp.renderOperatorFoodView();
assert(opFoodHtml.includes(latestFood.orderId) && opFoodHtml.includes('Sarah Ndlovu'), "Traveller In-Transit Food Order syncs directly into Operator Food Pre-Orders Console");

// 6C. Private Hire Request -> Bus Company Charter Revenue Ledger
travelerApp.openPrivateHire();
document.getElementById('ph-company').value = 'Inter Africa';
document.getElementById('ph-category').value = 'Bus + 2-Ton Trailer Combo';
document.getElementById('ph-days').value = '3';
travelerApp.submitPrivateHireRequest();

companyApp.showMonitoringTab('ticket-sales');
const coAfterHireHtml = document.getElementById('monitoring-sub-area').innerHTML;
assert(coAfterHireHtml.includes('$1500.00') && coAfterHireHtml.includes('1 Charter Bookings'),
    "Traveller Private Hire Charter ($1,500.00 across 1 charter with clean slate) syncs into Bus Company Ledger");

// =============================================================================
// SUITE 7: RESCHEDULING (T1 -> T2 MOVE), TICKET RESALE & CANCELLATION / ADMIN REFUND SYNC
// =============================================================================
console.log("\n--- SUITE 7: Rescheduling (T1->T2), Ticket Resale & Cancellation Sync ---");

// 7A. Reschedule ticket from morning ('06:15 AM' -> T1) to afternoon ('04:45 PM' -> T2)!
travelerApp.openRescheduling(bookedTicket.ticketId);
document.getElementById('resched-ticket-select').value = bookedTicket.ticketId;
document.getElementById('resched-new-date').value = '2026-11-24';
document.getElementById('resched-new-coach').value = 'Inter Africa';
document.getElementById('resched-new-time').value = '04:45 PM';
travelerApp.submitJourneyReschedule();

const inT1AfterResched = authApp.tripDatabase['Harare to Bulawayo']['T1'].passengers.some(p => p.ticket === bookedTicket.ticketId);
const inT2AfterResched = authApp.tripDatabase['Harare to Bulawayo']['T2'].passengers.some(p => p.ticket === bookedTicket.ticketId);
assert(!inT1AfterResched && inT2AfterResched, "Rescheduling departure from '06:15 AM' to '04:45 PM' removes passenger from Operator T1 and adds her to Operator T2!");

// 7B. Ticket Resale / Peer-to-Peer Ownership Transfer (@tafadzwa_moyo)
travelerApp.openTicketResale(bookedTicket.ticketId);
document.getElementById('resale-ticket-select').value = bookedTicket.ticketId;
document.getElementById('resale-recipient-username').value = 'tafadzwa_moyo';
document.getElementById('resale-recipient-name').value = 'Tafadzwa Moyo';
document.getElementById('resale-recipient-phone').value = '+263 77 411 9082';
travelerApp.submitTicketResaleTransfer();

const t2ResoldPass = authApp.tripDatabase['Harare to Bulawayo']['T2'].passengers.find(p => p.ticket === bookedTicket.ticketId);
assert(t2ResoldPass && t2ResoldPass.name === 'Tafadzwa Moyo', "Ticket Resale updates passenger name on Operator T2 Manifest to 'Tafadzwa Moyo'");

companyApp.showMonitoringTab('ticket-sales');
assert(document.getElementById('monitoring-sub-area').innerHTML.includes('$25.00') && document.getElementById('monitoring-sub-area').innerHTML.includes('1 Resold ($0 loss)'),
    "Ticket Resale preserves 100% of Bus Company ticket revenue ($25.00 unchanged, $0.00 refund loss)");

// Switch to @tafadzwa_moyo to cancel the resold ticket, then test Admin Force-Refund on a 2nd ticket
authApp.currentUser = { username: 'tafadzwa_moyo', fullName: 'Tafadzwa Moyo', role: 'Traveler' };
const tafadzwaNotifs = travelerApp.getUserNotifications();
assert(tafadzwaNotifs.some(n => n.title.includes(bookedTicket.ticketId)), "Ticket Resale delivers targeted transfer notification to new owner (@tafadzwa_moyo)");

travelerApp.openCancellationRefund(bookedTicket.ticketId);
document.getElementById('cancel-ticket-select').value = bookedTicket.ticketId;
document.getElementById('cancel-refund-channel').value = 'EcoCash USD Wallet';
document.getElementById('cancel-reason-input').value = 'Trip postponed';
travelerApp.submitCancellationAndRefund();

const inT2AfterCancel = authApp.tripDatabase['Harare to Bulawayo']['T2'].passengers.some(p => p.ticket === bookedTicket.ticketId);
assert(!inT2AfterCancel, "Cancelling ticket immediately removes passenger from active Operator T2 Manifest");

const opSearchAfterCancel = authApp.renderOperatorSearchView();
assert(opSearchAfterCancel.includes('CANCELLED'), "Operator Global Search marks cancelled ticket status as CANCELLED");

adminApp.showSupportTab('refund-portal');
assert(document.getElementById('support-content-area').innerHTML.includes(bookedTicket.ticketId), "Traveller cancellation & refund claim appears in Admin Refund Portal");

// Restore demo_traveler & test Admin Force-Refund Override syncing back to Traveller & Operator
authApp.currentUser = origUser;
travelerApp.openNewJourney({ origin: 'Harare', destination: 'Bulawayo', coach: 'Inter Africa' });
travelerApp.setNewJourneyPurchaseMode('self');
travelerApp.newJourneyDraft.selectedCoach = 'Inter Africa';
travelerApp.newJourneyDraft.selectedTime = '06:15 AM';
travelerApp.confirmNewJourneyBooking();

const secondTicket = travelerApp.getScheduledBookings()[0];
assert(authApp.tripDatabase['Harare to Bulawayo']['T1'].passengers.some(p => p.ticket === secondTicket.ticketId), "Second ticket synced to Operator T1 before Admin Force-Refund");

adminApp.executeRefundOverride(secondTicket.ticketId, secondTicket.passengerName, secondTicket.totalPaid, secondTicket.coach, 'Operator Mechanical Delay');
assert(travelerApp.getAllBookings().find(b => b.ticketId === secondTicket.ticketId).status === 'Cancelled', "Admin executeRefundOverride() marks ticket as 'Cancelled' in Traveller bookings store");
assert(!authApp.tripDatabase['Harare to Bulawayo']['T1'].passengers.some(p => p.ticket === secondTicket.ticketId), "Admin executeRefundOverride() removes cancelled ticket from Operator T1 Manifest");

// =============================================================================
// SUITE 8: ACCOUNT SETTINGS <-> USERS REGISTRY & MASTER DB BACKUP/SYNC
// =============================================================================
console.log("\n--- SUITE 8: Account Settings <-> Users Registry & Master Backup Full Ledger Sync ---");

document.getElementById('acc-fullname').value = 'Tendai Chikowore';
document.getElementById('acc-phone').value = '+263 78 900 4455';
document.getElementById('acc-email').value = 'tendai.c@travelwise.co.zw';
document.getElementById('acc-nok').value = 'Rudo Chikowore (+263 71 222 3333)';
travelerApp.saveAccountSettings();

const persistedUsers = JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
assert(persistedUsers['demo_traveler'] && persistedUsers['demo_traveler'].name === 'Tendai Chikowore' && persistedUsers['demo_traveler'].phone === '+263 78 900 4455',
    "Account Settings save syncs updated profile to master USERS_KEY ('travelwise_v3_users') for Login & Master DB Users Sheet");

// Verify Master DB Full JSON Backup includes all transactional ledgers
authApp.currentUser = { username: 'admin', role: 'Master Admin', name: 'Master Admin' };
masterDbApp.downloadMasterBackup();
const parsedBackup = JSON.parse(lastBlobContent);
assert(
    parsedBackup &&
    Array.isArray(parsedBackup.bookings) &&
    Array.isArray(parsedBackup.parcels) &&
    Array.isArray(parsedBackup.food_orders) &&
    Array.isArray(parsedBackup.private_hires) &&
    Array.isArray(parsedBackup.refunds) &&
    Array.isArray(parsedBackup.resales),
    "Master DB downloadMasterBackup() exports all 6 live transactional stores alongside routes, timetables, companies & users"
);

masterDbApp.forceSyncAll();
assert(authApp.tripDatabase['Harare to Bulawayo']['T1'].parcels.some(p => p.id === `#${latestParcel.waybillId}` || p.id === latestParcel.waybillId),
    "masterDbApp.forceSyncAll() re-indexes caches and preserves live Traveller -> Operator synchronization");

// =============================================================================
// FINAL REPORT
// =============================================================================
console.log("\n================================================================================");
console.log(`   CROSS-PORTAL SYNC AUDIT SUMMARY: ${passed} / ${passed + failed} CHECKS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log("================================================================================");

if (failed > 0) {
    process.exit(1);
}
