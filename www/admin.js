const adminApp = {
    // SECURITY TABS
    showSecurityTab(tabId) {
        document.getElementById('admin-team-tab').classList.add('hidden');
        document.getElementById('audit-log-tab').classList.add('hidden');
        document.getElementById('threat-monitor-tab').classList.add('hidden');
        document.getElementById(tabId + '-tab').classList.remove('hidden');
    },

    // FINANCE TABS
    showFinanceTab(tabId) {
        document.getElementById('finance-revenue-tab').classList.add('hidden');
        document.getElementById('finance-escrow-tab').classList.add('hidden');
        document.getElementById('finance-payouts-tab').classList.add('hidden');
        document.getElementById('finance-exchange-tab').classList.add('hidden');
        document.getElementById('finance-' + tabId + '-tab').classList.remove('hidden');
    },

    // SUPPORT TABS
    showSupportTab(tabId) {
        const area = document.getElementById('support-content-area');
        if (!area) return;
        if (tabId === 'ticket-db') {
            let liveTicketRows = '';
            try {
                const raw = localStorage.getItem('travelwise_v3_bookings');
                const bookings = raw ? JSON.parse(raw) : [];
                liveTicketRows = bookings.map(b => `
                    <tr class="admin-ticket-row" style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:10px;"><strong>${b.ticketId}</strong></td>
                        <td>${b.passengerName} (@${b.ownerUsername || 'traveler_demo'})</td>
                        <td>${b.coach} (${b.origin} ➔ ${b.destination})</td>
                        <td>$${Number(b.totalPaid || 0).toFixed(2)} (${b.paymentMethod || 'EcoCash USD'})</td>
                        <td><span style="color:${b.status === 'Cancelled' ? '#e74c3c' : '#2ecc71'};">${b.status}${b.transferredFrom ? ` (Transferred from @${b.transferredFrom})` : ''}</span></td>
                    </tr>
                `).join('');
            } catch (e) {}
            area.innerHTML = `<h3>Master Ticket Database</h3><p>Search by reference, phone, payment channel, or passenger name (Synced with Traveller Bookings & Ticket Resale).</p>
            <input type="text" id="admin-support-ticket-search" placeholder="Search Tickets..." class="custom-select" style="width:100%; margin:10px 0;" oninput="adminApp.filterSupportTickets(this.value)">
            <table id="admin-support-ticket-table" style="width:100%; border-collapse:collapse; color:white; font-size:14px; text-align:left;">
                <tr style="border-bottom:1px solid #d4af37;"><th style="padding:10px;">Ref#</th><th>Passenger</th><th>Coach & Route</th><th>Fare & Channel</th><th>Status</th></tr> ${liveTicketRows}
                <tr class="admin-ticket-row"><td style="padding:10px;">REF-8492</td><td>John Doe</td><td>CAG</td><td>$15.00 (EcoCash USD)</td><td><span style="color:#2ecc71;">Verified</span></td></tr>
            </table>`;
        } else if (tabId === 'refund-portal') {
            let liveRefundRows = '';
            try {
                const raw = localStorage.getItem('travelwise_v3_refunds');
                const refunds = raw ? JSON.parse(raw) : [];
                liveRefundRows = refunds.map(r => `
                    <div style="background:rgba(255,255,255,0.06); padding:10px; border-radius:8px; margin-top:8px; font-size:13px; color:#fff;">
                        <strong>${r.refundId} (${r.ticketId})</strong> — ${r.passengerName} • ${r.route} (${r.coach}) • Refund: <strong style="color:#2ecc71;">$${Number(r.refundAmount).toFixed(2)}</strong> via ${r.channel} (${r.status})
                    </div>
                `).join('');
            } catch (e) {}
            area.innerHTML = `<h3>Force-Cancel & Refund Portal</h3><p>Unverified & Traveller-submitted tickets pending/processed refund actions.</p>
            <button class="btn-primary" style="background:#e74c3c; margin-top:10px;" onclick="adminApp.executeRefundOverride('REF-9102', 'Jane Doe', '15.00', 'Inter Africa')">Force Refund (REF-9102)</button> ${liveRefundRows}`;
        } else if (tabId === 'seat-override') {
            area.innerHTML = `<h3>Cross-Company Seat Override</h3><p>Select bus ID to manage seat arrangements.</p>
            <button class="btn-primary" style="background:#f39c12; margin-top:10px;" onclick="adminApp.executeSeatOverride('Mike T', 'R-112', 'Seat 12', 'Seat 14')">Override Seat (Mike T)</button>`;
        } else {
            area.innerHTML = `<h3>Transaction Resolution</h3><p>Flagged mobile wallet payments.</p>`;
        }
    },

    // MARKETING TABS
    showMarketingTab(tabId) {
        const area = document.getElementById('marketing-content-area');
        if (tabId === 'promos') {
            area.innerHTML = `<button class="btn-primary" style="margin-bottom:15px; background:#2ecc71;">+ Create New Promo</button>
            <table style="width:100%; border-collapse:collapse; color:white; font-size:14px; text-align:left;">
                <tr style="border-bottom:1px solid #d4af37;"><th style="padding:10px;">Code</th><th>Discount</th><th>Validity</th><th>Status</th></tr>
                <tr><td style="padding:10px;">SUMMER10</td><td>10%</td><td>Dec 1 - Dec 31</td><td><span style="color:#2ecc71;">Active</span></td></tr>
            </table>`;
        } else {
            area.innerHTML = `<button class="btn-primary" style="margin-bottom:15px; background:#34495e;">+ Create Referral Reward</button>
            <table style="width:100%; border-collapse:collapse; color:white; font-size:14px; text-align:left;">
                <tr style="border-bottom:1px solid #d4af37;"><th style="padding:10px;">Reward</th><th>Value</th><th>Usage</th><th>Status</th></tr>
                <tr><td style="padding:10px;">Invite Friend</td><td>$5.00</td><td>125 used</td><td><span style="color:#2ecc71;">Active</span></td></tr>
            </table>`;
        }
    },

    // COMPANY MANAGEMENT
    DEFAULT_COMPANIES: {
        "Inter Africa": {
            name: "Inter Africa",
            parentCompany: "Mukumba Brothers Holdings",
            operatingCoaches: "Inter Africa, Blue Horizon",
            license: "OL-90234",
            address: "Stand 18274, Mbare Musika Terminus, Harare",
            contact: "+263 242 674 881 / info@interafrica.co.zw",
            bank: "CABS - 110928374",
            merchantId: "INB-9821",
            commissionRate: 5.0,
            status: "Active"
        },
        "Mukumba Brothers": {
            name: "Mukumba Brothers",
            parentCompany: "Mukumba Brothers Holdings",
            operatingCoaches: "Inter Africa, Blue Horizon",
            license: "OL-89211",
            address: "Stand 18274, Mbare Musika Terminus, Harare",
            contact: "+263 242 674 880 / info@mukumbabros.co.zw",
            bank: "CABS - 110928374",
            merchantId: "INB-9821",
            commissionRate: 5.0,
            status: "Active"
        },
        "Eagle Liner": {
            name: "Eagle Liner",
            parentCompany: "Eagle Liner Logistics",
            operatingCoaches: "Eagle Liner, Eagle Express",
            license: "OL-48201",
            address: "Roadport International Terminal, Harare",
            contact: "+263 772 100 200 / bookings@eagleliner.co.zw",
            bank: "Stanbic Bank - 914000281",
            merchantId: "EGL-4412",
            commissionRate: 6.0,
            status: "Active"
        },
        "ZUPCO": {
            name: "ZUPCO",
            parentCompany: "Zimbabwe United Passenger Company Ltd",
            operatingCoaches: "ZUPCO Rural, ZUPCO Express",
            license: "OL-10001",
            address: "Kozimbi Road, Belvedere, Harare",
            contact: "+263 242 770 021 / enquiries@zupco.co.zw",
            bank: "CBZ Bank - 021200392",
            merchantId: "ZUP-1001",
            commissionRate: 4.5,
            status: "Active"
        },
        "CAG Tours": {
            name: "CAG Tours",
            parentCompany: "CAG Travellers (Pvt) Ltd",
            operatingCoaches: "CAG Tours, CAG Executive",
            license: "OL-67290",
            address: "Corner 5th Street & Speke Ave, Harare",
            contact: "+263 773 992 110 / info@cagtours.co.zw",
            bank: "NMB Bank - 280019284",
            merchantId: "CAG-3390",
            commissionRate: 5.5,
            status: "Active"
        },
        "Stallion Cruise": {
            name: "Stallion Cruise",
            parentCompany: "Stallion Cruise Luxury Coaches",
            operatingCoaches: "Stallion Cruise, Stallion VIP",
            license: "OL-55102",
            address: "Roadport Terminal, 5th Street, Harare",
            contact: "+263 774 883 201 / vip@stallioncruise.co.zw",
            bank: "Nedbank - 119827301",
            merchantId: "STC-7712",
            commissionRate: 5.0,
            status: "Active"
        },
        "Rimbi Tours": {
            name: "Rimbi Tours",
            parentCompany: "Rimbi Travel & Tours (Pvt) Ltd",
            operatingCoaches: "Rimbi Tours, Rimbi Express",
            license: "OL-38472",
            address: "Mbare Musika, Bay 14, Harare",
            contact: "+263 775 661 229 / info@rimbitours.co.zw",
            bank: "FBC Bank - 612009384",
            merchantId: "RMB-5520",
            commissionRate: 5.0,
            status: "Active"
        },
        "City Link": {
            name: "City Link",
            parentCompany: "City Link Coaches (Pvt) Ltd",
            operatingCoaches: "City Link Coaches",
            license: "OL-77218",
            address: "Rainbow Towers Hotel Concourse, Harare",
            contact: "+263 242 777 555 / bookings@citylink.co.zw",
            bank: "Ecobank - 002938174",
            merchantId: "CLK-8821",
            commissionRate: 6.5,
            status: "Active"
        },
        "Intercape": {
            name: "Intercape",
            parentCompany: "Intercape Ferreira Mainliner (Pty) Ltd",
            operatingCoaches: "Intercape Mainliner, Sleepliner",
            license: "OL-99201",
            address: "Roadport International Terminal, Harare",
            contact: "+27 21 380 4400 / info@intercape.co.za",
            bank: "Standard Bank - 051001",
            merchantId: "INT-9011",
            commissionRate: 7.0,
            status: "Active"
        },
        "Greyhound": {
            name: "Greyhound",
            parentCompany: "Greyhound Coach Lines",
            operatingCoaches: "Greyhound, Citiliner",
            license: "OL-88319",
            address: "Roadport International Terminal, Harare",
            contact: "+27 11 611 8000 / customercare@greyhound.co.za",
            bank: "First National Bank - 250655",
            merchantId: "GRY-4029",
            commissionRate: 7.0,
            status: "Active"
        },
        "Local Minibus": {
            name: "Local Minibus",
            parentCompany: "Greater Harare Commuter Omnibus Assoc",
            operatingCoaches: "Local Minibus, Kombi Connect",
            license: "OL-11029",
            address: "Charge Office Terminus, Harare",
            contact: "+263 772 000 111 / info@commuters.co.zw",
            bank: "POSB - 44019283",
            merchantId: "KMB-1029",
            commissionRate: 4.0,
            status: "Active"
        }
    },

    loadCompanies() {
        let comps = {};
        try {
            const raw = localStorage.getItem('travelwise_v3_companies');
            if (raw) comps = JSON.parse(raw);
        } catch (e) {
            console.warn('Could not read travelwise_v3_companies:', e);
        }

        let updated = false;
        Object.keys(this.DEFAULT_COMPANIES).forEach(name => {
            if (!comps[name]) {
                comps[name] = { ...this.DEFAULT_COMPANIES[name] };
                updated = true;
            }
        });

        if (typeof companyApp !== 'undefined' && companyApp.getAllCompaniesList) {
            try {
                const appCompanies = companyApp.getAllCompaniesList();
                appCompanies.forEach(cName => {
                    if (!comps[cName]) {
                        comps[cName] = {
                            name: cName,
                            parentCompany: cName + ' Logistics',
                            operatingCoaches: cName,
                            license: 'OL-' + Math.floor(Math.random() * 90000 + 10000),
                            address: 'Main Terminus, Harare',
                            contact: 'info@' + cName.toLowerCase().replace(/[^a-z0-9]/g, '') + '.co.zw',
                            bank: 'CABS - ' + Math.floor(Math.random() * 9000000 + 1000000),
                            merchantId: 'INB-' + Math.floor(Math.random() * 9000 + 1000),
                            commissionRate: 5.0,
                            status: 'Active'
                        };
                        updated = true;
                    }
                });
            } catch (e) {}
        }

        if (updated) {
            this.saveCompanies(comps);
        }
        return comps;
    },

    saveCompanies(companies) {
        try {
            localStorage.setItem('travelwise_v3_companies', JSON.stringify(companies));
        } catch (e) {
            console.error('Could not save travelwise_v3_companies:', e);
        }
    },

    getCompanyStats(companyName) {
        let routes = 0;
        let fleet = 0;
        if (typeof companyApp !== 'undefined') {
            try {
                const comps = this.loadCompanies();
                const rec = comps[companyName] || {};
                const coachNames = (rec.operatingCoaches || companyName)
                    .split(',')
                    .map(s => s.trim())
                    .filter(Boolean);
                if (!coachNames.includes(companyName)) coachNames.push(companyName);

                const routeSet = new Set();
                const busSet = new Set();

                coachNames.forEach(cName => {
                    if (companyApp.getCompanyRoutes) {
                        const rList = companyApp.getCompanyRoutes(cName) || [];
                        rList.forEach(r => routeSet.add(r.routeKey || (r.start + ' to ' + r.dest)));
                    }
                    if (companyApp.getCompanyFleet) {
                        const fList = companyApp.getCompanyFleet(cName) || [];
                        fList.forEach(b => busSet.add(b.key || b.id || b.plate));
                    }
                });

                routes = routeSet.size;
                fleet = busSet.size;
            } catch (e) {
                console.warn('Error computing company stats:', e);
            }
        }
        return { routes, fleet };
    },

    _selectedCompany: null,

    selectCompany(companyName) {
        this._selectedCompany = companyName;
        const comps = this.loadCompanies();
        const safeName = (companyName || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');

        const rows = document.querySelectorAll('#company-directory-body tr');
        rows.forEach(r => {
            const rCo = r.dataset ? r.dataset.company : null;
            const isTarget = rCo && rCo.toLowerCase() === (companyName || '').toLowerCase();
            r.style.background = isTarget ? 'rgba(212, 175, 55, 0.16)' : '';
            r.style.boxShadow = isTarget ? 'inset 4px 0 0 #d4af37' : '';
            const radio = r.querySelector ? r.querySelector('.co-select-radio') : null;
            if (radio) {
                radio.style.borderColor = isTarget ? '#d4af37' : '#64748b';
                radio.style.background = isTarget ? '#d4af37' : 'transparent';
                radio.innerHTML = isTarget ? '<div style="width:6px; height:6px; border-radius:50%; background:#0e2b54;"></div>' : '';
            }
        });

        this.renderCompanyConfirmation(companyName);

        const confContainer = document.getElementById('company-selection-confirmation-container');
        if (confContainer && typeof confContainer.scrollIntoView === 'function') {
            confContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    },

    deselectCompany() {
        this._selectedCompany = null;
        const confContainer = document.getElementById('company-selection-confirmation-container');
        if (confContainer) confContainer.innerHTML = '';

        const rows = document.querySelectorAll('#company-directory-body tr');
        rows.forEach(r => {
            r.style.background = '';
            r.style.boxShadow = '';
            const radio = r.querySelector ? r.querySelector('.co-select-radio') : null;
            if (radio) {
                radio.style.borderColor = '#64748b';
                radio.style.background = 'transparent';
                radio.innerHTML = '';
            }
        });
    },

    renderCompanyConfirmation(companyName) {
        const confContainer = document.getElementById('company-selection-confirmation-container');
        if (!confContainer) return;

        const comps = this.loadCompanies();
        const co = comps[companyName];
        if (!co) {
            confContainer.innerHTML = '';
            return;
        }

        const stats = this.getCompanyStats(companyName);
        const isSuspended = co.status === 'Suspended';
        const safeName = co.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');

        confContainer.innerHTML = `
            <div id="company-manage-confirmation-card" style="padding:18px 22px; background:linear-gradient(135deg, rgba(14,43,84,0.98), rgba(20,55,100,0.98)); border:2px solid #d4af37; border-radius:10px; box-shadow:0 8px 25px rgba(0,0,0,0.5); animation: fadeIn 0.2s ease-in-out;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
                    <div style="flex:1; min-width:280px;">
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
                            <span style="background:#d4af37; color:#0e2b54; font-weight:800; font-size:11px; padding:2px 9px; border-radius:12px; text-transform:uppercase; letter-spacing:0.5px;">Company Selected</span>
                            <span style="font-size:17px; font-weight:700; color:#fff;">${co.name}</span>
                            <span style="font-size:13px; color:#8da2c0;">(${co.parentCompany || 'Operating Brand'})</span> ${isSuspended 
                                ? `<span style="background:rgba(231,76,60,0.25); color:#ff6b6b; font-size:11.5px; font-weight:bold; padding:2px 8px; border-radius:10px; border:1px solid #e74c3c;">Suspended</span>` 
                                : `<span style="background:rgba(46,204,113,0.25); color:#2ecc71; font-size:11.5px; font-weight:bold; padding:2px 8px; border-radius:10px; border:1px solid #2ecc71;">Active</span>`
                            }
                        </div>
                        <div style="font-size:13px; color:#cbd5e1; margin-bottom:4px;"> Coaches: <strong style="color:#f39c12;">${co.operatingCoaches || co.name}</strong> &nbsp;|&nbsp; Operating Routes: <strong style="color:#5dade2;">${stats.routes}</strong> &nbsp;|&nbsp; Fleet: <strong style="color:#5dade2;">${stats.fleet} Coaches</strong> &nbsp;|&nbsp; Commission: <strong style="color:#f39c12;">${co.commissionRate || 5.0}%</strong>
                        </div>
                        <div style="font-size:12.5px; color:#a0aec0;"> Select an option below to proceed with editing details, entering operator view, or managing operational status:
                        </div>
                    </div>
                    <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                        <button class="btn-primary" style="padding:10px 18px; font-size:13px; background:#34495e; color:#fff; font-weight:700; border-radius:6px; cursor:pointer;" onclick="adminApp.showCompanyMore('${safeName}')"> Proceed to More / Edit
                        </button>
                        <button class="btn-primary" style="padding:10px 18px; font-size:13px; background:#0e2b54; border:1.5px solid #3498db; color:#3498db; font-weight:700; border-radius:6px; cursor:pointer;" onclick="adminApp.openInCompanyApp('${safeName}')"> Proceed to Operator View ↗
                        </button> ${isSuspended 
                            ? `<button class="btn-primary" style="padding:10px 16px; font-size:13px; background:#2ecc71; color:#0e2b54; font-weight:700; border-radius:6px; cursor:pointer;" onclick="adminApp.reactivateCompany('${safeName}')">Reactivate Account</button>`
                            : `<button class="btn-primary" style="padding:10px 16px; font-size:13px; background:#e74c3c; color:#fff; font-weight:700; border-radius:6px; cursor:pointer;" onclick="adminApp.suspendCompany('${safeName}')">Suspend Account</button>`
                        }
                        <button class="btn-back" style="padding:10px 15px; font-size:13px; border-radius:6px; cursor:pointer;" onclick="adminApp.deselectCompany()"> Cancel
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    renderCompanyDirectory() {
        const tbody = document.getElementById('company-directory-body');
        if (!tbody) return;

        const comps = this.loadCompanies();
        const sortedNames = Object.keys(comps).sort();

        if (sortedNames.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="padding:20px; text-align:center; color:#aaa;">No companies registered. Click "Register new company/coach" above.</td></tr>`;
            return;
        }

        let html = '';
        sortedNames.forEach(name => {
            const co = comps[name];
            const stats = this.getCompanyStats(name);
            const isSuspended = co.status === 'Suspended';
            const isSelected = this._selectedCompany && this._selectedCompany.toLowerCase() === name.toLowerCase();
            const safeName = co.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const safeDomId = name.replace(/[^a-zA-Z0-9_-]/g, '_');

            const statusBadge = isSuspended
                ? `<span style="background:rgba(231,76,60,0.2); color:#ff6b6b; border:1px solid #e74c3c; padding:4px 10px; border-radius:12px; font-weight:bold; font-size:12px; display:inline-block;">Suspended</span>`
                : `<span style="background:rgba(46,204,113,0.2); color:#2ecc71; border:1px solid #2ecc71; padding:4px 10px; border-radius:12px; font-weight:bold; font-size:12px; display:inline-block;">Active</span>`;

            html += `
                <tr id="admin-co-row-${safeDomId}" data-company="${safeName}" onclick="adminApp.selectCompany('${safeName}')" style="border-bottom:1px solid rgba(255,255,255,0.08); cursor:pointer; transition: background 0.15s ease; ${isSelected ? 'background:rgba(212, 175, 55, 0.16); box-shadow:inset 4px 0 0 #d4af37;' : ''}" onmouseover="if (adminApp._selectedCompany !== '${safeName}') this.style.background='rgba(255,255,255,0.04)';" onmouseout="if (adminApp._selectedCompany !== '${safeName}') this.style.background='';"
                >
                    <td style="padding:14px 14px;">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div class="co-select-radio" style="width:18px; height:18px; border-radius:50%; border:2px solid ${isSelected ? '#d4af37' : '#64748b'}; background:${isSelected ? '#d4af37' : 'transparent'}; display:flex; align-items:center; justify-content:center; flex-shrink:0;"> ${isSelected ? '<div style="width:6px; height:6px; border-radius:50%; background:#0e2b54;"></div>' : ''}
                            </div>
                            <div>
                                <strong style="color:#d4af37; font-size:14.5px;">${co.name}</strong> ${co.parentCompany ? `<div style="font-size:12px; color:#8da2c0; margin-top:2px;">${co.parentCompany}</div>` : ''}
                            </div>
                        </div>
                    </td>
                    <td style="padding:14px 14px; color:#ddd; font-size:13.5px;"> ${co.operatingCoaches || co.name}
                    </td>
                    <td style="padding:14px 14px;">
                        <div style="font-weight:600; color:#fff;">${stats.routes} Operating Route${stats.routes === 1 ? '' : 's'}</div>
                        <div style="font-size:12px; color:#aaa; margin-top:2px;">${stats.fleet} Coach${stats.fleet === 1 ? '' : 'es'} in Fleet</div>
                    </td>
                    <td style="padding:14px 14px;"> ${statusBadge}
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
        this.filterCompanyTable();

        if (this._selectedCompany && comps[this._selectedCompany]) {
            this.renderCompanyConfirmation(this._selectedCompany);
        } else {
            this.deselectCompany();
        }
    },

    filterCompanyTable() {
        const queryEl = document.getElementById('admin-company-search');
        const filterEl = document.getElementById('admin-company-status-filter');
        const query = queryEl ? queryEl.value.toLowerCase().trim() : '';
        const statusFilter = filterEl ? filterEl.value : 'all';

        const rows = document.querySelectorAll('#company-directory-body tr');
        rows.forEach(row => {
            if (row.children.length < 4) return;
            const companyText = row.children[0].innerText.toLowerCase();
            const coachesText = row.children[1].innerText.toLowerCase();
            const statusText = row.children[3].innerText.toLowerCase();

            const matchesQuery = !query || companyText.includes(query) || coachesText.includes(query);
            let matchesStatus = true;
            if (statusFilter === 'active') {
                matchesStatus = statusText.includes('active');
            } else if (statusFilter === 'suspended') {
                matchesStatus = statusText.includes('suspended');
            }

            row.style.display = (matchesQuery && matchesStatus) ? '' : 'none';
        });
    },

    showCompanyMore(companyName) {
        const comps = this.loadCompanies();
        const co = comps[companyName] || {
            name: companyName,
            parentCompany: companyName + ' Holdings',
            operatingCoaches: companyName,
            license: 'OL-' + Math.floor(Math.random() * 90000 + 10000),
            commissionRate: 5.0,
            address: 'Harare, Zimbabwe',
            contact: '',
            bank: 'CABS - 110928374',
            merchantId: 'INB-9821',
            status: 'Active'
        };

        const formCard = document.getElementById('admin-company-details-screen');
        if (formCard) formCard.dataset.companyKey = companyName;

        document.getElementById('acd-title').innerText = `Details & Settings: ${co.name}`;
        document.getElementById('acd-name').value = co.name || '';
        document.getElementById('acd-parent').value = co.parentCompany || '';
        document.getElementById('acd-coaches').value = co.operatingCoaches || '';
        document.getElementById('acd-license').value = co.license || '';
        document.getElementById('acd-commission').value = co.commissionRate !== undefined ? co.commissionRate : 5.0;
        document.getElementById('acd-address').value = co.address || '';
        document.getElementById('acd-contact').value = co.contact || '';
        document.getElementById('acd-bank').value = co.bank || '';
        document.getElementById('acd-merchant').value = co.merchantId || '';

        const statusContainer = document.getElementById('acd-status');
        const statusAction = document.getElementById('acd-status-action');
        const isSusp = co.status === 'Suspended';

        if (statusContainer) {
            statusContainer.innerHTML = isSusp
                ? `<span style="color:#e74c3c;">● Suspended (Account Locked & Public Listings Suppressed)</span>`
                : `<span style="color:#2ecc71;">● Active (Operational Across Platform)</span>`;
        }

        const safeName = co.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');
        if (statusAction) {
            statusAction.innerHTML = isSusp
                ? `<button type="button" class="btn-primary" style="background:#2ecc71; padding:6px 14px; font-size:12.5px; width:auto;" onclick="adminApp.reactivateCompany('${safeName}', true)">Reactivate Company</button>`
                : `<button type="button" class="btn-primary" style="background:#e74c3c; padding:6px 14px; font-size:12.5px; width:auto;" onclick="adminApp.suspendCompany('${safeName}')">Suspend Company</button>`;
        }

        app.showScreen('admin-company-details-screen');
    },

    saveCompanyDetails() {
        const formCard = document.getElementById('admin-company-details-screen');
        const originalKey = formCard ? formCard.dataset.companyKey : '';

        const newName = (document.getElementById('acd-name').value || '').trim();
        if (!newName) return alert('Company / Brand Name cannot be blank.');

        const comps = this.loadCompanies();
        const existing = comps[originalKey] || {};

        const updated = {
            ...existing,
            name: newName,
            parentCompany: (document.getElementById('acd-parent').value || '').trim(),
            operatingCoaches: (document.getElementById('acd-coaches').value || '').trim() || newName,
            license: (document.getElementById('acd-license').value || '').trim(),
            commissionRate: parseFloat(document.getElementById('acd-commission').value) || 5.0,
            address: (document.getElementById('acd-address').value || '').trim(),
            contact: (document.getElementById('acd-contact').value || '').trim(),
            bank: (document.getElementById('acd-bank').value || '').trim(),
            merchantId: (document.getElementById('acd-merchant').value || '').trim(),
            status: existing.status || 'Active'
        };

        if (originalKey && originalKey !== newName) {
            delete comps[originalKey];

            // 1. Sync User / Auth accounts and active session
            if (typeof authApp !== 'undefined') {
                try {
                    const users = authApp.getUsers();
                    Object.values(users).forEach(u => {
                        if (u && u.role === 'Bus Company' && u.name === originalKey) {
                            u.name = newName;
                        }
                    });
                    const oldSlug = originalKey.toLowerCase().replace(/[^a-z0-9]/g, '_');
                    const newSlug = newName.toLowerCase().replace(/[^a-z0-9]/g, '_');
                    if (users[oldSlug]) {
                        users[newSlug] = { ...users[oldSlug], username: newSlug, name: newName };
                    }
                    const userStorageKey = typeof USERS_KEY !== 'undefined' ? USERS_KEY : 'travelwise_v3_users';
                    localStorage.setItem(userStorageKey, JSON.stringify(users));

                    if (authApp.currentUser && authApp.currentUser.name === originalKey) {
                        authApp.currentUser.name = newName;
                        const sessionKey = typeof AUTH_KEY !== 'undefined' ? AUTH_KEY : 'travelwise_v3_session';
                        localStorage.setItem(sessionKey, JSON.stringify(authApp.currentUser));
                    }
                } catch (e) {
                    console.warn('Error syncing auth on company rename:', e);
                }
            }

            // 2. Sync Master Databases (LOCAL_DB & CROSSBORDER_DB)
            const dbs = [
                typeof LOCAL_DB !== 'undefined' ? LOCAL_DB : null,
                typeof CROSSBORDER_DB !== 'undefined' ? CROSSBORDER_DB : null
            ];
            dbs.forEach(db => {
                if (!db) return;
                Object.keys(db).forEach(start => {
                    const dests = db[start].destinations || {};
                    Object.keys(dests).forEach(dest => {
                        (dests[dest].routes || []).forEach(ro => {
                            if (ro.coaches && ro.coaches[originalKey]) {
                                ro.coaches[newName] = ro.coaches[originalKey];
                                delete ro.coaches[originalKey];
                            }
                        });
                    });
                });
            });
            if (typeof companyApp !== 'undefined' && companyApp.persistMasterDatabases) {
                companyApp.persistMasterDatabases();
            }

            // 3. Sync COMPANY_DB.timetables
            if (typeof COMPANY_DB !== 'undefined' && COMPANY_DB.timetables) {
                if (COMPANY_DB.timetables[originalKey]) {
                    COMPANY_DB.timetables[newName] = COMPANY_DB.timetables[originalKey];
                    delete COMPANY_DB.timetables[originalKey];
                    if (typeof companyApp !== 'undefined' && companyApp.persistTimetables) {
                        companyApp.persistTimetables();
                    }
                }
            }

            // 4. Sync fleet storage key
            try {
                const oldFleetKey = 'travelwise_v3_fleet_' + originalKey.toLowerCase().replace(/[^a-z0-9]/g, '_');
                const newFleetKey = 'travelwise_v3_fleet_' + newName.toLowerCase().replace(/[^a-z0-9]/g, '_');
                const savedFleet = localStorage.getItem(oldFleetKey);
                if (savedFleet) {
                    localStorage.setItem(newFleetKey, savedFleet);
                }
            } catch (e) {}
        }
        comps[newName] = updated;
        this.saveCompanies(comps);

        alert(`Company profile for "${newName}" successfully updated and synchronized across all directories.`);
        app.showScreen('admin-company-management-screen');
        this.renderCompanyDirectory();
    },

    registerNewCompany() {
        const name = (document.getElementById('reg-company-name').value || '').trim();
        if (!name) return alert('Please enter a Company / Brand Name.');

        const comps = this.loadCompanies();
        if (comps[name]) {
            return alert(`A company named "${name}" is already registered in the directory.`);
        }

        const parent = (document.getElementById('reg-company-parent').value || '').trim();
        const coaches = (document.getElementById('reg-company-coaches').value || '').trim() || name;
        const license = (document.getElementById('reg-company-license').value || '').trim() || ('OL-' + Math.floor(Math.random() * 90000 + 10000));
        const commission = parseFloat(document.getElementById('reg-company-commission').value) || 5.0;
        const address = (document.getElementById('reg-company-address').value || '').trim() || 'Harare, Zimbabwe';
        const contact = (document.getElementById('reg-company-contact').value || '').trim();
        const bank = (document.getElementById('reg-company-bank').value || '').trim();
        const merchant = (document.getElementById('reg-company-merchant').value || '').trim();

        comps[name] = {
            name,
            parentCompany: parent || (name + ' Holdings'),
            operatingCoaches: coaches,
            license,
            commissionRate: commission,
            address,
            contact,
            bank,
            merchantId: merchant,
            status: 'Active'
        };
        this.saveCompanies(comps);

        if (typeof authApp !== 'undefined') {
            try {
                const username = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
                const userObj = {
                    id: 'CT-' + Math.floor(Math.random() * 90000 + 10000),
                    username: username,
                    password: 'password123',
                    role: 'Bus Company',
                    name: name
                };
                authApp.saveUser(userObj);
            } catch (e) {
                console.warn('Error creating user for new company:', e);
            }
        }

        ['reg-company-name', 'reg-company-parent', 'reg-company-coaches', 'reg-company-license',
         'reg-company-address', 'reg-company-contact', 'reg-company-bank', 'reg-company-merchant'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        document.getElementById('reg-company-commission').value = '5.0';

        alert(`Company "${name}" has been registered successfully! It is now accessible in Scheduling, Fleet Management, and Pricing.`);
        app.showScreen('admin-company-management-screen');
        this.renderCompanyDirectory();
    },

    suspendCompany(companyName) {
        const stats = this.getCompanyStats(companyName);
        document.getElementById('sm-company-name').innerText = companyName;
        document.getElementById('sm-routes-count').innerText = stats.routes;
        document.getElementById('sm-confirm-name').value = '';
        document.getElementById('suspend-modal').dataset.companyName = companyName;
        document.getElementById('suspend-modal').classList.remove('hidden');
    },

    confirmSuspend() {
        const expected = document.getElementById('suspend-modal').dataset.companyName;
        const input = (document.getElementById('sm-confirm-name').value || '').trim();
        if (input.toLowerCase() === expected.toLowerCase()) {
            const comps = this.loadCompanies();
            if (comps[expected]) {
                comps[expected].status = 'Suspended';
                this.saveCompanies(comps);
            }
            document.getElementById('suspend-modal').classList.add('hidden');
            alert(`Partner account for "${expected}" is now SUSPENDED. All active schedules will be flagged and public listings suppressed.`);
            this.renderCompanyDirectory();
            if (document.getElementById('admin-company-details-screen')?.classList.contains('active')) {
                this.showCompanyMore(expected);
            }
        } else {
            alert(`Name did not match "${expected}". Action aborted.`);
        }
    },

    reactivateCompany(companyName, fromDetails = false) {
        if (confirm(`Reactivate partner account for "${companyName}"?\nThis will restore active status across Scheduling, Fleets, and Booking directories.`)) {
            const comps = this.loadCompanies();
            if (comps[companyName]) {
                comps[companyName].status = 'Active';
                this.saveCompanies(comps);
            }
            alert(`"${companyName}" has been restored to Active status.`);
            this.renderCompanyDirectory();
            if (fromDetails) {
                this.showCompanyMore(companyName);
            }
        }
    },

    openInCompanyApp(companyName, sourceScreen = 'admin-company-management-screen') {
        if (typeof companyApp !== 'undefined') {
            companyApp.setAdminDelegatedMode(true, companyName, sourceScreen);
            companyApp.changeActiveCompany(companyName, 'scheduling');
            if (typeof app !== 'undefined' && app.showScreen) {
                app.showScreen('company-dashboard-screen');
            }
        }
    },

    openOperatorView(companyName, sourceScreen = 'admin-company-management-screen') {
        this.openInCompanyApp(companyName, sourceScreen);
    },

    // ESCROW ACTIONS
    authorizePayout(companyName, gross, commission, net) {
        const msg = `Confirm Escrow Disbursement\nYou are initiating a final payout for ${companyName}.\nGross Ticket Sales: $${gross} USD\nTravelwise Commission: -$${commission} USD\nNet Transfer Amount: $${net} USD\nDestination Account: CABS - 110928374\n\nProceed with database ledger update?`;
        if (confirm(msg)) {
            alert('Payout successful! Transaction receipt generated.');
        }
    },

    // OVERRIDE ACTIONS
    filterSupportTickets(query) {
        const q = (query || '').toLowerCase().trim();
        const rows = document.querySelectorAll('#admin-support-ticket-table .admin-ticket-row');
        rows.forEach(r => {
            const text = (r.textContent || r.innerText || '').toLowerCase();
            r.style.display = (!q || text.includes(q)) ? '' : 'none';
        });
    },

    executeRefundOverride(ticketId, passName, val, company, providedReason = '') {
        const msg = `Execute Platform Override: Refund\nYou are overriding the partner's local policy to refund Ticket #${ticketId} for passenger ${passName}. Ticket Value: $${val}. This amount will be deducted from ${company}'s pending escrow balance.\n\nMandatory Audit Reason (Double Booking / Operator No Show / System Glitch):`;
        const reason = providedReason || (typeof prompt === 'function' ? prompt(msg) : 'Admin Override');
        if (reason) {
            try {
                const bookings = JSON.parse(localStorage.getItem('travelwise_v3_bookings') || '[]');
                const target = bookings.find(b => b.ticketId === ticketId);
                if (target) {
                    target.status = 'Cancelled';
                    target.isCurrentActive = false;
                    localStorage.setItem('travelwise_v3_bookings', JSON.stringify(bookings));
                }
                const refunds = JSON.parse(localStorage.getItem('travelwise_v3_refunds') || '[]');
                refunds.unshift({
                    refundId: 'ADM-RFD-' + Math.floor(1000 + Math.random() * 9000),
                    ticketId,
                    passengerName: passName,
                    route: target ? `${target.origin} ➔ ${target.destination}` : 'Platform Override',
                    coach: company,
                    originalPaid: parseFloat(val) || 0,
                    refundAmount: parseFloat(val) || 0,
                    channel: 'Admin Escrow Reversal',
                    reason,
                    requestedAt: new Date().toISOString().slice(0, 10),
                    status: 'Admin Force-Refunded'
                });
                localStorage.setItem('travelwise_v3_refunds', JSON.stringify(refunds));
                if (typeof travelerApp !== 'undefined' && travelerApp.syncPlatformDatabases) {
                    travelerApp.syncPlatformDatabases();
                }
            } catch (e) {}
            if (typeof alert === 'function') {
                alert(`[Force Refund & Alert Passenger] executed successfully. Logged reason: ${reason}`);
            }
        }
    },

    executeSeatOverride(passName, routeId, oldSeat, newSeat) {
        const msg = `Admin Seat Override\nMoving ${passName} on Route ${routeId}.\nOld Seat: ${oldSeat} | New Seat: ${newSeat}\nThe passenger and the bus conductor's digital manifest will be updated instantly.\n\nConfirm Move?`;
        if (confirm(msg)) {
            alert('Move confirmed! Automated message sent to user.');
        }
    },

    renderDirectoryTable(db) {
        try {
            const tbody = document.getElementById('directory-table-body');
            if (!tbody) {
                console.error('directory-table-body not found!');
                return;
            }
            if (!db) {
                console.error('ACTIVE_DB is not defined or not passed!');
                return;
            }
            
            tbody.innerHTML = '';
            
            const citySet = new Set();
            Object.keys(db).forEach(startCity => {
                citySet.add(startCity);
                const dests = db[startCity].destinations || {};
                Object.keys(dests).forEach(destCity => {
                    citySet.add(destCity);
                });
            });
            
            const cities = Array.from(citySet).sort();
            
            cities.forEach(city => {
                const terminuses = db[city]?.stations || [];
                const tr = document.createElement('tr');
                tr.style.borderBottom = '1px solid #444';
                tr.innerHTML = `
                    <td style="padding:10px;"><strong>${city}</strong></td>
                    <td>${terminuses.length > 0 ? terminuses.join(', ') : '-'}</td>
                    <td>
                        <button class="btn-primary" style="padding:5px 10px; font-size:12px; background:#f39c12; margin-right:5px;" onclick="alert('Edit Terminuses for ${city}')">Edit Terminuses</button>
                        <button class="btn-primary" style="padding:5px 10px; font-size:12px; background:#e74c3c;" onclick="alert('Confirm Delete City ${city}')">Delete City</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        } catch (err) {
            console.error('Error rendering directory: ' + err.message);
        }
    },

    filterDirectoryTable() {
        const query = document.getElementById('admin-directory-search').value.toLowerCase();
        const rows = document.querySelectorAll('#directory-table-body tr');
        rows.forEach(row => {
            const cityText = row.children[0].innerText.toLowerCase();
            const terminusesText = row.children[1].innerText.toLowerCase();
            if (cityText.includes(query) || terminusesText.includes(query)) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    },

    filterDatabaseTable() {
        const query = document.getElementById('admin-db-search').value.toLowerCase();
        const rows = document.querySelectorAll('#db-table-body tr');
        rows.forEach(row => {
            const routeText = row.children[0].innerText.toLowerCase();
            if (routeText.includes(query)) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    },

    renderCommissionRates() {
        const tbody = document.getElementById('commission-rates-body');
        if (!tbody) return;

        const comps = this.loadCompanies();
        const sortedNames = Object.keys(comps).sort();

        let html = '';
        sortedNames.forEach(name => {
            const co = comps[name];
            const rate = co.commissionRate !== undefined ? co.commissionRate : 5.0;
            const safeName = co.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');

            html += `
                <tr style="border-bottom:1px solid rgba(255,255,255,0.08);">
                    <td style="padding:12px 10px;">
                        <strong style="color:#d4af37; font-size:14.5px;">${co.name}</strong>
                    </td>
                    <td style="padding:12px 10px; color:#aaa; font-size:13.5px;"> ${co.operatingCoaches || co.name}
                    </td>
                    <td style="padding:12px 10px;">
                        <span style="font-size:16px; font-weight:bold; color:#f39c12;">${rate}%</span>
                    </td>
                    <td style="padding:12px 10px;">
                        <button class="btn-primary" style="padding:6px 14px; font-size:12.5px; background:#f39c12;" onclick="adminApp.openCommissionModal('${safeName}', ${rate})">Modify Rate</button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    },

    openCommissionModal(coachName, currentRate) {
        document.getElementById('cm-current-text').innerText = `Current commission for ${coachName} is ${currentRate}%.`;
        document.getElementById('cm-timestamp').innerText = new Date().toLocaleString();
        document.getElementById('cm-new-rate').value = currentRate;
        document.getElementById('commission-modal').dataset.coachName = coachName;
        document.getElementById('commission-modal').classList.remove('hidden');
    },

    saveCommissionRate() {
        const coachName = document.getElementById('commission-modal').dataset.coachName;
        const newRate = parseFloat(document.getElementById('cm-new-rate').value);
        if (isNaN(newRate) || newRate < 0 || newRate > 100) {
            alert('Please enter a valid percentage rate between 0 and 100.');
            return;
        }

        const comps = this.loadCompanies();
        if (comps[coachName]) {
            comps[coachName].commissionRate = newRate;
            this.saveCompanies(comps);
        }

        alert(`Successfully updated commission rate for "${coachName}" to ${newRate}%.`);
        document.getElementById('commission-modal').classList.add('hidden');
        this.renderCommissionRates();
        this.renderCompanyDirectory();
    }
};
