# TravelWise Live Deployment Guide (Firebase + GitHub + Render)

Your TravelWise codebase is now pre-configured for **full 4-platform live deployment**:

| Layer | Platform | What Was Pre-Configured |
| :--- | :--- | :--- |
| **Frontend Hosting (HTTPS)** | Firebase Hosting | `firebase.json`, `www/` build sync (`tools/sync_www.js`) |
| **Cloud Database** | Cloud Firestore | `cloud_sync.js`, `config.js`, `firestore.rules`, `firestore.indexes.json` |
| **Python Backend API** | Render.com | `backend/server.py`, `backend/requirements.txt`, `render.yaml` |
| **Source & Auto-Deploy CI/CD** | GitHub + GitHub Actions | `.gitignore`, `.github/workflows/deploy-firebase.yml` |

> **Windows PowerShell Note:** Use `npx.cmd` instead of `npx` in PowerShell if script execution policy blocks `.ps1` wrappers.

---

## Phase A — Provision Firebase Hosting & Cloud Firestore

1. **Log in to Firebase CLI:**
   ```powershell
   npx.cmd -y firebase-tools@latest login
   ```

2. **Create your new Firebase project** *(replace `<your-project-id>` with a globally unique lowercase ID, e.g. `travelwise-zw-2026`)*:
   ```powershell
   npx.cmd -y firebase-tools@latest projects:create <your-project-id> --display-name "TravelWise Zimbabwe"
   npx.cmd -y firebase-tools@latest use <your-project-id>
   ```

3. **Provision your Cloud Firestore database** *(pick a nearby/standard region such as `nam5`, `eur3`, or `africa-south1` from `firestore:locations`)*:
   ```powershell
   npx.cmd -y firebase-tools@latest firestore:locations
   npx.cmd -y firebase-tools@latest firestore:databases:create `(default`) --location="africa-south1"
   ```

4. **Create a Firebase Web App and fetch your SDK config:**
   ```powershell
   npx.cmd -y firebase-tools@latest apps:create WEB "TravelWise Web"
   npx.cmd -y firebase-tools@latest apps:sdkconfig WEB
   ```

5. **Update `config.js`:**
   Open `config.js`, set `firebase.enabled: true`, and paste your `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, and `appId` values.

6. **Sync & Deploy Frontend + Firestore Rules:**
   ```powershell
   node tools/sync_www.js
   npx.cmd -y firebase-tools@latest deploy
   ```
   Your live frontend will immediately be available at `https://<your-project-id>.web.app`!

---

## Phase B — Push to GitHub & Enable Auto-Deploy on Push

1. **Create an empty repository on GitHub** (e.g. `travelwise-platform`) **without** initializing a README/license.

2. **Verify your Git identity (one-time if unset) & push `main`:**
   ```powershell
   git config user.name "Your Name"
   git config user.email "you@example.com"
   git add .
   git commit -m "Setup TravelWise live deployment (Firebase, Firestore, Render, CI/CD)"
   git remote add origin https://github.com/<your-github-username>/travelwise-platform.git
   git push -u origin main
   ```

3. **Connect GitHub Actions auto-deploy to Firebase Hosting (optional but recommended):**
   Generate a Firebase deploy service account or run:
   ```powershell
   npx.cmd -y firebase-tools@latest init hosting:github
   ```
   Or in your GitHub repository under **Settings → Secrets and variables → Actions**:
   - **Repository Secret:** `FIREBASE_SERVICE_ACCOUNT` *(JSON key of your Firebase Service Account)*
   - **Repository Variable:** `FIREBASE_PROJECT_ID` *(e.g., `travelwise-zw-2026`)*

   Every future `git push` to `main` will automatically run the TravelWise test suite, sync `www/`, and deploy the updated live site.

---

## Phase C — Deploy the Python Backend API on Render.com

1. Sign in to **[render.com](https://render.com/)** with your GitHub account.
2. Click **New + → Blueprint**.
3. Select your `travelwise-platform` GitHub repository — Render automatically detects `render.yaml` and creates the free **`travelwise-api`** web service (`python backend/server.py`, health check `/health`).
4. Once deployed, copy your live backend URL (for example, `https://travelwise-api.onrender.com`).
5. **Connect Frontend to Live Backend:**
   Open `config.js` and set:
   ```js
   backendBaseUrl: 'https://travelwise-api.onrender.com',
   ```
6. Commit and push to GitHub (or re-run `node tools/sync_www.js` and `npx.cmd -y firebase-tools@latest deploy --only hosting`):
   ```powershell
   node tools/sync_www.js
   git add config.js www/config.js
   git commit -m "Connect live Render backend API URL"
   git push
   ```

---

## Local Development Quick Reference
- **Start Frontend:** `python -m http.server 8001` (`http://localhost:8001/`)
- **Start Unified Python API:** `python backend/server.py` (`http://localhost:8080/health`)
- **Run All Automated Tests:** `npm test` (or `node tests/<test_file>.js`)
