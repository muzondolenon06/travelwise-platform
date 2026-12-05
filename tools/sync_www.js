const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const wwwDir = path.join(rootDir, 'www');
const androidPublicDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'assets', 'public');

[wwwDir, androidPublicDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

const filesToSync = [
    'index.html',
    'config.js',
    'cloud_sync.js',
    'app.js',
    'styles.css',
    'style.css',
    'admin.js',
    'auth.js',
    'company.js',
    'database.js',
    'master_db.js',
    'parcel_scanner.js',
    'doc_verifier.js',
    'social.js',
    'sample_chair_a4.jpg'
];

let countWww = 0;
let countAndroid = 0;

filesToSync.forEach(file => {
    const src = path.join(rootDir, file);
    if (fs.existsSync(src)) {
        const destWww = path.join(wwwDir, file);
        fs.copyFileSync(src, destWww);
        countWww++;

        if (fs.existsSync(path.join(rootDir, 'android'))) {
            const destAndroid = path.join(androidPublicDir, file);
            fs.copyFileSync(src, destAndroid);
            countAndroid++;
        }
    }
});

// Sync visual assets directory (assets/ -> www/assets/ and android/app/src/main/assets/public/assets/)
const assetsSrcDir = path.join(rootDir, 'assets');
if (fs.existsSync(assetsSrcDir)) {
    const assetFiles = fs.readdirSync(assetsSrcDir).filter(f => !fs.statSync(path.join(assetsSrcDir, f)).isDirectory());
    const wwwAssetsDir = path.join(wwwDir, 'assets');
    const androidAssetsDir = path.join(androidPublicDir, 'assets');
    if (!fs.existsSync(wwwAssetsDir)) fs.mkdirSync(wwwAssetsDir, { recursive: true });
    if (fs.existsSync(path.join(rootDir, 'android')) && !fs.existsSync(androidAssetsDir)) {
        fs.mkdirSync(androidAssetsDir, { recursive: true });
    }
    assetFiles.forEach(file => {
        const src = path.join(assetsSrcDir, file);
        fs.copyFileSync(src, path.join(wwwAssetsDir, file));
        countWww++;
        if (fs.existsSync(path.join(rootDir, 'android'))) {
            fs.copyFileSync(src, path.join(androidAssetsDir, file));
            countAndroid++;
        }
    });
}

console.log(`[TravelWise Sync] Successfully synced ${countWww} web assets to www/`);
if (countAndroid > 0) {
    console.log(`[TravelWise Sync] Successfully synced ${countAndroid} web assets to android/app/src/main/assets/public/`);
}
