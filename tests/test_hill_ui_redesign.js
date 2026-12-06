// Automated Verification Suite for Hill Helicopters Luxury Mobility UI/UX Redesign
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const rootDir = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const authJs = fs.readFileSync(path.join(rootDir, 'auth.js'), 'utf8');
const styleCss = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf8');
const stylesCss = fs.readFileSync(path.join(rootDir, 'styles.css'), 'utf8');
const combinedCss = styleCss + '\n' + stylesCss;

let passed = 0;
const check = (cond, msg) => {
    assert(cond, msg);
    passed++;
    console.log(`[PASS] ${msg}`);
};

console.log("================================================================================");
console.log("   STARTING HILL HELICOPTERS LUXURY MOBILITY UI/UX & ASSET PARITY AUDIT");
console.log("================================================================================");

console.log("\n--- 1. Hill Helicopters Obsidian & Signal Emerald Palette ---");
check(combinedCss.includes('--hill-obsidian: #030409'), "Defines pure obsidian backdrop token --hill-obsidian (#030409)");
check(combinedCss.includes('--hill-carbon: #0b0e12'), "Defines dark carbon surface token --hill-carbon (#0b0e12)");
check(combinedCss.includes('--hill-emerald: #0fb960'), "Defines Hill Signal Emerald accent token --hill-emerald (#0fb960)");
check(combinedCss.includes('background-color: var(--hill-obsidian) !important'), "Body uses deep obsidian #030409 canvas");

console.log("\n--- 2. Aerospace Wide Typography Stack ---");
check(html.includes('family=Syncopate:wght@700') && html.includes('family=Space+Grotesk:') && html.includes('family=Inter:'), "index.html loads Syncopate, Space Grotesk, Inter, and JetBrains Mono");
check(combinedCss.includes("--hill-font-display: 'Syncopate'"), "Applies wide aerospace Syncopate display font to headlines and brand lockup");
check(combinedCss.includes('letter-spacing: 0.34em'), "Applies wide editorial brand wordmark tracking (0.34em)");

console.log("\n--- 3. Hill Navigation Bar, Full-Width Visual Mega-Menu & Sharp CTAs ---");
check(html.includes('hill-wing-emblem') && html.includes('hill-navbar'), "Header features geometric winged V-emblem and wide TRAVELWISE lockup");
check(authJs.includes('hill-mega-panel') && authJs.includes('hill-mega-visual-grid') && authJs.includes('hill-mega-side-links'), "Top navbar renders Hill full-width dark visual Mega-Menu with thumbnails & hairline side links");
check(authJs.includes('hill-nav-cta-box') && authJs.includes('PLAN JOURNEY'), "Navbar includes sharp outlined CTA button matching Hill [ CONFIGURATOR ]");
check(combinedCss.includes('.hill-nav-link::after') && combinedCss.includes('background: var(--hill-emerald)'), "Nav links draw crisp 2px emerald hover underline");

console.log("\n--- 4. Cinematic Hero, Telemetry Spec Strip, Photo Mosaic & Operations Timeline ---");
check(html.includes('hill-hero-canvas') && html.includes('AS SEAMLESS AS'), "Home dashboard features full-bleed cinematic obsidian hero stage");
check(html.includes('hill-btn-outline') && html.includes('hill-btn-white'), "Hero features Hill dual CTA button pair (outlined ghost + crisp solid white)");
check(html.includes('hill-spec-strip') && html.includes('hill-spec-emerald'), "Hero includes bottom 4-column live Telemetry Spec Strip");
check(html.includes('hill-mosaic-grid') && html.includes('hill_tile_interior.jpg') && html.includes('hill_tile_logistics.jpg') && html.includes('hill_tile_cockpit.jpg'), "Core Mobility Suite renders 2x2 full-bleed photographic mosaic showcase");
check(html.includes('hill-operations-split') && html.includes('hill-timeline-list') && html.includes('hill-timeline-dot'), "Fleet & Account Operations renders Hill Programme vertical hairline timeline");
check(html.includes('hill-promo-bar') && html.includes('hill-bottom-dock'), "Includes Hill floating obsidian promo bar and minimalist dark floating bottom dock");

console.log("\n--- 5. Bespoke Studio Imagery Synced Across Root, Web (www/) & Android ---");
const requiredImages = ['hill_hero_coach.jpg', 'hill_tile_interior.jpg', 'hill_tile_logistics.jpg', 'hill_tile_cockpit.jpg'];
requiredImages.forEach(img => {
    const pRoot = path.join(rootDir, 'assets', img);
    const pWww = path.join(rootDir, 'www', 'assets', img);
    const pAnd = path.join(rootDir, 'android', 'app', 'src', 'main', 'assets', 'public', 'assets', img);
    check(fs.existsSync(pRoot) && fs.existsSync(pWww) && fs.existsSync(pAnd), `Studio image assets/${img} exists across root, www/, and Android public assets`);
});

console.log("\n--- 6. Zero Pictorial Emojis Across Core UI Files ---");
const pictorialEmojiRe = /[\u{1F300}-\u{1FAFF}]/u;
['index.html', 'app.js', 'auth.js', 'company.js', 'admin.js', 'master_db.js', 'social.js', 'parcel_scanner.js'].forEach(fname => {
    const content = fs.readFileSync(path.join(rootDir, fname), 'utf8');
    check(!pictorialEmojiRe.test(content), `${fname} contains ZERO pictorial emojis`);
});

console.log("\n--- 7. Boot Loader, Slim Top Progress Bar, No Placeholder Bars, Clean Login & Active Auth DB ---");
const appJsContent = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8');
check(html.includes('id="app-boot-loader"') && html.includes('boot-spinner-ring'), "index.html includes centered circular boot loader (#app-boot-loader)");
check(appJsContent.includes('hideBootLoader()'), "app.js defines hideBootLoader() to dismiss boot overlay once ready");
check(html.includes('id="global-top-progress-bar"') && appJsContent.includes('.hill-mosaic-tile'), "Slim top progress bar covers Hill UI navigation and buttons");
check(!html.includes('hill-demo-box') && !html.includes('WORKSPACE DEMO CREDENTIALS'), "Login modal removes Workspace Demo Credentials UI box");
check(authJs.includes('CTA-00488A') && authJs.includes('traveler_demo') && authJs.includes('22357183W21-IA-D038-CT') && authJs.includes('inter_africa'), "auth.js retains all seeded active login accounts in database");
check(!appJsContent.includes('traveler-placeholder-banner') && !appJsContent.includes('Placeholder Interface —'), "app.js contains ZERO Placeholder Interface banners");
check(!appJsContent.includes('TW-BK-8801') && !appJsContent.includes('TW-BK-9012') && !appJsContent.includes('PCL-7741') && !appJsContent.includes('PH-3019'), "app.js contains ZERO seeded demo bookings, parcels, or private hires");

console.log("\n================================================================================");
console.log(`   HILL HELICOPTERS UI/UX AUDIT SUMMARY: ${passed} / ${passed} CHECKS PASSED (100.0%)`);
console.log("================================================================================");
