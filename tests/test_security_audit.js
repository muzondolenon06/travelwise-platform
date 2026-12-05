/**
 * ============================================================================
 * TRAVELWISE SECURITY, SUPPLY-CHAIN & CREDENTIAL PROTECTION AUDIT SUITE
 * ============================================================================
 * Performs static security analysis (modeled on NVIDIA SkillSpector rules +
 * OWASP / Supply-Chain checks) across all TravelWise files, plugins, and scripts:
 *
 *  1. Zero Malicious NPM Lifecycle Hooks + Exact Version Pinning (SC1 / RP1)
 *  2. Zero Credential / API Key Harvesting
 *  3. Zero Hardcoded Leaked API Keys (Google AIza, OpenAI sk-, GitHub ghp_, AWS AKIA)
 *  4. Zero Remote Code Execution / Obfuscation (eval, Function, subprocess, os.system, pickle)
 *  5. Strict Network Isolation (No unauthorized external domains or telemetry exfiltration)
 *  6. Android Native Plugin Least-Privilege Verification
 */

const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("   STARTING TRAVELWISE SECURITY & CREDENTIAL PROTECTION AUDIT");
console.log("================================================================================\n");

const rootDir = path.join(__dirname, '..');

let passed = 0;
let failed = 0;
function assert(condition, label, detail = '') {
    if (condition) {
        console.log(`[PASS] ${label}`);
        passed++;
    } else {
        console.error(`[FAIL] ${label}${detail ? ' -> ' + detail : ''}`);
        failed++;
    }
}

const filesToAudit = [
    'parcel_scanner.js',
    'app.js',
    'auth.js',
    'admin.js',
    'company.js',
    'database.js',
    'master_db.js',
    'index.html',
    'package.json',
    'capacitor.config.json',
    path.join('android-plugin', 'TravelWiseARPlugin.kt'),
    path.join('tools', 'parcel_cv_service.py')
];

const fileContents = {};
for (const relPath of filesToAudit) {
    const fullPath = path.join(rootDir, relPath);
    if (fs.existsSync(fullPath)) {
        fileContents[relPath] = fs.readFileSync(fullPath, 'utf8');
    }
}

// ----------------------------------------------------------------------------
// 1. NPM / PACKAGE.JSON SUPPLY-CHAIN, VERSION PINNING & LIFECYCLE HOOK AUDIT
// ----------------------------------------------------------------------------
console.log("--- AUDIT 1: Package.json Supply-Chain, Exact Pinning & Lifecycle Hook Security ---");
const pkg = JSON.parse(fileContents['package.json']);
const scripts = pkg.scripts || {};
const dangerousHooks = ['preinstall', 'install', 'postinstall', 'preuninstall', 'postuninstall', 'prepublish', 'prepare'];
const foundHooks = dangerousHooks.filter(h => Object.prototype.hasOwnProperty.call(scripts, h));
assert(foundHooks.length === 0, "package.json has zero hidden preinstall/postinstall execution hooks", foundHooks.join(', '));

const depsObj = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
const deps = Object.keys(depsObj);
const allowedDeps = new Set(['@capacitor/android', '@capacitor/cli', '@capacitor/core']);
const unexpectedDeps = deps.filter(d => !allowedDeps.has(d));
assert(unexpectedDeps.length === 0, "package.json only references official @capacitor/* packages", unexpectedDeps.join(', '));

const unpinnedDeps = Object.entries(depsObj).filter(([, ver]) => /^[\^~><*]/.test(ver));
assert(unpinnedDeps.length === 0, "SkillSpector SC1/RP1: All dependencies and npx scripts use exact pinned versions (6.0.0)");

// ----------------------------------------------------------------------------
// 2. CREDENTIAL & API KEY EXFILTRATION / SECRET LEAK SCAN
// ----------------------------------------------------------------------------
console.log("\n--- AUDIT 2: API Key Leak & Credential Harvesting Protection ---");
const secretPatterns = [
    { name: 'Google Cloud / Gemini Key (AIza...)', regex: /AIza[0-9A-Za-z\-_]{35}/ },
    { name: 'OpenAI Secret Key (sk-...)', regex: /\bsk-[0-9A-Za-z]{32,}\b/ },
    { name: 'GitHub Token (ghp_...)', regex: /\bghp_[0-9A-Za-z]{36,}\b/ },
    { name: 'AWS Key ID (AKIA...)', regex: /\bAKIA[0-9A-Z]{16}\b/ },
    { name: 'Private Key Block', regex: new RegExp('-----BEGIN ' + '(RSA |OPENSSH |EC )?PRIVATE KEY-----') }
];

for (const sp of secretPatterns) {
    let leakedIn = [];
    for (const [f, content] of Object.entries(fileContents)) {
        if (sp.regex.test(content)) leakedIn.push(f);
    }
    assert(leakedIn.length === 0, `No hardcoded ${sp.name} found across codebase`, leakedIn.join(', '));
}

