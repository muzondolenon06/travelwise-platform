/**
 * Automated Verification Suite for TravelWise Social & Comms Module (social.js)
 * Verifies:
 *  1. Instagram-Style Transport Provider Update Posts & 24h Stories (Pulse Feed)
 *  2. Journey-Specific Group Chats (Coach Lounge)
 *  3. Direct Passenger <-> Bus Operator Messaging & Complaint / Issue Reporting
 *  4. Integration across Traveler UI, Operator Portal, and Bus Company Dashboard
 */

const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("   STARTING TRAVELWISE SOCIAL & IN-TRANSIT COMMS VERIFICATION SUITE");
console.log("================================================================================\n");

// Mock Browser & DOM Environment
const localStorageData = {};
global.localStorage = {
    getItem: (k) => (k in localStorageData ? localStorageData[k] : null),
    setItem: (k, v) => { localStorageData[k] = String(v); },
    removeItem: (k) => { delete localStorageData[k]; },
    clear: () => { Object.keys(localStorageData).forEach(k => delete localStorageData[k]); }
};

global._elements = {};
function makeElement(id) {
    return {
        id,
        value: '',
        innerHTML: '',
        textContent: '',
        innerText: '',
        style: {},
        dataset: {},
        classList: {
            _set: new Set(['active']),
            add(c) { this._set.add(c); },
            remove(c) { this._set.delete(c); },
            contains(c) { return this._set.has(c); }
        },
        appendChild() {},
        remove() {},
        focus() {}
    };
}

