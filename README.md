# TravelWise – Zimbabwe Coach & Parcel Search

A web application for searching local and cross-border coach travel routes, departure times, pricing, and parcel services across Zimbabwe.

---

## Folder Structure

```
travelwise_web_v3/
│
├── index.html       ← Main app page (open this)
├── app.js           ← All application logic
├── style.css        ← Styling
├── database.js      ← Full route & pricing database
│
└── tools/           ← Database maintenance scripts (Python)
    ├── update_db_v5.py
    ├── fill_sample_data.py
    ├── update_stations.py
    └── add_crossborder.py
```

---

## How to Run

> **Requires**: Python 3 installed, and an internet connection (for maps).

**Step 1** — Open a terminal (Command Prompt or PowerShell) inside this folder.

**Step 2** — Start the local web server:
```bash
python -m http.server 8001
```

**Step 3** — Open your browser and go to:
```
http://localhost:8001
```

That's it! The app will load with all routes and the interactive map.

---

## Features
- 🚍 Search local and cross-border coach routes
- 🗺️ Live map with route tracing, Via towns (red dots), and Start/Destination markers
- 📦 Parcel pricing calculator
- 🔄 Automatic Return Journey display
- 🛠️ Admin Database Editor with Local & Cross-Border tabs

---

## Notes
- The map and routing require an internet connection (OpenStreetMap / OSRM).
- All route data is stored locally in `database.js` — editable via the built-in admin editor.
- To share with someone else: zip this entire folder and send it. They just need Python installed.
