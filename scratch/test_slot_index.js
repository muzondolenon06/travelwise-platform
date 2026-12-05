const fs = require('fs');
let code = fs.readFileSync('master_db.js', 'utf8');

const target1 = "const itemPayload = encodeURIComponent(JSON.stringify(cleanItem));";
const repl1 = "if (!this._renderedSlots) this._renderedSlots = []; const slotIdx = this._renderedSlots.push(cleanItem) - 1;";

const target2 = 'masterDbApp.openEditModal(\'timetable\', \'${itemPayload}\')';
const repl2 = 'masterDbApp.openEditModal(\'timetable\', ${slotIdx})';

const target3 = 'masterDbApp.deleteRecord(\'timetable\', \'${itemPayload}\')';
const repl3 = 'masterDbApp.deleteRecord(\'timetable\', ${slotIdx})';

code = code.replace(target1, repl1).replace(target2, repl2).replace(target3, repl3);

const dummyEl = { classList: { toggle: () => {}, add: () => {}, remove: () => {} }, innerHTML: '', style: {}, appendChild: () => {}, scrollIntoView: () => {} };
global.document = { getElementById: () => dummyEl, querySelectorAll: () => [], createElement: () => dummyEl };
global.localStorage = { getItem: () => null, setItem: () => {} };
eval(fs.readFileSync('database.js', 'utf8').replace('const LOCAL_DB', 'global.LOCAL_DB').replace('const CROSSBORDER_DB', 'global.CROSSBORDER_DB').replace('const COMPANY_DB', 'global.COMPANY_DB'));
eval(fs.readFileSync('admin.js', 'utf8').replace('const adminApp', 'global.adminApp'));
eval(fs.readFileSync('auth.js', 'utf8').replace('const authApp', 'global.authApp'));
eval(fs.readFileSync('company.js', 'utf8').replace('const companyApp', 'global.companyApp'));
eval(code.replace('var masterDbApp', 'global.masterDbApp'));
authApp.currentUser = { username: 'admin', role: 'Admin' };
masterDbApp.init();

masterDbApp.pageSize = 50;
let t0 = Date.now();
masterDbApp.renderTimetablesSheet(dummyEl);
console.log('With slotIdx HTML length: ' + dummyEl.innerHTML.length + ' chars in ' + (Date.now() - t0) + 'ms');
