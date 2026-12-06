const companyApp = {
    init() {
        // Initialize dashboard state if needed
    },

    showSection(sectionId) {
        if (typeof app !== 'undefined' && app.triggerProgressBar) {
            app.triggerProgressBar(260);
        }
        const area = document.getElementById('company-content-area');
        if (!area) return;

        const banner = document.getElementById('company-admin-delegation-banner');
        if (banner) {
            banner.style.display = this.isAdminDelegated ? 'flex' : 'none';
            const nameEl = document.getElementById('cadb-company-name');
            if (nameEl) nameEl.innerText = this.adminDelegatedCompany || this.getActiveCompany();
        }

        let contentHTML = '';

        if (sectionId === 'scheduling') {
            const activeCo = this.getActiveCompany();
            const allCompanies = this.getAllCompaniesList();
            const allRoutes = this.getCompanyRoutes(activeCo);
            const isSuspended = this.getCompanyStatus(activeCo) === 'Suspended';
            const suspendedBanner = isSuspended ? `
                <div style="background:rgba(231,76,60,0.18); border:1px solid #e74c3c; color:#ff7675; padding:10px 16px; border-radius:6px; margin-bottom:15px; font-size:13px; display:flex; align-items:center; gap:10px;">
                    <span style="font-size:18px;"></span>
                    <div><strong>Operational Notice:</strong> <strong>${activeCo}</strong> is currently marked as <strong style="color:#ff4d4d;">SUSPENDED</strong> in the Central Administration Directory. Public ticket listings are suppressed.</div>
                </div>
            ` : '';

            let routeOptions = `<option value="">All Operating Routes (${allRoutes.length})</option>` +
                allRoutes.map(r => `<option value="${r.routeKey}">${r.routeKey}</option>`).join('');

            contentHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; flex-wrap:wrap; gap:12px;">
                    <div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <h3 style="color:#2ecc71; margin:0; font-size:22px;">Route and Schedule Directory</h3> ${this.isAdminDelegated ? '<span style="background:rgba(212,175,55,0.22); color:#d4af37; border:1px solid #d4af37; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:800; letter-spacing:0.5px;">ADMIN MODE</span>' : ''}
                        </div>
                        <p style="color:#8da2c0; font-size:13px; margin:4px 0 0 0;"> Weekly operating schedule and departure timetables for <strong style="color:#d4af37;" id="display-company-name">${activeCo}</strong>
                        </p>
                    </div>
                    <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;"> ${this.renderCompanySelectorControl(activeCo, allCompanies, 'scheduling', 'company-active-selector')}
                        <button class="btn-primary" style="padding:8px 16px; font-size:13px; width:auto; background:#2ecc71;" onclick="companyApp.showAddJourneyForm()">+ Add New Journey</button>
                    </div>
                </div> ${suspendedBanner}
                
                <div style="display:flex; gap:10px; margin-bottom:15px; flex-wrap:wrap;">
                    <select id="company-route-filter" class="custom-select" style="flex:1; min-width:220px;" onchange="companyApp.filterScheduleMatrix()"> ${routeOptions}
                    </select>
                    <input type="text" id="company-schedule-search" class="custom-select" placeholder="Search by route, terminus, bus ID, reg plate, point, or time..." style="flex:2; min-width:260px;" onkeyup="companyApp.filterScheduleMatrix()">
                </div>

                <div id="schedule-stats-bar" style="margin-bottom:12px; font-size:12.5px; color:#aaa; display:flex; justify-content:space-between; align-items:center;">
                    <!-- Updated by JS -->
                </div>

                <div id="schedule-matrix-container">
                    <!-- Populated by JS -->
                </div>
            `;
            setTimeout(() => this.renderScheduleTable(), 0);
        } else if (sectionId === 'prices') {
            const activeCo = this.getActiveCompany();
            const allCompanies = this.getAllCompaniesList();
            const isSuspended = this.getCompanyStatus(activeCo) === 'Suspended';
            const suspendedBanner = isSuspended ? `
                <div style="background:rgba(231,76,60,0.18); border:1px solid #e74c3c; color:#ff7675; padding:10px 16px; border-radius:6px; margin-bottom:15px; font-size:13px; display:flex; align-items:center; gap:10px;">
                    <span style="font-size:18px;"></span>
                    <div><strong>Operational Notice:</strong> <strong>${activeCo}</strong> is currently marked as <strong style="color:#ff4d4d;">SUSPENDED</strong> in the Central Administration Directory. Public ticket listings are suppressed.</div>
                </div>
            ` : '';

            contentHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; flex-wrap:wrap; gap:10px;">
                    <div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <h3 style="color:#2ecc71; margin-top:0; margin-bottom:4px;">Price Directory</h3> ${this.isAdminDelegated ? '<span style="background:rgba(212,175,55,0.22); color:#d4af37; border:1px solid #d4af37; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:800; letter-spacing:0.5px;">ADMIN MODE</span>' : ''}
                        </div>
                        <p style="color:#aaa; font-size:13px; margin:0;"> Live passenger fares and parcel delivery pricing for <strong style="color:#d4af37;">${activeCo}</strong> (synced with Admin Central Database)
                        </p>
                    </div> ${this.renderCompanySelectorControl(activeCo, allCompanies, 'prices', 'company-price-selector')}
                </div> ${suspendedBanner}

                <input type="text" id="company-price-search" class="custom-select" placeholder="Search by route, bus, start location, destination, or waypoint..." style="width:100%; margin-bottom:15px;" onkeyup="companyApp.filterTable('company-price-search', 'price-table-body')">
                <div style="background:rgba(0,0,0,0.2); border:1px solid #1c3c69; border-radius:8px; overflow:hidden;">
                    <table style="width:100%; border-collapse:collapse; color:white; font-size:14px; text-align:left;">
                        <thead>
                            <tr style="border-bottom:2px solid #2ecc71; background:rgba(0,0,0,0.3);">
                                <th style="padding:12px 14px; width:18%;">Start Location</th>
                                <th style="padding:12px 14px; width:18%;">Waypoints</th>
                                <th style="padding:12px 14px; width:22%;">Destination & Buses</th>
                                <th style="padding:12px 14px; width:28%;">Current Pricing</th>
                                <th style="padding:12px 14px; width:14%;">Actions</th>
                            </tr>
                        </thead>
                        <tbody id="price-table-body">
                            <!-- Populated by JS -->
                        </tbody>
                    </table>
                </div>
            `;
            setTimeout(() => this.renderPriceTable(), 0);
        } else if (sectionId === 'management') {
            const activeCo = this.getActiveCompany();
            const allCompanies = this.getAllCompaniesList();
            const allRoutes = this.getCompanyRoutes(activeCo);
            const isSuspended = this.getCompanyStatus(activeCo) === 'Suspended';
            const suspendedBanner = isSuspended ? `
                <div style="background:rgba(231,76,60,0.18); border:1px solid #e74c3c; color:#ff7675; padding:10px 16px; border-radius:6px; margin-bottom:15px; font-size:13px; display:flex; align-items:center; gap:10px;">
                    <span style="font-size:18px;"></span>
                    <div><strong>Operational Notice:</strong> <strong>${activeCo}</strong> is currently marked as <strong style="color:#ff4d4d;">SUSPENDED</strong> in the Central Administration Directory. Public ticket listings are suppressed.</div>
                </div>
            ` : '';

            let routeOptions = `<option value="">All Operating Routes (${allRoutes.length})</option>` +
                `<option value="Unassigned">Unassigned Standby Fleet</option>` +
                allRoutes.map(r => `<option value="${r.routeKey}">${r.routeKey}</option>`).join('');

            contentHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; flex-wrap:wrap; gap:12px;">
                    <div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <h3 style="color:#2ecc71; margin:0; font-size:22px;">Bus and Operator Directory</h3> ${this.isAdminDelegated ? '<span style="background:rgba(212,175,55,0.22); color:#d4af37; border:1px solid #d4af37; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:800; letter-spacing:0.5px;">ADMIN MODE</span>' : ''}
                        </div>
                        <p style="color:#8da2c0; font-size:13px; margin:4px 0 0 0;"> Fleet management, vehicle registration, and operator assignments for <strong style="color:#d4af37;">${activeCo}</strong>
                        </p>
                    </div>
                    <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;"> ${this.renderCompanySelectorControl(activeCo, allCompanies, 'management', 'company-management-selector')}
                        <button class="btn-primary" style="padding:8px 16px; font-size:13px; width:auto; background:#2ecc71;" onclick="companyApp.showManageBus('')">+ Register New Bus</button>
                    </div>
                </div> ${suspendedBanner}

                <div style="display:flex; gap:10px; margin-bottom:15px; flex-wrap:wrap;">
                    <select id="company-bus-route-filter" class="custom-select" style="flex:1; min-width:220px;" onchange="companyApp.filterBusTable()"> ${routeOptions}
                    </select>
                    <input type="text" id="company-bus-search" class="custom-select" placeholder="Search by route, bus ID, plate, make/model, driver, conductor..." style="flex:2; min-width:260px;" onkeyup="companyApp.filterBusTable()">
                </div>

                <div id="bus-stats-bar" style="margin-bottom:12px; font-size:12.5px; color:#aaa; display:flex; justify-content:space-between; align-items:center;">
                    <!-- Updated by JS -->
                </div>

                <!-- Instruction on top of the table -->
                <div style="margin-bottom:14px; padding:12px 18px; background:linear-gradient(90deg, rgba(46,204,113,0.12), rgba(52,152,219,0.08)); border-left:4px solid #2ecc71; border-radius:6px; display:flex; align-items:center; justify-content:space-between; gap:12px; color:#e0e6ed; font-size:13.5px; box-shadow:0 2px 8px rgba(0,0,0,0.15);">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:18px;"></span>
                        <span><strong style="color:#2ecc71;">Instruction:</strong> Select a bus to view full details and manage</span>
                    </div>
                    <span style="font-size:11.5px; color:#8da2c0; font-style:italic;">Click any bus row to select</span>
                </div>

                <div style="background:rgba(0,0,0,0.2); border:1px solid #1c3c69; border-radius:8px; overflow:hidden;">
                    <table style="width:100%; border-collapse:collapse; color:white; font-size:14px; text-align:left;">
                        <thead>
                            <tr style="border-bottom:2px solid #2ecc71; background:rgba(0,0,0,0.3);">
                                <th style="padding:12px 14px; width:30%;">Route</th>
                                <th style="padding:12px 14px; width:42%;">Assigned Buses</th>
                                <th style="padding:12px 14px; width:28%;">Operator Details</th>
                            </tr>
                        </thead>
                        <tbody id="bus-table-body">
                            <!-- Populated by JS -->
                        </tbody>
                    </table>
                </div>

                <!-- Confirmation tab below the table for managing selected bus -->
                <div id="bus-selection-confirmation-container" style="margin-top:15px;">
                    <!-- Populated when user selects a bus -->
                </div>

                <div id="bus-pagination-container">
                    <!-- Pagination buttons -->
                </div>
            `;
            setTimeout(() => this.renderBusTable(), 0);
        } else if (sectionId === 'monitoring') {
            contentHTML = `
                <div style="display:flex; gap:10px; margin-bottom:20px;">
                    <button class="btn-primary" onclick="companyApp.showMonitoringTab('ticket-sales')" style="background:#f39c12;">Ticket Sales</button>
                    <button class="btn-primary" onclick="companyApp.showMonitoringTab('current-journeys')" style="background:#c0392b;">Current Journeys</button>
                </div>
                <div id="monitoring-sub-area">
                    <p style="color:#aaa;">Select an option above to view monitoring details.</p>
                </div>
            `;
        }

        else if (sectionId === 'private-hire') {
            const activeCo = this.getActiveCompany();
            const hiresRaw = localStorage.getItem('travelwise_v3_private_hires');
            const allHires = hiresRaw ? JSON.parse(hiresRaw) : [];
            const companyHires = this.isAdminDelegated ? allHires : allHires.filter(h => h.preferredCompany === activeCo);

            contentHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
                    <div>
                        <h3 style="color:#00e5ff; margin:0; font-size:22px;">Private Hire & Charter Quotation Requests</h3>
                        <p style="color:#8da2c0; font-size:13px; margin:4px 0 0 0;"> Incoming private charter applications, verified representative credentials, and negotiation channel for <strong style="color:#d4af37;">${activeCo}</strong>
                        </p>
                    </div>
                    <span style="background:#08283d; color:#00e5ff; border:1px solid #00e5ff; padding:6px 14px; border-radius:8px; font-weight:700; font-size:13px;"> ${companyHires.length} Active Request${companyHires.length === 1 ? '' : 's'}
                    </span>
                </div>

                <div class="glass-card" style="padding:16px; margin-bottom:20px;">
                    <input type="text" id="company-hire-search" class="custom-select" placeholder="Search charter by ID, representative name, national ID, origin, destination..." onkeyup="companyApp.filterTable('company-hire-search', 'company-hire-tbody')" style="width:100%; box-sizing:border-box;">
                </div>

                <div style="overflow-x:auto;">
                    <table style="width:100%; border-collapse:collapse; font-size:13px;">
                        <thead>
                            <tr style="background:#08283d; color:#00e5ff; border-bottom:2px solid #004d61; text-align:left;">
                                <th style="padding:12px 10px;">Charter ID</th>
                                <th style="padding:12px 10px;">Representative & Identity</th>
                                <th style="padding:12px 10px;">Entity / Group</th>
                                <th style="padding:12px 10px;">Route & Date</th>
                                <th style="padding:12px 10px;">Fleet Req</th>
                                <th style="padding:12px 10px;">Budget Guide</th>
                                <th style="padding:12px 10px;">Docs Verified</th>
                                <th style="padding:12px 10px;">Status</th>
                                <th style="padding:12px 10px; text-align:center;">Action</th>
                            </tr>
                        </thead>
                        <tbody id="company-hire-tbody"> ${companyHires.length === 0 ? `
                                <tr>
                                    <td colspan="9" style="text-align:center; padding:30px; color:#aaa;">No private hire requests submitted to ${activeCo} yet.</td>
                                </tr>
                            ` : companyHires.map(h => {
                                const rep = h.representative || { fullName: h.ownerUsername || 'Applicant', contactNumber: 'N/A', nationalId: 'N/A' };
                                const ent = h.entity || { type: 'family', orgName: 'Private Squad' };
                                const p = h.purpose || { origin: h.origin || 'Harare', destination: h.destination || 'Bulawayo', travelDate: h.pickupDate || '2026-11-25', passengers: h.passengers || 55, busesNeeded: 1, type: h.purpose || 'Event' };

                                return `
                                    <tr style="border-bottom:1px solid #1e3a5f;">
                                        <td style="padding:12px 10px; font-weight:800; color:#d4af37;">${h.hireId}</td>
                                        <td style="padding:12px 10px;">
                                            <strong style="color:#ffffff;">${rep.fullName}</strong><br>
                                            <span style="font-size:11px; color:#8da2c0;">ID: ${rep.nationalId} | ${rep.contactNumber}</span>
                                        </td>
                                        <td style="padding:12px 10px;">
                                            <span style="color:#bae6fd; font-weight:600;">${ent.type === 'organization' ? ent.orgName : 'Friends & Family Squad'}</span><br>
                                            <span style="font-size:11px; color:#aaa;">${ent.type === 'organization' ? 'Institution' : (ent.famLeaderName ? `Leader: ${ent.famLeaderName}` : 'Private')}</span>
                                        </td>
                                        <td style="padding:12px 10px;">
                                            <strong style="color:#2ecc71;">${p.origin} ➔ ${p.destination}</strong><br>
                                            <span style="font-size:11px; color:#aaa;">${p.travelDate} (${p.type})</span>
                                        </td>
                                        <td style="padding:12px 10px;">
                                            <strong>${p.busesNeeded || 1} Bus${(p.busesNeeded || 1) > 1 ? 'ses' : ''}</strong><br>
                                            <span style="font-size:11px; color:#aaa;">${p.passengers} Pax</span>
                                        </td>
                                        <td style="padding:12px 10px; color:#10b981; font-weight:800;"> ${h.estimatedRange ? `$${h.estimatedRange}` : (h.estimatedQuote ? `$${h.estimatedQuote}` : '$450 – $580')}
                                        </td>
                                        <td style="padding:12px 10px;"> ${(() => {
                                                const vs = h.verificationSummary || null;
                                                const docCount = h.verificationDocsCount || 4;
                                                if (!vs) {
                                                    return `<span style="background:rgba(16,185,129,0.2); color:#10b981; border:1px solid #10b981; padding:2px 8px; border-radius:6px; font-size:11px; font-weight:800;">
                                                        ✓ ${docCount} Verified
                                                    </span>`;
                                                }
                                                const hasReview = vs.reviewCount > 0;
                                                const badgeColor = hasReview ? '#f59e0b' : '#10b981';
                                                const badgeBg = hasReview ? 'rgba(245,158,11,0.18)' : 'rgba(16,185,129,0.2)';
                                                const badgeIcon = hasReview ? '' : '✓';
                                                const badgeText = hasReview ? `${docCount} Checked (${vs.reviewCount} Review)` : `${docCount} Verified`;
                                                return `
                                                    <span style="background:${badgeBg}; color:${badgeColor}; border:1px solid ${badgeColor}; padding:2px 8px; border-radius:6px; font-size:11px; font-weight:800; display:inline-block;"> ${badgeIcon} ${badgeText}
                                                    </span>
                                                    <div style="font-size:10px; color:#94a3b8; margin-top:3px;"> Avg Match: ${vs.avgMatchScore || 0}% • ${vs.engineSummary || 'OCR Engine'}
                                                    </div>
                                                `;
                                            })()}
                                        </td>
                                        <td style="padding:12px 10px;">
                                            <span style="background:rgba(245,158,11,0.2); color:#f59e0b; border:1px solid #f59e0b; padding:2px 8px; border-radius:6px; font-size:11px; font-weight:700;"> ${h.status}
                                            </span>
                                        </td>
                                        <td style="padding:12px 10px; text-align:center;">
                                            <div style="display:flex; gap:6px; justify-content:center;">
                                                <button class="btn-primary" style="padding:5px 10px; font-size:11px; background:#0284c7; width:auto;" onclick="companyApp.respondToHire('${h.hireId}', 'approve')"> Approve & Quote
                                                </button>
                                                <button class="btn-primary" style="padding:5px 10px; font-size:11px; background:#08283d; border:1px solid #00e5ff; color:#00e5ff; width:auto;" onclick="if(typeof travelerApp !== 'undefined') travelerApp.phOpenNegotiationChat('${h.hireId}')"> Chat
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else if (sectionId === 'social') {
            if (typeof socialApp !== 'undefined' && typeof socialApp.renderCompanySocialManager === 'function') {
                socialApp._companySectionActive = true;
                socialApp.renderCompanySocialManager();
                return;
            }
        }

        if (typeof socialApp !== 'undefined') {
            socialApp._companySectionActive = false;
        }
        area.innerHTML = contentHTML;
    },

    filterTable(inputId, tbodyId) {
        const query = document.getElementById(inputId).value.toLowerCase();
        const rows = document.querySelectorAll('#' + tbodyId + ' tr');
        rows.forEach(row => {
            const text = row.innerText.toLowerCase();
            row.style.display = text.includes(query) ? '' : 'none';
        });
    },

    respondToHire(hireId, action) {
        const raw = localStorage.getItem('travelwise_v3_private_hires');
        if (!raw) return;
        const hires = JSON.parse(raw);
        const hire = hires.find(h => h.hireId === hireId);
        if (!hire) return;

        if (action === 'approve') {
            const quote = prompt(`Enter formal negotiated daily rate or charter total for Charter #${hireId}:`, hire.dailyRate ? `$${hire.dailyRate * (hire.purpose?.busesNeeded || 1)}` : '$480');
            if (quote === null) return;
            hire.status = 'Approved & Quoted (' + quote + ')';
            if (!hire.operatorResponses) hire.operatorResponses = [];
            hire.operatorResponses.push({
                from: `${this.getActiveCompany()} Dispatch Operations`,
                text: `Congratulations! Your charter reservation #${hireId} has been formally APPROVED at the negotiated rate of ${quote}. We have provisionally allocated the coach fleet.`,
                time: 'Just now'
            });
            localStorage.setItem('travelwise_v3_private_hires', JSON.stringify(hires));
            if (typeof app !== 'undefined') app.showToast(`Charter #${hireId} approved with quote ${quote}!`, false);
            this.showSection('private-hire');
        }
    },

    isAdminDelegated: false,
    adminDelegatedCompany: '',
    adminDelegatedSourceScreen: 'admin-company-management-screen',

    setAdminDelegatedMode(isAdmin, companyName = '', sourceScreen = '') {
        this.isAdminDelegated = !!isAdmin;
        this.adminDelegatedCompany = companyName || (isAdmin ? this.getActiveCompany() : '');
        if (sourceScreen) {
            this.adminDelegatedSourceScreen = sourceScreen;
        }
        const banner = document.getElementById('company-admin-delegation-banner');
        if (banner) {
            banner.style.display = this.isAdminDelegated ? 'flex' : 'none';
            const nameEl = document.getElementById('cadb-company-name');
            if (nameEl) nameEl.innerText = this.adminDelegatedCompany || this.getActiveCompany();
        }
    },

    exitAdminDelegation() {
        if (confirm('Return to Central Admin Dashboard?\nYour current operator view session will end.')) {
            this.setAdminDelegatedMode(false);
            const returnScreen = this.adminDelegatedSourceScreen || 'admin-company-management-screen';
            if (typeof app !== 'undefined') {
                app.showScreen(returnScreen);
            }
            if (returnScreen === 'admin-database-screen' && typeof masterDbApp !== 'undefined') {
                masterDbApp.renderActiveSheet();
            } else if (typeof adminApp !== 'undefined' && adminApp.renderCompanyDirectory) {
                adminApp.renderCompanyDirectory();
            }
        }
    },

    renderCompanySelectorControl(activeCo, allCompanies, targetSection = 'scheduling', elementId = 'company-active-selector') {
        const isSusp = this.getCompanyStatus(activeCo) === 'Suspended';
        if (!this.isAdminDelegated) {
            const statusBadge = isSusp ? '<span style="background:rgba(231,76,60,0.25); color:#ff6b6b; border:1px solid #e74c3c; padding:3px 8px; border-radius:4px; font-size:11px; margin-left:4px; font-weight:bold;">[Suspended]</span>' : '';
            return `
                <div style="display:inline-flex; align-items:center; gap:6px;">
                    <label style="font-size:12px; color:#aaa;">Company:</label>
                    <span style="padding:6px 14px; font-size:13px; background:rgba(212,175,55,0.15); color:#d4af37; border:1px solid #d4af37; border-radius:5px; font-weight:bold; letter-spacing:0.3px;">${activeCo}</span> ${statusBadge}
                </div>
            `;
        }

        const companyOptions = allCompanies.map(c => {
            const isSusp = this.getCompanyStatus(c) === 'Suspended';
            const label = isSusp ? `${c} [Suspended]` : c;
            return `<option value="${c}" ${c.toLowerCase() === activeCo.toLowerCase() ? 'selected' : ''}>${label}</option>`;
        }).join('');

        return `
            <div style="display:inline-flex; align-items:center; gap:6px;">
                <label style="font-size:12px; color:#aaa;">Company (Admin):</label>
                <select id="${elementId}" class="custom-select" style="padding:6px 12px; font-size:13px; background:#0e2b54; color:#fff; border:1px solid #3498db; border-radius:5px;" onchange="companyApp.changeActiveCompany(this.value, '${targetSection}')"> ${companyOptions}
                </select>
            </div>
        `;
    },

    getActiveCompany() {
        // Direct Bus Company login: locked strictly to their assigned company only
        if (!this.isAdminDelegated && typeof authApp !== 'undefined' && authApp.currentUser && authApp.currentUser.role === 'Bus Company') {
            return authApp.currentUser.name || "Inter Africa";
        }
        if (this._activeCompanyOverride) return this._activeCompanyOverride;
        if (typeof authApp !== 'undefined' && authApp.currentUser && authApp.currentUser.name) {
            return authApp.currentUser.name;
        }
        return "Inter Africa";
    },

    changeActiveCompany(newCompany, targetSection = 'scheduling') {
        // Only Admin Delegated mode can switch between companies
        if (!this.isAdminDelegated && typeof authApp !== 'undefined' && authApp.currentUser && authApp.currentUser.role === 'Bus Company') {
            console.warn('Unauthorized company switch blocked for non-admin company user.');
            return;
        }
        this._activeCompanyOverride = newCompany;
        if (this.isAdminDelegated) {
            this.adminDelegatedCompany = newCompany;
            const nameEl = document.getElementById('cadb-company-name');
            if (nameEl) nameEl.innerText = newCompany;
        }
        this._displayLimit = 10;
        this._busDisplayLimit = 15;
        this.showSection(targetSection);
    },

    loadMasterDatabases() {
        try {
            const savedLocal = localStorage.getItem('travelwise_v3_local_db');
            if (savedLocal && typeof LOCAL_DB !== 'undefined') {
                const parsed = JSON.parse(savedLocal);
                Object.assign(LOCAL_DB, parsed);
            }
            const savedCross = localStorage.getItem('travelwise_v3_crossborder_db');
            if (savedCross && typeof CROSSBORDER_DB !== 'undefined') {
                const parsed = JSON.parse(savedCross);
                Object.assign(CROSSBORDER_DB, parsed);
            }
        } catch (e) {
            console.warn('Could not load database overrides in companyApp:', e);
        }
    },

    persistMasterDatabases() {
        try {
            if (typeof LOCAL_DB !== 'undefined') {
                localStorage.setItem('travelwise_v3_local_db', JSON.stringify(LOCAL_DB));
            }
            if (typeof CROSSBORDER_DB !== 'undefined') {
                localStorage.setItem('travelwise_v3_crossborder_db', JSON.stringify(CROSSBORDER_DB));
            }
        } catch (e) {
            console.warn('Could not persist master database in companyApp:', e);
        }
    },

    getCompanyStatus(companyName) {
        if (!companyName) return 'Active';
        try {
            const raw = localStorage.getItem('travelwise_v3_companies');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed[companyName] && parsed[companyName].status) {
                    return parsed[companyName].status;
                }
                const found = Object.values(parsed).find(c => c.name && c.name.toLowerCase() === companyName.toLowerCase());
                if (found && found.status) return found.status;
            }
        } catch (e) {}
        return 'Active';
    },

    getAllCompaniesList() {
        this.loadMasterDatabases();
        const canonical = new Map();
        
        const addCanonical = (name) => {
            if (!name || typeof name !== 'string') return;
            const trimmed = name.trim();
            if (!trimmed) return;
            const lower = trimmed.toLowerCase();
            
            // Preferred standard casing
            if (lower === 'zupco') {
                canonical.set(lower, 'ZUPCO');
                return;
            }
            if (lower === 'cag tours' || lower === 'cag') {
                canonical.set(lower, 'CAG Tours');
                return;
            }
            
            if (!canonical.has(lower)) {
                canonical.set(lower, trimmed);
            }
        };

        const defaultCompanies = [
            "Inter Africa", "Mukumba Brothers", "Eagle Liner", "ZUPCO", "CAG Tours",
            "Stallion Cruise", "Rimbi Tours", "City Link", "Intercape",
            "Greyhound", "Local Minibus"
        ];
        defaultCompanies.forEach(addCanonical);

        try {
            const raw = localStorage.getItem('travelwise_v3_companies');
            if (raw) {
                const parsed = JSON.parse(raw);
                Object.keys(parsed).forEach(k => {
                    const c = parsed[k];
                    addCanonical(c.name || k);
                });
            }
        } catch (e) {}

        const dbs = [
            (typeof LOCAL_DB !== 'undefined' ? LOCAL_DB : {}),
            (typeof CROSSBORDER_DB !== 'undefined' ? CROSSBORDER_DB : {})
        ];
        dbs.forEach(db => {
            Object.keys(db).forEach(s => {
                Object.keys(db[s].destinations || {}).forEach(d => {
                    (db[s].destinations[d].routes || []).forEach(ro => {
                        Object.keys(ro.coaches || {}).forEach(c => addCanonical(c));
                    });
                });
            });
        });
        return Array.from(canonical.values()).sort((a, b) => a.localeCompare(b));
    },

    getCompanyRoutes(companyName) {
        if (!companyName) return [];
        this.loadMasterDatabases();
        const coLower = companyName.toLowerCase().trim();
        const routesList = [];
        const seenKeys = new Set();

        let mappedCoachNames = [];
        try {
            const raw = localStorage.getItem('travelwise_v3_companies');
            if (raw) {
                const comps = JSON.parse(raw);
                const rec = comps[companyName] || Object.values(comps).find(c => c.name && c.name.toLowerCase() === coLower);
                if (rec && rec.operatingCoaches) {
                    mappedCoachNames = rec.operatingCoaches.split(',').map(s => s.trim().toLowerCase());
                }
            }
        } catch (e) {}

        const dbs = [
            { name: 'Local', db: (typeof LOCAL_DB !== 'undefined' ? LOCAL_DB : {}) },
            { name: 'CrossBorder', db: (typeof CROSSBORDER_DB !== 'undefined' ? CROSSBORDER_DB : {}) }
        ];

        dbs.forEach(({ name: dbType, db }) => {
            Object.keys(db).forEach(start => {
                const dests = db[start].destinations || {};
                Object.keys(dests).forEach(dest => {
                    const routesArr = dests[dest].routes || [];
                    routesArr.forEach((ro, rIdx) => {
                        const coachesObj = ro.coaches || {};
                        let matchedCoachKey = null;
                        if (coachesObj[companyName]) {
                            matchedCoachKey = companyName;
                        } else {
                            matchedCoachKey = Object.keys(coachesObj).find(k => {
                                const kLow = k.toLowerCase().trim();
                                return kLow === coLower ||
                                    mappedCoachNames.includes(kLow) ||
                                    (coLower.includes('eagle') && kLow.includes('eagle')) ||
                                    (coLower.includes('cag') && kLow.includes('cag')) ||
                                    (coLower.includes('inter africa') && kLow.includes('inter africa')) ||
                                    (coLower.includes('mukumba') && kLow.includes('inter africa')) ||
                                    (coLower.includes('zupco') && kLow.includes('zupco'));
                            });
                        }

                        if (matchedCoachKey) {
                            const coachData = coachesObj[matchedCoachKey];
                            const viaClean = ro.via ? ro.via.replace(/^via\s+/i, '').trim() : '';
                            const routeKey = `${start} to ${dest}` + (viaClean ? ` (Via ${viaClean})` : '');
                            const dedupeKey = `${start}->${dest}->${viaClean || rIdx}`;
                            if (!seenKeys.has(dedupeKey)) {
                                seenKeys.add(dedupeKey);
                                routesList.push({
                                    start,
                                    dest,
                                    routeName: `${start} to ${dest}`,
                                    routeKey: routeKey,
                                    via: viaClean,
                                    departures: coachData.departures || {},
                                    originStations: db[start].stations || [],
                                    destStations: (typeof LOCAL_DB !== 'undefined' && LOCAL_DB[dest] ? LOCAL_DB[dest].stations : []) ||
                                                  (typeof CROSSBORDER_DB !== 'undefined' && CROSSBORDER_DB[dest] ? CROSSBORDER_DB[dest].stations : []) || [],
                                    dbType
                                });
                            }
                        }
                    });
                });
            });
        });

        // Include any routes in COMPANY_DB.schedules or COMPANY_DB.timetables
        if (typeof COMPANY_DB !== 'undefined' && COMPANY_DB.schedules) {
            Object.keys(COMPANY_DB.schedules).forEach(routeStr => {
                if (routeStr.includes(' to ') && !routesList.some(r => r.routeName === routeStr)) {
                    const [start, dest] = routeStr.split(' to ');
                    routesList.push({
                        start,
                        dest,
                        routeName: routeStr,
                        routeKey: routeStr,
                        via: 'Direct',
                        departures: { "08:00": 1 },
                        originStations: (typeof LOCAL_DB !== 'undefined' && LOCAL_DB[start] ? LOCAL_DB[start].stations : ["Main Terminus"]),
                        destStations: (typeof LOCAL_DB !== 'undefined' && LOCAL_DB[dest] ? LOCAL_DB[dest].stations : ["Main Terminus"]),
                        dbType: 'Local'
                    });
                }
            });
        }

        return routesList;
    },

    formatFleetId(coachName, orderNumber) {
        if (!coachName) coachName = this.getActiveCompany ? this.getActiveCompany() : 'TravelWise';
        const words = coachName.trim().split(/\s+/);
        let initials = '';
        if (words.length >= 2) {
            initials = (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
        } else {
            const single = words[0];
            const lower = single.toLowerCase();
            if (lower === 'zupco') initials = 'ZP';
            else if (lower === 'intercape') initials = 'IC';
            else if (lower === 'greyhound') initials = 'GH';
            else if (single.length >= 2) initials = single.substring(0, 2).toUpperCase();
            else initials = (single + 'X').substring(0, 2).toUpperCase();
        }

        const num = parseInt(orderNumber, 10) || 1;
        const numStr = num < 100 ? String(num).padStart(2, '0') : String(num);
        return `${initials}-D0${numStr}-CT`;
    },

    getRouteBusBaseIndex(companyName, routeKey) {
        if (!this._routeBusIndexCache) this._routeBusIndexCache = {};
        const cacheKey = `${companyName}`;
        if (!this._routeBusIndexCache[cacheKey]) {
            const routes = this.getCompanyRoutes(companyName);
            const map = {};
            let runningCount = 0;
            routes.forEach(r => {
                map[r.routeKey] = runningCount;
                runningCount += 4;
            });
            this._routeBusIndexCache[cacheKey] = map;
        }
        return this._routeBusIndexCache[cacheKey][routeKey] ?? 0;
    },

    loadTimetables() {
        if (typeof COMPANY_DB === 'undefined') return;
        if (!COMPANY_DB.timetables) {
            COMPANY_DB.timetables = {};
            try {
                const saved = localStorage.getItem('travelwise_v3_timetables');
                if (saved) COMPANY_DB.timetables = JSON.parse(saved);
            } catch (e) {}
        }
        // Normalize any legacy bus IDs in loaded timetables to new fleet identifier format
        try {
            Object.keys(COMPANY_DB.timetables || {}).forEach(co => {
                const routes = COMPANY_DB.timetables[co];
                if (!routes || typeof routes !== 'object') return;
                Object.keys(routes).forEach(rKey => {
                    const tt = routes[rKey];
                    if (tt && Array.isArray(tt.buses)) {
                        const baseOrder = this.getRouteBusBaseIndex(co, rKey);
                        tt.buses.forEach((b, idx) => {
                            if (!b.busId || !/-D0\d+-CT/i.test(b.busId)) {
                                b.busId = this.formatFleetId(co, baseOrder + idx + 1);
                            }
                        });
                    }
                });
            });
        } catch (e) {}
    },

    persistTimetables() {
        try {
            localStorage.setItem('travelwise_v3_timetables', JSON.stringify(COMPANY_DB.timetables || {}));
        } catch (e) {}
    },

    getOrGenerateRouteTimetable(companyName, routeInfo) {
        this.loadTimetables();
        if (!COMPANY_DB.timetables[companyName]) COMPANY_DB.timetables[companyName] = {};

        const routeKey = routeInfo.routeKey || `${routeInfo.start} to ${routeInfo.dest}`;
        if (COMPANY_DB.timetables[companyName][routeKey]) {
            return COMPANY_DB.timetables[companyName][routeKey];
        }

        // Special case: Harare to Masvingo default template from Image 1
        if (routeInfo.start === 'Harare' && routeInfo.dest === 'Masvingo' && COMPANY_DB.timetableMatrix && COMPANY_DB.timetableMatrix[0]) {
            const template = JSON.parse(JSON.stringify(COMPANY_DB.timetableMatrix[0]));
            template.route = routeKey;
            if (template.buses) {
                template.buses.forEach((b, idx) => {
                    b.busId = this.formatFleetId(companyName, idx + 1);
                });
            }
            COMPANY_DB.timetables[companyName][routeKey] = template;
            return template;
        }

        // Generate high-fidelity matrix matching Image 1
        const CITY_CODES = {
            "Harare": "HRE", "Bulawayo": "BYO", "Masvingo": "MSV", "Mutare": "MUT",
            "Gweru": "GWR", "Victoria Falls": "VFA", "Beitbridge": "BBG", "Chinhoyi": "CHI",
            "Kariba": "KBA", "Kwekwe": "KWE", "Kadoma": "KAD", "Marondera": "MRD",
            "Hwange": "HWN", "Chipinge": "CHP", "Nyanga": "NYA", "Chivhu": "CHV",
            "Gwanda": "GWA", "Zvishavane": "ZVS", "Lupane": "LUP", "Gokwe": "GOK",
            "Bindura": "BIN", "Johannesburg": "JHB", "Lusaka": "LUN", "Francistown": "FRW"
        };
        const code = CITY_CODES[routeInfo.start] || routeInfo.start.substring(0, 3).toUpperCase();
        const destStation = (routeInfo.destStations && routeInfo.destStations[0]) || `${routeInfo.dest} Rank`;

        let pts = (routeInfo.originStations || []).map(s => s.replace(/ Musika| Rank| Bus Terminus| Terminus/gi, '').trim()).filter(Boolean);
        if (pts.length === 0) pts = ['Town', 'Main Rank'];
        else if (pts.length === 1) pts = ['Town', pts[0]];
        else if (pts.length > 3) pts = ['Town', pts[0], pts[1]];
        else if (!pts.includes('Town') && pts.length < 3) pts = ['Town', ...pts];

        function hashStr(str) {
            let h = 0;
            for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
            return h;
        }
        function formatT12(t24) {
            if (!t24) return '';
            let [h, m] = t24.split(':').map(Number);
            if (isNaN(h)) return t24;
            m = isNaN(m) ? 0 : m;
            let ampm = h >= 12 ? 'PM' : 'AM';
            let h12 = h % 12 || 12;
            return (h12 < 10 ? '0' : '') + h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + ampm;
        }
        function addMins(t24, mins) {
            if (!t24) return '';
            let [h, m] = t24.split(':').map(Number);
            if (isNaN(h)) return '';
            m = isNaN(m) ? 0 : m;
            let total = h * 60 + m + mins;
            let nh = Math.floor(total / 60) % 24;
            let nm = total % 60;
            return (nh < 10 ? '0' : '') + nh + ':' + (nm < 10 ? '0' : '') + nm;
        }

        const DURATIONS = {
            "Harare-Masvingo": 270, "Harare-Gweru": 240, "Harare-Mutare": 210,
            "Harare-Bulawayo": 360, "Harare-Kwekwe": 180, "Harare-Victoria Falls": 600,
            "Harare-Beitbridge": 480, "Harare-Kadoma": 120, "Harare-Chinhoyi": 90,
            "Harare-Kariba": 300, "Harare-Zvishavane": 330, "Harare-Marondera": 60,
            "Bulawayo-Victoria Falls": 330, "Bulawayo-Gweru": 150, "Bulawayo-Masvingo": 240,
            "Bulawayo-Beitbridge": 270, "Bulawayo-Francistown": 180, "Masvingo-Beitbridge": 240,
            "Masvingo-Zvishavane": 90, "Harare-Johannesburg": 960, "Harare-Lusaka": 480
        };
        const durKey = `${routeInfo.start}-${routeInfo.dest}`;
        const revDurKey = `${routeInfo.dest}-${routeInfo.start}`;
        const dur = DURATIONS[durKey] || DURATIONS[revDurKey] || 210;

        const depKeys = Object.keys(routeInfo.departures || {}).sort();
        const d0 = depKeys[0] || '06:00';
        const d1 = depKeys[1] || '14:30';
        const d2 = depKeys[2] || '10:00';
        const d3 = depKeys[3] || '17:30';

        const h = hashStr(`${companyName}-${routeKey}`);
        const p1 = (1000 + (h % 8999));
        const p2 = (1000 + ((h + 234) % 8999));
        const p3 = (1000 + ((h + 567) % 8999));
        const p4 = (1000 + ((h + 891) % 8999));

        const baseOrder = this.getRouteBusBaseIndex(companyName, routeKey);
        const id1 = this.formatFleetId(companyName, baseOrder + 1);
        const id2 = this.formatFleetId(companyName, baseOrder + 2);
        const id3 = this.formatFleetId(companyName, baseOrder + 3);
        const id4 = this.formatFleetId(companyName, baseOrder + 4);

        const generated = {
            route: routeKey,
            arrivalStation: destStation,
            buses: [
                {
                    busId: id1,
                    reg: `ABG ${p1}`,
                    days: { Sun: true, Mon: false, Tue: false, Wed: true, Thu: false, Fri: true, Sat: false },
                    points: pts.map((p, idx) => ({
                        name: p,
                        t1: formatT12(addMins(d0, idx * 30)),
                        t2: idx === pts.length - 1 && d1 ? formatT12(d1) : ''
                    })),
                    arrival: {
                        t1: formatT12(addMins(d0, (pts.length - 1) * 30 + dur)),
                        t2: d1 ? formatT12(addMins(d1, dur)) : ''
                    }
                },
                {
                    busId: id2,
                    reg: `ADB ${p2}`,
                    days: { Sun: false, Mon: true, Tue: false, Wed: true, Thu: false, Fri: false, Sat: true },
                    points: pts.slice(1).map((p, idx) => ({
                        name: p,
                        t1: formatT12(addMins(d2, idx * 30)),
                        t2: ''
                    })),
                    arrival: {
                        t1: formatT12(addMins(d2, (pts.slice(1).length - 1) * 30 + dur)),
                        t2: ''
                    }
                },
                {
                    busId: id3,
                    reg: `AFG ${p3}`,
                    days: { Sun: false, Mon: true, Tue: false, Wed: true, Thu: false, Fri: true, Sat: false },
                    points: [{ name: pts[0], t1: formatT12(addMins(d0, 120)), t2: '' }],
                    arrival: { t1: formatT12(addMins(d0, 120 + dur)), t2: '' }
                },
                {
                    busId: id4,
                    reg: `AEZ ${p4}`,
                    days: { Sun: false, Mon: false, Tue: true, Wed: false, Thu: true, Fri: false, Sat: true },
                    points: pts.map((p, idx) => ({
                        name: p,
                        t1: formatT12(addMins(d2, idx * 30)),
                        t2: idx === pts.length - 1 && d3 ? formatT12(d3) : ''
                    })),
                    arrival: {
                        t1: formatT12(addMins(d2, (pts.length - 1) * 30 + dur)),
                        t2: d3 ? formatT12(addMins(d3, dur)) : ''
                    }
                }
            ]
        };

        COMPANY_DB.timetables[companyName][routeKey] = generated;
        return generated;
    },

    filterScheduleMatrix() {
        const query = (document.getElementById('company-schedule-search')?.value || '').trim();
        this.renderScheduleTable(query);
    },

    showMoreRoutes() {
        this._displayLimit = (this._displayLimit || 10) + 15;
        this.renderScheduleTable(document.getElementById('company-schedule-search')?.value || '');
    },

    showAllRoutes() {
        this._displayLimit = Infinity;
        this.renderScheduleTable(document.getElementById('company-schedule-search')?.value || '');
    },

    renderScheduleTable(filterQuery = '') {
        const container = document.getElementById('schedule-matrix-container');
        if (!container) return;

        const activeCo = this.getActiveCompany();
        const allRoutes = this.getCompanyRoutes(activeCo);

        const routeFilterEl = document.getElementById('company-route-filter');
        const selectedRouteKey = routeFilterEl ? routeFilterEl.value : '';

        const q = filterQuery.toLowerCase().trim();

        // Filter matching routes
        let matchingRoutes = allRoutes.filter(r => {
            if (selectedRouteKey && r.routeKey !== selectedRouteKey) return false;
            if (!q) return true;

            // Search matches route name, towns, terminus
            if (r.routeKey.toLowerCase().includes(q)) return true;
            if (r.start.toLowerCase().includes(q) || r.dest.toLowerCase().includes(q)) return true;
            if (r.via && r.via.toLowerCase().includes(q)) return true;

            // Also check bus details in generated timetable
            const tt = this.getOrGenerateRouteTimetable(activeCo, r);
            if (tt.arrivalStation && tt.arrivalStation.toLowerCase().includes(q)) return true;
            return tt.buses.some(b => b.busId.toLowerCase().includes(q) ||
                b.reg.toLowerCase().includes(q) ||
                b.points.some(p => p.name.toLowerCase().includes(q) || Object.keys(p).some(k => k.startsWith('t') && p[k]?.toLowerCase().includes(q))) ||
                (b.arrival && Object.keys(b.arrival).some(k => k.startsWith('t') && b.arrival[k]?.toLowerCase().includes(q)))
            );
        });

        // Update stats bar
        const statsEl = document.getElementById('schedule-stats-bar');
        if (statsEl) {
            statsEl.innerHTML = `
                <span>Showing <strong>${matchingRoutes.length}</strong> of <strong>${allRoutes.length}</strong> operating routes for <strong style="color:#d4af37;">${activeCo}</strong></span>
                <span>${selectedRouteKey ? 'Filtered by single route' : (q ? `Filtered by "${filterQuery}"` : 'All routes loaded')}</span>
            `;
        }

        if (matchingRoutes.length === 0) {
            container.innerHTML = `
                <div style="padding: 40px; text-align: center; color: #fff; background: #081d3b; border-radius:8px; border:1px solid #1c3c69;">
                    <p style="font-size: 15px; margin-bottom: 12px; color:#ddd;">No routes or schedules match your current filters for ${activeCo}.</p>
                    <button class="btn-primary" style="width: auto; padding: 6px 16px; font-size: 13px;" onclick="if(document.getElementById('company-route-filter')) document.getElementById('company-route-filter').value=''; if(document.getElementById('company-schedule-search')) document.getElementById('company-schedule-search').value=''; companyApp.renderScheduleTable();">Reset Filters</button>
                </div>
            `;
            return;
        }

        // Limit routes rendered for performance if not specifically filtered
        const limit = (selectedRouteKey || q) ? Infinity : (this._displayLimit || 10);
        const routesToRender = matchingRoutes.slice(0, limit);

        let fullHTML = '';
        routesToRender.forEach(routeInfo => {
            const routeObj = this.getOrGenerateRouteTimetable(activeCo, routeInfo);
            fullHTML += this.renderSingleMatrixTable(routeObj);
        });

        if (matchingRoutes.length > limit) {
            fullHTML += `
                <div style="text-align:center; padding:20px; background:rgba(0,0,0,0.2); border-radius:8px; margin-bottom:25px; border:1px dashed #3498db;">
                    <p style="color:#aaa; font-size:13px; margin-bottom:10px;">Displaying ${routesToRender.length} of ${matchingRoutes.length} routes for ${activeCo}.</p>
                    <button class="btn-primary" style="width:auto; padding:8px 20px; background:#34495e; font-size:13px; margin-right:8px;" onclick="companyApp.showMoreRoutes()">⬇ Show Next 15 Routes</button>
                    <button class="btn-primary" style="width:auto; padding:8px 20px; background:#2980b9; font-size:13px;" onclick="companyApp.showAllRoutes()"> Show All ${matchingRoutes.length} Routes</button>
                </div>
            `;
        }

        container.innerHTML = fullHTML;
    },

    getBusTimelineCount(bus) {
        if (typeof bus.timelineCount === 'number' && bus.timelineCount > 0) {
            return bus.timelineCount;
        }
        let max = 2;
        (bus.points || []).forEach(p => {
            Object.keys(p).forEach(k => {
                const m = k.match(/^t(\d+)$/i);
                if (m) {
                    const idx = parseInt(m[1], 10);
                    if (p[k] && idx > max) max = idx;
                }
            });
        });
        if (bus.arrival) {
            Object.keys(bus.arrival).forEach(k => {
                const m = k.match(/^t(\d+)$/i);
                if (m) {
                    const idx = parseInt(m[1], 10);
                    if (bus.arrival[k] && idx > max) max = idx;
                }
            });
        }
        return max;
    },

    renderSingleMatrixTable(routeObj) {
        const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const totalRouteRows = routeObj.buses.reduce((acc, b) => acc + (b.points && b.points.length ? b.points.length : 1), 0);
        let isFirstRouteRow = true;

        // Calculate maximum timeline slots (T1, T2, T3...) across all buses for this route
        let maxTimelines = 2;
        routeObj.buses.forEach(b => {
            const count = this.getBusTimelineCount(b);
            if (count > maxTimelines) maxTimelines = count;
        });

        let tableRowsHtml = '';

        routeObj.buses.forEach((bus, busIdx) => {
            const busRows = bus.points && bus.points.length ? bus.points.length : 1;
            const isEvenBus = busIdx % 2 === 0;
            const dayColClass = isEvenBus ? 'col-day-white' : 'col-day-tint';
            const busTimelineCount = this.getBusTimelineCount(bus);

            for (let pIdx = 0; pIdx < busRows; pIdx++) {
                const pt = (bus.points && bus.points[pIdx]) || { name: 'Main' };
                const isFirstBusRow = pIdx === 0;

                tableRowsHtml += `<tr>`;

                // Route cell spans all rows for this route
                if (isFirstRouteRow) {
                    const safeRouteName = routeObj.route.replace(/'/g, "\\'");
                    tableRowsHtml += `
                        <td rowspan="${totalRouteRows}" class="col-route">
                            <div>${routeObj.route}</div>
                            <div class="station-sub">(Arrival Station:<br>${routeObj.arrivalStation || 'Main Rank'})</div>
                            <div style="margin-top:10px;">
                                <button class="btn-primary" style="padding:4px 10px; font-size:11px; background:#f39c12; width:auto;" onclick="companyApp.showEditSchedule('${safeRouteName}')"> Edit Schedule</button>
                            </div>
                        </td>
                    `;
                    isFirstRouteRow = false;
                }

                // Bus ID and Reg cell spans all points of this bus
                if (isFirstBusRow) {
                    tableRowsHtml += `
                        <td rowspan="${busRows}" class="col-bus">
                            <div>${bus.busId}</div>
                            <div>${bus.reg}</div>
                        </td>
                    `;

                    // Days of operation columns span all points of this bus
                    daysOfWeek.forEach(day => {
                        const isActive = bus.days && bus.days[day];
                        const dot = isActive ? '<span class="schedule-dot"></span>' : '';
                        tableRowsHtml += `<td rowspan="${busRows}" class="${dayColClass}">${dot}</td>`;
                    });
                }

                // Departure point
                tableRowsHtml += `<td class="col-point">${pt.name}</td>`;

                // Departure Times (T1, T2, ... T{maxTimelines})
                for (let t = 1; t <= maxTimelines; t++) {
                    const depT = pt['t' + t] || '';
                    let depTClass = '';
                    if (depT) {
                        depTClass = 'col-time-active';
                    } else if (t > busTimelineCount) {
                        depTClass = 'col-time-muted';
                    } else {
                        depTClass = 'col-time-empty';
                    }
                    tableRowsHtml += `<td class="${depTClass}">${depT}</td>`;
                }

                // Arrival Times (T1, T2, ... T{maxTimelines}) span all points of this bus
                if (isFirstBusRow) {
                    for (let t = 1; t <= maxTimelines; t++) {
                        const arrT = (bus.arrival && bus.arrival['t' + t]) || '';
                        const arrTClass = arrT ? 'col-arrival' : 'col-arrival-empty';
                        tableRowsHtml += `<td rowspan="${busRows}" class="${arrTClass}">${arrT}</td>`;
                    }
                }

                tableRowsHtml += `</tr>`;
            }
        });

        let depSubHeaders = '';
        let arrSubHeaders = '';
        const timeColWidth = (18 / maxTimelines).toFixed(1);
        for (let t = 1; t <= maxTimelines; t++) {
            depSubHeaders += `<th class="sub-th" style="width: ${timeColWidth}%;">T${t}</th>`;
            arrSubHeaders += `<th class="sub-th" style="width: ${timeColWidth}%;">T${t}</th>`;
        }

        return `
            <div class="schedule-matrix-wrapper">
                <table class="schedule-matrix-table">
                    <thead>
                        <tr>
                            <th rowspan="2" style="width: 17%;">Route</th>
                            <th rowspan="2" style="width: 14%;">Bus ID and Reg</th>
                            <th colspan="7">Days of Operation</th>
                            <th rowspan="2" style="width: 13%;">Departure Points</th>
                            <th colspan="${maxTimelines}" style="width: 18%;">Departure Times</th>
                            <th colspan="${maxTimelines}" style="width: 18%;">Arrival Time</th>
                        </tr>
                        <tr>
                            <th class="sub-th" style="width: 3.2%;">Sun</th>
                            <th class="sub-th" style="width: 3.2%;">Mon</th>
                            <th class="sub-th" style="width: 3.2%;">Tue</th>
                            <th class="sub-th" style="width: 3.2%;">Wed</th>
                            <th class="sub-th" style="width: 3.2%;">Thu</th>
                            <th class="sub-th" style="width: 3.2%;">Fri</th>
                            <th class="sub-th" style="width: 3.2%;">Sat</th> ${depSubHeaders}
                            ${arrSubHeaders}
                        </tr>
                    </thead>
                    <tbody> ${tableRowsHtml}
                    </tbody>
                </table>
            </div>
        `;
    },

    showEditSchedule(routeName) {
        const area = document.getElementById('company-content-area');
        if (!area) return;

        const activeCo = this.getActiveCompany();
        const allRoutes = this.getCompanyRoutes(activeCo);
        const routeInfo = allRoutes.find(r => r.routeKey === routeName || r.routeName === routeName) || {
            start: (routeName.split(' to ')[0] || 'Harare').trim(),
            dest: (routeName.split(' to ')[1] || 'Masvingo').split('(')[0].trim(),
            routeKey: routeName,
            originStations: ["Town", "Main Rank"],
            destStations: ["Main Rank"]
        };

        const matrixEntry = this.getOrGenerateRouteTimetable(activeCo, routeInfo);
        const daysList = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        let busesEditorHtml = '';
        matrixEntry.buses.forEach((b, bIdx) => {
            const timelineCount = this.getBusTimelineCount(b);

            let daysCbs = daysList.map(d => `
                <label style="display:inline-flex; align-items:center; gap:4px; font-size:12px; margin-right:8px; cursor:pointer;">
                    <input type="checkbox" class="edit-day-cb-${bIdx}" value="${d}" ${b.days && b.days[d] ? 'checked' : ''}> ${d}
                </label>
            `).join('');

            let timelineBadges = Array.from({ length: timelineCount }, (_, i) => 
                `<span class="badge-timeline" style="background:#0e2b54; border:1px solid #3498db; color:#3498db; font-weight:bold; font-size:11px; padding:2px 8px; border-radius:10px;">T${i+1}</span>`
            ).join('');

            let timelineHeaders = Array.from({ length: timelineCount }, (_, i) => 
                `<span style="flex:1.5; min-width:90px; text-align:center;" class="th-timeline-${bIdx}" data-t-index="${i + 1}">Departure T${i + 1}</span>`
            ).join('');

            let pointsInputs = (b.points || []).map((p, pIdx) => {
                let tInputs = '';
                for (let t = 1; t <= timelineCount; t++) {
                    const val = p['t' + t] || '';
                    tInputs += `<input type="text" placeholder="T${t}" value="${val}" class="custom-select point-t-${bIdx}" data-t-index="${t}" style="flex:1.5; min-width:90px;">`;
                }
                return `
                    <div style="display:flex; gap:8px; align-items:center; margin-bottom:8px; flex-wrap:nowrap;" class="bus-point-row-${bIdx}">
                        <input type="text" placeholder="Point Name" value="${p.name}" class="custom-select point-name-${bIdx}" style="flex:2; min-width:120px;"> ${tInputs}
                        <button class="btn-primary" style="background:#e74c3c; width:34px; min-width:34px; padding:6px 0; font-size:12px; text-align:center;" onclick="this.closest('.bus-point-row-${bIdx}').remove()">✕</button>
                    </div>
                `;
            }).join('');

            let arrInputs = '';
            for (let t = 1; t <= timelineCount; t++) {
                const val = (b.arrival && b.arrival['t' + t]) || '';
                arrInputs += `
                    <div style="flex:1; min-width:130px;" class="arr-slot-${bIdx}" data-t-index="${t}">
                        <label style="font-size:11px; color:#8da2c0; display:block; margin-bottom:3px;">Arrival T${t}</label>
                        <input type="text" placeholder="Arrival T${t}" value="${val}" class="custom-select edit-arr-${bIdx}" data-t-index="${t}" style="width:100%;">
                    </div>
                `;
            }

            busesEditorHtml += `
                <div style="background:rgba(0,0,0,0.3); border:1px solid #335b91; border-radius:8px; padding:15px; margin-bottom:15px;" id="bus-edit-card-${bIdx}" data-timeline-count="${timelineCount}">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid #284c7e; padding-bottom:8px;">
                        <h4 style="margin:0; color:#3498db; font-size:16px;">${b.busId}</h4>
                        <button class="btn-primary" style="background:#e74c3c; width:auto; padding:4px 10px; font-size:11px;" onclick="document.getElementById('bus-edit-card-${bIdx}').remove()">Remove Bus</button>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px; margin-bottom:12px;">
                        <div>
                            <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Bus ID / Name</label>
                            <input type="text" id="edit-bus-id-${bIdx}" value="${b.busId}" class="custom-select" style="width:100%;">
                        </div>
                        <div>
                            <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Registration Plate</label>
                            <input type="text" id="edit-bus-reg-${bIdx}" value="${b.reg}" class="custom-select" style="width:100%;">
                        </div>
                    </div>
                    <div style="margin-bottom:14px;">
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Operating Days</label>
                        <div style="display:flex; flex-wrap:wrap; padding:8px; background:rgba(255,255,255,0.05); border-radius:4px;"> ${daysCbs}
                        </div>
                    </div>

                    <!-- Timeline (T1, T2, T3...) Management Toolbar -->
                    <div style="background:#091d38; border:1px solid #1c4575; border-radius:6px; padding:10px 12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="font-size:12.5px; color:#e0e6ed; font-weight:600;">Timelines (Trips):</span>
                            <span id="timeline-badges-${bIdx}" style="display:inline-flex; gap:5px; flex-wrap:wrap;"> ${timelineBadges}
                            </span>
                        </div>
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="btn-primary" style="background:#27ae60; font-size:11.5px; padding:5px 12px; width:auto; font-weight:600;" onclick="companyApp.addTimelineToBus(${bIdx})">
                                + Add Time Slot (T${timelineCount + 1})
                            </button>
                            <button type="button" class="btn-primary" style="background:#c0392b; font-size:11.5px; padding:5px 12px; width:auto; ${timelineCount > 1 ? '' : 'display:none;'}" id="btn-remove-timeline-${bIdx}" onclick="companyApp.removeTimelineFromBus(${bIdx})">
                                - Remove Time Slot (T${timelineCount})
                            </button>
                        </div>
                    </div>

                    <div style="margin-bottom:14px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <label style="font-size:12.5px; color:#ddd; font-weight:600;">Departure Points & Departure Times</label>
                            <button class="btn-primary" style="background:#3498db; width:auto; padding:4px 10px; font-size:11px;" onclick="companyApp.addEditPointInput(${bIdx})">+ Add Point</button>
                        </div>
                        <div style="overflow-x:auto;">
                            <div style="display:flex; gap:8px; align-items:center; margin-bottom:6px; padding:0 2px; font-size:11.5px; color:#8da2c0; font-weight:600;" id="points-header-${bIdx}">
                                <span style="flex:2; min-width:120px;">Stop / Station Name</span> ${timelineHeaders}
                                <span style="width:34px; text-align:center;">Action</span>
                            </div>
                            <div id="points-container-${bIdx}"> ${pointsInputs}
                            </div>
                        </div>
                    </div>

                    <div>
                        <label style="font-size:12.5px; color:#ddd; font-weight:600; display:block; margin-bottom:6px;">Arrival Times (At Destination Terminus)</label>
                        <div id="arr-times-container-${bIdx}" style="display:flex; gap:10px; flex-wrap:wrap;"> ${arrInputs}
                        </div>
                    </div>
                </div>
            `;
        });

        const safeRouteTitle = routeName.replace(/'/g, "\\'");

        area.innerHTML = `
            <button class="btn-back" onclick="companyApp.showSection('scheduling')">← Back to Timetable</button>
            <h3 style="color:#f39c12; margin-top:15px; margin-bottom:5px;">Edit Route Schedule: ${routeName}</h3>
            <p style="color:#aaa; font-size:13px; margin-bottom:20px;">Operating under partner: <strong style="color:#2ecc71;">${activeCo}</strong>. Configure buses, stops, operating days, multiple departure/arrival timelines (T1, T2, T3...), and destination station.</p>
            
            <div style="margin-bottom:20px; background:rgba(0,0,0,0.2); padding:15px; border-radius:8px; border:1px solid #444;">
                <label style="font-size:13px; color:#ddd; display:block; margin-bottom:6px;">Arrival Station / Terminus Description</label>
                <input type="text" id="edit-route-arrival-station" value="${matrixEntry.arrivalStation || 'Main Rank'}" class="custom-select" style="width:100%; max-width:400px;">
            </div>

            <div id="buses-editor-container"> ${busesEditorHtml}
            </div>

            <div style="margin-bottom:20px;">
                <button class="btn-primary" style="background:#34495e; width:auto; padding:8px 16px; font-size:13px;" onclick="companyApp.addEditBusCard()">+ Add Another Bus to Route</button>
            </div>

            <div style="display:flex; gap:12px; margin-top:25px; flex-wrap:wrap;">
                <button class="btn-primary" onclick="companyApp.saveMatrixSchedule('${safeRouteTitle}')" style="background:#2ecc71; width:auto; padding:10px 24px; font-size:14px; font-weight:bold;">Save Timetable Changes</button>
                <button class="btn-primary" onclick="companyApp.showSection('scheduling')" style="background:#e74c3c; width:auto; padding:10px 20px; font-size:14px;">Cancel</button>
            </div>
        `;
    },

    addTimelineToBus(bIdx) {
        const card = document.getElementById(`bus-edit-card-${bIdx}`);
        if (!card) return;
        const currentCount = parseInt(card.getAttribute('data-timeline-count') || '2', 10);
        const newCount = currentCount + 1;
        card.setAttribute('data-timeline-count', newCount);

        // 1. Update header in points
        const header = document.getElementById(`points-header-${bIdx}`);
        if (header) {
            const actionSpan = header.lastElementChild;
            const th = document.createElement('span');
            th.className = `th-timeline-${bIdx}`;
            th.setAttribute('data-t-index', newCount);
            th.style.cssText = 'flex:1.5; min-width:90px; text-align:center;';
            th.innerText = `Departure T${newCount}`;
            header.insertBefore(th, actionSpan);
        }

        // 2. Add input to each point row
        const pointRows = card.querySelectorAll(`.bus-point-row-${bIdx}`);
        pointRows.forEach(row => {
            const removeBtn = row.querySelector('button');
            const input = document.createElement('input');
            input.type = 'text';
            input.placeholder = `T${newCount}`;
            input.className = `custom-select point-t-${bIdx}`;
            input.setAttribute('data-t-index', newCount);
            input.style.cssText = 'flex:1.5; min-width:90px;';
            row.insertBefore(input, removeBtn);
        });

        // 3. Add arrival slot
        const arrContainer = document.getElementById(`arr-times-container-${bIdx}`);
        if (arrContainer) {
            const slot = document.createElement('div');
            slot.className = `arr-slot-${bIdx}`;
            slot.setAttribute('data-t-index', newCount);
            slot.style.cssText = 'flex:1; min-width:130px;';
            slot.innerHTML = `
                <label style="font-size:11px; color:#8da2c0; display:block; margin-bottom:3px;">Arrival T${newCount}</label>
                <input type="text" placeholder="Arrival T${newCount}" value="" class="custom-select edit-arr-${bIdx}" data-t-index="${newCount}" style="width:100%;">
            `;
            arrContainer.appendChild(slot);
        }

        // 4. Update badges & buttons
        this.updateBusTimelineControls(bIdx, newCount);
    },

    removeTimelineFromBus(bIdx) {
        const card = document.getElementById(`bus-edit-card-${bIdx}`);
        if (!card) return;
        const currentCount = parseInt(card.getAttribute('data-timeline-count') || '2', 10);
        if (currentCount <= 1) {
            alert('Each bus must have at least one timeline (T1).');
            return;
        }

        const targetIndex = currentCount;
        const newCount = currentCount - 1;
        card.setAttribute('data-timeline-count', newCount);

        // 1. Remove from points header
        const th = card.querySelector(`.th-timeline-${bIdx}[data-t-index="${targetIndex}"]`);
        if (th) th.remove();

        // 2. Remove from point rows
        const pointInputs = card.querySelectorAll(`.point-t-${bIdx}[data-t-index="${targetIndex}"]`);
        pointInputs.forEach(inp => inp.remove());

        // 3. Remove arrival slot
        const arrSlot = card.querySelector(`.arr-slot-${bIdx}[data-t-index="${targetIndex}"]`);
        if (arrSlot) arrSlot.remove();

        // 4. Update badges & buttons
        this.updateBusTimelineControls(bIdx, newCount);
    },

    updateBusTimelineControls(bIdx, count) {
        const card = document.getElementById(`bus-edit-card-${bIdx}`);
        if (!card) return;

        // Badges
        const badgesContainer = document.getElementById(`timeline-badges-${bIdx}`);
        if (badgesContainer) {
            badgesContainer.innerHTML = Array.from({ length: count }, (_, i) => 
                `<span class="badge-timeline" style="background:#0e2b54; border:1px solid #3498db; color:#3498db; font-weight:bold; font-size:11px; padding:2px 8px; border-radius:10px;">T${i+1}</span>`
            ).join('');
        }

        // Add button text
        const addBtn = card.querySelector(`button[onclick*="addTimelineToBus(${bIdx})"]`);
        if (addBtn) addBtn.innerText = `+ Add Time Slot (T${count + 1})`;

        // Remove button text & state
        const removeBtn = document.getElementById(`btn-remove-timeline-${bIdx}`);
        if (removeBtn) {
            removeBtn.innerText = `- Remove Time Slot (T${count})`;
            removeBtn.style.display = count > 1 ? 'inline-block' : 'none';
        }
    },

    addEditBusCard() {
        const container = document.getElementById('buses-editor-container');
        if (!container) return;
        const bIdx = container.querySelectorAll('[id^="bus-edit-card-"]').length;
        const activeCo = this.getActiveCompany ? this.getActiveCompany() : 'Inter Africa';
        const defaultBusId = this.formatFleetId(activeCo, bIdx + 1);
        const daysList = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const daysCbs = daysList.map(d => `
            <label style="display:inline-flex; align-items:center; gap:4px; font-size:12px; margin-right:8px; cursor:pointer;">
                <input type="checkbox" class="edit-day-cb-${bIdx}" value="${d}"> ${d}
            </label>
        `).join('');

        const timelineCount = 2;
        const card = document.createElement('div');
        card.id = `bus-edit-card-${bIdx}`;
        card.setAttribute('data-timeline-count', timelineCount);
        card.style.cssText = 'background:rgba(0,0,0,0.3); border:1px solid #335b91; border-radius:8px; padding:15px; margin-bottom:15px;';
        card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid #284c7e; padding-bottom:8px;">
                <h4 style="margin:0; color:#3498db; font-size:16px;">${defaultBusId}</h4>
                <button class="btn-primary" style="background:#e74c3c; width:auto; padding:4px 10px; font-size:11px;" onclick="this.closest('[id^=bus-edit-card-]').remove()">Remove Bus</button>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px; margin-bottom:12px;">
                <div>
                    <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Bus ID / Name</label>
                    <input type="text" id="edit-bus-id-${bIdx}" value="${defaultBusId}" class="custom-select" style="width:100%;">
                </div>
                <div>
                    <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Registration Plate</label>
                    <input type="text" id="edit-bus-reg-${bIdx}" value="AFG ${Math.floor(1000 + Math.random()*9000)}" class="custom-select" style="width:100%;">
                </div>
            </div>
            <div style="margin-bottom:14px;">
                <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Operating Days</label>
                <div style="display:flex; flex-wrap:wrap; padding:8px; background:rgba(255,255,255,0.05); border-radius:4px;"> ${daysCbs}
                </div>
            </div>

            <!-- Timeline Management Bar -->
            <div style="background:#091d38; border:1px solid #1c4575; border-radius:6px; padding:10px 12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-size:12.5px; color:#e0e6ed; font-weight:600;">Timelines (Trips):</span>
                    <span id="timeline-badges-${bIdx}" style="display:inline-flex; gap:5px; flex-wrap:wrap;">
                        <span class="badge-timeline" style="background:#0e2b54; border:1px solid #3498db; color:#3498db; font-weight:bold; font-size:11px; padding:2px 8px; border-radius:10px;">T1</span>
                        <span class="badge-timeline" style="background:#0e2b54; border:1px solid #3498db; color:#3498db; font-weight:bold; font-size:11px; padding:2px 8px; border-radius:10px;">T2</span>
                    </span>
                </div>
                <div style="display:flex; gap:8px;">
                    <button type="button" class="btn-primary" style="background:#27ae60; font-size:11.5px; padding:5px 12px; width:auto; font-weight:600;" onclick="companyApp.addTimelineToBus(${bIdx})">
                        + Add Time Slot (T3)
                    </button>
                    <button type="button" class="btn-primary" style="background:#c0392b; font-size:11.5px; padding:5px 12px; width:auto;" id="btn-remove-timeline-${bIdx}" onclick="companyApp.removeTimelineFromBus(${bIdx})">
                        - Remove Time Slot (T2)
                    </button>
                </div>
            </div>

            <div style="margin-bottom:14px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                    <label style="font-size:12.5px; color:#ddd; font-weight:600;">Departure Points & Departure Times</label>
                    <button class="btn-primary" style="background:#3498db; width:auto; padding:4px 10px; font-size:11px;" onclick="companyApp.addEditPointInput(${bIdx})">+ Add Point</button>
                </div>
                <div style="overflow-x:auto;">
                    <div style="display:flex; gap:8px; align-items:center; margin-bottom:6px; padding:0 2px; font-size:11.5px; color:#8da2c0; font-weight:600;" id="points-header-${bIdx}">
                        <span style="flex:2; min-width:120px;">Stop / Station Name</span>
                        <span style="flex:1.5; min-width:90px; text-align:center;" class="th-timeline-${bIdx}" data-t-index="1">Departure T1</span>
                        <span style="flex:1.5; min-width:90px; text-align:center;" class="th-timeline-${bIdx}" data-t-index="2">Departure T2</span>
                        <span style="width:34px; text-align:center;">Action</span>
                    </div>
                    <div id="points-container-${bIdx}">
                        <div style="display:flex; gap:8px; align-items:center; margin-bottom:8px; flex-wrap:nowrap;" class="bus-point-row-${bIdx}">
                            <input type="text" placeholder="Point Name" value="Town Center" class="custom-select point-name-${bIdx}" style="flex:2; min-width:120px;">
                            <input type="text" placeholder="T1 (e.g. 08:00 AM)" value="08:00 AM" class="custom-select point-t-${bIdx}" data-t-index="1" style="flex:1.5; min-width:90px;">
                            <input type="text" placeholder="T2" value="" class="custom-select point-t-${bIdx}" data-t-index="2" style="flex:1.5; min-width:90px;">
                            <button class="btn-primary" style="background:#e74c3c; width:34px; min-width:34px; padding:6px 0; font-size:12px; text-align:center;" onclick="this.closest('.bus-point-row-${bIdx}').remove()">✕</button>
                        </div>
                    </div>
                </div>
            </div>

            <div>
                <label style="font-size:12.5px; color:#ddd; font-weight:600; display:block; margin-bottom:6px;">Arrival Times (At Destination Terminus)</label>
                <div id="arr-times-container-${bIdx}" style="display:flex; gap:10px; flex-wrap:wrap;">
                    <div style="flex:1; min-width:130px;" class="arr-slot-${bIdx}" data-t-index="1">
                        <label style="font-size:11px; color:#8da2c0; display:block; margin-bottom:3px;">Arrival T1</label>
                        <input type="text" placeholder="Arrival T1" value="12:00 PM" class="custom-select edit-arr-${bIdx}" data-t-index="1" style="width:100%;">
                    </div>
                    <div style="flex:1; min-width:130px;" class="arr-slot-${bIdx}" data-t-index="2">
                        <label style="font-size:11px; color:#8da2c0; display:block; margin-bottom:3px;">Arrival T2</label>
                        <input type="text" placeholder="Arrival T2" value="" class="custom-select edit-arr-${bIdx}" data-t-index="2" style="width:100%;">
                    </div>
                </div>
            </div>
        `;
        container.appendChild(card);
    },

    addEditPointInput(bIdx) {
        const container = document.getElementById('points-container-' + bIdx);
        if (!container) return;
        const card = document.getElementById(`bus-edit-card-${bIdx}`);
        const timelineCount = card ? parseInt(card.getAttribute('data-timeline-count') || '2', 10) : 2;

        let tInputs = '';
        for (let t = 1; t <= timelineCount; t++) {
            tInputs += `<input type="text" placeholder="T${t}" value="" class="custom-select point-t-${bIdx}" data-t-index="${t}" style="flex:1.5; min-width:90px;">`;
        }

        const div = document.createElement('div');
        div.className = `bus-point-row-${bIdx}`;
        div.style.cssText = 'display:flex; gap:8px; align-items:center; margin-bottom:8px; flex-wrap:nowrap;';
        div.innerHTML = `
            <input type="text" placeholder="Point Name" value="New Point" class="custom-select point-name-${bIdx}" style="flex:2; min-width:120px;"> ${tInputs}
            <button class="btn-primary" style="background:#e74c3c; width:34px; min-width:34px; padding:6px 0; font-size:12px; text-align:center;" onclick="this.closest('.bus-point-row-${bIdx}').remove()">✕</button>
        `;
        container.appendChild(div);
    },

    saveMatrixSchedule(routeName) {
        const activeCo = this.getActiveCompany();
        this.loadTimetables();
        if (!COMPANY_DB.timetables[activeCo]) COMPANY_DB.timetables[activeCo] = {};

        const arrivalStation = document.getElementById('edit-route-arrival-station')?.value || 'Main Rank';
        const cardEls = document.querySelectorAll('[id^="bus-edit-card-"]');
        const updatedBuses = [];

        cardEls.forEach(card => {
            const bIdxMatch = card.id.match(/\d+$/);
            const bIdx = bIdxMatch ? bIdxMatch[0] : 0;

            const busId = (document.getElementById(`edit-bus-id-${bIdx}`)?.value || '').trim() || this.formatFleetId(activeCo, updatedBuses.length + 1);
            const reg = document.getElementById(`edit-bus-reg-${bIdx}`)?.value || '';
            const timelineCount = parseInt(card.getAttribute('data-timeline-count') || '2', 10);

            // Arrival times
            const arrivalObj = {};
            for (let t = 1; t <= timelineCount; t++) {
                const arrInput = card.querySelector(`.edit-arr-${bIdx}[data-t-index="${t}"]`);
                arrivalObj[`t${t}`] = (arrInput ? arrInput.value : '').trim();
            }

            // Days of operation
            const daysObj = {};
            const dayCbs = card.querySelectorAll(`.edit-day-cb-${bIdx}`);
            dayCbs.forEach(cb => {
                daysObj[cb.value] = cb.checked;
            });

            // Departure points
            const points = [];
            const pointRows = card.querySelectorAll(`.bus-point-row-${bIdx}`);
            pointRows.forEach(row => {
                const name = row.querySelector(`.point-name-${bIdx}`)?.value?.trim() || '';
                if (name) {
                    const ptObj = { name };
                    for (let t = 1; t <= timelineCount; t++) {
                        const tInput = row.querySelector(`.point-t-${bIdx}[data-t-index="${t}"]`);
                        ptObj[`t${t}`] = (tInput ? tInput.value : '').trim();
                    }
                    points.push(ptObj);
                }
            });

            updatedBuses.push({
                busId,
                reg,
                days: daysObj,
                timelineCount,
                points: points.length > 0 ? points : [{ name: "Main", t1: "08:00 AM", t2: "" }],
                arrival: arrivalObj
            });
        });

        const updatedMatrix = {
            route: routeName,
            arrivalStation,
            buses: updatedBuses
        };

        COMPANY_DB.timetables[activeCo][routeName] = updatedMatrix;
        this.persistTimetables();

        // Also sync times to COMPANY_DB.schedules
        if (!COMPANY_DB.schedules) COMPANY_DB.schedules = {};
        if (!COMPANY_DB.schedules[routeName]) COMPANY_DB.schedules[routeName] = {};
        const flatTimes = [];
        updatedBuses.forEach(b => {
            b.points.forEach(p => {
                for (let t = 1; t <= (b.timelineCount || 2); t++) {
                    if (p[`t${t}`]) flatTimes.push(p[`t${t}`]);
                }
            });
        });
        const daysList = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        daysList.forEach(d => {
            COMPANY_DB.schedules[routeName][d] = flatTimes.length > 0 ? [...new Set(flatTimes)] : ["08:00"];
        });

        // Build departures map and sync to master databases (LOCAL_DB & CROSSBORDER_DB)
        const depObj = {};
        flatTimes.forEach(t => {
            const cleanT = t.trim();
            if (cleanT) {
                depObj[cleanT] = (depObj[cleanT] || 0) + 1;
            }
        });
        if (Object.keys(depObj).length === 0) {
            depObj["08:00 AM"] = 1;
        }

        this.loadMasterDatabases();
        const cleanRoute = routeName.replace(/\s*\(Via.*?\)/i, '').trim();
        const [rStart, rDest] = cleanRoute.split(' to ');
        if (rStart && rDest) {
            const dbs = [
                typeof LOCAL_DB !== 'undefined' ? LOCAL_DB : null,
                typeof CROSSBORDER_DB !== 'undefined' ? CROSSBORDER_DB : null
            ];
            dbs.forEach(db => {
                if (!db || !db[rStart] || !db[rStart].destinations || !db[rStart].destinations[rDest]) return;
                const routes = db[rStart].destinations[rDest].routes || [];
                routes.forEach(ro => {
                    const coaches = ro.coaches || {};
                    const coNorm = activeCo.toLowerCase().replace(/[^a-z0-9]/g, '');
                    const matchedKey = Object.keys(coaches).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === coNorm) || activeCo;
                    if (coaches[matchedKey]) {
                        coaches[matchedKey].departures = depObj;
                    }
                });
            });
            this.persistMasterDatabases();
            if (typeof app !== 'undefined' && app.loadDatabase) app.loadDatabase();
        }

        alert(`Timetable updated successfully for ${routeName}!`);
        this.showSection('scheduling');
    },

    showAddJourneyForm() {
        const area = document.getElementById('company-content-area');
        area.innerHTML = `
            <button class="btn-back" onclick="companyApp.showSection('scheduling')">← Back to Timetable</button>
            <h3 style="color:#2ecc71;">Register New Journey</h3>
            
            <div class="input-group">
                <label>Start Location</label>
                <input type="text" id="new-journey-start" placeholder="e.g. Harare" class="custom-select">
            </div>
            <div class="input-group">
                <label>Destination Location</label>
                <input type="text" id="new-journey-dest" placeholder="e.g. Mutare" class="custom-select">
            </div>
            
            <div style="display:flex; gap:10px; margin-top:30px;">
                <button class="btn-primary" onclick="companyApp.saveNewJourney()" style="background:#2ecc71;">Register Journey</button>
                <button class="btn-primary" onclick="companyApp.showSection('scheduling')" style="background:#e74c3c;">Discard</button>
            </div>
        `;
    },

    saveNewJourney() {
        const start = document.getElementById('new-journey-start').value.trim();
        const dest = document.getElementById('new-journey-dest').value.trim();
        if (!start || !dest) return alert('Please provide start and destination locations.');
        
        const routeName = `${start} to ${dest}`;
        const activeCo = this.getActiveCompany();

        if (!COMPANY_DB.schedules) COMPANY_DB.schedules = {};
        if (!COMPANY_DB.schedules[routeName]) {
            COMPANY_DB.schedules[routeName] = {
                "Mon": ["08:00"], "Tue": ["08:00"], "Wed": ["08:00"],
                "Thu": ["08:00"], "Fri": ["08:00"], "Sat": ["08:00"], "Sun": ["08:00"]
            };
        }

        // Generate and save timetable for new journey
        const newRouteInfo = {
            start, dest, routeName, routeKey: routeName, via: 'Direct',
            departures: { "08:00": 1, "14:00": 1 },
            originStations: [start + " Main Terminus"],
            destStations: [dest + " Rank"]
        };
        this.getOrGenerateRouteTimetable(activeCo, newRouteInfo);
        this.persistTimetables();
        
        // Sync to Master DB
        if (typeof LOCAL_DB !== 'undefined') {
            if (!LOCAL_DB[start]) LOCAL_DB[start] = { stations: ["Main Terminus"], destinations: {} };
            if (!LOCAL_DB[start].destinations[dest]) {
                LOCAL_DB[start].destinations[dest] = { routes: [{ via: "Direct", coaches: {} }] };
            }
            
            const masterRoute = LOCAL_DB[start].destinations[dest].routes[0];
            if (!masterRoute.coaches[activeCo]) {
                masterRoute.coaches[activeCo] = {
                    price: 15.0,
                    departures: { "08:00": 1, "14:00": 1 },
                    pricing: { 
                        passenger: { Adult: 15.0, Child: 10.0, Senior: 12.0 }, 
                        parcel: { docPrice: 3.0, objBase: 5.0, objPerKg: 1.0 } 
                    }
                };
            }
            this.persistMasterDatabases();
            if (typeof app !== 'undefined' && app.loadDatabase) app.loadDatabase();
        }

        try {
            const raw = localStorage.getItem('travelwise_v3_companies');
            let comps = raw ? JSON.parse(raw) : {};
            if (!comps[activeCo]) {
                comps[activeCo] = {
                    name: activeCo,
                    parentCompany: activeCo + ' Logistics',
                    operatingCoaches: activeCo,
                    license: 'OL-' + Math.floor(Math.random() * 90000 + 10000),
                    commissionRate: 5.0,
                    address: 'Harare, Zimbabwe',
                    contact: '',
                    bank: 'CABS - 110928374',
                    merchantId: 'INB-9821',
                    status: 'Active'
                };
                localStorage.setItem('travelwise_v3_companies', JSON.stringify(comps));
            }
        } catch (e) {}
        
        alert(`Journey '${routeName}' registered for ${activeCo}! It is now live in the timetable matrix and master database.`);
        this.showSection('scheduling');
    },

    getRoutePricing(companyName, start, dest, via) {
        if (!companyName) companyName = this.getActiveCompany();
        this.loadMasterDatabases();

        const coNorm = companyName.toLowerCase().replace(/[^a-z0-9]/g, '');

        function matchCoach(coaches) {
            if (!coaches) return null;
            if (coaches[companyName]) return { name: companyName, data: coaches[companyName] };
            for (const [k, v] of Object.entries(coaches)) {
                const kNorm = k.toLowerCase().replace(/[^a-z0-9]/g, '');
                if (kNorm === coNorm ||
                    (coNorm.includes('eagle') && kNorm.includes('eagle')) ||
                    (coNorm.includes('interafrica') && kNorm.includes('interafrica')) ||
                    (coNorm.includes('zupco') && kNorm.includes('zupco')) ||
                    (coNorm.includes('cag') && kNorm.includes('cag')) ||
                    (coNorm.includes('rimbi') && kNorm.includes('rimbi')) ||
                    (coNorm.includes('stallion') && kNorm.includes('stallion')) ||
                    (coNorm.includes('citylink') && kNorm.includes('citylink'))) {
                    return { name: k, data: v };
                }
            }
            return null;
        }

        const dbs = [
            { name: 'Local', db: typeof LOCAL_DB !== 'undefined' ? LOCAL_DB : {} },
            { name: 'CrossBorder', db: typeof CROSSBORDER_DB !== 'undefined' ? CROSSBORDER_DB : {} }
        ];

        for (const { name: dbType, db } of dbs) {
            if (!db[start] || !db[start].destinations || !db[start].destinations[dest]) continue;
            const routes = db[start].destinations[dest].routes || [];
            for (let idx = 0; idx < routes.length; idx++) {
                const ro = routes[idx];
                if (via && ro.via) {
                    const v1 = via.replace(/^via\s+/i, '').toLowerCase().trim();
                    const v2 = ro.via.replace(/^via\s+/i, '').toLowerCase().trim();
                    if (v1 && v2 && v1 !== v2 && !v2.includes(v1) && !v1.includes(v2)) continue;
                }
                const foundCoach = matchCoach(ro.coaches);
                if (foundCoach) {
                    const cData = foundCoach.data;
                    const isCrossBorder = dbType === 'CrossBorder';

                    // Passenger pricing normalization
                    let passenger = cData.pricing?.passenger;
                    if (!passenger) {
                        const basePrice = parseFloat(cData.price) || 15;
                        passenger = isCrossBorder ? {
                            'Economy': basePrice,
                            'Second Class': Math.round(basePrice * 1.25),
                            'First Class': Math.round(basePrice * 1.5)
                        } : {
                            'Adult': basePrice,
                            'Child': parseFloat((basePrice * 0.7).toFixed(1)),
                            'Senior': parseFloat((basePrice * 0.8).toFixed(1))
                        };
                    }

                    // Parcel pricing normalization
                    let parcel = cData.pricing?.parcel;
                    if (!parcel) {
                        parcel = {
                            docPrice: 2.4,
                            Gadgets: { base: 4, perKg: 2 },
                            Edibles: { base: 4, perKg: 2 },
                            Perishables: { base: 4, perKg: 2 }
                        };
                    } else if (parcel.objBase && !parcel.Gadgets) {
                        parcel.Gadgets = { base: parcel.objBase, perKg: parcel.objPerKg || 1 };
                        parcel.Edibles = { base: parcel.objBase, perKg: parcel.objPerKg || 1 };
                        parcel.Perishables = { base: parcel.objBase, perKg: parcel.objPerKg || 1 };
                    }

                    return {
                        found: true,
                        dbType,
                        start,
                        dest,
                        routeIdx: idx,
                        via: ro.via || 'Direct',
                        coachName: foundCoach.name,
                        coachData: cData,
                        passenger,
                        parcel,
                        waypointPricing: cData.waypointPricing || {}
                    };
                }
            }
        }

        return {
            found: false,
            dbType: 'Local',
            start,
            dest,
            routeIdx: 0,
            via: via || 'Direct',
            coachName: companyName,
            coachData: null,
            passenger: { Adult: 15, Child: 10.5, Senior: 12 },
            parcel: {
                docPrice: 2.4,
                Gadgets: { base: 4, perKg: 2 },
                Edibles: { base: 4, perKg: 2 },
                Perishables: { base: 4, perKg: 2 }
            },
            waypointPricing: {}
        };
    },

    renderPriceTable() {
        const tbody = document.getElementById('price-table-body');
        if (!tbody) return;

        this.loadMasterDatabases();
        const activeCo = this.getActiveCompany();
        const allRoutes = this.getCompanyRoutes(activeCo);
        const fleet = this.getCompanyFleet(activeCo);

        if (allRoutes.length === 0) {
            tbody.innerHTML = `
                <tr style="border-bottom:1px solid #444;">
                    <td colspan="5" style="padding:30px; text-align:center; color:#aaa;"> No operating routes or pricing entries found for <strong>${activeCo}</strong>.<br>
                        <small style="color:#888;">Switch company using the selector above or add a route in the Admin Dashboard.</small>
                    </td>
                </tr>
            `;
            return;
        }

        let html = '';
        allRoutes.forEach((routeInfo, rIdx) => {
            const pricing = this.getRoutePricing(activeCo, routeInfo.start, routeInfo.dest, routeInfo.via);
            const routeBuses = fleet.filter(b => b.route === routeInfo.routeKey || 
                (b.route && b.route.startsWith(routeInfo.start + ' to ' + routeInfo.dest))
            );

            // Passenger pricing display
            let passPills = Object.entries(pricing.passenger).map(([k, v]) => `
                <span style="display:inline-block; margin-right:8px; margin-bottom:3px; font-size:12px; background:rgba(46,204,113,0.12); padding:2px 7px; border-radius:4px; border:1px solid rgba(46,204,113,0.3);">
                    <b style="color:#2ecc71;">${k}:</b> <span style="color:#fff; font-weight:bold;">$${v}</span>
                </span>
            `).join('');

            // Parcel pricing display
            let parcPills = [];
            if (typeof pricing.parcel.docPrice !== 'undefined') {
                parcPills.push(`<span style="display:inline-block; margin-right:6px; margin-bottom:2px; font-size:11.5px; color:#aaa;"><strong style="color:#3498db;">Docs:</strong> $${pricing.parcel.docPrice}</span>`);
            }
            ['Gadgets', 'Edibles', 'Perishables'].forEach(cat => {
                const itm = pricing.parcel[cat];
                if (itm) {
                    parcPills.push(`<span style="display:inline-block; margin-right:6px; margin-bottom:2px; font-size:11.5px; color:#aaa;"><strong style="color:#f39c12;">${cat}:</strong> $${itm.base}+$${itm.perKg}/kg</span>`);
                }
            });

            // Operating buses pills
            let busesHtml = '';
            if (routeBuses.length > 0) {
                busesHtml = `
                    <div style="margin-top:6px; display:flex; flex-wrap:wrap; gap:4px;"> ${routeBuses.map(b => `
                            <span style="background:#0e2b54; border:1px solid #3498db; color:#5dade2; padding:2px 7px; border-radius:10px; font-size:11px; font-weight:600;" title="Driver: ${b.driver}"> ${b.plate} (${b.id})
                            </span>
                        `).join('')}
                    </div>
                `;
            } else {
                busesHtml = `<div style="margin-top:4px; font-size:11.5px; color:#7f8c8d;">○ Standby/Shared allocation</div>`;
            }

            // Waypoints display
            let wpRow = '';
            const wpKeys = Object.keys(pricing.waypointPricing || {});
            if (wpKeys.length > 0) {
                wpRow = `
                    <tr id="wp-row-${rIdx}" class="hidden" style="background:rgba(0,0,0,0.25);">
                        <td colspan="5" style="padding:14px 18px; border-bottom:1px solid #333;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                                <h5 style="margin:0; color:#3498db; font-size:13.5px;"> Waypoint & Inter-city Segment Pricing Matrix (${routeInfo.routeName})</h5>
                                <span style="font-size:11px; color:#aaa;">Intermediate station tariffs</span>
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:12px;"> ${wpKeys.map(k => `
                                    <div style="background:#081d3b; border:1px solid #1c3c69; border-radius:4px; padding:4px 10px; font-size:12px;">
                                        <span style="color:#ddd;">${k.replace('-', ' ➔ ')}:</span> <strong style="color:#f39c12;">$${pricing.waypointPricing[k]}</strong>
                                    </div>
                                `).join('')}
                            </div>
                        </td>
                    </tr>
                `;
            }

            const safeVia = (routeInfo.via || '').replace(/'/g, "\\'");
            const safeStart = routeInfo.start.replace(/'/g, "\\'");
            const safeDest = routeInfo.dest.replace(/'/g, "\\'");

            html += `
                <tr style="border-bottom:1px solid #334e68; background:rgba(255,255,255,0.01);">
                    <td style="padding:12px 14px; vertical-align:top;">
                        <strong style="color:#fff; font-size:14px;">${routeInfo.start}</strong> ${pricing.dbType === 'CrossBorder' ? '<br><span style="background:#8e44ad; color:#fff; font-size:10px; padding:1px 5px; border-radius:8px; font-weight:700;">CROSS-BORDER</span>' : ''}
                    </td>
                    <td style="padding:12px 14px; vertical-align:top; color:#aaa; font-size:13px;"> ${routeInfo.via ? `via ${routeInfo.via}` : '<span style="color:#666;">Direct Express</span>'}
                    </td>
                    <td style="padding:12px 14px; vertical-align:top;">
                        <strong style="color:#2ecc71; font-size:14.5px;">${routeInfo.dest}</strong> ${busesHtml}
                    </td>
                    <td style="padding:12px 14px; vertical-align:top;">
                        <div style="line-height:1.4;">
                            <div style="margin-bottom:6px;">${passPills}</div>
                            <div style="border-top:1px dashed rgba(255,255,255,0.1); padding-top:6px; display:flex; flex-wrap:wrap; gap:6px;"> ${parcPills.join('')}
                            </div>
                        </div>
                    </td>
                    <td style="padding:12px 14px; vertical-align:top; white-space:nowrap;"> ${wpKeys.length > 0 ? `<button class="btn-primary" style="padding:5px 9px; font-size:11.5px; background:#34495e; margin-right:4px;" onclick="document.getElementById('wp-row-${rIdx}')?.classList.toggle('hidden')">Segments</button>` : ''}
                        <button class="btn-primary" style="padding:5px 12px; font-size:12px; background:#f39c12; font-weight:600;" onclick="companyApp.showEditPrices('${safeStart}', '${safeDest}', '${safeVia}', '${pricing.dbType}')">Update Prices</button>
                    </td>
                </tr> ${wpRow}
            `;
        });

        tbody.innerHTML = html;
    },

    showEditPrices(start, dest, via = '', dbType = 'Local') {
        const activeCo = this.getActiveCompany();
        const pricing = this.getRoutePricing(activeCo, start, dest, via);

        const isCrossBorder = dbType === 'CrossBorder' || pricing.dbType === 'CrossBorder';
        const passLabels = isCrossBorder ? ['Economy', 'Second Class', 'First Class'] : ['Adult', 'Child', 'Senior'];

        const p1 = pricing.passenger[passLabels[0]] || 0;
        const p2 = pricing.passenger[passLabels[1]] || 0;
        const p3 = pricing.passenger[passLabels[2]] || 0;

        const prDoc = pricing.parcel.docPrice || 2.4;
        const prGBase = pricing.parcel.Gadgets?.base || 4.0;
        const prGKg = pricing.parcel.Gadgets?.perKg || 2.0;
        const prEBase = pricing.parcel.Edibles?.base || 4.0;
        const prEKg = pricing.parcel.Edibles?.perKg || 2.0;
        const prPBase = pricing.parcel.Perishables?.base || 4.0;
        const prPKg = pricing.parcel.Perishables?.perKg || 2.0;

        let path = [start];
        if (via) {
            let viaStr = via.replace(/^via\s+/i, '').trim();
            if (viaStr) {
                let wps = viaStr.split(',').map(s => s.trim());
                path = path.concat(wps);
            }
        }
        path.push(dest);

        let segmentsHtml = '';
        for (let i = 0; i < path.length - 1; i++) {
            segmentsHtml += `<div style="margin-bottom:12px; border-left:3px solid #f39c12; padding-left:10px;">`;
            segmentsHtml += `<h5 style="color:#f39c12; margin:4px 0 8px 0; font-size:13px;">From ${path[i]} to:</h5>`;
            segmentsHtml += `<div style="display:flex; flex-wrap:wrap; gap:10px;">`;
            for (let j = i + 1; j < path.length; j++) {
                let segKey = `${path[i]}-${path[j]}`;
                let segVal = (pricing.waypointPricing && pricing.waypointPricing[segKey]) ? pricing.waypointPricing[segKey] : "";
                segmentsHtml += `
                    <div style="background:rgba(0,0,0,0.3); padding:6px 12px; border-radius:5px; display:flex; align-items:center; gap:6px; border:1px solid #333;">
                        <label style="font-size:12.5px; color:#ddd;">${path[j]}: $</label>
                        <input type="number" class="custom-select seg-price-input" data-seg="${segKey}" value="${segVal}" step="0.5" style="width:75px; padding:3px 6px;">
                    </div>
                `;
            }
            segmentsHtml += `</div></div>`;
        }

        const safeStart = start.replace(/'/g, "\\'");
        const safeDest = dest.replace(/'/g, "\\'");
        const safeVia = (via || '').replace(/'/g, "\\'");

        const area = document.getElementById('company-content-area');
        area.innerHTML = `
            <button class="btn-back" onclick="companyApp.showSection('prices')">← Back to Price Directory</button>
            <h3 style="color:#f39c12; margin-top:14px; margin-bottom:4px;">Edit Route Pricing: ${start} to ${dest}</h3>
            <p style="color:#aaa; font-size:13px; margin-bottom:20px;"> Operating Company: <strong style="color:#2ecc71;">${activeCo}</strong> | Via: <strong style="color:#fff;">${via || 'Direct'}</strong> | Type: <strong style="color:#d4af37;">${isCrossBorder ? 'Cross-Border' : 'Domestic / Local'}</strong>
            </p>

            <div style="display:flex; gap:20px; flex-wrap:wrap; margin-bottom:20px;">
                <!-- Passenger Pricing (USD) -->
                <div style="flex:1; padding:18px; border:1px solid #335b91; border-radius:8px; background:rgba(0,0,0,0.3); min-width:260px;">
                    <h4 style="color:#2ecc71; margin-top:0; font-size:15px; display:flex; align-items:center; gap:6px;">
                         Passenger Fares (USD)
                    </h4>
                    <p style="font-size:12px; color:#8da2c0; margin-bottom:14px;">Corresponding to Admin Dashboard seat booking rates.</p>
                    <div style="margin-bottom:10px;">
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">${passLabels[0]} Fare ($)</label>
                        <input type="number" id="edit-pr-p1" class="custom-select" value="${p1}" step="0.1" style="width:100%;">
                    </div>
                    <div style="margin-bottom:10px;">
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">${passLabels[1]} Fare ($)</label>
                        <input type="number" id="edit-pr-p2" class="custom-select" value="${p2}" step="0.1" style="width:100%;">
                    </div>
                    <div style="margin-bottom:10px;">
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">${passLabels[2]} Fare ($)</label>
                        <input type="number" id="edit-pr-p3" class="custom-select" value="${p3}" step="0.1" style="width:100%;">
                    </div>
                </div>

                <!-- Parcel & Freight Pricing (USD) -->
                <div style="flex:1.4; padding:18px; border:1px solid #335b91; border-radius:8px; background:rgba(0,0,0,0.3); min-width:280px;">
                    <h4 style="color:#3498db; margin-top:0; font-size:15px; display:flex; align-items:center; gap:6px;">
                         Parcel & Cargo Tariffs (USD)
                    </h4>
                    <p style="font-size:12px; color:#8da2c0; margin-bottom:14px;">Flat documents rate and weight-based luggage categories.</p>
                    <div style="margin-bottom:12px;">
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Document (Flat Rate $)</label>
                        <input type="number" id="edit-pr-doc" class="custom-select" value="${prDoc}" step="0.1" style="width:100%;">
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
                        <div>
                            <label style="font-size:11.5px; color:#aaa; display:block; margin-bottom:3px;">Gadgets Base ($)</label>
                            <input type="number" id="edit-pr-g-base" class="custom-select" value="${prGBase}" step="0.5" style="width:100%;">
                        </div>
                        <div>
                            <label style="font-size:11.5px; color:#aaa; display:block; margin-bottom:3px;">Gadgets per kg ($)</label>
                            <input type="number" id="edit-pr-g-kg" class="custom-select" value="${prGKg}" step="0.5" style="width:100%;">
                        </div>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
                        <div>
                            <label style="font-size:11.5px; color:#aaa; display:block; margin-bottom:3px;">Edibles Base ($)</label>
                            <input type="number" id="edit-pr-e-base" class="custom-select" value="${prEBase}" step="0.5" style="width:100%;">
                        </div>
                        <div>
                            <label style="font-size:11.5px; color:#aaa; display:block; margin-bottom:3px;">Edibles per kg ($)</label>
                            <input type="number" id="edit-pr-e-kg" class="custom-select" value="${prEKg}" step="0.5" style="width:100%;">
                        </div>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                        <div>
                            <label style="font-size:11.5px; color:#aaa; display:block; margin-bottom:3px;">Perishables Base ($)</label>
                            <input type="number" id="edit-pr-p-base" class="custom-select" value="${prPBase}" step="0.5" style="width:100%;">
                        </div>
                        <div>
                            <label style="font-size:11.5px; color:#aaa; display:block; margin-bottom:3px;">Perishables per kg ($)</label>
                            <input type="number" id="edit-pr-p-kg" class="custom-select" value="${prPKg}" step="0.5" style="width:100%;">
                        </div>
                    </div>
                </div>
            </div> ${path.length > 2 ? `
                <div style="padding:18px; border:1px solid #335b91; border-radius:8px; background:rgba(0,0,0,0.3); margin-bottom:20px;">
                    <h4 style="color:#e74c3c; margin-top:0; font-size:15px;">Waypoint / Segment Pricing ($)</h4>
                    <p style="font-size:12px; color:#aaa; margin-bottom:12px;">Specific fares between intermediate stops. Blank stops use the full terminus fare.</p> ${segmentsHtml}
                </div>
            ` : ''}

            <div style="display:flex; gap:12px; margin-top:10px;">
                <button class="btn-primary" onclick="companyApp.savePrices('${safeStart}', '${safeDest}', '${safeVia}', '${isCrossBorder ? 'CrossBorder' : 'Local'}')" style="background:#2ecc71; width:auto; padding:10px 24px; font-weight:bold;">Save Pricing Changes</button>
                <button class="btn-primary" onclick="companyApp.showSection('prices')" style="background:#e74c3c; width:auto; padding:10px 20px;">Discard</button>
            </div>
        `;
    },

    savePrices(start, dest, via = '', dbType = 'Local') {
        const activeCo = this.getActiveCompany();
        this.loadMasterDatabases();

        const isCrossBorder = dbType === 'CrossBorder';
        const passLabels = isCrossBorder ? ['Economy', 'Second Class', 'First Class'] : ['Adult', 'Child', 'Senior'];

        const p1 = parseFloat(document.getElementById('edit-pr-p1')?.value) || 0;
        const p2 = parseFloat(document.getElementById('edit-pr-p2')?.value) || 0;
        const p3 = parseFloat(document.getElementById('edit-pr-p3')?.value) || 0;

        const doc = parseFloat(document.getElementById('edit-pr-doc')?.value) || 0;
        const gBase = parseFloat(document.getElementById('edit-pr-g-base')?.value) || 0;
        const gKg = parseFloat(document.getElementById('edit-pr-g-kg')?.value) || 0;
        const eBase = parseFloat(document.getElementById('edit-pr-e-base')?.value) || 0;
        const eKg = parseFloat(document.getElementById('edit-pr-e-kg')?.value) || 0;
        const pBase = parseFloat(document.getElementById('edit-pr-p-base')?.value) || 0;
        const pKg = parseFloat(document.getElementById('edit-pr-p-kg')?.value) || 0;

        const wpInputs = document.querySelectorAll('.seg-price-input');
        let wpPricing = {};
        wpInputs.forEach(inp => {
            let val = parseFloat(inp.value);
            if (!isNaN(val)) {
                wpPricing[inp.getAttribute('data-seg')] = val;
            }
        });

        const passObj = {
            'Adult': p1,
            'Child': p2,
            'Senior': p3,
            'Economy': p1,
            'Second Class': p2,
            'First Class': p3
        };
        passObj[passLabels[0]] = p1;
        passObj[passLabels[1]] = p2;
        passObj[passLabels[2]] = p3;

        const parcelObj = {
            docPrice: doc,
            Gadgets: { base: gBase, perKg: gKg },
            Edibles: { base: eBase, perKg: eKg },
            Perishables: { base: pBase, perKg: pKg },
            objBase: gBase,
            objPerKg: gKg
        };

        const targetDB = isCrossBorder ? (typeof CROSSBORDER_DB !== 'undefined' ? CROSSBORDER_DB : null) : (typeof LOCAL_DB !== 'undefined' ? LOCAL_DB : null);
        if (targetDB) {
            if (!targetDB[start]) targetDB[start] = { stations: ["Main Terminus"], destinations: {} };
            if (!targetDB[start].destinations[dest]) targetDB[start].destinations[dest] = { routes: [{ via: via || 'Direct', coaches: {} }] };

            const routes = targetDB[start].destinations[dest].routes || [];
            let targetRoute = null;
            if (via) {
                targetRoute = routes.find(r => r.via && r.via.toLowerCase().includes(via.toLowerCase()));
            }
            if (!targetRoute && routes.length > 0) targetRoute = routes[0];
            if (!targetRoute) {
                targetRoute = { via: via || 'Direct', coaches: {} };
                routes.push(targetRoute);
            }

            if (!targetRoute.coaches) targetRoute.coaches = {};

            // Find matching coach key or create it
            const coNorm = activeCo.toLowerCase().replace(/[^a-z0-9]/g, '');
            let coachKey = Object.keys(targetRoute.coaches).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === coNorm) || activeCo;

            if (!targetRoute.coaches[coachKey]) {
                targetRoute.coaches[coachKey] = { departures: { "08:00": 1 } };
            }

            targetRoute.coaches[coachKey].price = p1;
            targetRoute.coaches[coachKey].pricing = {
                passenger: passObj,
                parcel: parcelObj
            };
            targetRoute.coaches[coachKey].waypointPricing = wpPricing;

            this.persistMasterDatabases();
            if (typeof app !== 'undefined' && app.loadDatabase) app.loadDatabase();
        }

        alert(`Pricing saved & synchronized for ${start} to ${dest} (${activeCo})!`);
        this.showSection('prices');
    },

    getCompanyFleet(companyName) {
        if (!companyName) companyName = this.getActiveCompany();
        this._companyFleet = this._companyFleet || {};

        // Load saved fleet customizations from localStorage
        const storageKey = 'travelwise_v3_fleet_' + companyName.toLowerCase().replace(/[^a-z0-9]/g, '_');
        let savedFleet = {};
        try {
            const raw = localStorage.getItem(storageKey);
            if (raw) savedFleet = JSON.parse(raw);
        } catch (e) {}

        const allRoutes = this.getCompanyRoutes(companyName);
        const fleet = [];
        const seenKeys = new Set();

        const COACH_MODELS = [
            { make: "Scania", model: "Marcopolo G7" },
            { make: "Volvo", model: "B11R 9700" },
            { make: "Yutong", model: "ZK6122H F12" },
            { make: "Zhongtong", model: "Navigator Climber" },
            { make: "Marcopolo", model: "Paradiso G8 1200" },
            { make: "Isuzu", model: "FTR 850 Coach" },
            { make: "Higer", model: "H92 Touring" },
            { make: "MAN", model: "Lion's Coach 60" }
        ];

        const DRIVER_NAMES = [
            "John Driver", "Sarah Driver", "Tendai Moyo", "Blessing Ncube",
            "Tinashe Mutasa", "Farai Sibanda", "Kudakwashe Dube", "Simbarashe Shumba",
            "Tatenda Chidzero", "Munyaradzi Gumbo", "Patrick Chikwava", "Erick Nkomo"
        ];

        const CONDUCTOR_NAMES = [
            "Mike Conductor", "Peter Conductor", "Lovemore Hove", "Garikai Zhou",
            "Tafadzwa Chiwenga", "Innocent Banda", "Takudzwa Sithole", "Admire Chihota",
            "Nyasha Musonza", "Brighton Matanga", "Panashe Mazarire", "Kelvin Chitepo"
        ];

        function hashStr(str) {
            let h = 0;
            for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
            return h;
        }

        // 1. Build fleet entries directly from every route and bus in the scheduling section
        let fleetRegOrder = 1;
        allRoutes.forEach(routeInfo => {
            const tt = this.getOrGenerateRouteTimetable(companyName, routeInfo);
            (tt.buses || []).forEach(b => {
                if (!b.busId || !/-D0\d+-CT/i.test(b.busId)) {
                    b.busId = this.formatFleetId(companyName, fleetRegOrder);
                }
                const busKey = `${routeInfo.routeKey}::${b.busId}`;
                seenKeys.add(busKey);

                const h = hashStr(`${companyName}-${routeInfo.routeKey}-${b.busId}`);
                const modelChoice = COACH_MODELS[h % COACH_MODELS.length];
                let defaultDriver = DRIVER_NAMES[(h + 3) % DRIVER_NAMES.length];
                let defaultDriverNID = `${(20000000 + (h * 73) % 79000000)}${String.fromCharCode(65 + ((h + 3) % 26))}${((h % 90) + 10)}`;
                let defaultDriverContact = `077${(1000000 + (h % 8999999))}`;
                let defaultConductor = CONDUCTOR_NAMES[(h + 7) % CONDUCTOR_NAMES.length];
                let defaultConductorNID = `${(20000000 + ((h + 101) * 73) % 79000000)}${String.fromCharCode(65 + ((h + 7) % 26))}${(((h + 5) % 90) + 10)}`;
                let defaultConductorContact = `071${(1000000 + ((h + 555) % 8999999))}`;

                // Priority accredited operator assignments
                if (b.busId === 'IA-D038-CT') {
                    defaultDriver = "Joseph Mpofu";
                    defaultDriverNID = "22357183W21";
                    defaultDriverContact = "0773123456";
                    defaultConductor = "Tendai Hove";
                    defaultConductorNID = "63991244H04";
                } else if (b.busId === 'IA-D001-CT') {
                    defaultDriver = "John Driver";
                    defaultDriverNID = "63124589X04";
                    defaultConductor = "Mike Conductor";
                    defaultConductorNID = "63987412K04";
                } else if (b.busId === 'IA-D002-CT') {
                    defaultDriver = "Sarah Driver";
                    defaultDriverNID = "48159263L18";
                    defaultConductor = "Peter Conductor";
                    defaultConductorNID = "48741258M18";
                }

                const saved = savedFleet[busKey] || savedFleet[`${routeInfo.routeKey}::BUS-00${fleetRegOrder}`] || {};

                const busItem = {
                    key: busKey,
                    company: companyName,
                    route: routeInfo.routeKey,
                    arrivalStation: tt.arrivalStation || '',
                    id: b.busId,
                    plate: b.reg,
                    make: saved.make || modelChoice.make,
                    model: saved.model || modelChoice.model,
                    capacity: saved.capacity || 65,
                    driver: saved.driver || defaultDriver,
                    driverNationalId: saved.driverNationalId || defaultDriverNID,
                    driverContact: saved.driverContact || defaultDriverContact,
                    conductor: saved.conductor || defaultConductor,
                    conductorNationalId: saved.conductorNationalId || defaultConductorNID,
                    conductorContact: saved.conductorContact || defaultConductorContact,
                    status: "assigned"
                };

                fleet.push(busItem);
                COMPANY_DB.buses[busKey] = busItem;
                COMPANY_DB.buses[b.busId] = busItem;
                fleetRegOrder++;
            });
        });

        // 2. Include any user-registered custom buses from savedFleet
        Object.keys(savedFleet).forEach(k => {
            if (!seenKeys.has(k)) {
                const customBus = savedFleet[k];
                if (!customBus.id || /^Bus\s+[A-Z]/i.test(customBus.id)) {
                    customBus.id = this.formatFleetId(companyName, fleetRegOrder++);
                }
                if (!customBus.driverNationalId) customBus.driverNationalId = "63123456Y04";
                if (!customBus.conductorNationalId) customBus.conductorNationalId = "63987654Z04";
                fleet.push(customBus);
                COMPANY_DB.buses[k] = customBus;
                COMPANY_DB.buses[customBus.id] = customBus;
            }
        });

        // 3. Ensure at least 1-2 Unassigned standby buses exist for realism
        const hasUnassigned = fleet.some(b => b.route === 'Unassigned' || b.status === 'unassigned');
        if (!hasUnassigned) {
            const standbyId = this.formatFleetId(companyName, fleetRegOrder);
            const unassignedBus1 = {
                key: `${companyName}::STANDBY-01`,
                company: companyName,
                route: "Unassigned",
                arrivalStation: "",
                id: standbyId,
                plate: "AEZ 9900",
                make: "Zhongtong",
                model: "Climber",
                capacity: 55,
                driver: "Unassigned",
                driverNationalId: "12345678Q00",
                driverContact: "",
                conductor: "Unassigned",
                conductorNationalId: "12876543R00",
                conductorContact: "",
                status: "unassigned"
            };
            fleet.push(unassignedBus1);
            COMPANY_DB.buses[unassignedBus1.key] = unassignedBus1;
            COMPANY_DB.buses[standbyId] = unassignedBus1;
        }

        this._companyFleet[companyName] = fleet;
        return fleet;
    },

    persistCompanyFleet(companyName) {
        if (!companyName) companyName = this.getActiveCompany();
        const fleet = this._companyFleet?.[companyName] || [];
        const storageKey = 'travelwise_v3_fleet_' + companyName.toLowerCase().replace(/[^a-z0-9]/g, '_');
        const saveObj = {};
        fleet.forEach(b => {
            saveObj[b.key] = b;
        });
        try {
            localStorage.setItem(storageKey, JSON.stringify(saveObj));
        } catch (e) {}
    },

    filterBusTable() {
        const query = (document.getElementById('company-bus-search')?.value || '').trim();
        this.renderBusTable(query);
    },

    showMoreBuses() {
        this._routeDisplayLimit = (this._routeDisplayLimit || 10) + 15;
        this.renderBusTable(document.getElementById('company-bus-search')?.value || '');
    },

    showAllBuses() {
        this._routeDisplayLimit = Infinity;
        this.renderBusTable(document.getElementById('company-bus-search')?.value || '');
    },

    renderBusTable(filterQuery = '') {
        const tbody = document.getElementById('bus-table-body');
        if (!tbody) return;

        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);

        const routeFilterEl = document.getElementById('company-bus-route-filter');
        const selectedRoute = routeFilterEl ? routeFilterEl.value : '';

        const q = filterQuery.toLowerCase().trim();

        // Filter individual buses
        const matchingBuses = fleet.filter(bus => {
            if (selectedRoute && bus.route !== selectedRoute) return false;
            if (!q) return true;

            return (
                (bus.route && bus.route.toLowerCase().includes(q)) ||
                (bus.id && bus.id.toLowerCase().includes(q)) ||
                (bus.plate && bus.plate.toLowerCase().includes(q)) ||
                (bus.make && bus.make.toLowerCase().includes(q)) ||
                (bus.model && bus.model.toLowerCase().includes(q)) ||
                (bus.driver && bus.driver.toLowerCase().includes(q)) ||
                (bus.conductor && bus.conductor.toLowerCase().includes(q))
            );
        });

        const paginationContainer = document.getElementById('bus-pagination-container');

        if (matchingBuses.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="3" style="text-align:center; padding:40px; color:#aaa;">
                        <p style="font-size:15px; margin-bottom:12px; color:#ddd;">No buses match the current filter for ${activeCo}.</p>
                        <button class="btn-primary" style="width:auto; padding:6px 16px; font-size:13px;" onclick="if(document.getElementById('company-bus-route-filter')) document.getElementById('company-bus-route-filter').value=''; if(document.getElementById('company-bus-search')) document.getElementById('company-bus-search').value=''; companyApp.renderBusTable();">Reset Filters</button>
                    </td>
                </tr>
            `;
            const statsEl = document.getElementById('bus-stats-bar');
            if (statsEl) {
                statsEl.innerHTML = `<span>Showing <strong>0</strong> buses for <strong style="color:#d4af37;">${activeCo}</strong></span>`;
            }
            if (paginationContainer) paginationContainer.innerHTML = '';
            const confContainer = document.getElementById('bus-selection-confirmation-container');
            if (confContainer) confContainer.innerHTML = '';
            return;
        }

        // Group matching buses by route so the route cell is displayed ONCE alongside all its operating buses
        const routeGroups = [];
        const groupMap = new Map();

        matchingBuses.forEach(bus => {
            const rName = bus.route || 'Unassigned';
            if (!groupMap.has(rName)) {
                const groupObj = {
                    route: rName,
                    arrivalStation: bus.arrivalStation || '',
                    buses: []
                };
                groupMap.set(rName, groupObj);
                routeGroups.push(groupObj);
            }
            groupMap.get(rName).buses.push(bus);
        });

        // Limit routes rendered for high-performance DOM
        const limit = (selectedRoute || q) ? Infinity : (this._routeDisplayLimit || 10);
        const routesToRender = routeGroups.slice(0, limit);
        const totalBusesRendered = routesToRender.reduce((sum, g) => sum + g.buses.length, 0);

        // Update stats bar
        const statsEl = document.getElementById('bus-stats-bar');
        if (statsEl) {
            statsEl.innerHTML = `
                <span>Showing <strong>${routesToRender.length}</strong> routes (<strong>${totalBusesRendered}</strong> operating buses) of <strong>${fleet.length}</strong> total registered buses for <strong style="color:#d4af37;">${activeCo}</strong></span>
                <span>${selectedRoute ? `Filtered by "${selectedRoute}"` : (q ? `Filtered by "${filterQuery}"` : 'All fleet active')}</span>
            `;
        }

        let html = '';
        routesToRender.forEach((group, gIdx) => {
            const routeBuses = group.buses;
            const totalBusCount = routeBuses.length;

            routeBuses.forEach((bus, bIdx) => {
                const isFirstBus = bIdx === 0;
                const isLastBusInGroup = bIdx === totalBusCount - 1;
                const safeKey = bus.key.replace(/'/g, "\\'");
                const safeRoute = (group.route || '').replace(/'/g, "\\'");
                const safeDomId = bus.key.replace(/[^a-zA-Z0-9_-]/g, '_');
                const isSelected = this._selectedBusKey === bus.key;

                // Distinct border between different routes vs subtle divider between buses on the same route
                const rowBorder = isLastBusInGroup ? 'border-bottom: 2px solid #2ecc71;' : 'border-bottom: 1px solid rgba(255,255,255,0.08);';

                html += `<tr id="bus-row-${safeDomId}" style="${rowBorder} cursor:pointer; transition: background 0.15s; ${isSelected ? 'background:rgba(46,204,113,0.18); box-shadow: inset 3px 0 0 #2ecc71;' : ''}" onclick="companyApp.selectBusForManage('${safeKey}')" onmouseover="if(this.dataset.selected!=='true') this.style.background='rgba(52,152,219,0.12)'" onmouseout="if(this.dataset.selected!=='true') this.style.background=''" data-selected="${isSelected ? 'true' : 'false'}" title="Select this bus to manage">`;

                // Render Route cell ONLY ONCE per route section with single 'Register New' button
                if (isFirstBus) {
                    html += `
                        <td rowspan="${totalBusCount}" style="padding:16px 14px; font-weight:700; color:#fff; font-size:14px; vertical-align:middle; background:rgba(14,43,84,0.35); border-right:1px solid #1c3c69; width:30%;">
                            <div style="font-size:14.5px; line-height:1.4;">${group.route}</div> ${group.arrivalStation ? `<div style="font-weight:400; color:#8da2c0; font-size:12px; margin-top:4px;">(Terminus: ${group.arrivalStation})</div>` : ''}
                            <div style="margin-top:8px;">
                                <span style="display:inline-block; font-size:11px; background:#0e2b54; border:1px solid #3498db; color:#5dade2; padding:2px 8px; border-radius:10px; font-weight:600;"> ${totalBusCount} ${totalBusCount === 1 ? 'Bus' : 'Buses'} Assigned
                                </span>
                            </div>
                            <div style="margin-top:10px;">
                                <button class="btn-primary" style="padding:6px 14px; font-size:12px; background:#2ecc71; color:#0e2b54; border-radius:15px; width:auto; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; box-shadow:0 2px 8px rgba(46,204,113,0.25);" onclick="event.stopPropagation(); companyApp.showManageBus('', '${safeRoute}')">
                                    <span>+</span> Register New
                                </button>
                            </div>
                        </td>
                    `;
                }

                // Assigned Buses column with selection indicator
                html += `
                    <td style="padding:14px; vertical-align:middle; width:42%;">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <div class="bus-select-radio" style="width:16px; height:16px; border-radius:50%; border:2px solid ${isSelected ? '#2ecc71' : '#64748b'}; background:${isSelected ? '#2ecc71' : 'transparent'}; flex-shrink:0; display:flex; align-items:center; justify-content:center; transition: all 0.2s;"> ${isSelected ? '<span style="color:#0e2b54; font-size:10px; font-weight:900;">✓</span>' : ''}
                            </div>
                            <div>
                                <div style="font-weight:600; color:#fff; font-size:14px; display:flex; align-items:center; gap:8px;">
                                    <span>${bus.make} ${bus.model}</span>
                                    <span class="bus-selected-badge" style="background:#2ecc71; color:#0e2b54; font-size:10px; padding:1px 6px; border-radius:8px; font-weight:700; display:${isSelected ? 'inline-block' : 'none'};">SELECTED</span>
                                </div>
                                <small style="color:#aaa; font-size:12.5px;">ID: ${bus.id} | Plt: ${bus.plate}</small>
                            </div>
                        </div>
                    </td>
                `;

                // Operator Details column
                html += `
                    <td style="padding:14px; vertical-align:middle; width:28%;">
                        <div style="color:#fff; font-size:13.5px;">Driver: ${bus.driver || 'Unassigned'}</div>
                        <small style="color:#aaa; font-size:12.5px;">Conductor: ${bus.conductor || 'Unassigned'}</small>
                    </td>
                `;

                html += `</tr>`;
            });
        });

        tbody.innerHTML = html;

        // Synchronize confirmation panel with active selection
        if (this._selectedBusKey && matchingBuses.some(b => b.key === this._selectedBusKey)) {
            this.renderBusConfirmation(this._selectedBusKey);
        } else {
            this._selectedBusKey = null;
            const confContainer = document.getElementById('bus-selection-confirmation-container');
            if (confContainer) confContainer.innerHTML = '';
        }

        if (paginationContainer) {
            if (routeGroups.length > routesToRender.length) {
                paginationContainer.innerHTML = `
                    <div style="text-align:center; padding:15px; background:rgba(0,0,0,0.2); border-radius:6px; margin-top:15px; border:1px dashed #3498db;">
                        <p style="color:#aaa; font-size:13px; margin-bottom:8px;">Displaying ${routesToRender.length} of ${routeGroups.length} routes (${totalBusesRendered} of ${matchingBuses.length} buses) for ${activeCo}.</p>
                        <button class="btn-primary" style="width:auto; padding:6px 16px; background:#34495e; font-size:12.5px; margin-right:8px;" onclick="companyApp.showMoreBuses()">⬇ Show Next 15 Routes</button>
                        <button class="btn-primary" style="width:auto; padding:6px 16px; background:#2980b9; font-size:12.5px;" onclick="companyApp.showAllBuses()"> Show All ${routeGroups.length} Routes</button>
                    </div>
                `;
            } else {
                paginationContainer.innerHTML = '';
            }
        }
    },

    selectBusForManage(busKey) {
        this._selectedBusKey = busKey;
        const safeDomId = busKey.replace(/[^a-zA-Z0-9_-]/g, '_');
        const rows = document.querySelectorAll('#bus-table-body tr');
        rows.forEach(r => {
            const isTarget = r.id === `bus-row-${safeDomId}`;
            r.dataset.selected = isTarget ? 'true' : 'false';
            r.style.background = isTarget ? 'rgba(46, 204, 113, 0.18)' : '';
            r.style.boxShadow = isTarget ? 'inset 3px 0 0 #2ecc71' : '';
            const radio = r.querySelector('.bus-select-radio');
            if (radio) {
                radio.style.borderColor = isTarget ? '#2ecc71' : '#64748b';
                radio.style.background = isTarget ? '#2ecc71' : 'transparent';
                radio.innerHTML = isTarget ? '<span style="color:#0e2b54; font-size:10px; font-weight:900;">✓</span>' : '';
            }
            const badge = r.querySelector('.bus-selected-badge');
            if (badge) {
                badge.style.display = isTarget ? 'inline-block' : 'none';
            }
        });

        this.renderBusConfirmation(busKey);

        const confContainer = document.getElementById('bus-selection-confirmation-container');
        if (confContainer) {
            confContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    },

    renderBusConfirmation(busKey) {
        const confContainer = document.getElementById('bus-selection-confirmation-container');
        if (!confContainer) return;

        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);
        const bus = fleet.find(b => b.key === busKey) || (typeof COMPANY_DB !== 'undefined' && COMPANY_DB.buses && COMPANY_DB.buses[busKey]);
        if (!bus) {
            confContainer.innerHTML = '';
            return;
        }

        const safeKey = busKey.replace(/'/g, "\\'");
        confContainer.innerHTML = `
            <div id="bus-manage-confirmation-card" style="padding:18px 22px; background:linear-gradient(135deg, rgba(14,43,84,0.98), rgba(20,55,100,0.98)); border:2px solid #2ecc71; border-radius:10px; box-shadow:0 8px 25px rgba(0,0,0,0.5); animation: fadeIn 0.2s ease-in-out;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
                    <div style="flex:1; min-width:280px;">
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
                            <span style="background:#2ecc71; color:#0e2b54; font-weight:800; font-size:11px; padding:2px 9px; border-radius:12px; text-transform:uppercase; letter-spacing:0.5px;">Bus Selected</span>
                            <span style="font-size:16px; font-weight:700; color:#fff;">${bus.make} ${bus.model}</span>
                            <span style="color:#d4af37; font-size:13px; font-weight:600;">(ID: ${bus.id} | Plate: ${bus.plate})</span>
                        </div>
                        <div style="font-size:13px; color:#cbd5e1; margin-bottom:4px;"> Route: <strong style="color:#5dade2;">${bus.route || 'Unassigned'}</strong> &nbsp;|&nbsp; Driver: <strong>${bus.driver || 'Unassigned'}</strong> &nbsp;|&nbsp; Conductor: <strong>${bus.conductor || 'Unassigned'}</strong>
                        </div>
                        <div style="font-size:12.5px; color:#a0aec0;"> Confirm below if you truly want to proceed to manage and configure this bus.
                        </div>
                    </div>
                    <div style="display:flex; gap:10px; align-items:center;">
                        <button class="btn-primary" style="padding:10px 22px; font-size:13.5px; background:#2ecc71; color:#0e2b54; font-weight:700; border-radius:20px; box-shadow:0 3px 12px rgba(46,204,113,0.35); cursor:pointer;" onclick="companyApp.proceedToManageBus('${safeKey}')"> Proceed to Manage Bus
                        </button>
                        <button class="btn-primary" style="padding:10px 18px; font-size:13px; background:#34495e; color:#fff; font-weight:600; border-radius:20px; cursor:pointer;" onclick="companyApp.clearBusSelection()">
                            ✕ Cancel
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    proceedToManageBus(busKey) {
        this.showManageBus(busKey);
    },

    clearBusSelection() {
        this._selectedBusKey = null;
        const confContainer = document.getElementById('bus-selection-confirmation-container');
        if (confContainer) confContainer.innerHTML = '';
        const rows = document.querySelectorAll('#bus-table-body tr');
        rows.forEach(r => {
            r.dataset.selected = 'false';
            r.style.background = '';
            r.style.boxShadow = '';
            const radio = r.querySelector('.bus-select-radio');
            if (radio) {
                radio.style.borderColor = '#64748b';
                radio.style.background = 'transparent';
                radio.innerHTML = '';
            }
            const badge = r.querySelector('.bus-selected-badge');
            if (badge) badge.style.display = 'none';
        });
    },

    showManageBus(busKey, preselectedRoute = '') {
        const area = document.getElementById('company-content-area');
        if (!area) return;

        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);
        const allRoutes = this.getCompanyRoutes(activeCo);

        let routeOptions = `<option value="Unassigned">Unassigned Standby Fleet</option>` +
            allRoutes.map(r => `<option value="${r.routeKey}" ${r.routeKey === preselectedRoute ? 'selected' : ''}>${r.routeKey}</option>`).join('');

        if (!busKey) {
            // Register New Bus form
            area.innerHTML = `
                <button class="btn-back" onclick="companyApp.showSection('management')">← Back to Directory</button>
                <h3 style="color:#2ecc71; margin-top:15px; margin-bottom:5px;">Register New Bus & Operators</h3>
                <p style="color:#aaa; font-size:13px; margin-bottom:20px;">Register a new coach to the fleet of <strong style="color:#d4af37;">${activeCo}</strong> and link it to an active route schedule.</p>
                
                <div style="display:flex; flex-wrap:wrap; gap:20px;">
                    <!-- Bus Details -->
                    <div style="flex:1; padding:18px; border:1px solid #335b91; border-radius:8px; background: rgba(0,0,0,0.3); min-width:300px;">
                        <h4 style="color:#f39c12; margin-top:0;">Bus Information</h4>
                        <div style="margin-bottom:12px;">
                            <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Assigned Route</label>
                            <select id="mng-bus-route" class="custom-select" style="width:100%;"> ${routeOptions}
                            </select>
                        </div>
                        <div style="margin-bottom:12px;">
                            <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Bus ID / Name (e.g. Bus E : HRE-05)</label>
                            <input type="text" id="mng-bus-id" class="custom-select" placeholder="e.g. Bus E : HRE-05" style="width:100%;">
                        </div>
                        <div style="margin-bottom:12px;">
                            <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Registration Plate (e.g. AFG 9876)</label>
                            <input type="text" id="mng-bus-plate" class="custom-select" placeholder="e.g. AFG 9876" style="width:100%;">
                        </div>
                        <div style="margin-bottom:12px;">
                            <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Make & Model (e.g. Scania Marcopolo G7)</label>
                            <input type="text" id="mng-bus-make" class="custom-select" value="Scania Marcopolo G7" placeholder="e.g. Scania Marcopolo G7" style="width:100%;">
                        </div>
                    </div>
                    
                    <!-- Operator Details -->
                    <div style="flex:1; padding:18px; border:1px solid #335b91; border-radius:8px; background: rgba(0,0,0,0.3); min-width:300px;">
                        <h4 style="color:#3498db; margin-top:0;">Operator Assignments</h4>
                        <strong style="color:#2ecc71; font-size:13px;">Driver Details</strong>
                        <div style="display:flex; gap:10px; margin-bottom:14px; margin-top:6px; flex-wrap:wrap;">
                            <div style="flex:1; min-width:130px;">
                                <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Driver Full Name</label>
                                <input type="text" id="mng-dr-name" class="custom-select" placeholder="e.g. Joseph Mpofu" style="width:100%;">
                            </div>
                            <div style="flex:1; min-width:130px;">
                                <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">National ID Number</label>
                                <input type="text" id="mng-dr-nid" class="custom-select" placeholder="e.g. 22357183W21" style="width:100%;">
                            </div>
                            <div style="flex:1; min-width:130px;">
                                <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Contact Number</label>
                                <input type="text" id="mng-dr-contact" class="custom-select" placeholder="e.g. 0772 123 456" style="width:100%;">
                            </div>
                        </div>
                        
                        <strong style="color:#f39c12; font-size:13px;">Conductor Details</strong>
                        <div style="display:flex; gap:10px; margin-top:6px; flex-wrap:wrap;">
                            <div style="flex:1; min-width:130px;">
                                <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Conductor Full Name</label>
                                <input type="text" id="mng-co-name" class="custom-select" placeholder="e.g. Mike Conductor" style="width:100%;">
                            </div>
                            <div style="flex:1; min-width:130px;">
                                <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">National ID Number</label>
                                <input type="text" id="mng-co-nid" class="custom-select" placeholder="e.g. 63987412K04" style="width:100%;">
                            </div>
                            <div style="flex:1; min-width:130px;">
                                <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Contact Number</label>
                                <input type="text" id="mng-co-contact" class="custom-select" placeholder="e.g. 0712 987 654" style="width:100%;">
                            </div>
                        </div>
                    </div>
                </div>
                
                <div style="margin-top:25px; display:flex; gap:12px;">
                    <button class="btn-primary" onclick="companyApp.saveBusDetails('')" style="background:#2ecc71; padding:10px 24px; font-weight:bold; width:auto;">Save & Register Bus</button>
                    <button class="btn-primary" onclick="companyApp.showSection('management')" style="background:#e74c3c; padding:10px 20px; width:auto;">Cancel</button>
                </div>
            `;
            return;
        }

        // Manage Existing Bus
        const bus = fleet.find(b => b.key === busKey) || COMPANY_DB.buses[busKey] || { id: busKey, plate: 'Unknown', route: 'Unknown', make: 'Coach', model: 'Standard' };
        const safeBusKey = busKey.replace(/'/g, "\\'");

        area.innerHTML = `
            <button class="btn-back" onclick="companyApp.showSection('management')">← Back to Directory</button>
            <h3 style="color:#2ecc71; margin-top:15px; margin-bottom:5px;">Manage Bus: ${bus.plate} (${bus.id})</h3>
            <p style="color:#aaa; font-size:13px; margin-bottom:20px;">Currently assigned to: <strong style="color:#f39c12;">${bus.route || 'Unassigned'}</strong> (${bus.make} ${bus.model}) under <strong style="color:#d4af37;">${activeCo}</strong>.</p>
            
            <div style="display:flex; gap:20px; min-height:420px; flex-wrap:wrap;">
                <!-- Sidebar Toggle Bar -->
                <div id="manage-sidebar-buttons" style="width:260px; min-width:240px; background:rgba(0,0,0,0.3); border:1px solid #335b91; border-radius:8px; display:flex; flex-direction:column; padding:15px; gap:10px;">
                    <button id="btn-mng-overview" class="btn-primary mng-tab-btn" style="text-align:left; background:#2980b9; padding:10px 14px; font-weight:600; border-radius:6px; transition:0.2s;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'overview')"> Bus & Schedule Details</button>
                    <button id="btn-mng-reassign" class="btn-primary mng-tab-btn" style="text-align:left; background:#34495e; padding:10px 14px; border-radius:6px; transition:0.2s;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'reassign')"> Re-assign Operator or Bus</button>
                    <button id="btn-mng-replace" class="btn-primary mng-tab-btn" style="text-align:left; background:#34495e; padding:10px 14px; border-radius:6px; transition:0.2s;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'replace')"> Replace Operator or Bus</button>
                    <button id="btn-mng-edit" class="btn-primary mng-tab-btn" style="text-align:left; background:#34495e; padding:10px 14px; border-radius:6px; transition:0.2s;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'edit')"> Edit Bus & Crew Info</button>
                    <button id="btn-mng-remove" class="btn-primary mng-tab-btn" style="text-align:left; background:#c0392b; padding:10px 14px; border-radius:6px; transition:0.2s;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'remove')"> Remove Operator or Bus</button>
                    <button id="btn-mng-unassigned" class="btn-primary mng-tab-btn" style="text-align:left; background:#8e44ad; padding:10px 14px; border-radius:6px; transition:0.2s;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'unassigned')"> Unassigned Operators</button>
                </div>
                
                <!-- Sub Content Area -->
                <div id="manage-sub-area" style="flex:1; min-width:320px; background:rgba(0,0,0,0.2); border:1px solid #335b91; border-radius:8px; padding:20px;">
                    <h4 style="color:#aaa; text-align:center; margin-top:50px;">Select an option from the sidebar to manage this bus group.</h4>
                </div>
            </div>
        `;

        setTimeout(() => this.showManageSubOption(busKey, 'overview'), 50);
    },

    showManageSubOption(busKey, option) {
        const subArea = document.getElementById('manage-sub-area');
        if (!subArea) return;

        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);
        const bus = fleet.find(b => b.key === busKey) || COMPANY_DB.buses[busKey] || { key: busKey, plate: 'Unknown', make: 'Coach', model: 'Standard', route: 'Unassigned', driver: 'Driver', conductor: 'Conductor' };
        const safeBusKey = busKey.replace(/'/g, "\\'");

        // Update active sidebar button styles
        const sidebarButtons = document.querySelectorAll('#manage-sidebar-buttons .mng-tab-btn');
        sidebarButtons.forEach(btn => {
            if (btn && btn.style) {
                btn.style.background = '#34495e';
                btn.style.boxShadow = '';
                btn.style.fontWeight = 'normal';
            }
        });
        const activeBtnMap = {
            'overview': { id: 'btn-mng-overview', bg: '#2980b9' },
            'reassign': { id: 'btn-mng-reassign', bg: '#f39c12' },
            'replace': { id: 'btn-mng-replace', bg: '#3498db' },
            'edit': { id: 'btn-mng-edit', bg: '#2ecc71' },
            'remove': { id: 'btn-mng-remove', bg: '#c0392b' },
            'unassigned': { id: 'btn-mng-unassigned', bg: '#8e44ad' }
        };
        const activeCfg = activeBtnMap[option];
        if (activeCfg) {
            const activeEl = document.getElementById(activeCfg.id);
            if (activeEl && activeEl.style) {
                activeEl.style.background = activeCfg.bg;
                activeEl.style.fontWeight = 'bold';
                activeEl.style.boxShadow = '0 2px 10px rgba(0,0,0,0.3)';
            }
        }

        const allRoutes = this.getCompanyRoutes(activeCo);
        let routeOptions = `<option value="Unassigned">Unassigned Standby Fleet</option>` +
            allRoutes.map(r => `<option value="${r.routeKey}" ${r.routeKey === bus.route ? 'selected' : ''}>${r.routeKey}</option>`).join('');

        let unassignedBuses = fleet.filter(b => b.route === 'Unassigned' || b.status === 'unassigned');
        let unassignedBusOptions = unassignedBuses.map(b => `<option value="${b.key}">${b.plate} (${b.make} ${b.model}) - ${b.id}</option>`).join('');

        let html = '';
        if (option === 'overview') {
            const routeInfo = allRoutes.find(r => r.routeKey === bus.route) || {
                routeKey: bus.route,
                start: (bus.route || '').split(' to ')[0],
                dest: ((bus.route || '').split(' to ')[1] || '').split(' (')[0]
            };

            this.loadTimetables();
            const timetable = bus.route && bus.route !== 'Unassigned' ? this.getOrGenerateRouteTimetable(activeCo, routeInfo) : null;
            const ttBus = timetable?.buses?.find(b => b.busId === bus.id || b.reg === bus.plate);
            const busPricing = (bus.route && bus.route !== 'Unassigned') ? this.getRoutePricing(activeCo, routeInfo.start, routeInfo.dest, routeInfo.via) : null;

            // Active operating days badges
            const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const daysHTML = ttBus && ttBus.days ? dayNames.map(d => {
                const isActive = ttBus.days[d];
                return `<span style="display:inline-block; padding:3px 8px; border-radius:12px; font-size:11.5px; font-weight:700; margin-right:4px; margin-bottom:4px; ${isActive ? 'background:#2ecc71; color:#0e2b54;' : 'background:rgba(255,255,255,0.08); color:#7f8c8d;'}">${d}</span>`;
            }).join('') : '<span style="color:#aaa; font-size:12px;">Daily (Default Schedule)</span>';

            // Find all timeline columns (t1, t2, t3, ...)
            let timelineKeys = ['t1'];
            if (ttBus) {
                const maxTl = ttBus.timelineCount || 2;
                const foundKeys = new Set();
                (ttBus.points || []).forEach(pt => {
                    Object.keys(pt).forEach(k => {
                        if (/^t\d+$/.test(k) && pt[k]) foundKeys.add(k);
                    });
                });
                if (ttBus.arrival) {
                    Object.keys(ttBus.arrival).forEach(k => {
                        if (/^t\d+$/.test(k) && ttBus.arrival[k]) foundKeys.add(k);
                    });
                }
                for (let i = 1; i <= Math.max(maxTl, foundKeys.size); i++) {
                    foundKeys.add(`t${i}`);
                }
                timelineKeys = Array.from(foundKeys).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
                if (timelineKeys.length === 0) timelineKeys = ['t1', 't2'];
            }

            // Schedule table rows
            let scheduleTableRows = '';
            if (ttBus && ttBus.points && ttBus.points.length > 0) {
                ttBus.points.forEach(pt => {
                    scheduleTableRows += `
                        <tr style="border-bottom:1px solid rgba(255,255,255,0.08);">
                            <td style="padding:9px 12px; font-weight:600; color:#fff;">
                                <span style="color:#3498db; margin-right:6px;"></span>${pt.name}
                            </td> ${timelineKeys.map(k => `<td style="padding:9px 12px; color:#2ecc71; font-weight:600;">${pt[k] || '-'}</td>`).join('')}
                        </tr>
                    `;
                });
                // Arrival row
                scheduleTableRows += `
                    <tr style="background:rgba(46,204,113,0.08); border-top:1px solid #2ecc71;">
                        <td style="padding:10px 12px; font-weight:700; color:#2ecc71;">
                            <span style="margin-right:6px;"></span>${timetable?.arrivalStation || bus.arrivalStation || (routeInfo.dest + ' Rank')} (Arrival)
                        </td> ${timelineKeys.map(k => `<td style="padding:10px 12px; color:#d4af37; font-weight:700;">${(ttBus.arrival && ttBus.arrival[k]) || '-'}</td>`).join('')}
                    </tr>
                `;
            }

            html = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; flex-wrap:wrap; gap:10px;">
                    <div>
                        <h4 style="color:#2ecc71; margin:0; font-size:18px; display:flex; align-items:center; gap:8px;">
                             Bus Profile & Operational Details
                        </h4>
                        <p style="color:#aaa; font-size:12.5px; margin:4px 0 0 0;"> Comprehensive status of vehicle, operators, and active route schedule.
                        </p>
                    </div>
                    <div style="display:flex; gap:8px;">
                        <button class="btn-primary" style="padding:6px 14px; font-size:12px; background:#f39c12; border-radius:15px; width:auto; font-weight:600;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'reassign')"> Re-assign</button>
                        <button class="btn-primary" style="padding:6px 14px; font-size:12px; background:#34495e; border-radius:15px; width:auto; font-weight:600;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'edit')"> Edit Info</button>
                    </div>
                </div>

                <!-- 2-Column Summary Cards: Bus Details & Operator Details -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px; margin-bottom:20px;">
                    
                    <!-- Card 1: Bus Details -->
                    <div style="background:rgba(0,0,0,0.3); border:1px solid #335b91; border-radius:8px; padding:16px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:8px;">
                            <h5 style="color:#3498db; margin:0; font-size:14.5px; display:flex; align-items:center; gap:6px;">
                                 Bus Details
                            </h5>
                            <span style="font-size:11px; padding:2px 8px; border-radius:10px; font-weight:700; ${bus.route === 'Unassigned' ? 'background:#e67e22; color:#fff;' : 'background:#2ecc71; color:#0e2b54;'}"> ${bus.route === 'Unassigned' ? 'Standby Fleet' : 'Active on Route'}
                            </span>
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:13px;">
                            <div>
                                <span style="color:#8da2c0; font-size:11.5px; display:block;">Make & Model</span>
                                <strong style="color:#fff; font-size:13.5px;">${bus.make} ${bus.model}</strong>
                            </div>
                            <div>
                                <span style="color:#8da2c0; font-size:11.5px; display:block;">Number Plate</span>
                                <strong style="color:#f1c40f; font-size:13.5px;">${bus.plate}</strong>
                            </div>
                            <div>
                                <span style="color:#8da2c0; font-size:11.5px; display:block;">Fleet Identifier</span>
                                <strong style="color:#5dade2; font-size:13.5px;">${bus.id}</strong>
                            </div>
                            <div>
                                <span style="color:#8da2c0; font-size:11.5px; display:block;">Capacity</span>
                                <strong style="color:#fff; font-size:13.5px;">${bus.capacity || 65} Passengers</strong>
                            </div>
                            <div style="grid-column: span 2;">
                                <span style="color:#8da2c0; font-size:11.5px; display:block;">Operating Company</span>
                                <strong style="color:#d4af37; font-size:13px;">${activeCo}</strong>
                            </div>
                        </div>
                    </div>

                    <!-- Card 2: Operator Details -->
                    <div style="background:rgba(0,0,0,0.3); border:1px solid #335b91; border-radius:8px; padding:16px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:8px;">
                            <h5 style="color:#2ecc71; margin:0; font-size:14.5px; display:flex; align-items:center; gap:6px;">
                                 Operator Details
                            </h5>
                            <span style="font-size:11px; color:#8da2c0;">Crew Assignments</span>
                        </div>
                        <div style="display:flex; flex-direction:column; gap:12px; font-size:13px;">
                            <!-- Driver -->
                            <div style="background:rgba(255,255,255,0.03); padding:8px 12px; border-radius:6px; border-left:3px solid #2ecc71;">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <span style="color:#8da2c0; font-size:11.5px;">Primary Driver</span>
                                    <span style="color:#2ecc71; font-size:11px; font-weight:600;">${bus.driver && bus.driver !== 'Unassigned' ? '● Assigned' : '○ Standby'}</span>
                                </div>
                                <div style="font-weight:700; color:#fff; font-size:14px; margin-top:2px;">${bus.driver || 'Unassigned'}</div>
                                <div style="color:#aaa; font-size:12px; margin-top:2px;">Contact: ${bus.driverContact || (bus.driver && bus.driver !== 'Unassigned' ? '+263 77 234 5678' : 'N/A')}</div>
                            </div>
                            <!-- Conductor -->
                            <div style="background:rgba(255,255,255,0.03); padding:8px 12px; border-radius:6px; border-left:3px solid #f39c12;">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <span style="color:#8da2c0; font-size:11.5px;">Conductor</span>
                                    <span style="color:#f39c12; font-size:11px; font-weight:600;">${bus.conductor && bus.conductor !== 'Unassigned' ? '● Assigned' : '○ Standby'}</span>
                                </div>
                                <div style="font-weight:700; color:#fff; font-size:14px; margin-top:2px;">${bus.conductor || 'Unassigned'}</div>
                                <div style="color:#aaa; font-size:12px; margin-top:2px;">Contact: ${bus.conductorContact || (bus.conductor && bus.conductor !== 'Unassigned' ? '+263 71 876 5432' : 'N/A')}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Card 3: Operating Schedule -->
                <div style="background:rgba(0,0,0,0.3); border:1px solid #335b91; border-radius:8px; padding:18px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:10px;">
                        <div>
                            <h5 style="color:#f1c40f; margin:0; font-size:15px; display:flex; align-items:center; gap:6px;">
                                 Operating Schedule & Timetable
                            </h5>
                            <div style="color:#cbd5e1; font-size:13px; margin-top:4px;"> Assigned Route: <strong style="color:#fff;">${bus.route || 'Unassigned'}</strong> ${bus.arrivalStation || timetable?.arrivalStation ? ` &bull; Terminus: <strong style="color:#5dade2;">${bus.arrivalStation || timetable?.arrivalStation}</strong>` : ''}
                            </div>
                        </div>
                        <div>
                            <div style="color:#8da2c0; font-size:11.5px; margin-bottom:4px;">Operating Days:</div>
                            <div>${daysHTML}</div>
                        </div>
                    </div> ${bus.route === 'Unassigned' ? `
                        <div style="padding:25px; text-align:center; color:#aaa; background:rgba(0,0,0,0.2); border-radius:6px; border:1px dashed #555;">
                            <p style="font-size:14px; color:#ddd; margin-bottom:8px;">This coach is currently in the <strong>Standby Fleet</strong>.</p>
                            <p style="font-size:12.5px; color:#888; margin-bottom:12px;">No active route timetable is assigned to this vehicle.</p>
                            <button class="btn-primary" style="width:auto; padding:6px 16px; font-size:12.5px; background:#f39c12;" onclick="companyApp.showManageSubOption('${safeBusKey}', 'reassign')">Assign to a Route</button>
                        </div>
                    ` : (scheduleTableRows ? `
                        <div style="overflow-x:auto; border-radius:6px; border:1px solid #1c3c69;">
                            <table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px; text-align:left;">
                                <thead>
                                    <tr style="background:rgba(14,43,84,0.7); border-bottom:2px solid #2ecc71;">
                                        <th style="padding:10px 12px; width:35%;">Departure Point / Stop</th> ${timelineKeys.map((k, idx) => `<th style="padding:10px 12px;">Timeline ${idx + 1} (${k.toUpperCase()})</th>`).join('')}
                                    </tr>
                                </thead>
                                <tbody> ${scheduleTableRows}
                                </tbody>
                            </table>
                        </div>
                    ` : `
                        <div style="padding:20px; background:rgba(0,0,0,0.2); border-radius:6px; color:#aaa; font-size:13px;">
                            <p style="margin:0 0 8px 0; color:#ddd;">Standard departures for <strong>${bus.route}</strong>:</p>
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <span style="background:#0e2b54; border:1px solid #3498db; color:#5dade2; padding:4px 10px; border-radius:12px; font-weight:600;">06:00 AM Departure</span>
                                <span style="background:#0e2b54; border:1px solid #3498db; color:#5dade2; padding:4px 10px; border-radius:12px; font-weight:600;">10:30 AM Departure</span>
                                <span style="background:#0e2b54; border:1px solid #3498db; color:#5dade2; padding:4px 10px; border-radius:12px; font-weight:600;">02:00 PM Departure</span>
                            </div>
                        </div>
                    `)}
                </div>

                <!-- Card 4: Bus Route Fares & Parcel Pricing --> ${bus.route === 'Unassigned' ? `
                    <div style="background:rgba(0,0,0,0.3); border:1px solid #335b91; border-radius:8px; padding:18px; margin-top:16px;">
                        <h5 style="color:#8da2c0; margin:0 0 6px 0; font-size:15px; display:flex; align-items:center; gap:6px;">
                             Route Fares & Parcel Pricing
                        </h5>
                        <p style="color:#aaa; font-size:12.5px; margin:0;"> This coach is currently on standby in the <strong>Standby Fleet</strong> without an active route assignment. Once assigned to an operational route, its ticket fares and parcel delivery pricing configured in the Admin Dashboard will appear here.
                        </p>
                    </div>
                ` : (busPricing ? `
                    <div style="background:rgba(0,0,0,0.3); border:1px solid #335b91; border-radius:8px; padding:18px; margin-top:16px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:10px;">
                            <div>
                                <h5 style="color:#2ecc71; margin:0; font-size:15px; display:flex; align-items:center; gap:6px;">
                                     Bus Route Fares & Parcel Pricing
                                </h5>
                                <div style="color:#cbd5e1; font-size:13px; margin-top:4px;"> Tariff configured in Central Admin Dashboard for route: <strong style="color:#fff;">${bus.route}</strong> ${busPricing.dbType === 'CrossBorder' ? '<span style="background:#8e44ad; color:#fff; font-size:10px; padding:2px 6px; border-radius:8px; font-weight:bold; margin-left:6px;">CROSS-BORDER</span>' : ''}
                                </div>
                            </div>
                            <div>
                                <button class="btn-primary" style="padding:6px 14px; font-size:12px; background:#f39c12; border-radius:15px; width:auto; font-weight:600;" onclick="companyApp.showEditPrices('${routeInfo.start.replace(/'/g, "\\'")}', '${routeInfo.dest.replace(/'/g, "\\'")}', '${(routeInfo.via || '').replace(/'/g, "\\'")}', '${busPricing.dbType}')"> Adjust Pricing
                                </button>
                            </div>
                        </div>

                        <!-- 2 Column Pricing Grid -->
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:16px;">
                            <!-- Passenger Fares -->
                            <div style="background:rgba(255,255,255,0.02); border:1px solid #284c7e; border-radius:6px; padding:14px;">
                                <div style="font-size:12px; color:#2ecc71; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:10px;"> Passenger Ticket Fares (Per Seat)
                                </div>
                                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(80px, 1fr)); gap:8px;"> ${Object.entries(busPricing.passenger).map(([tier, price]) => `
                                        <div style="background:#0e2b54; border:1px solid #3498db; border-radius:6px; padding:8px 10px; text-align:center;">
                                            <span style="font-size:11px; color:#8da2c0; display:block;">${tier}</span>
                                            <strong style="font-size:16px; color:#2ecc71; margin-top:2px; display:block;">$${price}</strong>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>

                            <!-- Parcel Tariffs -->
                            <div style="background:rgba(255,255,255,0.02); border:1px solid #284c7e; border-radius:6px; padding:14px;">
                                <div style="font-size:12px; color:#3498db; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:10px;"> Parcel & Freight Tariffs (Per Consignment)
                                </div>
                                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(110px, 1fr)); gap:8px;">
                                    <div style="background:#0e2b54; border:1px solid #3498db; border-radius:6px; padding:6px 8px; text-align:center;">
                                        <span style="font-size:10.5px; color:#8da2c0; display:block;">Documents</span>
                                        <strong style="font-size:13.5px; color:#f39c12; margin-top:2px; display:block;">$${busPricing.parcel.docPrice} Flat</strong>
                                    </div> ${['Gadgets', 'Edibles', 'Perishables'].map(cat => {
                                        const itm = busPricing.parcel[cat] || { base: 4, perKg: 2 };
                                        return `
                                            <div style="background:#0e2b54; border:1px solid #3498db; border-radius:6px; padding:6px 8px; text-align:center;">
                                                <span style="font-size:10.5px; color:#8da2c0; display:block;">${cat}</span>
                                                <strong style="font-size:13px; color:#f39c12; margin-top:2px; display:block;">$${itm.base} <span style="font-size:10px; color:#bbb;">+$${itm.perKg}/kg</span></strong>
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        </div>
                    </div>
                ` : '')}
            `;
        } else if (option === 'reassign') {
            html = `
                <h4 style="color:#3498db; margin-top:0;">Re-assign Operator or Bus</h4>
                <div style="display:flex; gap:20px; flex-wrap:wrap;">
                    <!-- Re-assign Bus to Route -->
                    <div style="flex:1; padding:16px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid #335b91; min-width:240px;">
                        <h5 style="color:#f39c12; margin-top:0; font-size:15px;">Move Bus to Different Route</h5>
                        <p style="font-size:12.5px; color:#aaa; margin-bottom:12px;">Move coach <strong>${bus.plate}</strong> (${bus.id}) to another operating route for ${activeCo}.</p>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Target Operating Route</label>
                        <select id="reassign-bus-route" class="custom-select" style="width:100%; margin-bottom:15px;"> ${routeOptions}
                        </select>
                        <button class="btn-primary" style="background:#f39c12; width:100%; padding:9px 15px; font-weight:600;" onclick="companyApp.actionReassignBus('${safeBusKey}')">Confirm Route Re-assignment</button>
                    </div>

                    <!-- Re-assign Operators -->
                    <div style="flex:1; padding:16px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid #335b91; min-width:240px;">
                        <h5 style="color:#2ecc71; margin-top:0; font-size:15px;">Re-assign Crew Member</h5>
                        <p style="font-size:12.5px; color:#aaa; margin-bottom:12px;">Move Driver (<strong>${bus.driver}</strong>) or Conductor (<strong>${bus.conductor}</strong>) to standby pool.</p>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Select Crew Member</label>
                        <select id="reassign-crew-role" class="custom-select" style="width:100%; margin-bottom:15px;">
                            <option value="driver">Driver: ${bus.driver}</option>
                            <option value="conductor">Conductor: ${bus.conductor}</option>
                        </select>
                        <button class="btn-primary" style="background:#2ecc71; width:100%; padding:9px 15px; font-weight:600;" onclick="companyApp.actionReassignCrew('${safeBusKey}')">Move Crew to Standby Pool</button>
                    </div>
                </div>
            `;
        } else if (option === 'replace') {
            html = `
                <h4 style="color:#3498db; margin-top:0;">Replace Coach or Crew</h4>
                <div style="display:flex; gap:20px; flex-wrap:wrap;">
                    <!-- Replace Coach -->
                    <div style="flex:1; padding:16px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid #335b91; min-width:240px;">
                        <h5 style="color:#f39c12; margin-top:0; font-size:15px;">Replace Coach with Standby Unit</h5>
                        <p style="font-size:12.5px; color:#aaa; margin-bottom:12px;">Swap <strong>${bus.plate}</strong> with a standby bus on route <strong>${bus.route}</strong>.</p>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Available Standby Buses</label>
                        <select id="replace-bus-new" class="custom-select" style="width:100%; margin-bottom:15px;"> ${unassignedBusOptions || '<option value="">No unassigned buses available</option>'}
                        </select>
                        <button class="btn-primary" style="background:#f39c12; width:100%; padding:9px 15px; font-weight:600;" onclick="companyApp.actionReplaceBus('${safeBusKey}')">Confirm Coach Replacement</button>
                    </div>
                </div>
            `;
        } else if (option === 'edit') {
            html = `
                <h4 style="color:#3498db; margin-top:0;">Edit Bus & Crew Information</h4>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:15px; margin-bottom:18px;">
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Bus ID / Name</label>
                        <input type="text" id="mng-bus-id" class="custom-select" value="${bus.id}" style="width:100%;">
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Number Plate</label>
                        <input type="text" id="mng-bus-plate" class="custom-select" value="${bus.plate}" style="width:100%;">
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Make & Model</label>
                        <input type="text" id="mng-bus-make" class="custom-select" value="${bus.make} ${bus.model}" style="width:100%;">
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Assigned Route</label>
                        <select id="mng-bus-route" class="custom-select" style="width:100%;"> ${routeOptions}
                        </select>
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Driver Name</label>
                        <input type="text" id="mng-dr-name" class="custom-select" value="${bus.driver}" style="width:100%;">
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Driver National ID</label>
                        <input type="text" id="mng-dr-nid" class="custom-select" value="${bus.driverNationalId || ''}" placeholder="e.g. 22357183W21" style="width:100%;">
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Driver Contact</label>
                        <input type="text" id="mng-dr-contact" class="custom-select" value="${bus.driverContact || ''}" style="width:100%;">
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Conductor Name</label>
                        <input type="text" id="mng-co-name" class="custom-select" value="${bus.conductor}" style="width:100%;">
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Conductor National ID</label>
                        <input type="text" id="mng-co-nid" class="custom-select" value="${bus.conductorNationalId || ''}" placeholder="e.g. 63987412K04" style="width:100%;">
                    </div>
                    <div>
                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:4px;">Conductor Contact</label>
                        <input type="text" id="mng-co-contact" class="custom-select" value="${bus.conductorContact || ''}" style="width:100%;">
                    </div>
                </div>
                <button class="btn-primary" style="background:#2ecc71; padding:9px 24px; width:auto; font-weight:600;" onclick="companyApp.saveBusDetails('${safeBusKey}')">Save Changes</button>
            `;
        } else if (option === 'remove') {
            html = `
                <h4 style="color:#e74c3c; margin-top:0;">Remove Bus from Fleet</h4>
                <div style="padding:18px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid #c0392b; max-width:500px;">
                    <p style="color:#ddd; font-size:13px; line-height:1.5;">Are you sure you want to delete coach <strong>${bus.plate}</strong> (${bus.id}) from <strong>${bus.route}</strong>?</p>
                    <p style="color:#aaa; font-size:12px;">This will remove the bus from both the Bus Directory and its assigned timetable matrix in the Scheduling section.</p>
                    <div style="display:flex; gap:10px; margin-top:15px;">
                        <button class="btn-primary" style="background:#c0392b; padding:8px 18px; width:auto;" onclick="companyApp.actionRemoveBus('${safeBusKey}')">Yes, Permanently Delete Bus</button>
                    </div>
                </div>
            `;
        } else if (option === 'unassigned') {
            let unassignedCrew = fleet.filter(b => b.driver === 'Unassigned' || b.conductor === 'Unassigned' || b.route === 'Unassigned');
            let rows = unassignedCrew.map(b => `
                <tr style="border-bottom:1px solid #444;">
                    <td style="padding:10px;">${b.plate} (${b.id})</td>
                    <td>${b.make} ${b.model}</td>
                    <td>${b.route}</td>
                    <td>${b.driver}</td>
                </tr>
            `).join('');
            html = `
                <h4 style="color:#9b59b6; margin-top:0;">Standby & Unassigned Fleet</h4>
                <table style="width:100%; border-collapse:collapse; color:white; font-size:13px; text-align:left;">
                    <tr style="border-bottom:1px solid #444;">
                        <th style="padding:8px;">Plate / ID</th>
                        <th>Coach Model</th>
                        <th>Status / Route</th>
                        <th>Driver</th>
                    </tr> ${rows || '<tr><td colspan="4" style="padding:15px; color:#aaa; text-align:center;">No standby units currently in reserve.</td></tr>'}
                </table>
            `;
        }
        subArea.innerHTML = html;
    },

    actionReassignBus(busKey) {
        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);
        const bus = fleet.find(b => b.key === busKey) || COMPANY_DB.buses[busKey];
        if (!bus) return alert('Bus not found.');

        const newRoute = document.getElementById('reassign-bus-route')?.value;
        if (!newRoute) return alert('Please select a route.');

        const oldRoute = bus.route;
        bus.route = newRoute;
        bus.status = newRoute === 'Unassigned' ? 'unassigned' : 'assigned';

        // Synchronize with timetable matrices in Scheduling
        this.loadTimetables();
        if (COMPANY_DB.timetables[activeCo]) {
            // Remove from old route
            if (oldRoute && COMPANY_DB.timetables[activeCo][oldRoute]) {
                const oldBuses = COMPANY_DB.timetables[activeCo][oldRoute].buses || [];
                COMPANY_DB.timetables[activeCo][oldRoute].buses = oldBuses.filter(b => b.busId !== bus.id && b.reg !== bus.plate);
            }
            // Add to new route
            if (newRoute !== 'Unassigned' && COMPANY_DB.timetables[activeCo][newRoute]) {
                const newBuses = COMPANY_DB.timetables[activeCo][newRoute].buses || [];
                newBuses.push({
                    busId: bus.id,
                    reg: bus.plate,
                    days: { Sun: true, Mon: true, Tue: true, Wed: true, Thu: true, Fri: true, Sat: true },
                    timelineCount: 2,
                    points: [{ name: "Town", t1: "08:00 AM", t2: "02:00 PM" }],
                    arrival: { t1: "12:00 PM", t2: "06:00 PM" }
                });
                COMPANY_DB.timetables[activeCo][newRoute].buses = newBuses;
            }
            this.persistTimetables();
        }

        this.persistCompanyFleet(activeCo);
        alert(`Bus ${bus.plate} (${bus.id}) reassigned to ${newRoute} successfully!`);
        this.showSection('management');
    },

    actionReassignCrew(busKey) {
        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);
        const bus = fleet.find(b => b.key === busKey) || COMPANY_DB.buses[busKey];
        if (!bus) return alert('Bus not found.');

        const role = document.getElementById('reassign-crew-role')?.value || 'driver';
        if (role === 'driver') {
            const oldDr = bus.driver;
            bus.driver = 'Unassigned';
            bus.driverContact = '';
            alert(`Driver ${oldDr} moved to standby pool.`);
        } else {
            const oldCo = bus.conductor;
            bus.conductor = 'Unassigned';
            bus.conductorContact = '';
            alert(`Conductor ${oldCo} moved to standby pool.`);
        }
        this.persistCompanyFleet(activeCo);
        this.showManageBus(busKey);
    },

    actionReplaceBus(busKey) {
        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);
        const oldBus = fleet.find(b => b.key === busKey) || COMPANY_DB.buses[busKey];
        const newBusKey = document.getElementById('replace-bus-new')?.value;
        const newBus = fleet.find(b => b.key === newBusKey) || COMPANY_DB.buses[newBusKey];

        if (!oldBus || !newBus) return alert('Please select a replacement standby coach.');

        const route = oldBus.route;
        newBus.route = route;
        newBus.status = 'assigned';

        oldBus.route = 'Unassigned';
        oldBus.status = 'unassigned';

        // Transfer crew
        newBus.driver = oldBus.driver;
        newBus.driverContact = oldBus.driverContact;
        newBus.conductor = oldBus.conductor;
        newBus.conductorContact = oldBus.conductorContact;

        oldBus.driver = 'Unassigned';
        oldBus.conductor = 'Unassigned';

        // Synchronize with timetable matrix in Scheduling
        this.loadTimetables();
        if (COMPANY_DB.timetables[activeCo] && COMPANY_DB.timetables[activeCo][route]) {
            const ttBuses = COMPANY_DB.timetables[activeCo][route].buses || [];
            const target = ttBuses.find(b => b.busId === oldBus.id || b.reg === oldBus.plate);
            if (target) {
                target.busId = newBus.id;
                target.reg = newBus.plate;
            } else {
                ttBuses.push({
                    busId: newBus.id,
                    reg: newBus.plate,
                    days: { Sun: true, Mon: true, Tue: true, Wed: true, Thu: true, Fri: true, Sat: true },
                    timelineCount: 2,
                    points: [{ name: "Town", t1: "08:00 AM", t2: "" }],
                    arrival: { t1: "12:00 PM", t2: "" }
                });
            }
            this.persistTimetables();
        }

        this.persistCompanyFleet(activeCo);
        alert(`Coach ${oldBus.plate} successfully replaced with standby coach ${newBus.plate} on ${route}!`);
        this.showSection('management');
    },

    actionRemoveBus(busKey) {
        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);
        const bus = fleet.find(b => b.key === busKey) || COMPANY_DB.buses[busKey];
        if (!bus) return alert('Bus not found.');

        if (confirm(`Are you sure you want to permanently delete coach ${bus.plate} (${bus.id}) from ${activeCo}?`)) {
            const idx = fleet.findIndex(b => b.key === busKey);
            if (idx !== -1) fleet.splice(idx, 1);
            delete COMPANY_DB.buses[busKey];

            // Remove from timetable matrix if assigned
            if (bus.route && bus.route !== 'Unassigned') {
                this.loadTimetables();
                if (COMPANY_DB.timetables[activeCo] && COMPANY_DB.timetables[activeCo][bus.route]) {
                    const ttBuses = COMPANY_DB.timetables[activeCo][bus.route].buses || [];
                    COMPANY_DB.timetables[activeCo][bus.route].buses = ttBuses.filter(b => b.busId !== bus.id && b.reg !== bus.plate);
                    this.persistTimetables();
                }
            }

            this.persistCompanyFleet(activeCo);
            alert('Coach removed from fleet and timetable directory.');
            this.showSection('management');
        }
    },

    saveBusDetails(existingKey) {
        const activeCo = this.getActiveCompany();
        const fleet = this.getCompanyFleet(activeCo);

        const id = document.getElementById('mng-bus-id')?.value.trim();
        const plate = document.getElementById('mng-bus-plate')?.value.trim();
        const makeModel = document.getElementById('mng-bus-make')?.value.trim() || 'Coach Standard';
        const route = document.getElementById('mng-bus-route')?.value.trim() || 'Unassigned';
        const drName = document.getElementById('mng-dr-name')?.value.trim() || 'Unassigned';
        const drNID = document.getElementById('mng-dr-nid')?.value.trim() || '';
        const drContact = document.getElementById('mng-dr-contact')?.value.trim() || '';
        const coName = document.getElementById('mng-co-name')?.value.trim() || 'Unassigned';
        const coNID = document.getElementById('mng-co-nid')?.value.trim() || '';
        const coContact = document.getElementById('mng-co-contact')?.value.trim() || '';

        if (!id || !plate) return alert('Bus ID and Number Plate are required.');

        let make = makeModel.split(' ')[0] || 'Coach';
        let model = makeModel.substring(make.length).trim() || 'Standard';

        const busKey = existingKey || `${route}::${id}`;

        let busItem = fleet.find(b => b.key === busKey);
        if (!busItem) {
            busItem = { key: busKey, company: activeCo };
            fleet.push(busItem);
        }

        busItem.id = id;
        busItem.plate = plate;
        busItem.make = make;
        busItem.model = model;
        busItem.route = route;
        busItem.driver = drName;
        busItem.driverNationalId = drNID;
        busItem.driverContact = drContact;
        busItem.conductor = coName;
        busItem.conductorNationalId = coNID;
        busItem.conductorContact = coContact;
        busItem.status = route === 'Unassigned' ? 'unassigned' : 'assigned';

        COMPANY_DB.buses[busKey] = busItem;

        // Synchronize to timetable in Scheduling section
        if (route && route !== 'Unassigned') {
            this.loadTimetables();
            if (!COMPANY_DB.timetables[activeCo]) COMPANY_DB.timetables[activeCo] = {};
            if (!COMPANY_DB.timetables[activeCo][route]) {
                const allRoutes = this.getCompanyRoutes(activeCo);
                const rInfo = allRoutes.find(r => r.routeKey === route) || { routeKey: route, start: route.split(' to ')[0], dest: route.split(' to ')[1] };
                this.getOrGenerateRouteTimetable(activeCo, rInfo);
            }
            if (COMPANY_DB.timetables[activeCo][route]) {
                const ttBuses = COMPANY_DB.timetables[activeCo][route].buses || [];
                const existingInTt = ttBuses.find(b => b.busId === id || b.reg === plate);
                if (existingInTt) {
                    existingInTt.busId = id;
                    existingInTt.reg = plate;
                } else {
                    ttBuses.push({
                        busId: id,
                        reg: plate,
                        days: { Sun: true, Mon: true, Tue: true, Wed: true, Thu: true, Fri: true, Sat: true },
                        timelineCount: 2,
                        points: [{ name: "Town", t1: "08:00 AM", t2: "02:00 PM" }],
                        arrival: { t1: "12:00 PM", t2: "06:00 PM" }
                    });
                }
                this.persistTimetables();
            }
        }

        this.persistCompanyFleet(activeCo);
        alert(`Bus ${plate} (${id}) and operator details saved successfully!`);
        this.showSection('management');
    },

    showMonitoringTab(tabId) {
        if (typeof app !== 'undefined' && app.triggerProgressBar) {
            app.triggerProgressBar(260);
        }
        const subArea = document.getElementById('monitoring-sub-area');
        if (!subArea) return;

        if (tabId === 'ticket-sales') {
            const activeCo = this.getActiveCompany ? this.getActiveCompany() : 'Inter Africa';
            const coLower = (activeCo || '').toLowerCase();
            const matchCo = (c) => {
                const cl = String(c || '').toLowerCase();
                return cl === coLower || (coLower.includes('cag') && cl.includes('cag')) || (coLower.includes('inter africa') && cl.includes('inter africa'));
            };
            let liveTicketRev = 0, liveTicketCount = 0, cancelledCount = 0, resaleCount = 0;
            let liveParcelRev = 0, liveParcelCount = 0;
            let liveHireRev = 0, liveHireCount = 0;
            try {
                const bookings = JSON.parse(localStorage.getItem('travelwise_v3_bookings') || '[]');
                bookings.forEach(b => {
                    if (!matchCo(b.coach)) return;
                    if (b.status === 'Cancelled') {
                        cancelledCount++;
                    } else {
                        liveTicketCount++;
                        liveTicketRev += Number(b.totalPaid || 0);
                        if (b.transferredFrom) resaleCount++;
                    }
                });
                const parcels = JSON.parse(localStorage.getItem('travelwise_v3_parcels') || '[]');
                parcels.forEach(p => {
                    if (matchCo(p.coach) && p.status !== 'Cancelled') {
                        liveParcelCount++;
                        liveParcelRev += Number(p.totalFee || 0);
                    }
                });
                const hires = JSON.parse(localStorage.getItem('travelwise_v3_private_hires') || '[]');
                hires.forEach(h => {
                    if (matchCo(h.preferredCompany) && h.status !== 'Cancelled') {
                        liveHireCount++;
                        liveHireRev += Number(h.estimatedQuote || 0);
                    }
                });
            } catch (e) {}

            // Generate last 7 dates
            let dateButtons = '';
            for(let i=0; i<7; i++) {
                let d = new Date();
                d.setDate(d.getDate() - i);
                let dateStr = d.toISOString().split('T')[0];
                dateButtons += `<button class="btn-primary" style="background:#34495e; padding:5px 10px; font-size:12px; margin-right:5px; margin-bottom:5px;" onclick="companyApp.loadTicketSalesDate('${dateStr}')">${i===0 ? 'Today' : dateStr}</button>`;
            }

            subArea.innerHTML = `
                <h4 style="color:#2ecc71; margin-top:0;">Daily Ticket Sales & Live Platform Ledger (${activeCo})</h4>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; margin-bottom:15px;">
                    <div style="background:rgba(46,204,113,0.12); border:1px solid #2ecc71; border-radius:8px; padding:12px;">
                        <div style="font-size:11px; color:#a7f3d0; font-weight:700;">LIVE PASSENGER TICKETS</div>
                        <div style="font-size:20px; font-weight:900; color:#fff; margin-top:2px;">$${liveTicketRev.toFixed(2)}</div>
                        <div style="font-size:11px; color:#cbd5e1;">${liveTicketCount} Active • ${cancelledCount} Cancelled • ${resaleCount} Resold ($0 loss)</div>
                    </div>
                    <div style="background:rgba(52,152,219,0.12); border:1px solid #3498db; border-radius:8px; padding:12px;">
                        <div style="font-size:11px; color:#bae6fd; font-weight:700;">PARCEL WAYBILLS</div>
                        <div style="font-size:20px; font-weight:900; color:#fff; margin-top:2px;">$${liveParcelRev.toFixed(2)}</div>
                        <div style="font-size:11px; color:#cbd5e1;">${liveParcelCount} Dispatched Waybills</div>
                    </div>
                    <div style="background:rgba(243,156,18,0.12); border:1px solid #f39c12; border-radius:8px; padding:12px;">
                        <div style="font-size:11px; color:#fde68a; font-weight:700;">PRIVATE HIRE CHARTERS</div>
                        <div style="font-size:20px; font-weight:900; color:#fff; margin-top:2px;">$${liveHireRev.toFixed(2)}</div>
                        <div style="font-size:11px; color:#cbd5e1;">${liveHireCount} Charter Bookings</div>
                    </div>
                </div>
                <div style="background:rgba(255,255,255,0.05); padding:10px; border-radius:5px; margin-bottom:15px; border:1px solid #444;">
                    <canvas id="ticketSalesChart" style="width:100%; height:250px;"></canvas>
                </div>
                
                <h5 style="color:#aaa; margin-bottom:10px;">Filter by Date:</h5>
                <div style="display:flex; flex-wrap:wrap; margin-bottom:20px;"> ${dateButtons}
                </div>
                
                <div id="ticket-sales-date-area">
                    <p style="color:#aaa;">Select a date to view sales per route.</p>
                </div>
            `;
            
            setTimeout(() => this.renderTicketSalesChart(), 100);

        } else if (tabId === 'current-journeys') {
            let activeRoutesHTML = '';
            
            // Collect routes and active buses
            if (typeof LOCAL_DB !== 'undefined') {
                Object.keys(LOCAL_DB).forEach(start => {
                    Object.keys(LOCAL_DB[start].destinations || {}).forEach(dest => {
                        let routeName = `${start} to ${dest}`;
                        let activeBuses = Object.values(COMPANY_DB.buses).filter(b => b.route === routeName);
                        
                        if (activeBuses.length === 0) {
                            activeRoutesHTML += `
                                <div style="margin-bottom:15px; padding:10px; background:rgba(0,0,0,0.2); border-left:3px solid #7f8c8d;">
                                    <strong style="color:#f39c12;">${routeName}</strong>
                                    <p style="color:#aaa; font-size:12px; margin:5px 0 0 0;">No current journey on this route</p>
                                </div>
                            `;
                        } else {
                            let busesRows = activeBuses.map(b => {
                                let ops = Object.values(COMPANY_DB.operators).filter(o => o.assignedBus === b.id).map(o => o.name).join(', ');
                                return `
                                    <tr style="border-bottom:1px solid #444;">
                                        <td style="padding:10px; font-size:12px;">${b.id} (${b.plate})</td>
                                        <td style="font-size:12px;">Operators: ${ops || 'None'}</td>
                                        <td style="text-align:right;">
                                            <button class="btn-primary" style="background:#e74c3c; font-size:12px; padding:5px 10px;" onclick="companyApp.showLiveJourneyMap('${b.id}')">View Live Journey</button>
                                        </td>
                                    </tr>
                                `;
                            }).join('');
                            
                            activeRoutesHTML += `
                                <div style="margin-bottom:15px; background:rgba(0,0,0,0.2); border:1px solid #444; border-radius:5px; overflow:hidden;">
                                    <div style="background:rgba(0,0,0,0.4); padding:10px; border-bottom:1px solid #444;">
                                        <strong style="color:#f39c12;">${routeName}</strong>
                                    </div>
                                    <table style="width:100%; border-collapse:collapse; color:white; text-align:left;"> ${busesRows}
                                    </table>
                                </div>
                            `;
                        }
                    });
                });
            }

            subArea.innerHTML = `
                <h4 style="color:#2ecc71; margin-top:0;">Live Journeys</h4> ${activeRoutesHTML}
            `;
        }
    },
    
    loadTicketSalesDate(dateStr) {
        const dateArea = document.getElementById('ticket-sales-date-area');
        if (!dateArea) return;
        
        let routesHTML = '';
        if (typeof LOCAL_DB !== 'undefined') {
            Object.keys(LOCAL_DB).forEach(start => {
                Object.keys(LOCAL_DB[start].destinations || {}).forEach(dest => {
                    let routeName = `${start} to ${dest}`;
                    let activeBuses = Object.values(COMPANY_DB.buses).filter(b => b.route === routeName);
                    
                    let busRows = activeBuses.map(b => {
                        return `
                            <tr>
                                <td style="padding:10px; font-size:12px; border-bottom:1px solid #444;">${b.plate}</td>
                                <td style="padding:10px; font-size:12px; border-bottom:1px solid #444;">14:00 (Scheduled)</td>
                                <td style="padding:10px; text-align:right; border-bottom:1px solid #444;">
                                    <button class="btn-primary" style="background:#f39c12; font-size:12px; padding:5px 10px;" onclick="companyApp.showBusTicketSales('${b.id}', '${routeName}', '${dateStr}')">View Ticket Sales</button>
                                </td>
                            </tr>
                        `;
                    }).join('');

                    if (busRows) {
                        routesHTML += `
                            <div style="margin-bottom:15px; background:rgba(0,0,0,0.2); border:1px solid #444; border-radius:5px;">
                                <div style="display:flex; justify-content:space-between; padding:10px; background:rgba(0,0,0,0.4); border-bottom:1px solid #444;">
                                    <strong style="color:#f39c12;">${routeName}</strong>
                                    <span style="color:#2ecc71; font-weight:bold;">Total: $450 (45 Tickets)</span>
                                </div>
                                <table style="width:100%; border-collapse:collapse; color:white; text-align:left;"> ${busRows}
                                </table>
                            </div>
                        `;
                    }
                });
            });
        }
        
        dateArea.innerHTML = `
            <h5 style="color:#3498db; margin-top:0;">Sales for ${dateStr}</h5> ${routesHTML || '<p style="color:#aaa;">No scheduled buses found for this date.</p>'}
        `;
    },
    
    showBusTicketSales(busId, route, dateStr) {
        const subArea = document.getElementById('monitoring-sub-area');
        if (!subArea) return;
        
        let bus = COMPANY_DB.buses[busId];
        
        // Generate mock seat map (10 rows of 4 seats)
        let seatsHTML = '';
        let totalSold = 0;
        for (let i = 0; i < 40; i++) {
            let isBooked = Math.random() > 0.4; // 60% booked
            if(isBooked) totalSold++;
            let bgColor = isBooked ? '#2ecc71' : '#7f8c8d'; // green or grey
            seatsHTML += `
                <div style="width:30px; height:30px; background:${bgColor}; border-radius:4px; display:flex; align-items:center; justify-content:center; font-size:10px; color:white;"> ${i+1}
                </div>
            `;
            // Add aisle space
            if ((i + 1) % 4 === 2) seatsHTML += `<div style="width:20px;"></div>`;
        }
        
        let grossSales = totalSold * 15; // mock $15 per ticket
        let commission = grossSales * 0.05; // 5%
        
        subArea.innerHTML = `
            <h4 style="color:#3498db; margin-top:0;">Ticket Sales: ${bus.plate}</h4>
            <p style="color:#aaa; font-size:12px; margin-top:-10px;">${route} | ${dateStr}</p>
            
            <div style="display:flex; gap:20px; flex-wrap:wrap;">
                <!-- Seat Map -->
                <div style="background:rgba(0,0,0,0.3); padding:20px; border-radius:5px; border:1px solid #444;">
                    <h5 style="color:#f39c12; margin-top:0; text-align:center;">Seat Arrangement</h5>
                    <div style="display:flex; gap:15px; justify-content:center; margin-bottom:15px;">
                        <div style="display:flex; align-items:center; gap:5px; font-size:12px;"><div style="width:15px; height:15px; background:#7f8c8d; border-radius:3px;"></div> Available</div>
                        <div style="display:flex; align-items:center; gap:5px; font-size:12px;"><div style="width:15px; height:15px; background:#2ecc71; border-radius:3px;"></div> Booked</div>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; width:150px; gap:5px; margin:0 auto;"> ${seatsHTML}
                    </div>
                </div>
                
                <!-- Summary -->
                <div style="flex:1; background:rgba(0,0,0,0.3); padding:20px; border-radius:5px; border:1px solid #444; min-width:250px;">
                    <h5 style="color:#f39c12; margin-top:0;">Sales Summary</h5>
                    <ul style="color:#ccc; font-size:14px; line-height:1.8; padding-left:20px;">
                        <li>Destination 1 (Midpoint) - ${Math.floor(totalSold/3)} tickets - $${Math.floor(totalSold/3)*10}</li>
                        <li>Final Destination - ${totalSold - Math.floor(totalSold/3)} tickets - $${(totalSold - Math.floor(totalSold/3))*15}</li>
                    </ul>
                    <hr style="border:0; border-top:1px solid #555; margin:15px 0;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span style="color:#aaa;">Total Tickets Sold:</span>
                        <strong style="color:white;">${totalSold} / 40</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span style="color:#aaa;">Gross Sales:</span>
                        <strong style="color:#2ecc71;">$${grossSales.toFixed(2)}</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:15px;">
                        <span style="color:#aaa;">TravelWise Commission (5%):</span>
                        <strong style="color:#e74c3c;">-$${commission.toFixed(2)}</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:18px;">
                        <span style="color:white;">Net Revenue:</span>
                        <strong style="color:#3498db;">$${(grossSales - commission).toFixed(2)}</strong>
                    </div>
                </div>
            </div>
            
            <button class="btn-primary" style="background:#34495e; margin-top:20px;" onclick="companyApp.showMonitoringTab('ticket-sales')">← Done</button>
        `;
    },
    
    renderTicketSalesChart() {
        const ctx = document.getElementById('ticketSalesChart');
        if (!ctx || typeof Chart === 'undefined') return;
        
        // Mock data
        const labels = ['Harare-Masvingo', 'Harare-Bulawayo', 'Bulawayo-Vic Falls', 'Mutare-Harare'];
        const data = [450, 800, 350, 600];
        
        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Daily Ticket Sales ($)',
                    data: data,
                    backgroundColor: 'rgba(46, 204, 113, 0.6)',
                    borderColor: 'rgba(46, 204, 113, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, grid: {color: 'rgba(255,255,255,0.1)'}, ticks: {color:'#ccc'} },
                    x: { grid: {color: 'rgba(255,255,255,0.1)'}, ticks: {color:'#ccc'} }
                },
                plugins: {
                    legend: { labels: { color: 'white' } }
                }
            }
        });
    },
    
    showLiveJourneyMap(busId) {
        const subArea = document.getElementById('monitoring-sub-area');
        if (!subArea) return;
        
        let bus = COMPANY_DB.buses[busId] || { plate: busId, route: 'Harare to Bulawayo' };
        
        subArea.innerHTML = `
            <button class="btn-back" onclick="companyApp.showMonitoringTab('current-journeys')">← Back</button>
            <h4 style="color:#3498db;">Live Journey: ${bus.plate} (${busId})</h4>
            <p style="color:#aaa; font-size:12px; margin-top:-10px;">Route: ${bus.route}</p>
            
            <div id="company-live-journey-map" style="width: 100%; height: 400px; border-radius: 10px; overflow: hidden; border: 2px solid #00828a; background:#08283d;"></div>
            
            <p style="text-align:center; font-size:12px; color:#7f8c8d; margin-top:10px;"> Bus is currently transmitting live GPS telemetry along ${bus.route}...
            </p>
        `;

        if (typeof L !== 'undefined') {
            setTimeout(() => {
                const mapEl = document.getElementById('company-live-journey-map');
                if (!mapEl) return;
                const liveMap = L.map('company-live-journey-map').setView([-18.92, 29.82], 7);
                const googleStreets = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
                    attribution: '© Google Maps',
                    subdomains: ['0', '1', '2', '3'],
                    maxZoom: 20
                }).addTo(liveMap);
                const esriWorldStreet = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{x}/{y}', {
                    attribution: 'Tiles © Esri',
                    maxZoom: 19
                });
                const googleHybrid = L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
                    attribution: '© Google Maps Satellite',
                    subdomains: ['0', '1', '2', '3'],
                    maxZoom: 20
                });
                L.control.layers({
                    ' Google Maps Road': googleStreets,
                    ' Esri Highway Map': esriWorldStreet,
                    ' Google Maps Hybrid': googleHybrid
                }, null, { position: 'topright', collapsed: true }).addTo(liveMap);

                const busMarker = L.circleMarker([-18.92, 29.82], {
                    color: '#ffffff',
                    fillColor: '#10b981',
                    fillOpacity: 1,
                    radius: 9,
                    weight: 2.5
                }).addTo(liveMap);
                busMarker.bindTooltip(` ${bus.plate} • En Route (${bus.route})`, { permanent: true, direction: 'top', className: 'via-label', offset: [0, -8] });
                liveMap.invalidateSize();
            }, 80);
        }
    }
};

if (typeof window !== 'undefined') window.formatFleetId = companyApp.formatFleetId.bind(companyApp);
if (typeof global !== 'undefined') global.formatFleetId = companyApp.formatFleetId.bind(companyApp);
