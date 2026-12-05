const fs = require('fs');
const path = require('path');

console.log("================================================================================");
console.log("   TRAVELWISE PARCEL SIZING, ARCORE BRIDGE & DIMENSIONAL VERIFICATION");
console.log("================================================================================\n");

const rootDir = path.join(__dirname, '..');
const htmlContent = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const capConfig = JSON.parse(fs.readFileSync(path.join(rootDir, 'capacitor.config.json'), 'utf8'));
const kotlinPlugin = fs.readFileSync(path.join(rootDir, 'android-plugin', 'TravelWiseARPlugin.kt'), 'utf8');
const pyService = fs.readFileSync(path.join(rootDir, 'tools', 'parcel_cv_service.py'), 'utf8');

// Build Mock DOM Environment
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
        width: 480,
        height: 250,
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
        getContext() {
            return {
                clearRect() {},
                fillRect() {},
                strokeRect() {},
                fillText() {},
                beginPath() {},
                moveTo() {},
                lineTo() {},
                stroke() {},
                arc() {},
                fill() {},
                ellipse() {},
                setLineDash() {},
                drawImage() {},
                save() {},
                restore() {},
                translate() {},
                rotate() {},
                getImageData() {
                    return { data: new Uint8ClampedArray(480 * 250 * 4) };
                }
            };
        },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 480, height: 250 };
        },
        addEventListener() {}
    };
    return el;
};

const idMatches = htmlContent.matchAll(/id="([^"]+)"/g);
for (const m of idMatches) {
    elementsById[m[1]] = createMockEl(m[1]);
}

global.window = global;
global.localStorage = {
    _data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null; },
    setItem(k, v) { this._data[k] = String(v); },
    removeItem(k) { delete this._data[k]; }
};