global.document = {
    body: {
        appendChild: (el) => { global._elements[el.id] = el; }
    },
    createElement: (tag) => makeElement('created-' + tag),
    getElementById: (id) => {
        if (!global._elements[id]) {
            global._elements[id] = makeElement(id);
        }
        return global._elements[id];
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
};
global.window = global;
global.alert = () => {};

// Load Project Scripts
const databaseJs = fs.readFileSync(path.join(__dirname, '../database.js'), 'utf8');
const adminJs = fs.readFileSync(path.join(__dirname, '../admin.js'), 'utf8');
const authJs = fs.readFileSync(path.join(__dirname, '../auth.js'), 'utf8');
const companyJs = fs.readFileSync(path.join(__dirname, '../company.js'), 'utf8');
const masterDbJs = fs.readFileSync(path.join(__dirname, '../master_db.js'), 'utf8');
const socialJs = fs.readFileSync(path.join(__dirname, '../social.js'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');

eval(databaseJs.replace('const LOCAL_DB', 'global.LOCAL_DB').replace('const CROSSBORDER_DB', 'global.CROSSBORDER_DB').replace('const COMPANY_DB', 'global.COMPANY_DB'));
eval(adminJs.replace('const adminApp', 'global.adminApp'));
eval(authJs.replace('const authApp', 'global.authApp'));
eval(companyJs.replace('const companyApp', 'global.companyApp'));
eval(masterDbJs.replace('var masterDbApp', 'global.masterDbApp'));
eval(socialJs.replace('const socialApp', 'global.socialApp'));
eval(appJs.replace('const app =', 'global.app =').replace('const travelerApp =', 'global.travelerApp ='));

let passed = 0;
let failed = 0;

function assert(cond, label, detail = '') {
    if (cond) {
        console.log(`[PASS] ${label}`);
        passed++;
    } else {
        console.error(`[FAIL] ${label}${detail ? ' -> ' + detail : ''}`);
        failed++;
    }
}

// Initialize
socialApp.init();

// ---------------------------------------------------------------------------
// TEST 1: Goal 1 — Transport Service Provider Feed & 24h Stories
// ---------------------------------------------------------------------------
console.log("\n--- TEST 1: Instagram-Style Transport Service Provider Feed & 24h Stories ---");
const initialPosts = socialApp.getPosts();
assert(Array.isArray(initialPosts) && initialPosts.length >= 4, "Seeded provider update posts loaded (>= 4 posts)");
assert(initialPosts.some(p => p.company === 'Inter Africa'), "Inter Africa update post exists");
assert(initialPosts.some(p => p.company === 'Eagle Liner'), "Eagle Liner update post exists");

const initialStories = socialApp.getStories();
assert(Array.isArray(initialStories) && initialStories.length >= 4, "Seeded 24-hour provider stories loaded");

// Like & Double-Tap Like
const firstPostId = initialPosts[0].id;
const likesBefore = initialPosts[0].likes;
const toggled = socialApp.toggleLike(firstPostId);
assert(toggled.likedByMe === true && toggled.likes === likesBefore + 1, "toggleLike increments likes and sets likedByMe=true");

// Bookmark / Save
const savedPost = socialApp.toggleSave(firstPostId);
assert(savedPost.savedByMe === true, "toggleSave bookmarks post");

// Add Comment
const addedCmt = socialApp.addComment(firstPostId, "Confirming smooth boarding in Harare!", "Rudo Ndlovu", "Passenger • Seat 2B");
assert(addedCmt && addedCmt.text === "Confirming smooth boarding in Harare!", "addComment appends passenger comment to provider post");

// Bus Company Publishes New Post & Story
const newCoPost = socialApp.createProviderPost({
    company: 'Inter Africa',
    routeTag: 'Harare ➔ Victoria Falls',
    alertType: '✨ NEW NIGHT EXPRESS',
    mediaBannerTitle: 'NEW 20:00 NIGHT SLEEPER SERVICE LAUNCHED',
    caption: 'Direct Harare to Victoria Falls luxury coach now open for bookings.'
});
assert(newCoPost && newCoPost.company === 'Inter Africa', "Bus Company can publish new update post to feed");
assert(socialApp.getPosts()[0].id === newCoPost.id, "Newly published post appears at top of Traveler Pulse feed");

const newStory = socialApp.createProviderStory({
    company: 'Inter Africa',
    routeTag: 'Harare ➔ Bulawayo (T1)',
    headline: 'Kadoma Stopover Reached On Time'
});
assert(newStory && newStory.headline.includes('Kadoma'), "Bus Company can publish 24h ephemeral story");

// Story Modal Lifecycle
socialApp.openStoryModal('Inter Africa');
assert(socialApp.activeStoryModal && socialApp.activeStoryModal.company === 'Inter Africa', "openStoryModal opens 24h story viewer for Inter Africa");
socialApp.stepStory(1);
socialApp.closeStoryModal();
assert(socialApp.activeStoryModal === null, "closeStoryModal closes active story viewer");

// ---------------------------------------------------------------------------
// TEST 2: Goal 2 — Journey-Specific Group Chats
// ---------------------------------------------------------------------------
console.log("\n--- TEST 2: Journey-Specific Group Chats (Active Journey Lounge) ---");
const rooms = socialApp.getJourneyRooms();
assert(rooms.some(r => r.roomId === 'ROOM-IA-D038-CT-T1'), "Active Journey Room ROOM-IA-D038-CT-T1 exists");
assert(rooms.some(r => r.roomId === 'ROOM-IA-D038-CT-T2'), "Return Journey Room ROOM-IA-D038-CT-T2 exists");

const roomT1 = socialApp.getActiveJourneyRoom('IA-D038-CT', 'T1');
const msgCountBefore = roomT1.messages.length;

// Passenger sends message to journey group chat
const paxMsg = socialApp.sendJourneyRoomMessage('ROOM-IA-D038-CT-T1', 'Hello fellow travelers on T1! How far to Gweru?', {
    sender: 'Rudo Ndlovu',
    role: 'passenger',
    seat: 'Seat 2B'
});
assert(paxMsg && paxMsg.role === 'passenger', "Passenger can post message in active journey group chat");
assert(socialApp.getActiveJourneyRoom('IA-D038-CT', 'T1').messages.length === msgCountBefore + 1, "Journey room message count incremented");

// Operator / Driver posts a pinned announcement to the journey group chat
const crewMsg = socialApp.sendJourneyRoomMessage('ROOM-IA-D038-CT-T1', 'Approaching Kwekwe Terminus in 12 minutes.', {
    sender: 'Joseph Mpofu (Driver)',
    role: 'driver',
    seat: 'CAPTAIN',
    isPinned: true
});
const updatedRoomT1 = socialApp.getActiveJourneyRoom('IA-D038-CT', 'T1');
assert(crewMsg && crewMsg.isPinned === true, "Driver can post pinned announcement to journey group chat");
assert(updatedRoomT1.pinnedAnnouncement.includes('Approaching Kwekwe Terminus'), "Room pinnedAnnouncement banner updated with crew broadcast");

// ---------------------------------------------------------------------------
// TEST 3: Goal 3 — Direct Bus Operator Messaging & Complaint / Issue Desk
// ---------------------------------------------------------------------------
console.log("\n--- TEST 3: Direct Bus Operator Messaging & Complaint / Issue Desk ---");
const newComplaint = socialApp.createComplaint({
    busId: 'IA-D038-CT',
    tripId: 'T1',
    coach: 'Inter Africa',
    passengerName: 'Rudo Ndlovu',
    seat: '2B',
    ticketId: 'TW-TK-1001',
    category: '❄️ AC / Cabin Comfort',
    priority: 'High Priority',
    subject: 'USB charging port at Seat 2B needs reset',
    message: 'Hi Captain, the USB-C socket at row 2B is not supplying power.'
});
assert(newComplaint && newComplaint.status === 'Open', "Passenger can file a structured complaint/issue with status 'Open'");
assert(newComplaint.busId === 'IA-D038-CT' && newComplaint.seat === '2B', "Complaint auto-attaches busId IA-D038-CT and seat 2B");

// Operator replies directly to the passenger's complaint
const opReply = socialApp.sendComplaintMessage(newComplaint.issueId, 'Resetting the row 1-5 breaker switch from the dash now, please test in 30 seconds!', 'operator', 'Joseph Mpofu (Driver)');
const afterReply = socialApp.getComplaints().find(c => c.issueId === newComplaint.issueId);
assert(opReply && afterReply.messages.length === 2, "Bus Operator can reply directly in 1-to-1 complaint thread");
assert(afterReply.status === 'In Progress', "Operator reply automatically transitions complaint from 'Open' to 'In Progress'");

// Passenger replies back and Operator marks Resolved
socialApp.sendComplaintMessage(newComplaint.issueId, 'Working now, thank you Captain!', 'passenger');
const resolvedIssue = socialApp.updateComplaintStatus(newComplaint.issueId, 'Resolved');
assert(resolvedIssue && resolvedIssue.status === 'Resolved', "Operator can mark complaint status as 'Resolved'");

// ---------------------------------------------------------------------------
// TEST 4: UI Renderers Across Traveler, Operator, and Company Portals
// ---------------------------------------------------------------------------
console.log("\n--- TEST 4: UI Renderers Across Traveler, Operator & Company Portals ---");
socialApp.switchTravelerTab('feed');
const chatContainer = document.getElementById('traveler-chat-container');
assert(chatContainer.innerHTML.includes('Provider Pulse Feed'), "Traveler Social Hub renders Provider Pulse Feed tab");
assert(chatContainer.innerHTML.includes('24h Fleet Stories'), "Traveler Social Hub renders 24h Fleet Stories bar");

socialApp.switchTravelerTab('group');
assert(chatContainer.innerHTML.includes('LIVE JOURNEY GROUP CHAT'), "Traveler Social Hub renders Journey Group Chat tab");

socialApp.switchTravelerTab('operator');
assert(chatContainer.innerHTML.includes('Talk Directly to Bus Operator'), "Traveler Social Hub renders Talk to Bus Operator / Issue tab");

// Operator Portal Comms Console
socialApp.activeOperatorTab = 'complaints';
const opCommsHTML = authApp.renderOperatorChatView();
assert(opCommsHTML.includes('Passenger Issues & Complaints'), "Operator Portal renders Passenger Issues & Complaints console");
assert(opCommsHTML.includes(newComplaint.issueId), "Operator Portal displays newly filed passenger issue");

socialApp.activeOperatorTab = 'group';
const opGroupHTML = authApp.renderOperatorChatView();
assert(opGroupHTML.includes('Pin Announcement'), "Operator Portal renders Journey Group Chat with Pin Announcement control");

// Company Dashboard Social Studio
companyApp.showSection('social');
const coArea = document.getElementById('company-content-area');
assert(coArea.innerHTML.includes('Provider Social Feed Studio'), "Company Dashboard renders Provider Social Feed Studio & Passenger Comms");

console.log("\n================================================================================");
console.log(`   TEST SUMMARY: ${passed} / ${passed + failed} TESTS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log("================================================================================\n");

if (failed > 0) process.exit(1);
process.exit(0);
