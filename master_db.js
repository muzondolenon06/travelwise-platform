/**
 * TravelWise Master Cloud Database & Platform Log Sheet Engine
 * 
 * Authoritative Single Source of Truth for the Entire Platform (Admin Only).
 * Records, manages, and edits every dataset across all platform directories:
 *  1. Routes & Stations Log Sheet
 *  2. Timetables & Operating Schedules Log Sheet
 *  3. Fares & Tariffs Log Sheet
 *  4. Fleet & Bus Vehicles Log Sheet
 *  5. Bus Companies & Operators Directory Log Sheet
 *  6. System Users & Credentials Registry Log Sheet
 *  7. Master Ledger, Sync Console & Platform Backups
 */

var masterDbApp = {
    activeTab: 'routes',
    currentPage: 1,
    pageSize: (typeof window !== 'undefined' && window.location ? 50 : 'all'),
    filterRegion: 'all',
    filterCompany: 'all',
    filterStatus: 'all',
    filterRole: 'all',
    searchQuery: '',
    auditLogs: [],
    _modalContext: null,
    _cachedFleet: null,
    _cachedTimetables: null,
    _cachedPricing: null,
    _cachedRoutes: null,

    invalidateCache() {
        this._cachedFleet = null;
        this._cachedTimetables = null;
        this._cachedPricing = null;
        this._cachedRoutes = null;
    },

    setPage(pageNum) {
        this.currentPage = pageNum;
        this.renderActiveSheet();
        const container = document.getElementById('master-db-sheet-container');
        if (container && typeof container.scrollIntoView === 'function') {
            container.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    },

    setPageSize(size) {
        this.pageSize = (size === 'all') ? 'all' : parseInt(size, 10);
        this.currentPage = 1;
        this.renderActiveSheet();
    },

    renderPaginationBar(totalGroups, totalItems, label, isTop = false) {
        if (totalGroups <= 0) return '';
        const pageSize = this.pageSize === 'all' ? totalGroups : (this.pageSize || 50);
        const totalPages = Math.ceil(totalGroups / pageSize) || 1;
        const currentPage = Math.min(Math.max(1, this.currentPage || 1), totalPages);
        const startIdx = (currentPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, totalGroups);

        const isAll = (this.pageSize === 'all');
        const selectSize = isAll ? 'all' : pageSize;

        if (totalPages <= 1 && totalGroups <= 25 && !isAll) {
            return '';
        }

        return `
            <div class="master-db-pagination-bar ${isTop ? 'top' : 'bottom'}">
                <div class="pagination-info">
                    <span>Showing <strong style="color:#d4af37;">${startIdx + 1}–${endIdx}</strong> of <strong>${totalGroups}</strong> ${label}</span> ${totalItems > totalGroups ? `<span style="color:#94a3b8; font-size:12px; margin-left:6px;">(${totalItems} total records)</span>` : ''}
                </div>
                <div class="pagination-controls">
                    <button class="btn-page-nav" ${currentPage <= 1 || isAll ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} onclick="masterDbApp.setPage(${currentPage - 1})">◀ Prev</button>
                    <span class="page-indicator">Page <strong style="color:#ffffff;">${currentPage}</strong> of <strong>${totalPages}</strong></span>
                    <button class="btn-page-nav" ${currentPage >= totalPages || isAll ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} onclick="masterDbApp.setPage(${currentPage + 1})">Next ▶</button>
                    <div class="page-size-picker">
                        <span style="font-size:12px; color:#94a3b8;">Show:</span>
                        <select onchange="masterDbApp.setPageSize(this.value)">
                            <option value="25" ${selectSize === 25 ? 'selected' : ''}>25</option>
                            <option value="50" ${selectSize === 50 ? 'selected' : ''}>50</option>
                            <option value="100" ${selectSize === 100 ? 'selected' : ''}>100</option>
                            <option value="all" ${selectSize === 'all' ? 'selected' : ''}>All</option>
                        </select>
                    </div>
                </div>
            </div>
        `;
    },

    getRoutesData() {
        if (this._cachedRoutes && Array.isArray(this._cachedRoutes)) {
            return this._cachedRoutes;
        }
        const rows = [];
        const processDb = (db, regionName) => {
            if (!db) return;
            Object.keys(db).forEach(startCity => {
                const dests = db[startCity]?.destinations || {};
                Object.keys(dests).forEach(destCity => {
                    const routes = dests[destCity]?.routes || [];
                    routes.forEach((route, idx) => {
                        rows.push({
                            region: regionName,
                            startCity: startCity,
                            destCity: destCity,
                            idx: idx,
                            route: route,
                            startStations: db[startCity]?.stations || [],
                            destStations: db[destCity]?.stations || []
                        });
                    });
                });
            });
        };

        if (typeof LOCAL_DB !== 'undefined') processDb(LOCAL_DB, 'Local');
        if (typeof CROSSBORDER_DB !== 'undefined') processDb(CROSSBORDER_DB, 'CrossBorder');
        this._cachedRoutes = rows;
        return rows;
    },

    getTimetablesData() {
        if (this._cachedTimetables && Array.isArray(this._cachedTimetables)) {
            return this._cachedTimetables;
        }
        const slots = [];

        if (typeof companyApp !== 'undefined' && companyApp.loadTimetables) {
            companyApp.loadTimetables();
        }

        const matrixTimetables = (typeof COMPANY_DB !== 'undefined' && COMPANY_DB.timetables) || {};
        Object.entries(matrixTimetables).forEach(([coName, routes]) => {
            const routeList = Array.isArray(routes) ? routes : Object.values(routes || {});
            routeList.forEach(r => {
                (r.buses || []).forEach(b => {
                    const daysArr = Object.entries(b.days || {}).filter(([d, active]) => active).map(([d]) => d);

                    const timelineKeys = new Set();
                    if (b.arrival && typeof b.arrival === 'object') {
                        Object.entries(b.arrival).forEach(([k, val]) => {
                            if (/^t\d+$/i.test(k) && val && String(val).trim()) {
                                timelineKeys.add(k.toLowerCase());
                            }
                        });
                    }
                    (b.points || []).forEach(p => {
                        if (p && typeof p === 'object') {
                            Object.entries(p).forEach(([k, val]) => {
                                if (/^t\d+$/i.test(k) && val && String(val).trim()) {
                                    timelineKeys.add(k.toLowerCase());
                                }
                            });
                        }
                    });

                    const sortedKeys = Array.from(timelineKeys).sort((k1, k2) => {
                        const n1 = parseInt(k1.replace(/\D/g, ''), 10) || 0;
                        const n2 = parseInt(k2.replace(/\D/g, ''), 10) || 0;
                        return n1 - n2;
                    });
                    if (sortedKeys.length === 0) {
                        sortedKeys.push('t1');
                    }

                    const depTimes = [];
                    sortedKeys.forEach(tKey => {
                        let tDep = null;
                        for (const pt of (b.points || [])) {
                            if (pt[tKey] && String(pt[tKey]).trim()) {
                                tDep = String(pt[tKey]).trim();
                                break;
                            }
                        }
                        if (tDep) {
                            depTimes.push(tDep);
                        } else if (b.arrival?.[tKey] && b.points?.[0]?.t1) {
                            if (!depTimes.includes(b.points[0].t1)) {
                                depTimes.push(b.points[0].t1);
                            }
                        }
                    });

                    if (depTimes.length === 0) {
                        depTimes.push(b.points?.[0]?.t1 || b.points?.[0]?.t2 || '08:00 AM');
                    }

                    const pts = (b.points || []).map(p => {
                        const pTimes = sortedKeys.map(k => p[k]).filter(t => t && String(t).trim());
                        const displayTime = pTimes.length > 0 ? pTimes.join(', ') : (p.t1 || p.t2 || '—');
                        return `${p.name} (${displayTime})`;
                    }).join(' ➔ ');

                    const arrList = sortedKeys.map(k => b.arrival?.[k]).filter(t => t && String(t).trim());
                    const arr = arrList.length > 0 
                        ? arrList.join(', ') 
                        : (Object.values(b.arrival || {}).filter(t => t).join(', ') || '—');

                    slots.push({
                        route: r.route,
                        company: coName,
                        busId: b.busId || 'Unit',
                        reg: b.reg || '—',
                        days: daysArr,
                        departureTimes: depTimes,
                        waypoints: pts,
                        arrival: arr,
                        source: 'matrix',
                        rawBus: b
                    });
                });
            });
        });

        const scanDbSchedules = (db, regName) => {
            if (!db) return;
            const existingKeys = new Set(slots.map(s => `${(s.company || '').toLowerCase()}:::${(s.route || '').toLowerCase()}`));
            Object.keys(db).forEach(start => {
                const dests = db[start]?.destinations || {};
                Object.keys(dests).forEach(dest => {
                    (dests[dest]?.routes || []).forEach(r => {
                        Object.entries(r.coaches || {}).forEach(([coName, cData]) => {
                            const routeName = `${start} to ${dest}`;
                            if (existingKeys.has(`${coName.toLowerCase()}:::${routeName.toLowerCase()}`)) {
                                return;
                            }
                            const deps = cData.departures || {};
                            if (typeof deps === 'object' && !Array.isArray(deps)) {
                                Object.entries(deps).forEach(([stationOrTime, val]) => {
                                    if (typeof val === 'object') {
                                        Object.entries(val).forEach(([t, bCount]) => {
                                            slots.push({
                                                route: routeName,
                                                company: coName,
                                                busId: `Slot (${bCount} Bus)`,
                                                reg: 'Fleet Unit',
                                                days: ['Daily'],
                                                departureTimes: [t],
                                                waypoints: `${stationOrTime} (${t}) ➔ ${dest}`,
                                                arrival: 'Scheduled',
                                                source: 'database',
                                                region: regName,
                                                start: start,
                                                dest: dest
                                            });
                                        });
                                    } else {
                                        slots.push({
                                            route: routeName,
                                            company: coName,
                                            busId: `Slot (${val} Bus)`,
                                            reg: 'Fleet Unit',
                                            days: ['Daily'],
                                            departureTimes: [stationOrTime],
                                            waypoints: `${start} (${stationOrTime}) ➔ ${dest}`,
                                            arrival: 'Scheduled',
                                            source: 'database',
                                            region: regName,
                                            start: start,
                                            dest: dest
                                        });
                                    }
                                });
                            }
                        });
                    });
                });
            });
        };

        if (typeof LOCAL_DB !== 'undefined') scanDbSchedules(LOCAL_DB, 'Local');
        if (typeof CROSSBORDER_DB !== 'undefined') scanDbSchedules(CROSSBORDER_DB, 'CrossBorder');

        this._cachedTimetables = slots;
        return slots;
    },

    getPricingData() {
        if (this._cachedPricing && Array.isArray(this._cachedPricing)) {
            return this._cachedPricing;
        }
        const tariffs = [];
        const processDbPricing = (db, regName) => {
            if (!db) return;
            Object.keys(db).forEach(start => {
                const dests = db[start]?.destinations || {};
                Object.keys(dests).forEach(dest => {
                    (dests[dest]?.routes || []).forEach((r, rIdx) => {
                        Object.entries(r.coaches || {}).forEach(([coName, cData]) => {
                            tariffs.push({
                                region: regName,
                                start: start,
                                dest: dest,
                                via: r.via || '',
                                rIdx: rIdx,
                                coachName: coName,
                                pricing: cData.pricing || {},
                                price: cData.price || 0
                            });
                        });
                    });
                });
            });
        };

        if (typeof LOCAL_DB !== 'undefined') processDbPricing(LOCAL_DB, 'Local');
        if (typeof CROSSBORDER_DB !== 'undefined') processDbPricing(CROSSBORDER_DB, 'CrossBorder');

        this._cachedPricing = tariffs;
        return tariffs;
    },

    getFleetData() {
        if (this._cachedFleet && Array.isArray(this._cachedFleet)) {
            return this._cachedFleet;
        }
        let allBuses = [];
        if (typeof companyApp !== 'undefined' && companyApp.getAllCompaniesList) {
            const companiesList = companyApp.getAllCompaniesList();
            companiesList.forEach(cName => {
                const fleet = companyApp.getCompanyFleet(cName) || [];
                allBuses = allBuses.concat(fleet);
            });
        }
        this._cachedFleet = allBuses;
        return allBuses;
    },

    init() {
        // Enforce Admin-only access restriction
        if (typeof authApp !== 'undefined' && authApp.currentUser) {
            if (authApp.currentUser.role !== 'Admin') {
                if (typeof app !== 'undefined' && app.showToast) {
                    app.showToast('Access Denied: Master Database Editor is restricted to System Administrators.', true);
                }
                if (typeof app !== 'undefined' && app.showScreen) {
                    app.showScreen(authApp.currentUser.role === 'Bus Company' ? 'company-dashboard-screen' : 'home-screen');
                }
                return false;
            }
        }

        // Initialize audit log if empty
        if (!this.auditLogs || this.auditLogs.length === 0) {
            this.auditLogs = [
                { time: new Date().toLocaleTimeString(), action: "Master Database Initialized", entity: "System Ledger", details: "Authoritative platform stores synchronized." }
            ];
        }

        this.populateCompanyFilter();
        this.updateKPICounters();
        this.switchTab(this.activeTab || 'routes');
        return true;
    },

    logAudit(action, entity, details) {
        const entry = {
            time: new Date().toLocaleTimeString(),
            action: action,
            entity: entity,
            details: details
        };
        this.auditLogs.unshift(entry);
        if (this.auditLogs.length > 50) this.auditLogs.pop();
    },

    populateCompanyFilter() {
        const select = document.getElementById('master-filter-company');
        if (!select) return;

        let companies = [];
        if (typeof companyApp !== 'undefined' && companyApp.getAllCompaniesList) {
            companies = companyApp.getAllCompaniesList();
        } else if (typeof adminApp !== 'undefined' && adminApp.loadCompanies) {
            companies = Object.keys(adminApp.loadCompanies());
        }

        const currentVal = select.value;
        select.innerHTML = '<option value="all">All Bus Companies</option>';
        companies.sort().forEach(c => {
            const opt = document.createElement('option');
            opt.value = c;
            opt.textContent = c;
            select.appendChild(opt);
        });
        if (companies.includes(currentVal)) {
            select.value = currentVal;
        }
    },

    updateKPICounters() {
        this.invalidateCache();
        // 1. Routes count
        let localRoutesCount = 0;
        let crossRoutesCount = 0;
        if (typeof LOCAL_DB !== 'undefined') {
            Object.values(LOCAL_DB).forEach(c => {
                Object.values(c.destinations || {}).forEach(d => {
                    localRoutesCount += (d.routes || []).length;
                });
            });
        }
        if (typeof CROSSBORDER_DB !== 'undefined') {
            Object.values(CROSSBORDER_DB).forEach(c => {
                Object.values(c.destinations || {}).forEach(d => {
                    crossRoutesCount += (d.routes || []).length;
                });
            });
        }
        const totalRoutes = localRoutesCount + crossRoutesCount;

        // 2. Schedules / Departures count
        let totalDepartures = 0;
        const countDeps = (db) => {
            Object.values(db).forEach(c => {
                Object.values(c.destinations || {}).forEach(d => {
                    (d.routes || []).forEach(r => {
                        Object.values(r.coaches || {}).forEach(co => {
                            const deps = co.departures || {};
                            if (typeof deps === 'object' && !Array.isArray(deps)) {
                                Object.values(deps).forEach(slotObj => {
                                    if (typeof slotObj === 'object') {
                                        totalDepartures += Object.keys(slotObj).length;
                                    } else {
                                        totalDepartures += 1;
                                    }
                                });
                            } else if (Array.isArray(deps)) {
                                totalDepartures += deps.length;
                            }
                        });
                    });
                });
            });
        };
        if (typeof LOCAL_DB !== 'undefined') countDeps(LOCAL_DB);
        if (typeof CROSSBORDER_DB !== 'undefined') countDeps(CROSSBORDER_DB);

        // 3. Tariffs count (routes with configured coach tariffs)
        let totalTariffs = 0;
        const countTariffs = (db) => {
            Object.values(db).forEach(c => {
                Object.values(c.destinations || {}).forEach(d => {
                    (d.routes || []).forEach(r => {
                        totalTariffs += Object.keys(r.coaches || {}).length;
                    });
                });
            });
        };
        if (typeof LOCAL_DB !== 'undefined') countTariffs(LOCAL_DB);
        if (typeof CROSSBORDER_DB !== 'undefined') countTariffs(CROSSBORDER_DB);

        // 4. Fleet count
        let totalFleet = 0;
        let companiesList = [];
        if (typeof companyApp !== 'undefined' && companyApp.getAllCompaniesList) {
            companiesList = companyApp.getAllCompaniesList();
            companiesList.forEach(coName => {
                const fleet = companyApp.getCompanyFleet(coName) || [];
                totalFleet += fleet.length;
            });
        }

        // 5. Companies count
        let totalCompanies = companiesList.length;
        if (totalCompanies === 0 && typeof adminApp !== 'undefined') {
            totalCompanies = Object.keys(adminApp.loadCompanies()).length;
        }

        // 6. Users count
        let totalUsers = 0;
        if (typeof authApp !== 'undefined') {
            let users = authApp.getUsers() || {};
            if (Object.keys(users).length === 0 && authApp.init) {
                authApp.init();
                users = authApp.getUsers() || {};
            }
            const uniqueUsers = new Set();
            Object.values(users).forEach(u => {
                if (u && u.username) uniqueUsers.add(u.username);
            });
            totalUsers = uniqueUsers.size;
        }

        // Update DOM elements
        const setEl = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setEl('kpi-routes-count', totalRoutes);
        setEl('kpi-schedules-count', totalDepartures);
        setEl('kpi-pricing-count', totalTariffs);
        setEl('kpi-fleet-count', totalFleet);
        setEl('kpi-companies-count', totalCompanies);
        setEl('kpi-users-count', totalUsers);

        setEl('count-routes', totalRoutes);
        setEl('count-timetables', totalDepartures);
        setEl('count-pricing', totalTariffs);
        setEl('count-fleet', totalFleet);
        setEl('count-companies', totalCompanies);
        setEl('count-users', totalUsers);
    },

    switchTab(tabId) {
        this.activeTab = tabId;
        this.currentPage = 1;

        // Update active class on tab buttons
        const tabs = ['routes', 'timetables', 'pricing', 'fleet', 'companies', 'users', 'backup'];
        tabs.forEach(t => {
            const btn = document.getElementById('tab-btn-' + t);
            if (btn) btn.classList.toggle('active', t === tabId);
        });

        // Update toolbar controls visibility based on active sheet
        const regionFilter = document.getElementById('master-filter-region');
        const companyFilter = document.getElementById('master-filter-company');
        const statusFilter = document.getElementById('master-filter-status');
        const roleFilter = document.getElementById('master-filter-role');
        const addBtn = document.getElementById('master-btn-add');

        if (regionFilter) regionFilter.classList.toggle('hidden', !['routes', 'timetables', 'pricing'].includes(tabId));
        if (companyFilter) companyFilter.classList.toggle('hidden', !['routes', 'timetables', 'pricing', 'fleet'].includes(tabId));
        if (statusFilter) statusFilter.classList.toggle('hidden', !['fleet', 'companies'].includes(tabId));
        if (roleFilter) roleFilter.classList.toggle('hidden', tabId !== 'users');
        if (addBtn) {
            addBtn.classList.toggle('hidden', tabId === 'backup');
            if (tabId === 'routes') addBtn.innerHTML = '<span>+</span> Add Route Corridor';
            else if (tabId === 'timetables') addBtn.innerHTML = '<span>+</span> Add Departure Slot';
            else if (tabId === 'pricing') addBtn.innerHTML = '<span>+</span> Add Tariff Rule';
            else if (tabId === 'fleet') addBtn.innerHTML = '<span>+</span> Add Fleet Vehicle';
            else if (tabId === 'companies') addBtn.innerHTML = '<span>+</span> Add Bus Company';
            else if (tabId === 'users') addBtn.innerHTML = '<span>+</span> Add System User';
        }

        // Render sheet
        this.renderActiveSheet();
    },

    onFilterChange() {
        const regionSel = document.getElementById('master-filter-region');
        const compSel = document.getElementById('master-filter-company');
        const statusSel = document.getElementById('master-filter-status');
        const roleSel = document.getElementById('master-filter-role');

        this.filterRegion = regionSel ? regionSel.value : 'all';
        this.filterCompany = compSel ? compSel.value : 'all';
        this.filterStatus = statusSel ? statusSel.value : 'all';
        this.filterRole = roleSel ? roleSel.value : 'all';
        this.currentPage = 1;

        this.renderActiveSheet();
    },

    filterActiveSheet() {
        const searchInput = document.getElementById('master-db-search');
        this.searchQuery = searchInput ? searchInput.value.trim().toLowerCase() : '';
        this.currentPage = 1;
        this.renderActiveSheet();
    },

    renderActiveSheet() {
        const container = document.getElementById('master-db-sheet-container');
        if (!container) return;

        switch (this.activeTab) {
            case 'routes':
                this.renderRoutesSheet(container);
                break;
            case 'timetables':
                this.renderTimetablesSheet(container);
                break;
            case 'pricing':
                this.renderPricingSheet(container);
                break;
            case 'fleet':
                this.renderFleetSheet(container);
                break;
            case 'companies':
                this.renderCompaniesSheet(container);
                break;
            case 'users':
                this.renderUsersSheet(container);
                break;
            case 'backup':
                this.renderBackupSheet(container);
                break;
            default:
                this.renderRoutesSheet(container);
        }
    },

    // =========================================================
    // SHEET 1: ROUTES & STATIONS LOG SHEET
    // =========================================================
    renderRoutesSheet(container) {
        const rows = this.getRoutesData();

        // Apply filters & search
        const filtered = rows.filter(r => {
            if (this.filterRegion !== 'all' && r.region !== this.filterRegion) return false;
            if (this.filterCompany !== 'all') {
                const hasCoach = Object.keys(r.route.coaches || {}).some(c => c.toLowerCase() === this.filterCompany.toLowerCase());
                if (!hasCoach) return false;
            }
            if (this.searchQuery) {
                const q = this.searchQuery;
                const matchStart = r.startCity.toLowerCase().includes(q);
                const matchDest = r.destCity.toLowerCase().includes(q);
                const matchVia = (r.route.via || '').toLowerCase().includes(q);
                const matchCoaches = Object.keys(r.route.coaches || {}).some(c => c.toLowerCase().includes(q));
                if (!matchStart && !matchDest && !matchVia && !matchCoaches) return false;
            }
            return true;
        });

        const totalRoutes = filtered.length;
        const pageSize = this.pageSize === 'all' ? totalRoutes : (this.pageSize || 50);
        const totalPages = Math.ceil(totalRoutes / pageSize) || 1;
        if (this.currentPage > totalPages) this.currentPage = totalPages;
        if (this.currentPage < 1) this.currentPage = 1;
        const startIdx = (this.currentPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, totalRoutes);
        const routesToRender = filtered.slice(startIdx, endIdx);

        const paginationTop = this.renderPaginationBar(totalRoutes, totalRoutes, 'Routes & Corridors', true);
        const paginationBottom = this.renderPaginationBar(totalRoutes, totalRoutes, 'Routes & Corridors', false);

        let html = `
            <table class="master-db-table">
                <thead>
                    <tr>
                        <th>Corridor (Origin ➔ Dest)</th>
                        <th>Network</th>
                        <th>Via Towns</th>
                        <th>Origin Stations</th>
                        <th>Destination Stations</th>
                        <th>Operating Coaches & Departures</th>
                        <th>Pricing Overview</th>
                        <th style="text-align:right;">Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (filtered.length === 0) {
            html += `<tr><td colspan="8" style="text-align:center; padding:30px; color:#888;">No route entries match current filters.</td></tr>`;
        } else {
            routesToRender.forEach(item => {
                const badgeClass = item.region === 'Local' ? 'badge-local' : 'badge-crossborder';
                const regionBadge = `<span class="badge-tag ${badgeClass}">${item.region}</span>`;

                const coachSummary = Object.entries(item.route.coaches || {}).map(([cName, cData]) => {
                    const deps = cData.departures || {};
                    let depSummary = '';
                    if (typeof deps === 'object' && !Array.isArray(deps)) {
                        depSummary = Object.entries(deps).map(([t, b]) => `${t}(${b})`).join(', ');
                    } else if (Array.isArray(deps)) {
                        depSummary = deps.join(', ');
                    }
                    return `<div style="margin-bottom:3px;"><strong style="color:#d4af37;">${cName}</strong>: <small style="color:#cbd5e1;">${depSummary || 'Standard'}</small></div>`;
                }).join('');

                const pricingSummary = Object.entries(item.route.coaches || {}).map(([cName, cData]) => {
                    const p = cData.pricing?.passenger || { Adult: cData.price || 'TBD' };
                    return `<div><small style="color:#aaa;">${cName}:</small> <strong>$${p.Adult || p.Economy || '—'}</strong></div>`;
                }).join('');

                html += `
                    <tr>
                        <td>
                            <strong style="font-size:14px; color:#ffffff;">${item.startCity} ➔ ${item.destCity}</strong>
                        </td>
                        <td>${regionBadge}</td>
                        <td style="color:#94a3b8; font-size:12px; max-width:180px;">${item.route.via || 'Direct Corridor'}</td>
                        <td style="font-size:12px;">${item.startStations.slice(0, 3).join(', ')}${item.startStations.length > 3 ? ' +' + (item.startStations.length - 3) : ''}</td>
                        <td style="font-size:12px;">${item.destStations.slice(0, 3).join(', ')}${item.destStations.length > 3 ? ' +' + (item.destStations.length - 3) : ''}</td>
                        <td style="font-size:12px;">${coachSummary || '<em style="color:#888;">No active coaches</em>'}</td>
                        <td style="font-size:12px;">${pricingSummary || '—'}</td>
                        <td style="text-align:right; white-space:nowrap;">
                            <button class="btn-row-edit" onclick="masterDbApp.openEditModal('route', '${item.region}', '${item.startCity}', '${item.destCity}', ${item.idx})">Edit</button>
                            <button class="btn-row-del" onclick="masterDbApp.deleteRecord('route', '${item.region}', '${item.startCity}', '${item.destCity}', ${item.idx})">Delete</button>
                        </td>
                    </tr>
                `;
            });
        }

        html += `</tbody></table>`;
        container.innerHTML = paginationTop + html + paginationBottom;
    },

    // =========================================================
    // SHEET 2: TIMETABLES & OPERATING SCHEDULES LOG SHEET
    // =========================================================
    renderTimetablesSheet(container) {
        const slots = this.getTimetablesData();

        // Apply filters & search
        const filtered = slots.filter(s => {
            if (this.filterRegion !== 'all' && s.region && s.region !== this.filterRegion) return false;
            if (this.filterCompany !== 'all' && s.company.toLowerCase() !== this.filterCompany.toLowerCase()) return false;
            if (this.searchQuery) {
                const q = this.searchQuery;
                const matchRoute = s.route.toLowerCase().includes(q);
                const matchCompany = s.company.toLowerCase().includes(q);
                const matchBus = (s.busId + ' ' + s.reg).toLowerCase().includes(q);
                const matchTime = s.departureTimes.join(' ').toLowerCase().includes(q);
                if (!matchRoute && !matchCompany && !matchBus && !matchTime) return false;
            }
            return true;
        });

        // Group filtered departure slots by route corridor, then by operating company
        const routeGroups = new Map(); // routeKey -> Map(companyKey -> [slots])
        filtered.forEach(item => {
            const rKey = item.route || 'Unassigned Corridor';
            const cKey = item.company || 'Unassigned Operator';

            if (!routeGroups.has(rKey)) {
                routeGroups.set(rKey, new Map());
            }
            const compMap = routeGroups.get(rKey);
            if (!compMap.has(cKey)) {
                compMap.set(cKey, []);
            }
            compMap.get(cKey).push(item);
        });

        const allCorridorEntries = Array.from(routeGroups.entries());
        const totalCorridors = allCorridorEntries.length;
        const pageSize = this.pageSize === 'all' ? totalCorridors : (this.pageSize || 50);
        const totalPages = Math.ceil(totalCorridors / pageSize) || 1;
        if (this.currentPage > totalPages) this.currentPage = totalPages;
        if (this.currentPage < 1) this.currentPage = 1;
        const startIdx = (this.currentPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, totalCorridors);
        const corridorsToRender = allCorridorEntries.slice(startIdx, endIdx);

        const paginationTop = this.renderPaginationBar(totalCorridors, filtered.length, 'Route Corridors', true);
        const paginationBottom = this.renderPaginationBar(totalCorridors, filtered.length, 'Route Corridors', false);

        let html = `
            <table class="master-db-table">
                <thead>
                    <tr>
                        <th>Route Corridor</th>
                        <th>Operating Company</th>
                        <th>Bus Assignment / Reg</th>
                        <th>Operating Days</th>
                        <th>Departure Times</th>
                        <th>Waypoints & Intermediate Times</th>
                        <th>Est. Arrival</th>
                        <th style="text-align:right;">Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (filtered.length === 0) {
            html += `<tr><td colspan="8" style="text-align:center; padding:30px; color:#888;">No departure timetable records found.</td></tr>`;
        } else {
            corridorsToRender.forEach(([routeKey, compMap]) => {
                let totalRouteBuses = 0;
                compMap.forEach(buses => { totalRouteBuses += buses.length; });

                let isFirstRowOfRoute = true;

                compMap.forEach((buses, compKey) => {
                    const compBusCount = buses.length;
                    let isFirstRowOfComp = true;

                    buses.forEach(item => {
                        const daysHtml = item.days.includes('Daily')
                            ? '<span class="badge-tag badge-active">Daily (Mon-Sun)</span>'
                            : item.days.map(d => `<span class="badge-tag badge-local" style="margin-right:2px; font-size:10px;">${d}</span>`).join('');

                        const depPill = item.departureTimes.map((t, idx) => `<span class="badge-timeline" title="Timeline ${idx + 1}: ${t}" style="margin-right:4px; margin-bottom:2px;">${t}</span>`).join('');

                        // Clear visual group demarcation
                        let rowStyle = '';
                        if (isFirstRowOfRoute) {
                            rowStyle = 'border-top: 2px solid rgba(212, 175, 55, 0.45);';
                        } else if (isFirstRowOfComp) {
                            rowStyle = 'border-top: 1px solid rgba(52, 152, 219, 0.35);';
                        } else {
                            rowStyle = 'border-top: 1px solid rgba(255, 255, 255, 0.04);';
                        }

                        html += `<tr style="${rowStyle}">`;

                        // 1. Route Corridor (displayed ONCE for all coaches on this route)
                        if (isFirstRowOfRoute) {
                            html += `
                                <td rowspan="${totalRouteBuses}" class="col-grouped-route" style="vertical-align:middle; background:rgba(14,23,42,0.7); border-right:1px solid rgba(255,255,255,0.08); padding:16px 14px;">
                                    <strong style="color:#ffffff; font-size:14px; line-height:1.4; display:block;">${routeKey}</strong>
                                    <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">
                                        <span class="badge-tag badge-local">${totalRouteBuses} ${totalRouteBuses === 1 ? 'Bus' : 'Buses'}</span>
                                        <span class="badge-tag" style="background:rgba(212,175,55,0.15); color:#d4af37; border:1px solid rgba(212,175,55,0.4);">${compMap.size} ${compMap.size === 1 ? 'Operator' : 'Operators'}</span>
                                    </div>
                                </td>
                            `;
                            isFirstRowOfRoute = false;
                        }

                        // 2. Operating Company (displayed ONCE for all buses of this company on this route)
                        if (isFirstRowOfComp) {
                            html += `
                                <td rowspan="${compBusCount}" class="col-grouped-company" style="vertical-align:middle; background:rgba(18,30,56,0.55); border-right:1px solid rgba(255,255,255,0.08); padding:14px 12px;">
                                    <span style="color:#d4af37; font-weight:700; font-size:14px; display:block;">${compKey}</span>
                                    <small style="color:#94a3b8; font-size:11px;">${compBusCount} ${compBusCount === 1 ? 'coach assigned' : 'coaches assigned'}</small>
                                </td>
                            `;
                            isFirstRowOfComp = false;
                        }

                        // Compact item representation without huge rawBus property for buttons
                        const cleanItem = {
                            route: item.route,
                            company: item.company,
                            busId: item.busId,
                            reg: item.reg,
                            days: item.days,
                            departureTimes: item.departureTimes,
                            waypoints: item.waypoints,
                            arrival: item.arrival,
                            source: item.source,
                            region: item.region,
                            start: item.start,
                            dest: item.dest
                        };
                        if (!this._renderedSlots) this._renderedSlots = [];
                        const slotIdx = this._renderedSlots.push(cleanItem) - 1;

                        // 3. Individual Bus Assignment & Schedule Details
                        html += `
                            <td>
                                <strong style="color:#ffffff;">${item.busId}</strong><br>
                                <small style="color:#94a3b8; font-family:monospace;">${item.reg}</small>
                            </td>
                            <td>${daysHtml || '<span style="color:#888;">On Demand</span>'}</td>
                            <td>${depPill || '—'}</td>
                            <td style="font-size:12px; color:#cbd5e1; max-width:220px;">${item.waypoints}</td>
                            <td style="font-weight:600; color:#2ecc71;">${item.arrival}</td>
                            <td style="text-align:right; white-space:nowrap;">
                                <button class="btn-row-edit" onclick="masterDbApp.openEditModal('timetable', ${slotIdx})">Edit</button>
                                <button class="btn-row-del" onclick="masterDbApp.deleteRecord('timetable', ${slotIdx})">Remove</button>
                            </td>
                        </tr>
                        `;
                    });
                });
            });
        }

        html += `</tbody></table>`;
        container.innerHTML = paginationTop + html + paginationBottom;
    },

    // =========================================================
    // SHEET 3: FARES & TARIFFS LOG SHEET
    // =========================================================
    renderPricingSheet(container) {
        const tariffs = this.getPricingData();

        const filtered = tariffs.filter(t => {
            if (this.filterRegion !== 'all' && t.region !== this.filterRegion) return false;
            if (this.filterCompany !== 'all' && t.coachName.toLowerCase() !== this.filterCompany.toLowerCase()) return false;
            if (this.searchQuery) {
                const q = this.searchQuery;
                const matchCorridor = `${t.start} ${t.dest} ${t.via}`.toLowerCase().includes(q);
                const matchCompany = t.coachName.toLowerCase().includes(q);
                const matchRegion = t.region.toLowerCase().includes(q);
                if (!matchCorridor && !matchCompany && !matchRegion) return false;
            }
            return true;
        });

        // Group filtered tariffs by route corridor
        const routeGroups = new Map(); // groupKey -> { start, dest, region, via, items: [] }

        filtered.forEach(item => {
            const groupKey = `${item.region}:::${item.start}:::${item.dest}:::${item.rIdx}`;
            if (!routeGroups.has(groupKey)) {
                routeGroups.set(groupKey, {
                    start: item.start,
                    dest: item.dest,
                    region: item.region,
                    via: item.via || '',
                    items: []
                });
            }
            routeGroups.get(groupKey).items.push(item);
        });

        const allCorridorEntries = Array.from(routeGroups.values());
        const totalCorridors = allCorridorEntries.length;
        const pageSize = this.pageSize === 'all' ? totalCorridors : (this.pageSize || 50);
        const totalPages = Math.ceil(totalCorridors / pageSize) || 1;
        if (this.currentPage > totalPages) this.currentPage = totalPages;
        if (this.currentPage < 1) this.currentPage = 1;
        const startIdx = (this.currentPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, totalCorridors);
        const corridorsToRender = allCorridorEntries.slice(startIdx, endIdx);

        const paginationTop = this.renderPaginationBar(totalCorridors, filtered.length, 'Route Corridors', true);
        const paginationBottom = this.renderPaginationBar(totalCorridors, filtered.length, 'Route Corridors', false);

        let html = `
            <table class="master-db-table">
                <thead>
                    <tr>
                        <th>Route Corridor</th>
                        <th>Bus Operator</th>
                        <th>Passenger Fares (Standard/Adult, Child, Senior)</th>
                        <th>Parcel Cargo Rates (Doc, Gadget, Edibles, Perish)</th>
                        <th style="text-align:right;">Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (filtered.length === 0) {
            html += `<tr><td colspan="5" style="text-align:center; padding:30px; color:#888;">No pricing tariff rules found.</td></tr>`;
        } else {
            corridorsToRender.forEach((group) => {
                const groupTariffs = group.items;
                let isFirstRowOfRoute = true;

                groupTariffs.forEach(item => {
                    const pPass = item.pricing.passenger || { Adult: item.price || 0, Child: (item.price * 0.7).toFixed(1), Senior: (item.price * 0.8).toFixed(1) };
                    const pParc = item.pricing.parcel || { docPrice: 5, objBase: 10, objPerKg: 2 };

                    const badgeClass = group.region === 'Local' ? 'badge-local' : 'badge-crossborder';
                    const regionLabel = group.region === 'Local' ? 'Local' : 'Cross-Border';

                    let rowStyle = '';
                    if (isFirstRowOfRoute) {
                        rowStyle = 'border-top: 2px solid rgba(212, 175, 55, 0.45);';
                    } else {
                        rowStyle = 'border-top: 1px solid rgba(255, 255, 255, 0.04);';
                    }

                    html += `<tr style="${rowStyle}">`;

                    // 1. Route Corridor (displayed ONCE for all operators on this route)
                    if (isFirstRowOfRoute) {
                        html += `
                            <td rowspan="${groupTariffs.length}" class="col-grouped-route" style="vertical-align:middle; background:rgba(14,23,42,0.75); border-right:1px solid rgba(255,255,255,0.08); padding:16px 14px;">
                                <strong style="color:#ffffff; font-size:14px; line-height:1.4; display:block;">${group.start} ➔ ${group.dest}</strong> ${group.via ? `<div style="font-size:11px; color:#94a3b8; margin-top:3px; line-height:1.3;">${group.via}</div>` : ''}
                                <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                                    <span class="badge-tag ${badgeClass}">${regionLabel}</span>
                                    <span class="badge-tag" style="background:rgba(212,175,55,0.15); color:#d4af37; border:1px solid rgba(212,175,55,0.4);">${groupTariffs.length} ${groupTariffs.length === 1 ? 'Operator' : 'Operators'}</span>
                                </div>
                            </td>
                        `;
                        isFirstRowOfRoute = false;
                    }

                    // 2. Individual Coach Operator & Tariffs
                    html += `
                        <td><strong style="color:#d4af37; font-size:13px;">${item.coachName}</strong></td>
                        <td>
                            <div style="font-size:13px;">
                                <span style="color:#2ecc71; font-weight:700;">Adult: $${pPass.Adult || pPass.Economy || '—'}</span> &nbsp;|&nbsp;
                                <span style="color:#60a5fa;">Child: $${pPass.Child || pPass['Second Class'] || '—'}</span> &nbsp;|&nbsp;
                                <span style="color:#cbd5e1;">Senior: $${pPass.Senior || pPass['First Class'] || '—'}</span>
                            </div>
                        </td>
                        <td style="font-size:12px; color:#cbd5e1;"> Doc: <strong>$${pParc.docPrice || 5}</strong> | 
                            Gadgets: <strong>$${pParc.Gadgets?.base || pParc.objBase || 10}</strong> + $${pParc.Gadgets?.perKg || pParc.objPerKg || 2}/kg | 
                            Perish: <strong>$${pParc.Perishables?.base || 8}</strong>
                        </td>
                        <td style="text-align:right; white-space:nowrap;">
                            <button class="btn-row-edit" onclick="masterDbApp.openEditModal('pricing', '${item.region}', '${item.start}', '${item.dest}', ${item.rIdx}, '${item.coachName}')">Edit Tariff</button>
                        </td>
                    </tr>
                    `;
                });
            });
        }

        html += `</tbody></table>`;
        container.innerHTML = paginationTop + html + paginationBottom;
    },

    // =========================================================
    // SHEET 4: FLEET & BUS VEHICLES LOG SHEET
    // =========================================================
    renderFleetSheet(container) {
        const allBuses = this.getFleetData();

        // Apply filters & search
        const filtered = allBuses.filter(b => {
            if (this.filterCompany !== 'all' && b.company.toLowerCase() !== this.filterCompany.toLowerCase()) return false;
            if (this.filterStatus !== 'all' && (b.status || 'assigned').toLowerCase() !== this.filterStatus.toLowerCase()) return false;
            if (this.searchQuery) {
                const q = this.searchQuery;
                const matchId = (b.id || '').toLowerCase().includes(q);
                const matchPlate = (b.plate || '').toLowerCase().includes(q);
                const matchCompany = (b.company || '').toLowerCase().includes(q);
                const matchModel = `${b.make || ''} ${b.model || ''}`.toLowerCase().includes(q);
                const matchRoute = (b.route || '').toLowerCase().includes(q);
                const matchDriver = (b.driver || '').toLowerCase().includes(q);
                if (!matchId && !matchPlate && !matchCompany && !matchModel && !matchRoute && !matchDriver) return false;
            }
            return true;
        });

        // Group filtered fleet vehicles by route corridor, then by operating company
        const routeGroups = new Map(); // routeKey -> Map(companyKey -> [buses])

        filtered.forEach(bus => {
            const rKey = bus.route || 'Unassigned / Depot Fleet';
            const cKey = bus.company || 'Unassigned Operator';

            if (!routeGroups.has(rKey)) {
                routeGroups.set(rKey, new Map());
            }
            const compMap = routeGroups.get(rKey);
            if (!compMap.has(cKey)) {
                compMap.set(cKey, []);
            }
            compMap.get(cKey).push(bus);
        });

        const allCorridorEntries = Array.from(routeGroups.entries());
        const totalCorridors = allCorridorEntries.length;
        const pageSize = this.pageSize === 'all' ? totalCorridors : (this.pageSize || 50);
        const totalPages = Math.ceil(totalCorridors / pageSize) || 1;
        if (this.currentPage > totalPages) this.currentPage = totalPages;
        if (this.currentPage < 1) this.currentPage = 1;
        const startIdx = (this.currentPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, totalCorridors);
        const corridorsToRender = allCorridorEntries.slice(startIdx, endIdx);

        const paginationTop = this.renderPaginationBar(totalCorridors, filtered.length, 'Route Corridors', true);
        const paginationBottom = this.renderPaginationBar(totalCorridors, filtered.length, 'Route Corridors', false);

        let html = `
            <table class="master-db-table">
                <thead>
                    <tr>
                        <th>Assigned Route Corridor</th>
                        <th>Operating Company</th>
                        <th>Unit Code</th>
                        <th>Plate / Reg</th>
                        <th>Vehicle Make & Model</th>
                        <th>Seats</th>
                        <th>Assigned Driver</th>
                        <th>Assigned Conductor</th>
                        <th>Status</th>
                        <th style="text-align:right;">Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (filtered.length === 0) {
            html += `<tr><td colspan="10" style="text-align:center; padding:30px; color:#888;">No fleet vehicles match current filters.</td></tr>`;
        } else {
            corridorsToRender.forEach(([routeKey, compMap]) => {
                let totalRouteBuses = 0;
                compMap.forEach(buses => { totalRouteBuses += buses.length; });

                let isFirstRowOfRoute = true;

                // Format route corridor and via sub-label if present
                let mainCorridor = routeKey;
                let viaSub = '';
                const viaMatch = routeKey.match(/^(.*?)\s*\((Via.*?)\)$/i);
                if (viaMatch) {
                    mainCorridor = viaMatch[1].trim();
                    viaSub = viaMatch[2].trim();
                }

                compMap.forEach((buses, compKey) => {
                    const compBusCount = buses.length;
                    let isFirstRowOfComp = true;

                    buses.forEach(bus => {
                        let statusBadge = '<span class="badge-tag badge-active">Assigned</span>';
                        if (bus.status === 'unassigned' || bus.route === 'Unassigned') statusBadge = '<span class="badge-tag badge-standby">Standby</span>';
                        else if (bus.status === 'maintenance') statusBadge = '<span class="badge-tag badge-maintenance">Maintenance</span>';

                        // Group demarcation styles
                        let rowStyle = '';
                        if (isFirstRowOfRoute) {
                            rowStyle = 'border-top: 2px solid rgba(212, 175, 55, 0.45);';
                        } else if (isFirstRowOfComp) {
                            rowStyle = 'border-top: 1px solid rgba(52, 152, 219, 0.35);';
                        } else {
                            rowStyle = 'border-top: 1px solid rgba(255, 255, 255, 0.04);';
                        }

                        html += `<tr style="${rowStyle}">`;

                        // 1. Route Corridor (displayed ONCE for all buses on this route)
                        if (isFirstRowOfRoute) {
                            html += `
                                <td rowspan="${totalRouteBuses}" class="col-grouped-route" style="vertical-align:middle; background:rgba(14,23,42,0.75); border-right:1px solid rgba(255,255,255,0.08); padding:16px 14px;">
                                    <strong style="color:#ffffff; font-size:14px; line-height:1.4; display:block;">${mainCorridor}</strong> ${viaSub ? `<div style="font-size:11px; color:#94a3b8; margin-top:3px; line-height:1.3;">${viaSub}</div>` : ''}
                                    <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                                        <span class="badge-tag badge-local">${totalRouteBuses} ${totalRouteBuses === 1 ? 'Bus' : 'Buses'}</span>
                                        <span class="badge-tag" style="background:rgba(212,175,55,0.15); color:#d4af37; border:1px solid rgba(212,175,55,0.4);">${compMap.size} ${compMap.size === 1 ? 'Operator' : 'Operators'}</span>
                                    </div>
                                </td>
                            `;
                            isFirstRowOfRoute = false;
                        }

                        // 2. Operating Company (displayed ONCE for all buses of this company on this route)
                        if (isFirstRowOfComp) {
                            html += `
                                <td rowspan="${compBusCount}" class="col-grouped-company" style="vertical-align:middle; background:rgba(18,30,56,0.6); border-right:1px solid rgba(255,255,255,0.08); padding:14px 12px;">
                                    <span style="color:#d4af37; font-weight:700; font-size:14px; display:block;">${compKey}</span>
                                    <small style="color:#94a3b8; font-size:11px;">${compBusCount} ${compBusCount === 1 ? 'coach assigned' : 'coaches assigned'}</small>
                                </td>
                            `;
                            isFirstRowOfComp = false;
                        }

                        // 3. Individual Bus Vehicle Details & Crew
                        html += `
                            <td><strong style="color:#d4af37; font-family:monospace;">${bus.id || 'UNIT'}</strong></td>
                            <td><strong style="color:#ffffff; font-family:monospace;">${bus.plate || '—'}</strong></td>
                            <td style="font-size:12.5px;">${bus.make || 'Scania'} ${bus.model || 'G7'}</td>
                            <td style="text-align:center; font-weight:700;">${bus.capacity || 65}</td>
                            <td style="font-size:12px;"> ${bus.driver || 'Unassigned'}<br> ${bus.driverNationalId ? `<small style="color:#d4af37; font-family:monospace;">ID: ${bus.driverNationalId}</small><br>` : ''}
                                <small style="color:#94a3b8;">${bus.driverContact || ''}</small>
                            </td>
                            <td style="font-size:12px;"> ${bus.conductor || 'Unassigned'}<br> ${bus.conductorNationalId ? `<small style="color:#d4af37; font-family:monospace;">ID: ${bus.conductorNationalId}</small><br>` : ''}
                                <small style="color:#94a3b8;">${bus.conductorContact || ''}</small>
                            </td>
                            <td>${statusBadge}</td>
                            <td style="text-align:right; white-space:nowrap;">
                                <button class="btn-row-edit" onclick="masterDbApp.openEditModal('fleet', '${bus.company}', '${encodeURIComponent(bus.key || bus.id)}')">Edit</button>
                                <button class="btn-row-del" onclick="masterDbApp.deleteRecord('fleet', '${bus.company}', '${encodeURIComponent(bus.key || bus.id)}')">Decommission</button>
                            </td>
                        </tr>
                        `;
                    });
                });
            });
        }

        html += `</tbody></table>`;
        container.innerHTML = paginationTop + html + paginationBottom;
    },

    // =========================================================
    // SHEET 5: BUS COMPANIES & OPERATORS DIRECTORY LOG SHEET
    // =========================================================
    renderCompaniesSheet(container) {
        let comps = {};
        if (typeof adminApp !== 'undefined' && adminApp.loadCompanies) {
            comps = adminApp.loadCompanies();
        }

        const compList = Object.values(comps);

        const filtered = compList.filter(c => {
            if (this.filterStatus !== 'all' && (c.status || 'Active').toLowerCase() !== this.filterStatus.toLowerCase()) return false;
            if (this.searchQuery) {
                const q = this.searchQuery;
                const matchName = (c.name || '').toLowerCase().includes(q);
                const matchParent = (c.parentCompany || '').toLowerCase().includes(q);
                const matchLicense = (c.license || '').toLowerCase().includes(q);
                const matchContact = (c.contact || '').toLowerCase().includes(q);
                if (!matchName && !matchParent && !matchLicense && !matchContact) return false;
            }
            return true;
        });

        let html = `
            <table class="master-db-table">
                <thead>
                    <tr>
                        <th>Company Name</th>
                        <th>Corporate Entity & Sub-Brands</th>
                        <th>Transport License</th>
                        <th>HQ Address & Contact</th>
                        <th>Settlement Account</th>
                        <th>Commission %</th>
                        <th>Account Status</th>
                        <th style="text-align:right;">Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (filtered.length === 0) {
            html += `<tr><td colspan="8" style="text-align:center; padding:30px; color:#888;">No bus company records found.</td></tr>`;
        } else {
            filtered.forEach(c => {
                const isSuspended = (c.status === 'Suspended');
                const statusBadge = isSuspended
                    ? '<span class="badge-tag badge-suspended">Suspended</span>'
                    : '<span class="badge-tag badge-active">Active</span>';

                const safeName = (c.name || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');

                html += `
                    <tr>
                        <td><strong style="color:#ffffff; font-size:14px;">${c.name}</strong></td>
                        <td>
                            <strong>${c.parentCompany || c.name}</strong><br>
                            <small style="color:#d4af37;">${c.operatingCoaches || c.name}</small>
                        </td>
                        <td><code style="color:#60a5fa;">${c.license || 'OL-REG'}</code></td>
                        <td style="font-size:12px; color:#cbd5e1;"> ${c.address || 'Harare'}<br>
                            <small style="color:#94a3b8;">${c.contact || ''}</small>
                        </td>
                        <td style="font-size:12px;"> ${c.bank || 'CABS'}<br>
                            <small style="color:#888;">Merchant ID: ${c.merchantId || 'INB-001'}</small>
                        </td>
                        <td style="text-align:center; font-weight:700; color:#2ecc71;">${(c.commissionRate || 5.0).toFixed(1)}%</td>
                        <td>${statusBadge}</td>
                        <td style="text-align:right; white-space:nowrap;">
                            <button class="btn-row-edit" onclick="masterDbApp.openEditModal('company', '${safeName}')">Edit</button>
                            <button class="btn-row-view" onclick="masterDbApp.openOperatorView('${safeName}')">Operator View</button>
                            <button class="btn-row-del" onclick="masterDbApp.toggleCompanyStatus('${safeName}')">${isSuspended ? 'Activate' : 'Suspend'}</button>
                        </td>
                    </tr>
                `;
            });
        }

        html += `</tbody></table>`;
        container.innerHTML = html;
    },

    openOperatorView(companyName) {
        if (typeof companyApp !== 'undefined') {
            companyApp.setAdminDelegatedMode(true, companyName, 'admin-database-screen');
            companyApp.changeActiveCompany(companyName, 'scheduling');
            if (typeof app !== 'undefined' && app.showScreen) {
                app.showScreen('company-dashboard-screen');
            }
        } else if (typeof adminApp !== 'undefined' && adminApp.openInCompanyApp) {
            adminApp.openInCompanyApp(companyName, 'admin-database-screen');
        }
    },

    toggleCompanyStatus(companyName) {
        if (typeof adminApp !== 'undefined') {
            adminApp.toggleAccountStatus(companyName);
            this.logAudit("Status Toggled", "Bus Company", `Company "${companyName}" operational status modified.`);
            this.updateKPICounters();
            this.renderActiveSheet();
        }
    },

    // =========================================================
    // SHEET 6: USERS & ACCESS CREDENTIALS REGISTRY LOG SHEET
    // =========================================================
    renderUsersSheet(container) {
        let usersMap = {};
        if (typeof authApp !== 'undefined') {
            usersMap = authApp.getUsers() || {};
            if (Object.keys(usersMap).length === 0 && authApp.init) {
                authApp.init();
                usersMap = authApp.getUsers() || {};
            }
        }

        // Deduplicate users by username
        const uniqueUsers = new Map();
        Object.values(usersMap).forEach(u => {
            if (u && u.username && !uniqueUsers.has(u.username)) {
                uniqueUsers.set(u.username, u);
            }
        });

        const userList = Array.from(uniqueUsers.values());

        const filtered = userList.filter(u => {
            if (this.filterRole !== 'all' && (u.role || '').toLowerCase() !== this.filterRole.toLowerCase()) return false;
            if (this.searchQuery) {
                const q = this.searchQuery;
                const matchU = (u.username || '').toLowerCase().includes(q);
                const matchName = (u.name || `${u.fname||''} ${u.lname||''}`).toLowerCase().includes(q);
                const matchEmail = (u.email || '').toLowerCase().includes(q);
                const matchPhone = (u.phone || '').toLowerCase().includes(q);
                if (!matchU && !matchName && !matchEmail && !matchPhone) return false;
            }
            return true;
        });

        let html = `
            <table class="master-db-table">
                <thead>
                    <tr>
                        <th>Account ID</th>
                        <th>Username</th>
                        <th>System Role</th>
                        <th>Affiliated Entity / Company</th>
                        <th>Full Name</th>
                        <th>Contact Email & Phone</th>
                        <th>Account Status</th>
                        <th style="text-align:right;">Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (filtered.length === 0) {
            html += `<tr><td colspan="8" style="text-align:center; padding:30px; color:#888;">No user accounts found.</td></tr>`;
        } else {
            filtered.forEach(u => {
                let roleBadge = '<span class="badge-tag badge-role-traveler">Traveler</span>';
                if (u.role === 'Admin') roleBadge = '<span class="badge-tag badge-role-admin">Admin</span>';
                else if (u.role === 'Bus Company') roleBadge = '<span class="badge-tag badge-role-company">Bus Company</span>';
                else if (u.role === 'Bus Operator' || u.role === 'Driver' || u.role === 'Conductor') {
                    roleBadge = `<span class="badge-tag" style="background:rgba(52,152,219,0.2); color:#60a5fa; border:1px solid #3b82f6;">${u.designation || 'Bus Operator'}</span>`;
                }

                let fullName = u.name || `${u.fname || ''} ${u.lname || ''}`.trim() || '—';
                if (u.nationalId) {
                    fullName += `<br><small style="color:#d4af37; font-family:monospace;">NID: ${u.nationalId}</small>`;
                }

                let entity = u.name || (u.role === 'Admin' ? 'System Operations' : 'Independent Traveler');
                if (u.role === 'Bus Operator' || u.role === 'Driver' || u.role === 'Conductor') {
                    entity = `${u.coach || u.company || 'Inter Africa'}${u.assignedBus || u.busId ? ` (${u.assignedBus || u.busId})` : ''}`;
                }

                const statusBadge = (u.status === 'Disabled')
                    ? '<span class="badge-tag badge-suspended">Disabled</span>'
                    : '<span class="badge-tag badge-active">Active</span>';

                html += `
                    <tr>
                        <td><code style="color:#d4af37;">${u.id || 'CT-USER'}</code></td>
                        <td><strong style="color:#ffffff;">${u.username}</strong></td>
                        <td>${roleBadge}</td>
                        <td style="color:#60a5fa; font-weight:600;">${entity}</td>
                        <td>${fullName}</td>
                        <td style="font-size:12px; color:#cbd5e1;"> ${u.email || '—'}<br>
                            <small style="color:#94a3b8;">${u.phone || ''}</small>
                        </td>
                        <td>${statusBadge}</td>
                        <td style="text-align:right; white-space:nowrap;">
                            <button class="btn-row-edit" onclick="masterDbApp.openEditModal('user', '${u.username}')">Edit</button>
                            <button class="btn-row-del" onclick="masterDbApp.deleteRecord('user', '${u.username}')">Delete</button>
                        </td>
                    </tr>
                `;
            });
        }

        html += `</tbody></table>`;
        container.innerHTML = html;
    },

    // =========================================================
    // SHEET 7: MASTER LEDGER & PLATFORM DATA SYNC CONSOLE
    // =========================================================
    renderBackupSheet(container) {
        let localDbCount = 0;
        let crossDbCount = 0;
        if (typeof LOCAL_DB !== 'undefined') {
            Object.values(LOCAL_DB).forEach(c => { localDbCount += Object.keys(c.destinations || {}).length; });
        }
        if (typeof CROSSBORDER_DB !== 'undefined') {
            Object.values(CROSSBORDER_DB).forEach(c => { crossDbCount += Object.keys(c.destinations || {}).length; });
        }

        const companiesCount = (typeof companyApp !== 'undefined') ? companyApp.getAllCompaniesList().length : 11;
        const timetablesStored = !!localStorage.getItem('travelwise_v3_timetables');
        const companiesStored = !!localStorage.getItem('travelwise_v3_companies');
        const usersStored = !!localStorage.getItem('travelwise_v3_users');

        let auditRowsHtml = '';
        this.auditLogs.forEach(entry => {
            auditRowsHtml += `
                <tr>
                    <td style="font-family:monospace; color:#d4af37; font-size:12px;">${entry.time}</td>
                    <td><strong>${entry.action}</strong></td>
                    <td><span class="badge-tag badge-local">${entry.entity}</span></td>
                    <td style="color:#cbd5e1; font-size:12px;">${entry.details}</td>
                </tr>
            `;
        });

        const html = `
            <div style="padding: 20px;">
                <h3 style="color:#d4af37; margin-bottom:10px;">Master Platform Ledger & Synchronization Audit</h3>
                <p style="color:#aaa; font-size:13.5px; margin-bottom:25px;"> This console provides continuous data verification across all in-memory registries, local storage keys, and relational directories.
                </p>

                <!-- Data Integrity Status Cards -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:15px; margin-bottom:30px;">
                    <div style="background:rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.1); border-radius:10px; padding:18px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <strong style="color:#ffffff;">Local Journey Network</strong>
                            <span class="badge-tag badge-active">Synchronized</span>
                        </div>
                        <div style="font-size:22px; font-weight:800; color:#2ecc71;">${localDbCount} City Corridors</div>
                        <p style="color:#888; font-size:12px; margin-top:5px;">Storage Key: <code>travelwise_v3_local_db</code></p>
                    </div>

                    <div style="background:rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.1); border-radius:10px; padding:18px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <strong style="color:#ffffff;">Cross-Border Network</strong>
                            <span class="badge-tag badge-active">Synchronized</span>
                        </div>
                        <div style="font-size:22px; font-weight:800; color:#a855f7;">${crossDbCount} Regional Corridors</div>
                        <p style="color:#888; font-size:12px; margin-top:5px;">Storage Key: <code>travelwise_v3_crossborder_db</code></p>
                    </div>

                    <div style="background:rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.1); border-radius:10px; padding:18px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <strong style="color:#ffffff;">Partner Bus Companies</strong>
                            <span class="badge-tag badge-active">${companiesStored ? 'Persistent' : 'Seeded'}</span>
                        </div>
                        <div style="font-size:22px; font-weight:800; color:#d4af37;">${companiesCount} Active Operators</div>
                        <p style="color:#888; font-size:12px; margin-top:5px;">Storage Key: <code>travelwise_v3_companies</code></p>
                    </div>

                    <div style="background:rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.1); border-radius:10px; padding:18px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <strong style="color:#ffffff;">Timetable Departure Matrices</strong>
                            <span class="badge-tag badge-active">${timetablesStored ? 'Persistent' : 'Memory Synced'}</span>
                        </div>
                        <div style="font-size:22px; font-weight:800; color:#3b82f6;">Multi-Timeline Active</div>
                        <p style="color:#888; font-size:12px; margin-top:5px;">Storage Key: <code>travelwise_v3_timetables</code></p>
                    </div>
                </div>

                <!-- Utilities & Actions -->
                <div style="background:rgba(212,175,55,0.05); border:1px solid rgba(212,175,55,0.3); border-radius:12px; padding:20px; margin-bottom:30px;">
                    <h4 style="color:#d4af37; margin-bottom:12px;">Master Platform Backup & Disaster Recovery</h4>
                    <p style="color:#cbd5e1; font-size:13px; margin-bottom:18px;"> Generate an authoritative snapshot of the entire TravelWise platform state including all routes, timetables, fares, fleet vehicles, bus companies, and credentials.
                    </p>
                    <div style="display:flex; gap:12px; flex-wrap:wrap;">
                        <button class="master-btn-action master-btn-add" onclick="masterDbApp.downloadMasterBackup()">
                             Download Master Snapshot (JSON)
                        </button>
                        <button class="master-btn-action master-btn-export" onclick="document.getElementById('master-restore-input').click()">
                             Restore Platform From Backup
                        </button>
                        <input type="file" id="master-restore-input" style="display:none;" accept=".json" onchange="masterDbApp.handleBackupRestore(event)">
                        <button class="master-btn-action master-btn-sync" onclick="masterDbApp.forceSyncAll()">
                             Force Re-Index & Cross-Sync All Stores
                        </button>
                    </div>
                </div>

                <!-- Master DB Audit Log -->
                <h4 style="color:#d4af37; margin-bottom:12px;">Master Database Transaction Audit Log</h4>
                <div class="master-db-table-wrapper" style="max-height:300px; overflow-y:auto;">
                    <table class="master-db-table">
                        <thead>
                            <tr>
                                <th>Timestamp</th>
                                <th>Operation</th>
                                <th>Entity Affected</th>
                                <th>Summary / Outcome</th>
                            </tr>
                        </thead>
                        <tbody> ${auditRowsHtml}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        container.innerHTML = html;
    },

    // =========================================================
    // MODAL EDITING & ADDING CONTROLLERS
    // =========================================================
    openAddModal() {
        this.openEditModal(this.activeTab, 'NEW');
    },

    openEditModal(type, ...params) {
        this._modalContext = { type, params };
        const modal = document.getElementById('master-db-modal');
        const title = document.getElementById('master-modal-title');
        const badge = document.getElementById('master-modal-entity-badge');
        const body = document.getElementById('master-modal-body');

        if (!modal || !body) return;

        const isNew = params[0] === 'NEW';
        badge.textContent = type.toUpperCase();

        if (type === 'routes' || type === 'route') {
            title.textContent = isNew ? "Add Route Corridor" : "Edit Route Corridor";
            this.buildRouteForm(body, isNew, params);
        } else if (type === 'timetables' || type === 'timetable') {
            title.textContent = isNew ? "Add Departure Slot" : "Edit Departure Schedule";
            this.buildTimetableForm(body, isNew, params);
        } else if (type === 'pricing') {
            title.textContent = isNew ? "Add Tariff Rule" : "Edit Route Tariffs";
            this.buildPricingForm(body, isNew, params);
        } else if (type === 'fleet') {
            title.textContent = isNew ? "Register Fleet Vehicle" : "Edit Fleet Vehicle Specs";
            this.buildFleetForm(body, isNew, params);
        } else if (type === 'companies' || type === 'company') {
            title.textContent = isNew ? "Register New Bus Company" : "Edit Bus Company Profile";
            this.buildCompanyForm(body, isNew, params);
        } else if (type === 'users' || type === 'user') {
            title.textContent = isNew ? "Register System User" : "Edit User Account & Credentials";
            this.buildUserForm(body, isNew, params);
        }

        modal.classList.remove('hidden');
    },

    closeModal() {
        const modal = document.getElementById('master-db-modal');
        if (modal) modal.classList.add('hidden');
        this._modalContext = null;
    },

    // 1. Route Form
    buildRouteForm(container, isNew, params) {
        let reg = 'Local', start = '', dest = '', idx = 0;
        let routeData = { via: '', coaches: {} };
        let startStats = '', destStats = '';

        if (!isNew) {
            reg = params[0] || 'Local';
            start = params[1] || '';
            dest = params[2] || '';
            idx = params[3] || 0;
            const db = reg === 'Local' ? LOCAL_DB : CROSSBORDER_DB;
            routeData = db[start]?.destinations?.[dest]?.routes?.[idx] || { via: '', coaches: {} };
            startStats = (db[start]?.stations || []).join(', ');
            destStats = (db[dest]?.stations || []).join(', ');
        }

        container.innerHTML = `
            <div class="master-modal-grid">
                <div>
                    <label>Network Region</label>
                    <select id="m-route-reg">
                        <option value="Local" ${reg === 'Local' ? 'selected' : ''}>Local Network (Zimbabwe)</option>
                        <option value="CrossBorder" ${reg === 'CrossBorder' ? 'selected' : ''}>Cross-Border Regional Network</option>
                    </select>
                </div>
                <div>
                    <label>Via Towns & Corridors</label>
                    <input type="text" id="m-route-via" value="${routeData.via || ''}" placeholder="e.g. Norton, Chegutu, Kadoma">
                </div>
                <div>
                    <label>Origin City</label>
                    <input type="text" id="m-route-start" value="${start}" ${!isNew ? 'readonly' : ''} placeholder="e.g. Harare">
                </div>
                <div>
                    <label>Destination City</label>
                    <input type="text" id="m-route-dest" value="${dest}" ${!isNew ? 'readonly' : ''} placeholder="e.g. Bulawayo">
                </div>
                <div class="master-modal-full">
                    <label>Origin Departure Stations (comma-separated)</label>
                    <input type="text" id="m-route-start-stations" value="${startStats}" placeholder="e.g. Mbare Musika, Roadport, Showgrounds">
                </div>
                <div class="master-modal-full">
                    <label>Destination Terminus Stations (comma-separated)</label>
                    <input type="text" id="m-route-dest-stations" value="${destStats}" placeholder="e.g. Renkini Terminus, City Centre">
                </div>
                <div class="master-modal-full">
                    <label>Active Operating Coaches (comma-separated)</label>
                    <input type="text" id="m-route-coaches" value="${Object.keys(routeData.coaches || {}).join(', ')}" placeholder="e.g. Inter Africa, ZUPCO, CAG Tours">
                </div>
            </div>
        `;
    },

    // 2. Timetable Form
    buildTimetableForm(container, isNew, params) {
        let item = { route: 'Harare to Masvingo', company: 'Inter Africa', busId: 'IA-D001-CT', reg: 'ABG 1347', days: ['Daily'], departureTimes: ['08:00 AM'], waypoints: 'Mbare ➔ Boka', arrival: '12:00 PM' };
        if (!isNew && params[0] !== undefined) {
            if (typeof params[0] === 'number' && this._renderedSlots && this._renderedSlots[params[0]]) {
                item = this._renderedSlots[params[0]];
            } else if (typeof params[0] === 'string') {
                try { item = JSON.parse(decodeURIComponent(params[0])); } catch (e) {}
            }
        }

        const allCompanies = (typeof companyApp !== 'undefined') ? companyApp.getAllCompaniesList() : ['Inter Africa', 'Eagle Liner', 'ZUPCO', 'CAG Tours'];
        const companyOpts = allCompanies.map(c => `<option value="${c}" ${c === item.company ? 'selected' : ''}>${c}</option>`).join('');

        container.innerHTML = `
            <div class="master-modal-grid">
                <div>
                    <label>Route Corridor</label>
                    <input type="text" id="m-tt-route" value="${item.route || ''}" placeholder="e.g. Harare to Masvingo">
                </div>
                <div>
                    <label>Operating Bus Company</label>
                    <select id="m-tt-company">${companyOpts}</select>
                </div>
                <div>
                    <label>Bus Unit Code</label>
                    <input type="text" id="m-tt-busid" value="${item.busId || ''}" placeholder="e.g. IA-D001-CT">
                </div>
                <div>
                    <label>Vehicle License Plate</label>
                    <input type="text" id="m-tt-plate" value="${item.reg || ''}" placeholder="e.g. AFG 1234">
                </div>
                <div>
                    <label>Departure Time(s) (comma-separated for T1, T2)</label>
                    <input type="text" id="m-tt-times" value="${(item.departureTimes || []).join(', ')}" placeholder="e.g. 06:00 AM, 04:00 PM">
                </div>
                <div>
                    <label>Estimated Destination Arrival Time(s) (comma-separated for T1, T2)</label>
                    <input type="text" id="m-tt-arrival" value="${item.arrival || ''}" placeholder="e.g. 10:30 AM, 08:00 PM">
                </div>
                <div class="master-modal-full">
                    <label>Intermediate Waypoints & Station Times</label>
                    <input type="text" id="m-tt-waypoints" value="${item.waypoints || ''}" placeholder="e.g. Town (06:00 AM) ➔ Mbare (06:30 AM) ➔ Boka (07:00 AM)">
                </div>
            </div>
        `;
    },

    // 3. Pricing Form
    buildPricingForm(container, isNew, params) {
        let reg = params[0] || 'Local';
        let start = params[1] || '';
        let dest = params[2] || '';
        let rIdx = params[3] || 0;
        let coachName = params[4] || 'Inter Africa';

        const db = reg === 'Local' ? LOCAL_DB : CROSSBORDER_DB;
        const coachData = db[start]?.destinations?.[dest]?.routes?.[rIdx]?.coaches?.[coachName] || {};
        const pPass = coachData.pricing?.passenger || { Adult: coachData.price || 10, Child: 7, Senior: 8 };
        const pParc = coachData.pricing?.parcel || { docPrice: 5, objBase: 10, objPerKg: 2 };

        container.innerHTML = `
            <div class="master-modal-grid">
                <div>
                    <label>Route Corridor</label>
                    <input type="text" value="${start} ➔ ${dest} (${reg})" readonly>
                </div>
                <div>
                    <label>Coach Operator</label>
                    <input type="text" value="${coachName}" readonly>
                </div>
                <div>
                    <label>Adult / Standard Passenger Fare ($)</label>
                    <input type="number" id="m-price-adult" value="${pPass.Adult || pPass.Economy || 10}" step="0.5">
                </div>
                <div>
                    <label>Child Passenger Fare ($)</label>
                    <input type="number" id="m-price-child" value="${pPass.Child || pPass['Second Class'] || 7}" step="0.5">
                </div>
                <div>
                    <label>Senior Citizen Fare ($)</label>
                    <input type="number" id="m-price-senior" value="${pPass.Senior || pPass['First Class'] || 8}" step="0.5">
                </div>
                <div>
                    <label>Document Parcel Flat Rate ($)</label>
                    <input type="number" id="m-price-doc" value="${pParc.docPrice || 5}" step="0.5">
                </div>
                <div>
                    <label>Standard Package Base Rate ($)</label>
                    <input type="number" id="m-price-pkg-base" value="${pParc.objBase || pParc.Gadgets?.base || 10}" step="0.5">
                </div>
                <div>
                    <label>Cargo Rate Per Kg ($)</label>
                    <input type="number" id="m-price-pkg-kg" value="${pParc.objPerKg || pParc.Gadgets?.perKg || 2}" step="0.5">
                </div>
            </div>
        `;
    },

    // 4. Fleet Form
    buildFleetForm(container, isNew, params) {
        let company = params[0] || 'Inter Africa';
        let key = params[1] ? decodeURIComponent(params[1]) : '';
        let bus = { id: 'IA-D001-CT', plate: 'AFG 1234', company: company, make: 'Scania', model: 'Marcopolo G7', capacity: 65, route: 'Harare to Masvingo', driver: 'John Driver', driverContact: '0772123456', conductor: 'Mike Conductor', conductorContact: '0712987654', status: 'assigned' };

        if (!isNew && companyApp) {
            const fleet = companyApp.getCompanyFleet(company) || [];
            const found = fleet.find(b => b.key === key || b.id === key);
            if (found) bus = found;
        }

        const allCompanies = (typeof companyApp !== 'undefined') ? companyApp.getAllCompaniesList() : ['Inter Africa', 'Eagle Liner', 'ZUPCO', 'CAG Tours'];
        const compOpts = allCompanies.map(c => `<option value="${c}" ${c === bus.company ? 'selected' : ''}>${c}</option>`).join('');

        container.innerHTML = `
            <div class="master-modal-grid">
                <div>
                    <label>Bus Unit Code</label>
                    <input type="text" id="m-fleet-id" value="${bus.id || ''}" placeholder="e.g. IA-D038-CT">
                </div>
                <div>
                    <label>License Plate Number</label>
                    <input type="text" id="m-fleet-plate" value="${bus.plate || ''}" placeholder="e.g. AFG 1234">
                </div>
                <div>
                    <label>Bus Operator Company</label>
                    <select id="m-fleet-company">${compOpts}</select>
                </div>
                <div>
                    <label>Passenger Seating Capacity</label>
                    <input type="number" id="m-fleet-capacity" value="${bus.capacity || 65}">
                </div>
                <div>
                    <label>Vehicle Make</label>
                    <input type="text" id="m-fleet-make" value="${bus.make || 'Scania'}" placeholder="e.g. Scania, Volvo, Yutong">
                </div>
                <div>
                    <label>Vehicle Model</label>
                    <input type="text" id="m-fleet-model" value="${bus.model || 'Marcopolo G7'}" placeholder="e.g. Marcopolo G7">
                </div>
                <div>
                    <label>Assigned Route Corridor</label>
                    <input type="text" id="m-fleet-route" value="${bus.route || 'Unassigned'}">
                </div>
                <div>
                    <label>Operational Status</label>
                    <select id="m-fleet-status">
                        <option value="assigned" ${bus.status === 'assigned' ? 'selected' : ''}>Assigned to Route</option>
                        <option value="unassigned" ${bus.status === 'unassigned' ? 'selected' : ''}>Standby / Unassigned</option>
                        <option value="maintenance" ${bus.status === 'maintenance' ? 'selected' : ''}>In Maintenance</option>
                    </select>
                </div>
                <div>
                    <label>Assigned Driver Name</label>
                    <input type="text" id="m-fleet-driver" value="${bus.driver || ''}">
                </div>
                <div>
                    <label>Driver National ID</label>
                    <input type="text" id="m-fleet-driver-nid" value="${bus.driverNationalId || ''}" placeholder="e.g. 22357183W21">
                </div>
                <div>
                    <label>Driver Phone Number</label>
                    <input type="text" id="m-fleet-driver-phone" value="${bus.driverContact || ''}">
                </div>
                <div>
                    <label>Assigned Conductor Name</label>
                    <input type="text" id="m-fleet-cond" value="${bus.conductor || ''}">
                </div>
                <div>
                    <label>Conductor National ID</label>
                    <input type="text" id="m-fleet-cond-nid" value="${bus.conductorNationalId || ''}" placeholder="e.g. 63987412K04">
                </div>
                <div>
                    <label>Conductor Phone Number</label>
                    <input type="text" id="m-fleet-cond-phone" value="${bus.conductorContact || ''}">
                </div>
            </div>
        `;
    },

    // 5. Company Form
    buildCompanyForm(container, isNew, params) {
        let name = params[0] || '';
        let c = { name: '', parentCompany: '', operatingCoaches: '', license: 'OL-10000', address: 'Harare', contact: 'info@travelwise.co.zw', bank: 'CABS - 110928374', merchantId: 'INB-1000', commissionRate: 5.0, status: 'Active' };

        if (!isNew && typeof adminApp !== 'undefined') {
            const comps = adminApp.loadCompanies();
            if (comps[name]) c = comps[name];
        }

        container.innerHTML = `
            <div class="master-modal-grid">
                <div>
                    <label>Official Company Name</label>
                    <input type="text" id="m-co-name" value="${c.name || ''}" ${!isNew ? 'readonly' : ''} placeholder="e.g. Inter Africa">
                </div>
                <div>
                    <label>Parent Corporate Group</label>
                    <input type="text" id="m-co-parent" value="${c.parentCompany || ''}" placeholder="e.g. Mukumba Brothers Holdings">
                </div>
                <div>
                    <label>Sub-Brands & Operating Coaches</label>
                    <input type="text" id="m-co-coaches" value="${c.operatingCoaches || ''}" placeholder="e.g. Inter Africa, Blue Horizon">
                </div>
                <div>
                    <label>Transport Operating License #</label>
                    <input type="text" id="m-co-license" value="${c.license || ''}" placeholder="e.g. OL-90234">
                </div>
                <div class="master-modal-full">
                    <label>HQ Physical Address</label>
                    <input type="text" id="m-co-address" value="${c.address || ''}" placeholder="e.g. Stand 18274, Mbare Musika Terminus, Harare">
                </div>
                <div>
                    <label>Official Contact & Phone</label>
                    <input type="text" id="m-co-contact" value="${c.contact || ''}" placeholder="e.g. +263 242 674 881 / info@interafrica.co.zw">
                </div>
                <div>
                    <label>Bank Settlement Account</label>
                    <input type="text" id="m-co-bank" value="${c.bank || ''}" placeholder="e.g. CABS - 110928374">
                </div>
                <div>
                    <label>Payment Gateway Merchant ID</label>
                    <input type="text" id="m-co-merchant" value="${c.merchantId || ''}" placeholder="e.g. INB-9821">
                </div>
                <div>
                    <label>Platform Commission Rate (%)</label>
                    <input type="number" id="m-co-commission" value="${c.commissionRate || 5.0}" step="0.5">
                </div>
                <div class="master-modal-full">
                    <label>Operational Status</label>
                    <select id="m-co-status">
                        <option value="Active" ${c.status === 'Active' ? 'selected' : ''}>Active (Public Bookings Enabled)</option>
                        <option value="Suspended" ${c.status === 'Suspended' ? 'selected' : ''}>Suspended (Public Bookings Hidden)</option>
                    </select>
                </div>
            </div>
        `;
    },

    // 6. User Form
    buildUserForm(container, isNew, params) {
        let username = params[0] || '';
        let u = { id: `CT-USER-${Math.floor(Math.random()*9000+1000)}`, username: '', role: 'Traveler', name: '', email: '', phone: '', password: 'password123', status: 'Active' };

        if (!isNew && typeof authApp !== 'undefined') {
            const users = authApp.getUsers();
            if (users[username]) u = users[username];
        }

        container.innerHTML = `
            <div class="master-modal-grid">
                <div>
                    <label>Account ID</label>
                    <input type="text" id="m-u-id" value="${u.id || ''}" readonly>
                </div>
                <div>
                    <label>Login Username</label>
                    <input type="text" id="m-u-username" value="${u.username || ''}" ${!isNew ? 'readonly' : ''} placeholder="e.g. john_doe">
                </div>
                <div>
                    <label>Full Legal Name / Entity Name</label>
                    <input type="text" id="m-u-name" value="${u.name || ''}" placeholder="e.g. John Doe">
                </div>
                <div>
                    <label>System Role</label>
                    <select id="m-u-role">
                        <option value="Traveler" ${u.role === 'Traveler' ? 'selected' : ''}>Traveler / Public Passenger</option>
                        <option value="Bus Company" ${u.role === 'Bus Company' ? 'selected' : ''}>Bus Company Operator</option>
                        <option value="Admin" ${u.role === 'Admin' ? 'selected' : ''}>System Administrator</option>
                    </select>
                </div>
                <div>
                    <label>Contact Email</label>
                    <input type="email" id="m-u-email" value="${u.email || ''}" placeholder="e.g. user@travelwise.co.zw">
                </div>
                <div>
                    <label>Contact Phone Number</label>
                    <input type="text" id="m-u-phone" value="${u.phone || ''}" placeholder="e.g. +263 77 123 4567">
                </div>
                <div>
                    <label>Account Password</label>
                    <input type="text" id="m-u-password" value="${u.password || 'password123'}">
                </div>
                <div>
                    <label>Account Status</label>
                    <select id="m-u-status">
                        <option value="Active" ${u.status !== 'Disabled' ? 'selected' : ''}>Active</option>
                        <option value="Disabled" ${u.status === 'Disabled' ? 'selected' : ''}>Disabled</option>
                    </select>
                </div>
            </div>
        `;
    },

    // =========================================================
    // SAVE HANDLER FOR ALL ENTITIES
    // =========================================================
    saveModalRecord() {
        if (!this._modalContext) return;
        const { type, params } = this._modalContext;
        const isNew = params[0] === 'NEW';

        if (type === 'routes' || type === 'route') {
            const reg = document.getElementById('m-route-reg').value;
            const start = document.getElementById('m-route-start').value.trim();
            const dest = document.getElementById('m-route-dest').value.trim();
            const via = document.getElementById('m-route-via').value.trim();
            const startStats = document.getElementById('m-route-start-stations').value;
            const destStats = document.getElementById('m-route-dest-stations').value;
            const coachesStr = document.getElementById('m-route-coaches').value;

            if (!start || !dest) return alert('Origin and Destination cities are required.');

            const db = reg === 'Local' ? LOCAL_DB : CROSSBORDER_DB;
            if (!db[start]) db[start] = { stations: [], destinations: {} };
            if (!db[start].destinations) db[start].destinations = {};
            if (!db[start].destinations[dest]) db[start].destinations[dest] = { routes: [] };
            if (!db[dest]) db[dest] = { stations: [], destinations: {} };

            // Save terminus stations
            db[start].stations = startStats.split(',').map(s => s.trim()).filter(Boolean);
            if (destStats.trim()) {
                db[dest].stations = destStats.split(',').map(s => s.trim()).filter(Boolean);
            }

            const coachNames = coachesStr.split(',').map(s => s.trim()).filter(Boolean);
            const coachesObj = {};
            coachNames.forEach(cName => {
                coachesObj[cName] = {
                    price: 10,
                    departures: { "08:00": 1, "14:30": 1 },
                    pricing: {
                        passenger: { Adult: 10, Child: 7, Senior: 8 },
                        parcel: { docPrice: 5, objBase: 10, objPerKg: 2 }
                    }
                };
            });

            const newRoute = { via: via, coaches: coachesObj };
            const idx = isNew ? "NEW" : params[3];

            if (idx === "NEW" || typeof idx === 'undefined') {
                db[start].destinations[dest].routes.push(newRoute);
            } else {
                db[start].destinations[dest].routes[idx] = newRoute;
            }

            // Persist
            if (typeof app !== 'undefined' && app.saveDatabase) {
                app.saveDatabase();
            }

            this.logAudit(isNew ? "Route Created" : "Route Updated", "Routes & Stations", `${start} ➔ ${dest} (${reg})`);
            app.showToast(`Master DB: Route ${start} ➔ ${dest} successfully saved & synchronized!`);

        } else if (type === 'timetables' || type === 'timetable') {
            const route = document.getElementById('m-tt-route').value.trim();
            const company = document.getElementById('m-tt-company').value.trim();
            const busId = document.getElementById('m-tt-busid').value.trim();
            const plate = document.getElementById('m-tt-plate').value.trim();
            const timesStr = document.getElementById('m-tt-times').value.trim();
            const arrival = document.getElementById('m-tt-arrival').value.trim();
            const waypoints = document.getElementById('m-tt-waypoints').value.trim();

            if (!route || !company) return alert('Route corridor and company are required.');

            // Update in matrix timetables
            if (typeof COMPANY_DB !== 'undefined') {
                if (!COMPANY_DB.timetables) COMPANY_DB.timetables = {};
                if (!COMPANY_DB.timetables[company]) COMPANY_DB.timetables[company] = {};
                
                let routeEntry = COMPANY_DB.timetables[company][route];
                if (!routeEntry && Array.isArray(COMPANY_DB.timetables[company])) {
                    routeEntry = COMPANY_DB.timetables[company].find(r => r.route === route);
                }
                const depTimesList = timesStr.split(',').map(s => s.trim()).filter(Boolean);
                const arrTimesList = arrival.split(',').map(s => s.trim()).filter(Boolean);

                const arrivalObj = {};
                arrTimesList.forEach((aTime, idx) => {
                    arrivalObj['t' + (idx + 1)] = aTime;
                });
                if (arrTimesList.length === 0 && arrival) {
                    arrivalObj.t1 = arrival;
                }

                if (!routeEntry) {
                    routeEntry = { route: route, arrivalStation: arrTimesList[0] || 'Main Rank', buses: [] };
                    COMPANY_DB.timetables[company][route] = routeEntry;
                }
                if (!routeEntry.buses) routeEntry.buses = [];

                let busEntry = routeEntry.buses.find(b => b.busId === busId);
                if (!busEntry) {
                    const initialPt = { name: waypoints || 'Depot' };
                    depTimesList.forEach((dTime, idx) => {
                        initialPt['t' + (idx + 1)] = dTime;
                    });
                    if (depTimesList.length === 0) initialPt.t1 = '08:00 AM';

                    busEntry = {
                        busId: busId,
                        reg: plate,
                        days: { Sun: true, Mon: true, Tue: true, Wed: true, Thu: true, Fri: true, Sat: true },
                        points: [initialPt],
                        arrival: arrivalObj
                    };
                    routeEntry.buses.push(busEntry);
                } else {
                    busEntry.reg = plate;
                    busEntry.arrival = Object.assign(busEntry.arrival || {}, arrivalObj);
                    if (!busEntry.points || busEntry.points.length === 0) {
                        busEntry.points = [{ name: waypoints || 'Depot' }];
                    }
                    depTimesList.forEach((dTime, idx) => {
                        const tKey = 't' + (idx + 1);
                        let pt = busEntry.points.find(p => p[tKey]) || busEntry.points[Math.min(idx, busEntry.points.length - 1)];
                        if (pt) pt[tKey] = dTime;
                    });
                }

                if (typeof companyApp !== 'undefined' && companyApp.persistTimetables) {
                    companyApp.persistTimetables();
                } else {
                    try {
                        localStorage.setItem('travelwise_v3_timetables', JSON.stringify(COMPANY_DB.timetables));
                    } catch (e) {}
                }
            }

            this.logAudit(isNew ? "Departure Added" : "Departure Updated", "Timetables & Schedules", `${route} (${company} - ${busId})`);
            app.showToast(`Master DB: Departure schedule for ${company} saved & synchronized!`);

        } else if (type === 'pricing') {
            const reg = params[0] || 'Local';
            const start = params[1] || '';
            const dest = params[2] || '';
            const rIdx = params[3] || 0;
            const coachName = params[4] || 'Inter Africa';

            const adult = parseFloat(document.getElementById('m-price-adult').value) || 10;
            const child = parseFloat(document.getElementById('m-price-child').value) || 7;
            const senior = parseFloat(document.getElementById('m-price-senior').value) || 8;
            const doc = parseFloat(document.getElementById('m-price-doc').value) || 5;
            const pkgBase = parseFloat(document.getElementById('m-price-pkg-base').value) || 10;
            const pkgKg = parseFloat(document.getElementById('m-price-pkg-kg').value) || 2;

            const db = reg === 'Local' ? LOCAL_DB : CROSSBORDER_DB;
            const route = db[start]?.destinations?.[dest]?.routes?.[rIdx];
            if (route && route.coaches && route.coaches[coachName]) {
                route.coaches[coachName].price = adult;
                route.coaches[coachName].pricing = {
                    passenger: {
                        Adult: adult,
                        Child: child,
                        Senior: senior,
                        Economy: adult,
                        'Second Class': child,
                        'First Class': senior
                    },
                    parcel: {
                        docPrice: doc,
                        objBase: pkgBase,
                        objPerKg: pkgKg,
                        Gadgets: { base: pkgBase, perKg: pkgKg },
                        Edibles: { base: pkgBase, perKg: pkgKg },
                        Perishables: { base: pkgBase, perKg: pkgKg }
                    }
                };

                if (typeof app !== 'undefined' && app.saveDatabase) {
                    app.saveDatabase();
                }
            }

            this.logAudit("Tariff Updated", "Fares & Tariffs", `${start} ➔ ${dest} for ${coachName} (Adult $${adult})`);
            app.showToast(`Master DB: Tariff rules for ${coachName} saved & synchronized!`);

        } else if (type === 'fleet') {
            const company = document.getElementById('m-fleet-company').value;
            const busId = document.getElementById('m-fleet-id').value.trim();
            const plate = document.getElementById('m-fleet-plate').value.trim();
            const capacity = parseInt(document.getElementById('m-fleet-capacity').value) || 65;
            const make = document.getElementById('m-fleet-make').value.trim();
            const model = document.getElementById('m-fleet-model').value.trim();
            const route = document.getElementById('m-fleet-route').value.trim();
            const status = document.getElementById('m-fleet-status').value;
            const driver = document.getElementById('m-fleet-driver').value.trim();
            const driverNID = document.getElementById('m-fleet-driver-nid')?.value.trim() || '';
            const driverPhone = document.getElementById('m-fleet-driver-phone').value.trim();
            const cond = document.getElementById('m-fleet-cond').value.trim();
            const condNID = document.getElementById('m-fleet-cond-nid')?.value.trim() || '';
            const condPhone = document.getElementById('m-fleet-cond-phone').value.trim();

            if (!busId || !plate) return alert('Bus Unit Code and Plate Number are required.');

            if (typeof companyApp !== 'undefined') {
                const fleet = companyApp.getCompanyFleet(company) || [];
                const busKey = isNew ? `${company}::${busId}` : decodeURIComponent(params[1] || `${company}::${busId}`);
                let bus = fleet.find(b => b.key === busKey || b.id === busId);

                if (!bus) {
                    bus = { key: busKey, company: company, id: busId };
                    fleet.push(bus);
                }

                bus.plate = plate;
                bus.capacity = capacity;
                bus.make = make;
                bus.model = model;
                bus.route = route;
                bus.status = status;
                bus.driver = driver;
                bus.driverNationalId = driverNID;
                bus.driverContact = driverPhone;
                bus.conductor = cond;
                bus.conductorNationalId = condNID;
                bus.conductorContact = condPhone;

                companyApp.persistCompanyFleet(company);
            }

            this.logAudit(isNew ? "Fleet Bus Added" : "Fleet Bus Updated", "Fleet & Vehicles", `${busId} (${plate} - ${company})`);
            app.showToast(`Master DB: Fleet vehicle ${busId} saved & synchronized!`);

        } else if (type === 'companies' || type === 'company') {
            const name = document.getElementById('m-co-name').value.trim();
            const parent = document.getElementById('m-co-parent').value.trim();
            const coaches = document.getElementById('m-co-coaches').value.trim();
            const license = document.getElementById('m-co-license').value.trim();
            const address = document.getElementById('m-co-address').value.trim();
            const contact = document.getElementById('m-co-contact').value.trim();
            const bank = document.getElementById('m-co-bank').value.trim();
            const merchant = document.getElementById('m-co-merchant').value.trim();
            const commission = parseFloat(document.getElementById('m-co-commission').value) || 5.0;
            const status = document.getElementById('m-co-status').value;

            if (!name) return alert('Company name is required.');

            if (typeof adminApp !== 'undefined') {
                const comps = adminApp.loadCompanies();
                comps[name] = {
                    name: name,
                    parentCompany: parent || name,
                    operatingCoaches: coaches || name,
                    license: license || 'OL-REG',
                    address: address,
                    contact: contact,
                    bank: bank,
                    merchantId: merchant,
                    commissionRate: commission,
                    status: status
                };
                adminApp.saveCompanies(comps);

                // Ensure user auth credentials exist
                if (typeof authApp !== 'undefined') {
                    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
                    const users = authApp.getUsers();
                    if (!users[slug]) {
                        authApp.saveUser({
                            id: `CT-${slug.substring(0, 4).toUpperCase()}-001`,
                            username: slug,
                            password: "password123",
                            role: "Bus Company",
                            name: name
                        });
                    }
                }
            }

            this.logAudit(isNew ? "Company Registered" : "Company Updated", "Bus Companies", `${name} (Status: ${status})`);
            app.showToast(`Master DB: Company ${name} saved & synchronized across all platform directories!`);

        } else if (type === 'users' || type === 'user') {
            const id = document.getElementById('m-u-id').value.trim();
            const username = document.getElementById('m-u-username').value.trim();
            const name = document.getElementById('m-u-name').value.trim();
            const role = document.getElementById('m-u-role').value;
            const email = document.getElementById('m-u-email').value.trim();
            const phone = document.getElementById('m-u-phone').value.trim();
            const pass = document.getElementById('m-u-password').value.trim();
            const status = document.getElementById('m-u-status').value;

            if (!username) return alert('Username is required.');

            if (typeof authApp !== 'undefined') {
                const userObj = {
                    id: id || `CT-USR-${Math.floor(Math.random()*9000+1000)}`,
                    username: username,
                    name: name,
                    role: role,
                    email: email,
                    phone: phone,
                    password: pass,
                    status: status
                };
                authApp.saveUser(userObj);
            }

            this.logAudit(isNew ? "User Registered" : "User Updated", "Users & Credentials", `${username} (${role})`);
            app.showToast(`Master DB: User ${username} saved & synchronized!`);
        }

        this.closeModal();
        this.updateKPICounters();
        this.renderActiveSheet();
    },

    deleteRecord(type, ...params) {
        if (!confirm(`Are you sure you want to delete this master ${type} record? This change is permanent and will sync across all platform directories.`)) {
            return;
        }

        if (type === 'route') {
            const reg = params[0];
            const start = params[1];
            const dest = params[2];
            const idx = params[3];
            const db = reg === 'Local' ? LOCAL_DB : CROSSBORDER_DB;

            if (db[start]?.destinations?.[dest]?.routes) {
                db[start].destinations[dest].routes.splice(idx, 1);
                if (db[start].destinations[dest].routes.length === 0) {
                    delete db[start].destinations[dest];
                }
                if (typeof app !== 'undefined' && app.saveDatabase) {
                    app.saveDatabase();
                }
                this.logAudit("Route Deleted", "Routes & Stations", `${start} ➔ ${dest} (${reg})`);
                app.showToast(`Route ${start} ➔ ${dest} removed from master database.`);
            }

        } else if (type === 'fleet') {
            const company = params[0];
            const busKey = decodeURIComponent(params[1]);
            if (typeof companyApp !== 'undefined') {
                const fleet = companyApp.getCompanyFleet(company) || [];
                const idx = fleet.findIndex(b => b.key === busKey || b.id === busKey);
                if (idx !== -1) {
                    fleet.splice(idx, 1);
                    companyApp.persistCompanyFleet(company);
                    this.logAudit("Bus Decommissioned", "Fleet & Vehicles", `${busKey} (${company})`);
                    app.showToast(`Fleet vehicle decommissioned.`);
                }
            }

        } else if (type === 'user') {
            const username = params[0];
            if (typeof authApp !== 'undefined') {
                const users = authApp.getUsers();
                delete users[username];
                localStorage.setItem(USERS_KEY, JSON.stringify(users));
                this.logAudit("User Removed", "Users & Credentials", username);
                app.showToast(`User ${username} removed from auth registry.`);
            }

        } else if (type === 'timetable') {
            let item = {};
            if (typeof params[0] === 'number' && this._renderedSlots && this._renderedSlots[params[0]]) {
                item = this._renderedSlots[params[0]];
            } else if (typeof params[0] === 'string') {
                try { item = JSON.parse(decodeURIComponent(params[0])); } catch (e) {}
            }
            if (typeof COMPANY_DB !== 'undefined' && COMPANY_DB.timetables && item.company) {
                const compRoutes = COMPANY_DB.timetables[item.company];
                if (compRoutes) {
                    const r = compRoutes[item.route] || (Array.isArray(compRoutes) ? compRoutes.find(x => x.route === item.route) : null);
                    if (r && r.buses) {
                        const bIdx = r.buses.findIndex(b => b.busId === item.busId);
                        if (bIdx !== -1) {
                            r.buses.splice(bIdx, 1);
                            if (typeof companyApp !== 'undefined' && companyApp.persistTimetables) {
                                companyApp.persistTimetables();
                            } else {
                                try {
                                    localStorage.setItem('travelwise_v3_timetables', JSON.stringify(COMPANY_DB.timetables));
                                } catch (e) {}
                            }
                            this.logAudit("Departure Slot Removed", "Timetables & Schedules", `${item.route} - ${item.busId}`);
                            if (typeof app !== 'undefined' && app.showToast) app.showToast(`Departure slot removed.`);
                        }
                    }
                }
            }
        }

        this.updateKPICounters();
        this.renderActiveSheet();
    },

    // =========================================================
    // EXPORT & RESTORE UTILITIES
    // =========================================================
    exportActiveSheet() {
        let exportData = {};
        if (this.activeTab === 'routes') {
            exportData = { localRoutes: LOCAL_DB, crossborderRoutes: CROSSBORDER_DB };
        } else if (this.activeTab === 'timetables') {
            exportData = COMPANY_DB.timetables || {};
        } else if (this.activeTab === 'companies') {
            exportData = typeof adminApp !== 'undefined' ? adminApp.loadCompanies() : {};
        } else if (this.activeTab === 'fleet') {
            const allFleet = {};
            const comps = typeof companyApp !== 'undefined' ? companyApp.getAllCompaniesList() : [];
            comps.forEach(c => { allFleet[c] = companyApp.getCompanyFleet(c); });
            exportData = allFleet;
        } else if (this.activeTab === 'users') {
            exportData = typeof authApp !== 'undefined' ? authApp.getUsers() : {};
        } else {
            this.downloadMasterBackup();
            return;
        }

        const jsonStr = JSON.stringify(exportData, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `travelwise_log_sheet_${this.activeTab}_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        app.showToast(`Exported ${this.activeTab} log sheet as JSON.`);
    },

    downloadMasterBackup() {
        const readStore = (k) => {
            try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; }
        };
        const fullBackup = {
            version: "TravelWise_V3_Master_Ledger",
            timestamp: new Date().toISOString(),
            local_db: typeof LOCAL_DB !== 'undefined' ? LOCAL_DB : {},
            crossborder_db: typeof CROSSBORDER_DB !== 'undefined' ? CROSSBORDER_DB : {},
            companies: typeof adminApp !== 'undefined' ? adminApp.loadCompanies() : {},
            timetables: typeof COMPANY_DB !== 'undefined' ? (COMPANY_DB.timetables || {}) : {},
            users: typeof authApp !== 'undefined' ? authApp.getUsers() : {},
            bookings: readStore('travelwise_v3_bookings'),
            parcels: readStore('travelwise_v3_parcels'),
            food_orders: readStore('travelwise_v3_food_orders'),
            private_hires: readStore('travelwise_v3_private_hires'),
            refunds: readStore('travelwise_v3_refunds'),
            resales: readStore('travelwise_v3_resales'),
            notifications: readStore('travelwise_v3_notifications'),
            auditLogs: this.auditLogs
        };

        const jsonStr = JSON.stringify(fullBackup, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `travelwise_master_platform_backup_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.logAudit("Platform Backup Downloaded", "System Ledger", "Full platform snapshot exported.");
        app.showToast("Full Master Platform Database exported successfully!");
    },

    handleBackupRestore(event) {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.local_db) {
                    Object.assign(LOCAL_DB, data.local_db);
                    localStorage.setItem('travelwise_v3_local_db', JSON.stringify(LOCAL_DB));
                }
                if (data.crossborder_db) {
                    Object.assign(CROSSBORDER_DB, data.crossborder_db);
                    localStorage.setItem('travelwise_v3_crossborder_db', JSON.stringify(CROSSBORDER_DB));
                }
                if (data.companies) {
                    localStorage.setItem('travelwise_v3_companies', JSON.stringify(data.companies));
                }
                if (data.timetables && typeof COMPANY_DB !== 'undefined') {
                    COMPANY_DB.timetables = data.timetables;
                    localStorage.setItem('travelwise_v3_timetables', JSON.stringify(data.timetables));
                }
                if (data.users) {
                    localStorage.setItem(USERS_KEY, JSON.stringify(data.users));
                }
                if (Array.isArray(data.bookings)) localStorage.setItem('travelwise_v3_bookings', JSON.stringify(data.bookings));
                if (Array.isArray(data.parcels)) localStorage.setItem('travelwise_v3_parcels', JSON.stringify(data.parcels));
                if (Array.isArray(data.food_orders)) localStorage.setItem('travelwise_v3_food_orders', JSON.stringify(data.food_orders));
                if (Array.isArray(data.private_hires)) localStorage.setItem('travelwise_v3_private_hires', JSON.stringify(data.private_hires));
                if (Array.isArray(data.refunds)) localStorage.setItem('travelwise_v3_refunds', JSON.stringify(data.refunds));
                if (Array.isArray(data.resales)) localStorage.setItem('travelwise_v3_resales', JSON.stringify(data.resales));
                if (Array.isArray(data.notifications)) localStorage.setItem('travelwise_v3_notifications', JSON.stringify(data.notifications));
                if (typeof travelerApp !== 'undefined' && travelerApp.syncPlatformDatabases) {
                    travelerApp.syncPlatformDatabases();
                }

                this.logAudit("Backup Restored", "System Ledger", "Full master platform database restored from file.");
                alert("Platform master database successfully restored and synchronized!");
                this.updateKPICounters();
                this.renderActiveSheet();
            } catch (err) {
                alert("Failed to parse backup JSON file: " + err.message);
            }
        };
        reader.readAsText(file);
    },

    forceSyncAll() {
        if (this.invalidateCache) {
            this.invalidateCache();
        }
        if (typeof app !== 'undefined' && app.loadDatabase) {
            app.loadDatabase();
        }
        if (typeof companyApp !== 'undefined' && companyApp.loadMasterDatabases) {
            companyApp.loadMasterDatabases();
        }
        if (typeof adminApp !== 'undefined' && adminApp.loadCompanies) {
            adminApp.loadCompanies();
        }
        if (typeof travelerApp !== 'undefined' && travelerApp.syncPlatformDatabases) {
            travelerApp.syncPlatformDatabases();
        }

        this.updateKPICounters();
        this.renderActiveSheet();
        this.logAudit("Cross-Platform Sync Forced", "System Ledger", "All caches re-indexed against storage.");
        app.showToast("Platform databases successfully re-indexed & synchronized!");
    }
};

// Global export & compatibility hooks
if (typeof window !== 'undefined') window.masterDbApp = masterDbApp;
if (typeof global !== 'undefined') global.masterDbApp = masterDbApp;
if (typeof app !== 'undefined') {
    app.masterDb = masterDbApp;
}