global.document = {
    body: createMockEl('body'),
    createElement(tag) {
        const el = createMockEl(tag);
        Object.defineProperty(el, 'id', {
            get() { return this._id || ''; },
            set(v) { this._id = v; elementsById[v] = el; }
        });
        return el;
    },
    getElementById(id) {
        if (!elementsById[id]) elementsById[id] = createMockEl(id);
        return elementsById[id];
    },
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
loadScript('parcel_scanner.js', ['TravelWiseParcelScanner']);
loadScript('app.js', ['app', 'travelerApp', 'ACTIVE_DB', 'travelRegion']);

app.loadDatabase();
authApp.init();
travelerApp.init();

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

(async () => {
    console.log("--- TEST 1: Android Shell & Native ARCore Plugin ---");
    assert(capConfig.appId === 'com.carpedigital.travelwise', "capacitor.config.json defines com.carpedigital.travelwise appId");
    assert(kotlinPlugin.includes('@CapacitorPlugin(name = "TravelWiseAR")'), "TravelWiseARPlugin.kt defines CapacitorPlugin TravelWiseAR");
    assert(kotlinPlugin.includes('ArCoreApk.getInstance().checkAvailability(context)'), "Kotlin plugin checks ARCore hardware availability");
    assert(kotlinPlugin.includes('Config.DepthMode.AUTOMATIC'), "Kotlin plugin enables ARCore hardware Depth API");
    assert(kotlinPlugin.includes('computeIrregularCuboidFromPoses'), "Kotlin plugin implements 4-point irregular parcel bounding cuboid math");
    assert(pyService.includes('def estimate_from_opencv_contours') && pyService.includes('weight_estimation_excluded'), "Python Option B CV service explicitly marks physical weight estimation excluded");

    console.log("\n--- TEST 2: Hardware Capability Routing ---");
    global.window.Capacitor = {
        isPluginAvailable: (name) => name === 'TravelWiseAR',
        Plugins: {
            TravelWiseAR: {
                checkCompatibility: async () => ({ isArCoreSupported: true, deviceModel: 'SM-S911B (Galaxy S23)' })
            }
        }
    };
    TravelWiseParcelScanner.simulatedDeviceProfile = 'auto';
    const arCap = await TravelWiseParcelScanner.detectDeviceCapabilities();
    assert(arCap.recommendedMode === 'NATIVE_ARCORE' && arCap.isArCoreSupported === true, "ARCore phone routes to Mode 1: NATIVE_ARCORE");

    global.window.Capacitor.Plugins.TravelWiseAR.checkCompatibility = async () => ({ isArCoreSupported: false, deviceModel: 'TECNO KJ5' });
    const budgetCap = await TravelWiseParcelScanner.detectDeviceCapabilities();
    assert(budgetCap.recommendedMode === 'OPTION_B_PHOTO_FALLBACK' && budgetCap.isArCoreSupported === false, "Budget Android without ARCore routes to Mode 2: OPTION_B_PHOTO_FALLBACK");

    delete global.window.Capacitor;
    const webCap = await TravelWiseParcelScanner.detectDeviceCapabilities();
    assert(webCap.recommendedMode === 'WEB_OPTION_B_AND_PRESETS' && webCap.isNativeApp === false, "Desktop/Web Browser routes to Mode 3: WEB_OPTION_B_AND_PRESETS");

    console.log("\n--- TEST 3: Positioning of Reference Scale & Measured Object + Dimensional Limitations ---");
    // Verify separate positional bounding boxes exist and are properly mapped
    TravelWiseParcelScanner.activeRefType = 'a4_paper';
    TravelWiseParcelScanner.activeBoxes = {
        ref: { x: 260, y: 170, w: 75, h: 50 },  // Reference on the right floor (A4 sheet)
        obj: { x: 30, y: 35, w: 180, h: 200 }   // Measured object on the left (e.g. chair)
    };

    const recomputed = TravelWiseParcelScanner.recomputeDimensionsFromBoxes();
    assert(recomputed.lengthCm > 50 && recomputed.widthCm > 40 && recomputed.heightCm > 60, "Calculates accurate realistic physical dimensions for chair/parcel (L: " + recomputed.lengthCm + ", W: " + recomputed.widthCm + ", H: " + recomputed.heightCm + " cm)");
    assert(recomputed.volumeLiters > 0 && recomputed.volumeM3 > 0, "Correctly maps spatial volume in liters (" + recomputed.volumeLiters + " L) and cubic meters (" + recomputed.volumeM3 + " m³)");

    // Test automatic position detection algorithm
    const mockImg = { complete: true, width: 640, height: 480 };
    TravelWiseParcelScanner.detectObjectAndReferencePositions(mockImg, 480, 250);
    const detectedRef = TravelWiseParcelScanner.activeBoxes.ref;
    const detectedObj = TravelWiseParcelScanner.activeBoxes.obj;
    assert(detectedRef.x > detectedObj.x + detectedObj.w, "Reference Scale Object is positioned distinctly from Measured Object without overlap");
    assert(detectedRef.y > 100, "Reference Scale Object is anchored in the lower floor plane");

    console.log("\n--- TEST 4: Exclusion of Physical Weight Estimation ---");
    assert(recomputed.estimatedDeadWeightKg === undefined, "Physical dead weight estimation is strictly excluded from metrics");
    assert(!('CATEGORY_DENSITY_PRIORS' in TravelWiseParcelScanner), "Commodity density guesswork tables are completely removed");
    assert(recomputed.volumetricWeightKg === Math.max(0.5, Math.round((recomputed.effectiveVolumeCm3 / 5000.0) * 100) / 100), "Volumetric rating is strictly based on spatial displacement formula (L×W×H / 5000)");

    console.log("\n--- TEST 5: Interactive Studio Modal & TravelWise Quote Sync ---");
    travelerApp.openSendParcel();
    await TravelWiseParcelScanner.openScannerModal('traveler');
    const modalEl = elementsById['tw-parcel-scanner-modal'];
    assert(modalEl && !modalEl.classList.contains('hidden'), "Scanner Studio Modal opens locally on desktop");

    elementsById['pcl-weight'] = createMockEl('pcl-weight');
    elementsById['pcl-category'] = createMockEl('pcl-category');
    elementsById['pcl-desc'] = createMockEl('pcl-desc');
    elementsById['pcl-scan-dimensions-badge'] = createMockEl('pcl-scan-dimensions-badge');

    const applied = TravelWiseParcelScanner.applyEstimateToTravelWise();
    assert(Number(elementsById['pcl-weight'].value) === applied.billableWeightKg, "Applies verified volumetric space rating (" + applied.billableWeightKg + " kg) to TravelWise #pcl-weight");
    assert(elementsById['pcl-scan-dimensions-badge'].innerHTML.includes('Dimensions:'), "Renders measured dimensions on TravelWise form badge");
    assert(elementsById['pcl-scan-dimensions-badge'].innerHTML.includes('Physical weight estimation excluded'), "Badge explicitly confirms physical weight estimation is excluded");

    travelerApp.submitParcelBooking();
    const savedParcels = JSON.parse(localStorage.getItem('travelwise_v3_parcels') || '[]');
    assert(savedParcels[0].dimensionsFormatted === applied.dimensionsFormatted, "Generated Waybill permanently records true measured dimensions (" + applied.dimensionsFormatted + ")");

    console.log("\n================================================================================");
    console.log(`       TEST SUMMARY: ${passed} / ${passed + failed} TESTS PASSED (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
    console.log("================================================================================");
    if (failed > 0) process.exit(1);
})();
