const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const UPLOAD_APP = 'C:/Users/hp/.gemini/antigravity/brain/4c78e54c-a1ae-4411-ac79-794773fb5280/.user_uploaded/media_1794208540298_be549899.js';
const UPLOAD_COMP = 'C:/Users/hp/.gemini/antigravity/brain/4c78e54c-a1ae-4411-ac79-794773fb5280/.user_uploaded/media_1794208540510_2c47c432.js';
const UPLOAD_HTML = 'C:/Users/hp/.gemini/antigravity/brain/4c78e54c-a1ae-4411-ac79-794773fb5280/.user_uploaded/media_1794208540406_e91d4ac7.html';
const UPLOAD_CSS = 'C:/Users/hp/.gemini/antigravity/brain/4c78e54c-a1ae-4411-ac79-794773fb5280/.user_uploaded/media_1794208540332_536ba711.css';
const BASE_APP = 'C:/Users/hp/Desktop/Travelwise updates/app.js';
const BASE_COMP = 'C:/Users/hp/Desktop/Travelwise updates/company.js';

console.log('--- Starting Clean Private Hire System Integration ---');

// Restore clean app.js and company.js from baseline first
fs.copyFileSync(BASE_APP, path.join(ROOT, 'app.js'));
fs.copyFileSync(BASE_COMP, path.join(ROOT, 'company.js'));
console.log('[OK] Reset app.js and company.js to clean baseline');