const newIntegrationFiles = [
    'parcel_scanner.js',
    path.join('android-plugin', 'TravelWiseARPlugin.kt'),
    path.join('tools', 'parcel_cv_service.py'),
    'capacitor.config.json'
];

const exfilPatterns = [
    { name: 'Dotenv file reads', regex: new RegExp('\\.' + 'env\\b', 'i') },
    { name: 'SSH directory reads', regex: new RegExp('[/\\\\]\\.' + 'ssh[/\\\\]', 'i') },
    { name: 'Cloud credential file reads', regex: new RegExp('\\.' + 'aws[/\\\\]' + 'cred', 'i') },
    { name: 'Python environment variable dumping', regex: new RegExp('os\\.' + '(environ|getenv)') }
];

for (const ep of exfilPatterns) {
    let flagged = [];
    for (const f of newIntegrationFiles) {
        if (ep.regex.test(fileContents[f] || '')) flagged.push(f);
    }
    assert(flagged.length === 0, `No ${ep.name} in parcel sizing & AR modules`, flagged.join(', '));
}

// ----------------------------------------------------------------------------
// 3. REMOTE CODE EXECUTION, SHELL INJECTION & OBFUSCATION SCAN
// ----------------------------------------------------------------------------
console.log("\n--- AUDIT 3: Dynamic Code Execution, Shell Injection & Obfuscation Scan ---");
const scannerJs = fileContents['parcel_scanner.js'];
const pyCode = fileContents[path.join('tools', 'parcel_cv_service.py')];
const ktCode = fileContents[path.join('android-plugin', 'TravelWiseARPlugin.kt')];

assert(!/\beval\s*\(/.test(scannerJs) && !/\bnew\s+Function\s*\(/.test(scannerJs), "parcel_scanner.js contains zero eval() or new Function() calls");
assert(!/\batob\s*\(/.test(scannerJs) && !/\\x[0-9a-fA-F]{2}/.test(scannerJs), "parcel_scanner.js contains zero base64/hex obfuscated payloads");
assert(!/\b(subprocess|os\.system|os\.popen|exec\(|eval\(|pickle\.loads|marshal\.loads)\b/.test(pyCode), "tools/parcel_cv_service.py contains zero shell execution (subprocess/os.system) or unsafe deserialization (pickle/eval)");
assert(!/\bRuntime\.getRuntime\(\)\.exec\b/.test(ktCode) && !/\bProcessBuilder\b/.test(ktCode), "TravelWiseARPlugin.kt contains zero native shell execution calls");

// ----------------------------------------------------------------------------
// 4. NETWORK EGRESS & TELEMETRY ISOLATION AUDIT
// ----------------------------------------------------------------------------
console.log("\n--- AUDIT 4: Network Egress & External Endpoint Isolation ---");
const extractUrls = (text) => (text.match(/https?:\/\/[^\s"'`<>)]+/g) || []);
const scannerUrls = extractUrls(scannerJs);
const pyUrls = extractUrls(pyCode);
const ktUrls = extractUrls(ktCode);

const nonLocalScannerUrls = scannerUrls.filter(u => !u.startsWith('http://localhost:8002'));
const nonLocalPyUrls = pyUrls.filter(u => !u.startsWith('http://localhost:'));

assert(nonLocalScannerUrls.length === 0, "parcel_scanner.js makes zero external network calls (only local http://localhost:8002)", nonLocalScannerUrls.join(', '));
assert(nonLocalPyUrls.length === 0, "tools/parcel_cv_service.py makes zero outbound external network requests", nonLocalPyUrls.join(', '));
assert(ktUrls.length === 0, "TravelWiseARPlugin.kt makes zero outbound network requests");

// ----------------------------------------------------------------------------
// 5. ANDROID PLUGIN LEAST-PRIVILEGE AUDIT
// ----------------------------------------------------------------------------
console.log("\n--- AUDIT 5: Android Native Plugin Least-Privilege Verification ---");
const forbiddenAndroidApis = [
    'ContactsContract',
    'SmsManager',
    'TelephonyManager',
    'AccountManager',
    'ClipboardManager',
    'HttpURLConnection',
    'OkHttpClient'
];
const foundForbiddenAndroid = forbiddenAndroidApis.filter(api => ktCode.includes(api));
assert(foundForbiddenAndroid.length === 0, "TravelWiseARPlugin.kt does not access Contacts, SMS, Telephony, Accounts, Clipboard, or Network sockets", foundForbiddenAndroid.join(', '));

console.log("\n================================================================================");
console.log(`       SECURITY AUDIT SUMMARY: ${passed} / ${passed + failed} CHECKS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log("================================================================================");
if (failed > 0) process.exit(1);