// 1. UPDATE index.html
const indexPath = path.join(ROOT, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');

// Ensure nav-private-hire in nav-links
if (!indexHtml.includes('id="nav-private-hire"')) {
    const navLinksTarget = '<div class="nav-links">';
    const navLinksReplacement = '<div class="nav-links">\n' +
        '            <button onclick="app.showScreen(\'home-screen\')">Home</button>\n' +
        '            <button id="nav-private-hire" onclick="travelerApp.openPrivateHire(true)">Private Hire</button>\n' +
        '            <button onclick="app.showScreen(\'map-view-screen\')">Map Viewer</button>\n' +
        '            <button id="nav-db-editor" onclick="app.showScreen(\'admin-database-screen\')">Database Editor</button>';
    indexHtml = indexHtml.replace(navLinksTarget, navLinksReplacement);
    console.log('[OK] Added #nav-private-hire to index.html nav-links');
}

// Ensure Private Hire card in company dashboard
if (!indexHtml.includes("companyApp.showSection('private-hire')")) {
    const cardTarget = '<div class="glass-card" style="text-align:center; padding:20px; cursor:pointer;" onclick="companyApp.showSection(\'monitoring\')">\n' +
        '                <div style="font-size:30px; margin-bottom:10px;">📈</div>\n' +
        '                <h3>Journey Monitoring</h3>\n' +
        '            </div>';
    const cardReplacement = cardTarget + '\n' +
        '            <div class="glass-card" style="text-align:center; padding:20px; cursor:pointer;" onclick="companyApp.showSection(\'private-hire\')">\n' +
        '                <div style="font-size:30px; margin-bottom:10px;">📋</div>\n' +
        '                <h3>Private Hire Requests</h3>\n' +
        '            </div>';
    indexHtml = indexHtml.replace(cardTarget, cardReplacement);
    console.log('[OK] Added Private Hire Requests card to company dashboard in index.html');
}
fs.writeFileSync(indexPath, indexHtml, 'utf8');

// 2. UPDATE company.js
const compPath = path.join(ROOT, 'company.js');
let compJs = fs.readFileSync(compPath, 'utf8');
const upComp = fs.readFileSync(UPLOAD_COMP, 'utf8');

if (!compJs.includes("sectionId === 'private-hire'")) {
    const phTargetStart = "else if (sectionId === 'private-hire') {";
    const p1 = upComp.indexOf(phTargetStart);
    const p2 = upComp.lastIndexOf("area.innerHTML = contentHTML;");
    const phSectionCode = upComp.substring(p1, p2).trim();

    const anchor = "area.innerHTML = contentHTML;";
    const insPos = compJs.indexOf(anchor);
    compJs = compJs.substring(0, insPos) + phSectionCode + '\n\n        ' + compJs.substring(insPos);
    console.log('[OK] Injected private-hire section into companyApp.showSection()');
}

if (!compJs.includes("respondToHire(hireId, action)")) {
    const rStart = "respondToHire(hireId, action) {";
    const rEnd = "isAdminDelegated: false,";
    const rp1 = upComp.indexOf(rStart);
    const rp2 = upComp.indexOf(rEnd, rp1);
    const respondCode = upComp.substring(rp1, rp2).trim();

    const insAnchor2 = "isAdminDelegated: false,";
    const insPos2 = compJs.indexOf(insAnchor2);
    compJs = compJs.substring(0, insPos2) + respondCode + '\n\n    ' + compJs.substring(insPos2);
    console.log('[OK] Injected respondToHire() into companyApp');
}
fs.writeFileSync(compPath, compJs, 'utf8');

// 3. UPDATE styles.css
const cssPath = path.join(ROOT, 'styles.css');
let cssText = fs.readFileSync(cssPath, 'utf8');
const upCss = fs.readFileSync(UPLOAD_CSS, 'utf8');

if (!cssText.includes('.ph-wrapper')) {
    const cssHeader = '/* =========================================================================\n   PRIVATE HIRE UI — 4-SECTION WIZARD & MATCHING CATALOG STYLES';
    const cssStart = upCss.indexOf(cssHeader);
    if (cssStart !== -1) {
        const phCssBlock = upCss.substring(cssStart).trim();
        cssText = cssText.trim() + '\n\n' + phCssBlock + '\n';
        fs.writeFileSync(cssPath, cssText, 'utf8');
        console.log('[OK] Injected Private Hire CSS rules into styles.css');
    } else {
        console.error('[ERR] Could not find Private Hire CSS header in uploaded styles.css');
    }
} else {
    console.log('[INFO] .ph-wrapper already in styles.css');
}

// 4. UPDATE app.js
const appPath = path.join(ROOT, 'app.js');
let appJs = fs.readFileSync(appPath, 'utf8');
const upApp = fs.readFileSync(UPLOAD_APP, 'utf8');

if (!appJs.includes('phState: null')) {
    const upPhStart = upApp.indexOf('// REQUIREMENT 7: PRIVATE HIRE — 4-SECTION WIZARD & OPERATOR MATCHING');
    const upPhHeader = upApp.lastIndexOf('// =========================================================================', upPhStart);
    const upPhEnd = upApp.indexOf('// REQUIREMENT 8: JOURNEY CANCELLATION AND REFUND', upPhStart);
    const upPhEndHeader = upApp.lastIndexOf('// =========================================================================', upPhEnd);

    let phCode = upApp.substring(upPhHeader, upPhEndHeader).trim();

    // Ensure safety check in phSubmitFormalRequest
    phCode = phCode.replace(
        'phSubmitFormalRequest() {\n        const s = this.phState;',
        () => 'phSubmitFormalRequest() {\n        if (!this.phState) this.phInitState();\n        const s = this.phState;'
    );

    // Ensure syncPlatformDatabases() is called on new hire
    phCode = phCode.replace(
        'this.saveJSON(TRAVELER_HIRE_KEY, hires);\n\n        this.phState.lastSubmittedHire',
        () => 'this.saveJSON(TRAVELER_HIRE_KEY, hires);\n        this.syncPlatformDatabases();\n\n        this.phState.lastSubmittedHire'
    );

    // Add recalcPrivateHireQuote helper for backward compatibility
    const recalcHelper = [
        'recalcPrivateHireQuote() {',
        "        const cat = document.getElementById('ph-category')?.value || 'Luxury 65-Seater Coach';",
        "        const days = parseInt(document.getElementById('ph-days')?.value, 10) || 1;",
        '        const rates = {',
        "            'Luxury 65-Seater Coach': 450,",
        "            'Standard 75-Seater Bus': 380,",
        "            'Semi-Luxury 60-Seater Coach': 400,",
        "            'Luggage Cargo Trailer (Double-Axle)': 120,",
        "            'Heavy Equipment Trailer (Triple-Axle)': 180",
        '        };',
        '        const total = (rates[cat] || 450) * days;',
        "        const el = document.getElementById('ph-est-quote');",
        "        if (el) el.textContent = '$' + total.toFixed(2);",
        '        return total;',
        '    },'
    ].join('\n');

    phCode = phCode.replace('submitPrivateHireRequest() {', () => recalcHelper + '\n\n    submitPrivateHireRequest() {');

    // Target the old placeholder in workspace app.js
    const wsPhStart = appJs.indexOf('// REQUIREMENT 7: PRIVATE HIRE (PLACEHOLDER INTERFACE — BUSES & TRAILERS)');
    const wsPhHeader = appJs.lastIndexOf('// =========================================================================', wsPhStart);
    const wsPhEnd = appJs.indexOf('// REQUIREMENT 8: JOURNEY CANCELLATION AND REFUND', wsPhStart);
    const wsPhEndHeader = appJs.lastIndexOf('// =========================================================================', wsPhEnd);

    appJs = appJs.substring(0, wsPhHeader) + phCode + '\n\n    ' + appJs.substring(wsPhEndHeader);
    fs.writeFileSync(appPath, appJs, 'utf8');
    console.log('[OK] Injected Private Hire 4-Section Wizard into travelerApp in app.js');
} else {
    console.log('[INFO] phState already present in app.js');
}

console.log('--- Merge complete! ---');
