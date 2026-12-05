var USERS_KEY = (typeof USERS_KEY !== 'undefined') ? USERS_KEY : 'travelwise_v3_users';
var AUTH_KEY = (typeof AUTH_KEY !== 'undefined') ? AUTH_KEY : 'travelwise_v3_session';

const authApp = {
    currentUser: null,
    registrationData: {},

    init() {
        this.initializeDB();
        const activeSession = localStorage.getItem(AUTH_KEY);
        if (!activeSession) {
            document.getElementById('auth-modal').classList.remove('hidden');
            document.getElementById('traveler-bottom-nav')?.classList.add('hidden');
            this.showSection('login');
        } else {
            this.currentUser = JSON.parse(activeSession);
            // Hotfix: Force the name update for the active session
            if (this.currentUser.username === 'bus_demo' && this.currentUser.name === 'Eagle Liners') {
                this.currentUser.name = 'Eagle Liner';
                localStorage.setItem(AUTH_KEY, JSON.stringify(this.currentUser));
            }
            if (typeof companyApp !== 'undefined') {
                companyApp.setAdminDelegatedMode(false);
                companyApp._activeCompanyOverride = null;
            }
            if (this.currentUser.role === 'Admin') {
                app.showScreen('admin-dashboard-screen');
            } else if (this.currentUser.role === 'Bus Company') {
                app.showScreen('company-dashboard-screen');
            } else if (this.currentUser.role === 'Bus Operator' || this.currentUser.role === 'Driver' || this.currentUser.role === 'Conductor' || this.currentUser.assignedBus) {
                app.showScreen('operator-dashboard-screen');
                this.renderOperatorDashboard();
            } else {
                app.showScreen('home-screen');
            }
            // Show appropriate navbar options based on role
            this.updateNavbar();
        }
    },

    initializeDB() {
        let usersStr = localStorage.getItem(USERS_KEY);
        let usersDB = usersStr ? JSON.parse(usersStr) : {};
        
        let needsUpdate = false;
        if (!usersDB["CTA-00488A"]) {
            usersDB["CTA-00488A"] = {
                id: "CTA-00488A",
                username: "CTA-00488A",
                password: "Citadel@25",
                role: "Admin",
                name: "Master Admin"
            };
            needsUpdate = true;
        }

        // Default credentials for all bus companies individually
        const defaultCompanyAccounts = [
            { id: "CT-IA-009876", username: "inter_africa", name: "Inter Africa", password: "password123", role: "Bus Company" },
            { id: "CT-EL-001234", username: "eagle_liner", name: "Eagle Liner", password: "password123", role: "Bus Company" },
            { id: "CT-MB-002345", username: "mukumba_brothers", name: "Mukumba Brothers", password: "password123", role: "Bus Company" },
            { id: "CT-CG-003456", username: "cag_tours", name: "CAG Tours", password: "password123", role: "Bus Company" },
            { id: "CT-CL-004567", username: "city_link", name: "City Link", password: "password123", role: "Bus Company" },
            { id: "CT-ZP-005678", username: "zupco", name: "ZUPCO", password: "password123", role: "Bus Company" },
            { id: "CT-SC-006789", username: "stallion_cruise", name: "Stallion Cruise", password: "password123", role: "Bus Company" },
            { id: "CT-RT-007890", username: "rimbi_tours", name: "Rimbi Tours", password: "password123", role: "Bus Company" },
            { id: "CT-IC-008901", username: "intercape", name: "Intercape", password: "password123", role: "Bus Company" },
            { id: "CT-GH-009012", username: "greyhound", name: "Greyhound", password: "password123", role: "Bus Company" },
            { id: "CT-LM-001023", username: "local_minibus", name: "Local Minibus", password: "password123", role: "Bus Company" }
        ];

        defaultCompanyAccounts.forEach(acc => {
            if (!usersDB[acc.username] || !usersDB[acc.id] || (acc.username === 'eagle_liner' && usersDB[acc.username]?.name === 'Eagle Liners')) {
                usersDB[acc.username] = acc;
                usersDB[acc.id] = acc;
                needsUpdate = true;
            }
        });

        // Legacy / demo alias for Eagle Liner
        if (!usersDB["bus_demo"] || usersDB["bus_demo"].name === "Eagle Liners") {
            const eagleAccount = usersDB["eagle_liner"] || defaultCompanyAccounts[1];
            usersDB["bus_demo"] = { ...eagleAccount, username: "bus_demo" };
            needsUpdate = true;
        }

        // Auto-seed user logins for any registered companies in travelwise_v3_companies
        try {
            const raw = localStorage.getItem('travelwise_v3_companies');
            if (raw) {
                const parsed = JSON.parse(raw);
                Object.values(parsed).forEach(co => {
                    if (co && co.name) {
                        const slug = co.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
                        if (slug && !usersDB[slug]) {
                            const newAcc = {
                                id: co.id || `CT-${slug.substring(0, 4).toUpperCase()}-001`,
                                username: slug,
                                password: "password123",
                                role: "Bus Company",
                                name: co.name
                            };
                            usersDB[slug] = newAcc;
                            usersDB[newAcc.id] = newAcc;
                            needsUpdate = true;
                        }
                    }
                });
            }
        } catch (e) {}

        // Seed default Traveler for demonstration
        if (!usersDB["traveler_demo"]) {
            const demoTraveler = {
                id: "CT01-7788TD",
                username: "traveler_demo",
                password: "password123",
                role: "Traveler",
                name: "Demo Traveler",
                fname: "Demo",
                lname: "Traveler",
                email: "traveler@example.com",
                phone: "+263771000000"
            };
            usersDB["traveler_demo"] = demoTraveler;
            usersDB["CT01-7788TD"] = demoTraveler;
            needsUpdate = true;
        }

        // Seed default Bus Operator: Joseph Mpofu (Inter Africa, Bus IA-D038-CT)
        if (!usersDB["22357183W21-IA-D038-CT"]) {
            const josephMpofu = {
                id: "22357183W21-IA-D038-CT",
                username: "22357183W21-IA-D038-CT",
                password: "password123",
                nationalId: "22357183W21",
                busId: "IA-D038-CT",
                assignedBus: "IA-D038-CT",
                coach: "Inter Africa",
                company: "Inter Africa",
                role: "Bus Operator",
                designation: "Driver",
                name: "Joseph Mpofu",
                fname: "Joseph",
                lname: "Mpofu",
                phone: "+263773123456",
                email: "joseph.mpofu@interafrica.co.zw",
                status: "Active"
            };
            usersDB[josephMpofu.id] = josephMpofu;
            usersDB["joseph_mpofu"] = josephMpofu;
            needsUpdate = true;
        }

        // Seed default Bus Operator: John Driver (Inter Africa, Bus IA-D001-CT)
        if (!usersDB["63124589X04-IA-D001-CT"]) {
            const johnDriver = {
                id: "63124589X04-IA-D001-CT",
                username: "63124589X04-IA-D001-CT",
                password: "password123",
                nationalId: "63124589X04",
                busId: "IA-D001-CT",
                assignedBus: "IA-D001-CT",
                coach: "Inter Africa",
                company: "Inter Africa",
                role: "Bus Operator",
                designation: "Driver",
                name: "John Driver",
                fname: "John",
                lname: "Driver",
                phone: "+263772123456",
                status: "Active"
            };
            usersDB[johnDriver.id] = johnDriver;
            usersDB["john_d"] = johnDriver;
            needsUpdate = true;
        }

        if (needsUpdate) {
            localStorage.setItem(USERS_KEY, JSON.stringify(usersDB));
        }
    },

    getUsers() {
        return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
    },

    saveUser(user) {
        const users = this.getUsers();
        users[user.id] = user;
        users[user.username] = user; // allow login by username too
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    },

    showSection(sectionId) {
        document.getElementById('traveler-bottom-nav')?.classList.add('hidden');
        const sections = [
            'login', 'forgot-password', 'register-personal', 'register-role',
            'register-traveler', 'register-operator', 'register-company', 'register-agreement'
        ];
        sections.forEach(sec => {
            document.getElementById(`auth-${sec}-section`).classList.add('hidden');
        });
        document.getElementById(`auth-${sectionId}-section`).classList.remove('hidden');
    },

    login() {
        const identifier = document.getElementById('login-username').value.trim();
        const pass = document.getElementById('login-password').value;
        if (!identifier || !pass) return app.showToast('Please enter username and password', true);

        const users = this.getUsers();
        const user = users[identifier];

        if (!user || user.password !== pass) {
            return app.showToast('Invalid credentials', true);
        }

        // Login success
        this.currentUser = user;
        localStorage.setItem(AUTH_KEY, JSON.stringify(user));
        document.getElementById('auth-modal').classList.add('hidden');
        if (typeof companyApp !== 'undefined') {
            companyApp.setAdminDelegatedMode(false);
            companyApp._activeCompanyOverride = null;
        }
        if (user.role === 'Admin') {
            app.showScreen('admin-dashboard-screen');
        } else if (user.role === 'Bus Company') {
            app.showScreen('company-dashboard-screen');
            if (typeof companyApp !== 'undefined') {
                companyApp.showSection('scheduling');
            }
        } else if (user.role === 'Bus Operator' || user.role === 'Driver' || user.role === 'Conductor' || user.assignedBus || user.busId) {
            app.showScreen('operator-dashboard-screen');
            this.renderOperatorDashboard();
        } else {
            app.showScreen('home-screen');
            if (typeof travelerApp !== 'undefined' && travelerApp.onUserLogin) {
                travelerApp.onUserLogin();
            }
        }
        this.updateNavbar();
        app.showToast(`Welcome back, ${user.name || user.username}!`);
    },

    logout() {
        localStorage.removeItem(AUTH_KEY);
        this.currentUser = null;
        if (typeof companyApp !== 'undefined') {
            companyApp.setAdminDelegatedMode(false);
            companyApp._activeCompanyOverride = null;
        }
        document.getElementById('traveler-bottom-nav')?.classList.add('hidden');
        this.updateNavbar();
        app.showScreen('home-screen'); // hide admin screen if open
        document.getElementById('auth-modal').classList.remove('hidden');
        this.showSection('login');
    },

    updateNavbar() {
        const navLinks = document.querySelector('.nav-links');
        if (!navLinks) return;
        if (!this.currentUser) {
            navLinks.innerHTML = '';
            return;
        }

        let linksHTML = '<div class="hill-nav-primary">';

        if (this.currentUser.role === 'Admin') {
            linksHTML += `
                <button class="hill-nav-link" onclick="app.showScreen('admin-dashboard-screen')">CONTROL CENTER</button>
                <button class="hill-nav-link" onclick="app.showScreen('admin-company-management-screen')">COMPANIES</button>
                <button class="hill-nav-link" onclick="app.showScreen('admin-database-screen')">MASTER LEDGER</button>
                <button class="hill-nav-link" onclick="app.showScreen('admin-financials-screen')">FINANCIALS</button>
                <button class="hill-nav-link" onclick="app.showScreen('admin-booking-support-screen')">SUPPORT</button>
                <button class="hill-nav-link" onclick="app.showScreen('admin-security-screen')">SECURITY</button>
            `;
        } else if (this.currentUser.role === 'Bus Company') {
            linksHTML += `
                <button class="hill-nav-link" onclick="app.showScreen('company-dashboard-screen')">OVERVIEW</button>
                <button class="hill-nav-link" onclick="app.showScreen('company-dashboard-screen'); companyApp.showSection('scheduling')">SCHEDULING</button>
                <button class="hill-nav-link" onclick="app.showScreen('company-dashboard-screen'); companyApp.showSection('prices')">TARIFFS</button>
                <button class="hill-nav-link" onclick="app.showScreen('company-dashboard-screen'); companyApp.showSection('management')">FLEET</button>
                <button class="hill-nav-link" onclick="app.showScreen('company-dashboard-screen'); companyApp.showSection('monitoring')">MONITORING</button>
                <button class="hill-nav-link" onclick="app.showScreen('company-dashboard-screen'); companyApp.showSection('private-hire')">CHARTERS</button>
                <button class="hill-nav-link" onclick="app.showScreen('company-dashboard-screen'); companyApp.showSection('social')">COMMS</button>
            `;
        } else if (this.currentUser.role === 'Bus Operator' || this.currentUser.role === 'Driver' || this.currentUser.role === 'Conductor' || this.currentUser.assignedBus || this.currentUser.busId) {
            const busTag = this.currentUser.assignedBus || this.currentUser.busId || 'Bus Operations';
            linksHTML += `
                <button class="hill-nav-link hill-nav-active" onclick="app.showScreen('operator-dashboard-screen')">OPERATOR CONSOLE (${busTag})</button>
            `;
        } else {
            // General Traveller: Authentic Hill Helicopters Full-Width Visual Mega-Menu Navigation
            const chevDown = `<svg class="hill-nav-caret" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6L8 10.5L12.5 6"/></svg>`;
            linksHTML += `
                <div class="hill-mega-item">
                    <button type="button" class="hill-nav-link"><span>JOURNEYS</span>${chevDown}</button>
                    <div class="hill-mega-panel">
                        <div class="hill-mega-inner">
                            <div class="hill-mega-visual-grid">
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.openNewJourney()">
                                    <img src="assets/hill_tile_interior.jpg" alt="New Journey" class="hill-mega-thumb">
                                    <span>NEW JOURNEY</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.openScheduledJourneys()">
                                    <img src="assets/hill_hero_coach.jpg" alt="Scheduled Journeys" class="hill-mega-thumb">
                                    <span>SCHEDULED JOURNEYS</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.openCurrentJourney()">
                                    <img src="assets/hill_tile_cockpit.jpg" alt="Active Journey" class="hill-mega-thumb">
                                    <span>ACTIVE JOURNEY</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.openPriceAndSchedules()">
                                    <img src="assets/hill_tile_logistics.jpg" alt="Price Listings and Bus Schedules" class="hill-mega-thumb">
                                    <span>PRICE LISTINGS &amp; SCHEDULES</span>
                                </button>
                            </div>
                            <div class="hill-mega-side-links">
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.navigateBottomTab('map')">ROUTE NETWORK MAP</button>
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.openTravelHistory()">TRAVEL HISTORY</button>
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.navigateBottomTab('emergency')">EMERGENCY CONTACTS</button>
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.navigateBottomTab('search')">GLOBAL SEARCH</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="hill-mega-item">
                    <button type="button" class="hill-nav-link"><span>SERVICES</span>${chevDown}</button>
                    <div class="hill-mega-panel">
                        <div class="hill-mega-inner">
                            <div class="hill-mega-visual-grid">
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.openSendParcel()">
                                    <img src="assets/hill_tile_logistics.jpg" alt="Send Parcel" class="hill-mega-thumb">
                                    <span>SEND PARCEL</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.openPrivateHire(true)">
                                    <img src="assets/hill_hero_coach.jpg" alt="Private Hire" class="hill-mega-thumb">
                                    <span>PRIVATE HIRE</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.openTicketResale()">
                                    <img src="assets/hill_tile_interior.jpg" alt="Ticket Resale" class="hill-mega-thumb">
                                    <span>TICKET RESALE</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.navigateBottomTab('chat')">
                                    <img src="assets/hill_tile_cockpit.jpg" alt="Traveler Pulse" class="hill-mega-thumb">
                                    <span>TRAVELER PULSE &amp; CHAT</span>
                                </button>
                            </div>
                            <div class="hill-mega-side-links">
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.openRescheduling()">RESCHEDULING</button>
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.openCancellationRefund()">CANCELLATION &amp; REFUNDS</button>
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.openAccountSettings('notifications')">ALERTS &amp; NOTIFICATIONS</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="hill-mega-item">
                    <button type="button" class="hill-nav-link"><span>NETWORK</span>${chevDown}</button>
                    <div class="hill-mega-panel">
                        <div class="hill-mega-inner">
                            <div class="hill-mega-visual-grid">
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.navigateBottomTab('map')">
                                    <img src="assets/hill_tile_cockpit.jpg" alt="Route Network Map" class="hill-mega-thumb">
                                    <span>ROUTE NETWORK MAP</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.openTravelHistory()">
                                    <img src="assets/hill_hero_coach.jpg" alt="Travel History" class="hill-mega-thumb">
                                    <span>TRAVEL HISTORY</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.navigateBottomTab('chat')">
                                    <img src="assets/hill_tile_interior.jpg" alt="Traveler Pulse and Chat" class="hill-mega-thumb">
                                    <span>TRAVELER PULSE &amp; CHAT</span>
                                </button>
                                <button type="button" class="hill-mega-visual-card" onclick="travelerApp.navigateBottomTab('emergency')">
                                    <img src="assets/hill_tile_logistics.jpg" alt="Emergency Contacts" class="hill-mega-thumb">
                                    <span>EMERGENCY CONTACTS</span>
                                </button>
                            </div>
                            <div class="hill-mega-side-links">
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.toggleNetworkRegion()">SWITCH LOCAL / CROSS-BORDER</button>
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.navigateBottomTab('search')">GLOBAL SEARCH</button>
                                <button type="button" class="hill-mega-side-btn" onclick="travelerApp.openPriceAndSchedules()">CORRIDOR TIMETABLES</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        linksHTML += '</div>';

        const isTraveler = this.currentUser.role === 'Traveler' || (!this.currentUser.role && !this.currentUser.assignedBus && !this.currentUser.busId && this.currentUser.username !== 'admin');
        linksHTML += '<div class="hill-nav-right">';
        if (isTraveler) {
            linksHTML += `<button type="button" class="hill-nav-link" onclick="travelerApp.openAccountSettings('profile')">ACCOUNT</button>`;
            linksHTML += `<button type="button" class="hill-nav-cta-box" onclick="travelerApp.openNewJourney()">PLAN JOURNEY</button>`;
        }
        linksHTML += `<button type="button" class="hill-nav-signout" onclick="authApp.logout()">SIGN OUT</button>`;
        linksHTML += '</div>';

        navLinks.innerHTML = linksHTML;
    },

    resetPassword() {
        const username = document.getElementById('forgot-username').value.trim();
        if(!username) return app.showToast('Please enter a username', true);
        
        const users = this.getUsers();
        if (users[username]) {
            app.showToast('A password reset link has been sent to your registered email/phone.');
            this.showSection('login');
        } else {
            app.showToast('User not found.', true);
        }
    },

    // --- REGISTRATION FLOW ---

    validatePersonalAndProceed() {
        const fname = document.getElementById('reg-firstname').value.trim();
        const lname = document.getElementById('reg-lastname').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();

        if (!fname || !lname || (!email && !phone)) {
            return app.showToast('Name and at least one contact method (email/phone) required.', true);
        }

        this.registrationData = {
            fname, lname,
            dob: document.getElementById('reg-dob').value,
            gender: document.getElementById('reg-gender').value,
            title: document.getElementById('reg-title').value,
            accessibility: document.getElementById('reg-accessibility').value,
            address: document.getElementById('reg-address').value,
            email, phone
        };

        this.showSection('register-role');
    },

    selectRole(role) {
        this.registrationData.role = role;
        if (role === 'Traveler') this.showSection('register-traveler');
        else if (role === 'Bus Operator') this.showSection('register-operator');
        else if (role === 'Bus Company') this.showSection('register-company');
    },

    proceedToAgreement(role) {
        // Collect specific data based on role
        if (role === 'Traveler') {
            const user = document.getElementById('reg-traveler-username').value.trim();
            const pass = document.getElementById('reg-traveler-password').value;
            const conf = document.getElementById('reg-traveler-confirm').value;
            if (!user || !pass) return app.showToast('Username and password required', true);
            if (pass !== conf) return app.showToast('Passwords do not match', true);
            
            this.registrationData.username = user;
            this.registrationData.password = pass;
            this.registrationData.payment = document.getElementById('reg-traveler-payment').value;
        } 
        else if (role === 'Bus Operator') {
            const user = document.getElementById('reg-operator-username').value.trim();
            const pass = document.getElementById('reg-operator-password').value;
            const nationalId = document.getElementById('reg-operator-national-id')?.value.trim();
            const busId = document.getElementById('reg-operator-busid').value.trim();
            if (!user || !pass) return app.showToast('Username and password required', true);
            if (!nationalId) return app.showToast('National ID number is required for driver/conductor registration', true);
            if (!busId) return app.showToast('Assigned bus ID is required', true);
            
            this.registrationData.username = user;
            this.registrationData.password = pass;
            this.registrationData.nationalId = nationalId;
            this.registrationData.busId = busId;
            this.registrationData.assignedBus = busId;
            this.registrationData.coach = document.getElementById('reg-operator-coach').value.trim();
            this.registrationData.company = this.registrationData.coach;
            this.registrationData.designation = document.getElementById('reg-operator-designation').value;
            this.registrationData.operatorContact = document.getElementById('reg-operator-contact').value.trim();
        }
        else if (role === 'Bus Company') {
            const user = document.getElementById('reg-company-username').value.trim();
            const pass = document.getElementById('reg-company-password').value;
            if (!user || !pass) return app.showToast('Username and password required', true);

            this.registrationData.username = user;
            this.registrationData.password = pass;
            this.registrationData.companyName = document.getElementById('reg-company-name').value.trim();
            this.registrationData.tradingName = document.getElementById('reg-company-trading').value.trim();
        }

        // Check if username is taken
        const users = this.getUsers();
        if (users[this.registrationData.username]) {
            return app.showToast('Username is already taken. Please choose another.', true);
        }

        this.showSection('register-agreement');
    },

    generateUserID() {
        const { role, fname, lname, coach, companyName, tradingName } = this.registrationData;
        const random4 = Math.floor(1000 + Math.random() * 9000); // 4 random digits

        if (role === 'Traveler') {
            // CT01-(4 random numbers)(First letter of first name, first letter of last name)
            const initials = (fname.charAt(0) + lname.charAt(0)).toUpperCase();
            return `CT01-${random4}${initials}`;
        } 
        else if (role === 'Bus Operator') {
            // Format: national ID number-bus ID (e.g. 22357183W21-IA-D038-CT)
            const nid = (this.registrationData.nationalId || '').trim();
            const bId = (this.registrationData.busId || this.registrationData.assignedBus || '').trim();
            if (nid && bId) {
                return `${nid}-${bId}`;
            } else if (nid) {
                return `${nid}-UNASSIGNED`;
            }
            let initials = 'XX';
            if (coach) {
                const words = coach.trim().split(' ');
                initials = (words[0]?.charAt(0) || 'X') + (words[1]?.charAt(0) || 'X');
            }
            return `CT-01${random4}${initials.toUpperCase()}`;
        }
        else if (role === 'Bus Company') {
            // CT-(First letter 1st word, first letter 2nd word)-00(4 random numbers)
            let initials = 'XX';
            const targetName = tradingName || companyName;
            if (targetName) {
                const words = targetName.trim().split(' ');
                initials = (words[0]?.charAt(0) || 'X') + (words[1]?.charAt(0) || 'X');
            }
            return `CT-${initials.toUpperCase()}-00${random4}`;
        }
        return `CT-GEN-${random4}`;
    },

    finalizeRegistration() {
        const agreed = document.getElementById('reg-agreement').checked;
        if (!agreed) return app.showToast('You must agree to the terms to proceed.', true);

        const newId = this.generateUserID();
        this.registrationData.id = newId;
        this.registrationData.name = `${this.registrationData.fname} ${this.registrationData.lname}`;

        this.saveUser(this.registrationData);

        // Auto login
        this.currentUser = this.registrationData;
        localStorage.setItem(AUTH_KEY, JSON.stringify(this.currentUser));
        
        document.getElementById('auth-modal').classList.add('hidden');
        if (this.registrationData.role === 'Bus Operator' || this.registrationData.assignedBus) {
            app.showScreen('operator-dashboard-screen');
            this.renderOperatorDashboard();
        } else {
            app.showScreen('home-screen');
        }
        this.updateNavbar();

        // Welcome message with ID
        alert(`Registration successful!\nYour permanent User ID is: ${newId}\nPlease save it for administrative purposes.`);
        app.showToast(`Welcome to TravelWise, ${this.registrationData.fname}!`);
    },

    // --- ADMINISTRATOR PANEL ---
    renderAdminList() {
        const users = this.getUsers();
        const adminList = document.getElementById('admin-list');
        if (!adminList) return;
        adminList.innerHTML = '';
        
        for (const [key, user] of Object.entries(users)) {
            if (user.role === 'Admin' && key === user.id) { // Only iterate the ID keys
                const li = document.createElement('li');
                li.style.cssText = 'padding:10px; border-bottom:1px solid #444; display:flex; justify-content:space-between; align-items:center;';
                
                let html = `<div><strong>${user.name}</strong> <br> <span style="color:#aaa; font-size:12px;">ID: ${user.id} | Username: ${user.username}</span></div>`;
                
                // Don't allow deleting the master admin
                if (user.id !== 'CTA-00488A') {
                    html += `<button class="btn-back" style="background:#e74c3c; padding:5px 10px;" onclick="authApp.removeAdmin('${user.id}')">Remove</button>`;
                } else {
                    html += `<span style="color:#2ecc71; font-size:12px;">Master Admin</span>`;
                }
                
                li.innerHTML = html;
                adminList.appendChild(li);
            }
        }
    },

    addAdmin() {
        const name = document.getElementById('new-admin-name').value.trim();
        const username = document.getElementById('new-admin-username').value.trim();
        const password = document.getElementById('new-admin-password').value;

        if (!name || !password) return app.showToast('Name and password are required', true);

        // Generate ID: CTA-(4 random numbers)(First letter of first and last name)
        const words = name.split(' ');
        const initials = (words[0]?.charAt(0) || 'X') + (words[1]?.charAt(0) || 'X');
        const random4 = Math.floor(1000 + Math.random() * 9000);
        const newId = `CTA-${random4}${initials.toUpperCase()}`;
        
        const finalUsername = username || newId;

        const users = this.getUsers();
        if (users[finalUsername]) return app.showToast('Username already exists', true);

        const newAdmin = {
            id: newId,
            username: finalUsername,
            password: password,
            role: 'Admin',
            name: name
        };

        this.saveUser(newAdmin);
        
        document.getElementById('new-admin-name').value = '';
        document.getElementById('new-admin-username').value = '';
        document.getElementById('new-admin-password').value = '';
        
        app.showToast('Administrator added successfully!');
        this.renderAdminList();
    },

    removeAdmin(adminId) {
        if (adminId === 'CTA-00488A') return app.showToast('Cannot remove Master Admin', true);
        if (!confirm('Are you sure you want to remove this administrator?')) return;

        const users = this.getUsers();
        const admin = users[adminId];
        
        if (admin) {
            delete users[adminId];
            if (admin.username) delete users[admin.username];
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            app.showToast('Administrator removed');
            this.renderAdminList();
        }
    },

    _operatorCurrentTab: 'home',
    _operatorOnDuty: true,
    _operatorClockInterval: null,
    _selectedTrip: 'T1',
    _selectedRoute: 'Harare to Bulawayo',
    _selectedBusId: 'IA-D038-CT',
    _selectedTripTab: 'all',
    _operatorTripWindowOpen: false,

    renderOperatorDashboard() {
        const screen = document.getElementById('operator-dashboard-screen');
        if (!screen) return;
        const u = this.currentUser || {};
        const busId = u.assignedBus || u.busId || 'IA-D038-CT';
        const nationalId = u.nationalId || (u.id && u.id.includes('-') ? u.id.split('-')[0] : '22357183W21');
        const coach = u.coach || u.company || 'Inter Africa';
        const role = u.designation || u.role || 'Driver';
        const name = u.name || `${u.fname || ''} ${u.lname || ''}`.trim() || 'Joseph Mpofu';

        // Find bus in database or company fleet
        let bus = null;
        if (typeof COMPANY_DB !== 'undefined' && COMPANY_DB.buses) {
            bus = COMPANY_DB.buses[busId];
        }
        if (!bus && typeof companyApp !== 'undefined' && companyApp.getCompanyFleet) {
            const fleet = companyApp.getCompanyFleet(coach);
            bus = fleet.find(b => b.id === busId);
        }

        const plate = bus?.plate || 'AEZ 3838';
        const makeModel = (bus?.make && bus?.model) ? `${bus.make} ${bus.model}` : 'Scania Marcopolo G7';
        const route = bus?.route || 'Harare to Bulawayo';
        const capacity = bus?.capacity || 65;

        screen.innerHTML = `
            <div class="operator-tablet-wrapper">
                <div class="operator-tablet-chassis">
                    <!-- Left Sidebar (Vertical Navigation) -->
                    <aside class="operator-tablet-sidebar" id="operator-tablet-sidebar">
                        <div class="operator-sidebar-brand"> TravelWise<br>
                            <span style="color:#ffffff; font-size:9px; letter-spacing:1.5px;">COCKPIT</span>
                        </div>
                        <nav class="operator-nav-items">
                            <button class="operator-nav-btn ${this._operatorCurrentTab === 'home' ? 'active' : ''}" id="op-nav-home" onclick="authApp.switchOperatorTab('home')">
                                <span class="operator-nav-icon">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                                        <polyline points="9 22 9 12 15 12 15 22"></polyline>
                                    </svg>
                                </span>
                                <span class="operator-nav-label">Home</span>
                            </button>
                            <button class="operator-nav-btn ${this._operatorCurrentTab === 'chat' ? 'active' : ''}" id="op-nav-chat" onclick="authApp.switchOperatorTab('chat')">
                                <span class="operator-nav-icon">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                                    </svg>
                                </span>
                                <span class="operator-nav-label">Chat</span>
                            </button>
                            <button class="operator-nav-btn ${this._operatorCurrentTab === 'food' ? 'active' : ''}" id="op-nav-food" onclick="authApp.switchOperatorTab('food')">
                                <span class="operator-nav-icon">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                        <circle cx="9" cy="21" r="1"></circle>
                                        <circle cx="20" cy="21" r="1"></circle>
                                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                                    </svg>
                                </span>
                                <span class="operator-nav-label">Food<br>Orders</span>
                            </button>
                            <button class="operator-nav-btn ${this._operatorCurrentTab === 'search' ? 'active' : ''}" id="op-nav-search" onclick="authApp.switchOperatorTab('search')">
                                <span class="operator-nav-icon">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                        <circle cx="11" cy="11" r="8"></circle>
                                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                    </svg>
                                </span>
                                <span class="operator-nav-label">Search</span>
                            </button>
                        </nav>
                        <div class="operator-sidebar-footer">
                            <div class="operator-duty-pill" id="op-duty-toggle" onclick="authApp.toggleOperatorDuty()" title="Click to toggle Shift Status"> ${this._operatorOnDuty ? '✓ ON DUTY' : 'STANDBY'}
                            </div>
                            <button class="operator-logout-btn" onclick="authApp.logout()" title="Logout from driver portal"> Logout
                            </button>
                        </div>
                    </aside>

                    <!-- Right Main Content Canvas -->
                    <main class="operator-tablet-main" id="operator-main-view">
                        <!-- Accredited Operator Credential Bar -->
                        <div class="operator-accreditation-bar" id="operator-accreditation-bar">
                            <div class="operator-accred-details">
                                <span class="operator-accred-badge">ACCREDITED OPERATOR</span>
                                <div class="operator-accred-item">
                                    <strong>${name}</strong> <span style="color:#7dd3fc;">(${role})</span> &bull; <span style="color:#fcd34d;">${coach}</span>
                                </div>
                                <div class="operator-accred-item"> User ID: <code>${u.id}</code>
                                </div>
                                <div class="operator-accred-item"> National ID: <strong style="color:#38bdf8;">${nationalId}</strong>
                                </div>
                                <div class="operator-accred-item"> Assigned Bus: <strong style="color:#4ade80;">${busId}</strong> <span style="font-size:11.5px; color:#cbd5e1;">(${plate} &bull; ${makeModel})</span>
                                </div>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="background:rgba(46,204,113,0.2); color:#2ecc71; border:1px solid #2ecc71; font-size:11px; padding:3px 8px; border-radius:10px; font-weight:bold;">
                                    ● ACTIVE SHIFT
                                </span>
                            </div>
                        </div>

                        <!-- Top Action Banner -->
                        <button class="operator-schedule-btn" id="operator-weekly-sched-btn" onclick="authApp.toggleWeeklyScheduleModal()"> See full schedule for the week
                        </button>

                        <!-- Tab Dynamic Content Container -->
                        <div id="operator-tab-content-area">
                            <!-- Injected by switchOperatorTab -->
                        </div>
                    </main>
                </div>
            </div>

            <!-- Weekly Schedule Modal Overlay -->
            <div id="operator-weekly-modal" class="modal hidden" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.75); z-index:9999; display:none; align-items:center; justify-content:center; padding:15px; box-sizing:border-box;">
                <div class="glass-card" style="background:#0a2540; border:2px solid #00828a; border-radius:16px; max-width:980px; width:100%; max-height:90vh; overflow-y:auto; padding:24px; position:relative; box-shadow:0 20px 60px rgba(0,0,0,0.8);">
                    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #1c456f; padding-bottom:14px; margin-bottom:18px;">
                        <div>
                            <span style="background:#00828a; color:#fff; font-size:11px; font-weight:bold; padding:3px 8px; border-radius:6px; text-transform:uppercase;">OFFICIAL FLEET TIMETABLE</span>
                            <h3 style="color:#fff; margin:6px 0 2px 0; font-size:22px;">Weekly Operating Schedule Matrix</h3>
                            <div style="color:#7dd3fc; font-size:13px;">Assigned Bus: <strong>${busId}</strong> &bull; Registration: <strong>${plate}</strong> &bull; ${coach}</div>
                        </div>
                        <button onclick="authApp.closeWeeklyScheduleModal()" style="background:#e74c3c; border:none; color:#fff; font-size:16px; font-weight:bold; padding:6px 14px; border-radius:6px; cursor:pointer;">
                            ✕ Close
                        </button>
                    </div>

                    <div class="schedule-matrix-wrapper" style="margin:0 0 15px 0;">
                        <table class="schedule-matrix-table">
                            <thead>
                                <tr>
                                    <th rowspan="2" class="col-route">Route</th>
                                    <th rowspan="2" class="col-bus">Bus ID & Reg</th>
                                    <th colspan="7" class="col-days">Operating Days</th>
                                    <th rowspan="2" class="col-points">Departure Points</th>
                                    <th colspan="2" class="col-times">Departure Times</th>
                                    <th colspan="2" class="col-times">Arrival Time</th>
                                </tr>
                                <tr>
                                    <th class="sub-th">Sun</th><th class="sub-th">Mon</th><th class="sub-th">Tue</th>
                                    <th class="sub-th">Wed</th><th class="sub-th">Thu</th><th class="sub-th">Fri</th><th class="sub-th">Sat</th>
                                    <th class="sub-th">T1</th><th class="sub-th">T2</th>
                                    <th class="sub-th">T1</th><th class="sub-th">T2</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td rowspan="2" class="col-route">
                                        <strong>Harare to Bulawayo</strong><br>
                                        <small>(Via Norton, Chegutu, Kadoma, Kwekwe, Gweru)</small><br>
                                        <span class="station-tag">Bulawayo Renkini Rank</span>
                                    </td>
                                    <td rowspan="2" class="col-bus">
                                        <strong>${busId}</strong><br>
                                        <small>${plate}</small>
                                    </td>
                                    <td rowspan="2" class="day-cell">&mdash;</td>
                                    <td rowspan="2" class="day-cell day-active">✓</td>
                                    <td rowspan="2" class="day-cell day-active">✓</td>
                                    <td rowspan="2" class="day-cell">&mdash;</td>
                                    <td rowspan="2" class="day-cell day-active">✓</td>
                                    <td rowspan="2" class="day-cell">&mdash;</td>
                                    <td rowspan="2" class="day-cell day-active">✓</td>
                                    <td>Town</td>
                                    <td class="clickable-trip-cell" onclick="authApp.closeWeeklyScheduleModal(); authApp.selectTrip('Harare to Bulawayo', 'T1', '${busId}')" title="Select Bulawayo Trip 1"><strong>07:30 AM</strong></td><td>&mdash;</td>
                                    <td rowspan="2">02:30 PM</td><td rowspan="2">07:00 PM</td>
                                </tr>
                                <tr>
                                    <td>Showgrounds</td>
                                    <td class="clickable-trip-cell" onclick="authApp.closeWeeklyScheduleModal(); authApp.selectTrip('Harare to Bulawayo', 'T1', '${busId}')" title="Select Bulawayo Trip 1"><strong>08:00 AM</strong></td>
                                    <td class="clickable-trip-cell" onclick="authApp.closeWeeklyScheduleModal(); authApp.selectTrip('Harare to Bulawayo', 'T2', '${busId}')" title="Select Bulawayo Trip 2"><strong>01:00 PM</strong></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <div style="text-align:right;">
                        <button class="btn-primary" style="width:auto; padding:8px 20px; font-size:13px;" onclick="authApp.closeWeeklyScheduleModal()">Done</button>
                    </div>
                </div>
            </div>
        `;

        this._operatorTripWindowOpen = false;
        this.switchOperatorTab(this._operatorCurrentTab || 'home');
        this.startOperatorClock();
    },

    switchOperatorTab(tab) {
        if (typeof app !== 'undefined' && app.triggerProgressBar) app.triggerProgressBar(260);
        this._operatorCurrentTab = tab;
        const navBtns = ['home', 'chat', 'food', 'search'];
        navBtns.forEach(t => {
            const el = document.getElementById(`op-nav-${t}`);
            if (el) {
                if (t === tab) el.classList.add('active');
                else el.classList.remove('active');
            }
        });

        // Ensure sidebar and accreditation bar are visible when switching operator tabs
        const sidebar = document.getElementById('operator-tablet-sidebar');
        if (sidebar) sidebar.style.display = '';
        const accredBar = document.getElementById('operator-accreditation-bar');
        if (accredBar) accredBar.style.display = '';

        const schedBtn = document.getElementById('operator-weekly-sched-btn');
        if (schedBtn) {
            schedBtn.style.display = '';
        }

        const area = document.getElementById('operator-tab-content-area');
        if (!area) return;

        if (tab === 'home') {
            this._operatorTripWindowOpen = false;
            area.innerHTML = this.renderOperatorHomeView();
        } else if (tab === 'chat') {
            area.innerHTML = this.renderOperatorChatView();
        } else if (tab === 'food') {
            area.innerHTML = this.renderOperatorFoodView();
        } else if (tab === 'search') {
            area.innerHTML = this.renderOperatorSearchView();
        }
    },

    tripDatabase: {
        'Harare to Bulawayo': {
            'T1': {
                tripId: 'T1',
                tripLabel: 'Trip 1 (Morning Service)',
                route: 'Harare to Bulawayo',
                via: 'Via Norton, Chegutu, Kadoma, Kwekwe, Gweru',
                busId: 'IA-D038-CT',
                reg: 'AEZ 3838',
                coach: 'Inter Africa',
                makeModel: 'Scania Marcopolo G7',
                capacity: 65,
                departureTime: '07:30 AM',
                arrivalTime: '02:30 PM',
                arrivalStation: 'Bulawayo Renkini Rank',
                totalPassengers: 64,
                statement: 'The total number of passengers for this journey (Trip T1: Harare to Bulawayo) is 64 passengers.',
                departPointsLog: [
                    {
                        departPoint: 'Harare',
                        terminals: [
                            { name: 'Mbare', count: 10 },
                            { name: 'Boka', count: 15 },
                            { name: 'Market Square', count: 10 }
                        ]
                    },
                    {
                        departPoint: 'Kadoma',
                        terminals: [
                            { name: 'Rank', count: 5 },
                            { name: 'Rimuka', count: 3 }
                        ]
                    },
                    {
                        departPoint: 'Gweru',
                        terminals: [
                            { name: 'Camden', count: 10 },
                            { name: 'Rank', count: 7 }
                        ]
                    },
                    {
                        departPoint: 'Kwekwe',
                        terminals: [
                            { name: 'Mbizo', count: 2 },
                            { name: 'Redcliff', count: 5 }
                        ]
                    }
                ],
                dropPointsArrivals: [
                    {
                        arrivalPoint: 'Kadoma',
                        terminals: [
                            { name: 'Rimuka', count: 4 },
                            { name: 'Rank', count: 2 }
                        ]
                    },
                    {
                        arrivalPoint: 'Kwekwe',
                        terminals: [
                            { name: 'Mbizo', count: 2 },
                            { name: 'Redcliff', count: 3 }
                        ]
                    },
                    {
                        arrivalPoint: 'Gweru',
                        terminals: [
                            { name: 'Camden', count: 4 },
                            { name: 'Rank', count: 3 }
                        ]
                    },
                    {
                        arrivalPoint: 'Bulawayo',
                        terminals: [
                            { name: 'Filabusi', count: 10 },
                            { name: 'Egodini', count: 15 }
                        ]
                    }
                ],
                passengerVolumeOD: [
                    { origin: 'Harare', dest: 'Kadoma', count: 4 },
                    { origin: 'Harare', dest: 'Kwekwe', count: 6 },
                    { origin: 'Harare', dest: 'Gweru', count: 10 },
                    { origin: 'Harare', dest: 'Bulawayo', count: 20 },
                    { origin: 'Kadoma', dest: 'Kwekwe', count: 3 },
                    { origin: 'Kadoma', dest: 'Gweru', count: 4 },
                    { origin: 'Kadoma', dest: 'Bulawayo', count: 4 },
                    { origin: 'Kwekwe', dest: 'Gweru', count: 2 },
                    { origin: 'Kwekwe', dest: 'Bulawayo', count: 6 },
                    { origin: 'Gweru', dest: 'Bulawayo', count: 5 }
                ],
                ticketPricesOD: [
                    {
                        origin: 'Harare',
                        dests: [
                            { dest: 'Kadoma', price: '$8' },
                            { dest: 'Kwekwe', price: '$10' },
                            { dest: 'Gweru', price: '$12' },
                            { dest: 'Bulawayo', price: '$15' }
                        ]
                    },
                    {
                        origin: 'Kadoma',
                        dests: [
                            { dest: 'Kwekwe', price: '$3' },
                            { dest: 'Gweru', price: '$5' },
                            { dest: 'Bulawayo', price: '$10' }
                        ]
                    },
                    {
                        origin: 'Kwekwe',
                        dests: [
                            { dest: 'Gweru', price: '$2' },
                            { dest: 'Bulawayo', price: '$8' }
                        ]
                    },
                    {
                        origin: 'Gweru',
                        dests: [
                            { dest: 'Bulawayo', price: '$5' }
                        ]
                    }
                ],
                parcels: [
                    { id: '#PCL-7701', desc: 'Automotive Mechanical Spares', origin: 'Harare Mbare', destination: 'Kadoma Main Rank Depot', recipient: 'Kadoma Precision Spares (+263 77 241 8901)', weight: '12.4 kg', fee: '$15.00', status: 'In Transit' },
                    { id: '#PCL-7702', desc: 'Pharmaceutical & Medical Supplies', origin: 'Harare Town', destination: 'Kwekwe Redcliff Health Centre', recipient: 'Redcliff Clinic (+263 71 832 1104)', weight: '3.5 kg', fee: '$10.00', status: 'In Transit' },
                    { id: '#PCL-7703', desc: 'Legal Dossiers & Notarial Records', origin: 'Harare Town', destination: 'Gweru Camden Transit Office', recipient: 'Gweru Commercial Chambers (+263 77 982 4432)', weight: '1.2 kg', fee: '$8.00', status: 'In Transit' },
                    { id: '#PCL-7704', desc: 'Commercial Fabric & Textile Bales', origin: 'Harare Boka', destination: 'Bulawayo Egodini Hub', recipient: 'Matabeleland Textiles Ltd (+263 78 510 9942)', weight: '24.0 kg', fee: '$30.00', status: 'In Transit' },
                    { id: '#PCL-7705', desc: 'Electronic Testing Equipment', origin: 'Harare Market Sq', destination: 'Bulawayo Renkini Warehouse', recipient: 'Bulawayo Tech Supplies (+263 77 344 1928)', weight: '8.8 kg', fee: '$20.00', status: 'In Transit' },
                    { id: '#PCL-7706', desc: 'Mining Safety Gear (Gloves/Boots)', origin: 'Harare Mbare', destination: 'Kadoma Main Rank Depot', recipient: 'Golden Valley Mining Depot (+263 73 400 1289)', weight: '16.0 kg', fee: '$22.00', status: 'In Transit' }
                ],
                passengers: [
                    { name: 'Kudakwashe Shumba', age: 34, gender: 'Male', ticket: 'TW-64719', seat: '01', origin: 'Harare', dest: 'Bulawayo', boarding: 'Town', status: 'Boarded' },
                    { name: 'Chipo Mutasa', age: 28, gender: 'Female', ticket: 'TW-64720', seat: '02', origin: 'Harare', dest: 'Kadoma', boarding: 'Mbare', status: 'Boarded' },
                    { name: 'Blessing Ndlovu', age: 42, gender: 'Male', ticket: 'TW-64721', seat: '03', origin: 'Harare', dest: 'Gweru', boarding: 'Boka', status: 'Boarded' },
                    { name: 'Ruvimbo Moyo', age: 23, gender: 'Female', ticket: 'TW-64722', seat: '04', origin: 'Harare', dest: 'Bulawayo', boarding: 'Market Square', status: 'Boarded' },
                    { name: 'Tendai Hove', age: 38, gender: 'Male', ticket: 'TW-64723', seat: '05', origin: 'Harare', dest: 'Kwekwe', boarding: 'Town', status: 'Boarded' },
                    { name: 'Grace Nyoni', age: 21, gender: 'Female', ticket: 'TW-64724', seat: '06', origin: 'Kadoma', dest: 'Bulawayo', boarding: 'Rank', status: 'Checked-in' },
                    { name: 'Farai Chiweshe', age: 49, gender: 'Male', ticket: 'TW-64725', seat: '07', origin: 'Kadoma', dest: 'Gweru', boarding: 'Rimuka', status: 'Checked-in' },
                    { name: 'Nyasha Sibanda', age: 29, gender: 'Female', ticket: 'TW-64726', seat: '08', origin: 'Kwekwe', dest: 'Bulawayo', boarding: 'Mbizo', status: 'Checked-in' },
                    { name: 'Tinashe Dube', age: 31, gender: 'Male', ticket: 'TW-64727', seat: '09', origin: 'Gweru', dest: 'Bulawayo', boarding: 'Camden', status: 'Reserved' },
                    { name: 'Tariro Mupfumi', age: 26, gender: 'Female', ticket: 'TW-64728', seat: '10', origin: 'Harare', dest: 'Bulawayo', boarding: 'Boka', status: 'Boarded' },
                    { name: 'Simbarashe Zhou', age: 37, gender: 'Male', ticket: 'TW-64729', seat: '11', origin: 'Harare', dest: 'Gweru', boarding: 'Mbare', status: 'Boarded' },
                    { name: 'Vimbai Chiminya', age: 25, gender: 'Female', ticket: 'TW-64730', seat: '12', origin: 'Harare', dest: 'Bulawayo', boarding: 'Town', status: 'Boarded' },
                    { name: 'Kudzai Marufu', age: 33, gender: 'Male', ticket: 'TW-64731', seat: '13', origin: 'Harare', dest: 'Kwekwe', boarding: 'Market Square', status: 'Boarded' },
                    { name: 'Memory Musindo', age: 40, gender: 'Female', ticket: 'TW-64732', seat: '14', origin: 'Harare', dest: 'Bulawayo', boarding: 'Boka', status: 'Boarded' },
                    { name: 'Tafadzwa Ncube', age: 27, gender: 'Male', ticket: 'TW-64733', seat: '15', origin: 'Kadoma', dest: 'Bulawayo', boarding: 'Rank', status: 'Checked-in' }
                ]
            },
            'T2': {
                tripId: 'T2',
                tripLabel: 'Trip 2 (Afternoon Express)',
                route: 'Harare to Bulawayo',
                via: 'Via Norton, Chegutu, Kadoma, Kwekwe, Gweru',
                busId: 'IA-D038-CT',
                reg: 'AEZ 3838',
                coach: 'Inter Africa',
                makeModel: 'Scania Marcopolo G7',
                capacity: 65,
                departureTime: '01:00 PM',
                arrivalTime: '07:00 PM',
                arrivalStation: 'Bulawayo Renkini Rank',
                totalPassengers: 52,
                statement: 'The total number of passengers for this journey (Trip T2: Harare to Bulawayo) is 52 passengers.',
                departPointsLog: [
                    {
                        departPoint: 'Harare',
                        terminals: [
                            { name: 'Mbare', count: 8 },
                            { name: 'Boka', count: 12 },
                            { name: 'Market Square', count: 7 }
                        ]
                    },
                    {
                        departPoint: 'Kadoma',
                        terminals: [
                            { name: 'Rank', count: 4 },
                            { name: 'Rimuka', count: 2 }
                        ]
                    },
                    {
                        departPoint: 'Gweru',
                        terminals: [
                            { name: 'Camden', count: 7 },
                            { name: 'Rank', count: 5 }
                        ]
                    },
                    {
                        departPoint: 'Kwekwe',
                        terminals: [
                            { name: 'Mbizo', count: 3 },
                            { name: 'Redcliff', count: 4 }
                        ]
                    }
                ],
                dropPointsArrivals: [
                    {
                        arrivalPoint: 'Kadoma',
                        terminals: [
                            { name: 'Rimuka', count: 3 },
                            { name: 'Rank', count: 2 }
                        ]
                    },
                    {
                        arrivalPoint: 'Kwekwe',
                        terminals: [
                            { name: 'Mbizo', count: 2 },
                            { name: 'Redcliff', count: 2 }
                        ]
                    },
                    {
                        arrivalPoint: 'Gweru',
                        terminals: [
                            { name: 'Camden', count: 5 },
                            { name: 'Rank', count: 3 }
                        ]
                    },
                    {
                        arrivalPoint: 'Bulawayo',
                        terminals: [
                            { name: 'Filabusi', count: 12 },
                            { name: 'Egodini', count: 23 }
                        ]
                    }
                ],
                passengerVolumeOD: [
                    { origin: 'Harare', dest: 'Kadoma', count: 3 },
                    { origin: 'Harare', dest: 'Kwekwe', count: 4 },
                    { origin: 'Harare', dest: 'Gweru', count: 8 },
                    { origin: 'Harare', dest: 'Bulawayo', count: 17 },
                    { origin: 'Kadoma', dest: 'Kwekwe', count: 2 },
                    { origin: 'Kadoma', dest: 'Gweru', count: 3 },
                    { origin: 'Kadoma', dest: 'Bulawayo', count: 3 },
                    { origin: 'Kwekwe', dest: 'Gweru', count: 2 },
                    { origin: 'Kwekwe', dest: 'Bulawayo', count: 5 },
                    { origin: 'Gweru', dest: 'Bulawayo', count: 5 }
                ],
                ticketPricesOD: [
                    {
                        origin: 'Harare',
                        dests: [
                            { dest: 'Kadoma', price: '$8' },
                            { dest: 'Kwekwe', price: '$10' },
                            { dest: 'Gweru', price: '$12' },
                            { dest: 'Bulawayo', price: '$15' }
                        ]
                    },
                    {
                        origin: 'Kadoma',
                        dests: [
                            { dest: 'Kwekwe', price: '$3' },
                            { dest: 'Gweru', price: '$5' },
                            { dest: 'Bulawayo', price: '$10' }
                        ]
                    },
                    {
                        origin: 'Kwekwe',
                        dests: [
                            { dest: 'Gweru', price: '$2' },
                            { dest: 'Bulawayo', price: '$8' }
                        ]
                    },
                    {
                        origin: 'Gweru',
                        dests: [
                            { dest: 'Bulawayo', price: '$5' }
                        ]
                    }
                ],
                parcels: [
                    { id: '#PCL-8810', desc: 'Solar Inverter Accessories', origin: 'Harare Town', destination: 'Gweru Camden Transit Office', recipient: 'Midlands Solar Solutions (+263 77 419 2200)', weight: '11.0 kg', fee: '$14.00', status: 'In Transit' },
                    { id: '#PCL-8811', desc: 'Veterinary Vaccines & Cold-Packs', origin: 'Harare Mbare', destination: 'Bulawayo Egodini Hub', recipient: 'Bulawayo Livestock Co-op (+263 71 299 8410)', weight: '4.2 kg', fee: '$18.00', status: 'In Transit' },
                    { id: '#PCL-8812', desc: 'Retail Footwear Consignment', origin: 'Harare Market Sq', destination: 'Kadoma Main Rank Depot', recipient: 'Edgars Kadoma Branch (+263 78 901 2234)', weight: '19.5 kg', fee: '$25.00', status: 'In Transit' }
                ],
                passengers: [
                    { name: 'Panashe Sithole', age: 30, gender: 'Male', ticket: 'TW-71001', seat: '01', origin: 'Harare', dest: 'Bulawayo', boarding: 'Mbare', status: 'Boarded' },
                    { name: 'Lorraine Mutungwazi', age: 24, gender: 'Female', ticket: 'TW-71002', seat: '02', origin: 'Harare', dest: 'Gweru', boarding: 'Boka', status: 'Boarded' },
                    { name: 'Anesu Chigumba', age: 39, gender: 'Male', ticket: 'TW-71003', seat: '03', origin: 'Harare', dest: 'Kadoma', boarding: 'Market Square', status: 'Boarded' },
                    { name: 'Sharon Gatsi', age: 22, gender: 'Female', ticket: 'TW-71004', seat: '04', origin: 'Harare', dest: 'Bulawayo', boarding: 'Town', status: 'Boarded' },
                    { name: 'Donald Mandaza', age: 46, gender: 'Male', ticket: 'TW-71005', seat: '05', origin: 'Kadoma', dest: 'Bulawayo', boarding: 'Rank', status: 'Checked-in' },
                    { name: 'Rumbidzai Makore', age: 31, gender: 'Female', ticket: 'TW-71006', seat: '06', origin: 'Kwekwe', dest: 'Bulawayo', boarding: 'Redcliff', status: 'Checked-in' }
                ]
            }
        },
        'Harare to Masvingo': {
            'T1': {
                tripId: 'T1',
                tripLabel: 'Trip 1 (Morning Service)',
                route: 'Harare to Masvingo',
                via: 'Via Beatrice, Chivhu, Mvuma, Chaka',
                busId: 'IA-D001-CT',
                reg: 'AFG 1234',
                coach: 'Inter Africa',
                makeModel: 'Scania Marcopolo G7',
                capacity: 65,
                departureTime: '06:00 AM',
                arrivalTime: '10:30 AM',
                arrivalStation: 'Masvingo Rank',
                totalPassengers: 58,
                statement: 'The total number of passengers for this journey (Trip T1: Harare to Masvingo) is 58 passengers.',
                departPointsLog: [
                    {
                        departPoint: 'Harare',
                        terminals: [
                            { name: 'Town', count: 18 },
                            { name: 'Mbare', count: 16 },
                            { name: 'Boka', count: 12 }
                        ]
                    },
                    {
                        departPoint: 'Chivhu',
                        terminals: [
                            { name: 'Main Rank', count: 7 }
                        ]
                    },
                    {
                        departPoint: 'Mvuma',
                        terminals: [
                            { name: 'Junction', count: 5 }
                        ]
                    }
                ],
                dropPointsArrivals: [
                    {
                        arrivalPoint: 'Chivhu',
                        terminals: [
                            { name: 'Main Rank', count: 8 }
                        ]
                    },
                    {
                        arrivalPoint: 'Mvuma',
                        terminals: [
                            { name: 'Junction', count: 6 }
                        ]
                    },
                    {
                        arrivalPoint: 'Masvingo',
                        terminals: [
                            { name: 'Masvingo Rank', count: 44 }
                        ]
                    }
                ],
                passengerVolumeOD: [
                    { origin: 'Harare', dest: 'Chivhu', count: 8 },
                    { origin: 'Harare', dest: 'Mvuma', count: 6 },
                    { origin: 'Harare', dest: 'Masvingo', count: 32 },
                    { origin: 'Chivhu', dest: 'Masvingo', count: 7 },
                    { origin: 'Mvuma', dest: 'Masvingo', count: 5 }
                ],
                ticketPricesOD: [
                    {
                        origin: 'Harare',
                        dests: [
                            { dest: 'Chivhu', price: '$4' },
                            { dest: 'Mvuma', price: '$6' },
                            { dest: 'Masvingo', price: '$8' }
                        ]
                    },
                    {
                        origin: 'Chivhu',
                        dests: [
                            { dest: 'Mvuma', price: '$2' },
                            { dest: 'Masvingo', price: '$4' }
                        ]
                    },
                    {
                        origin: 'Mvuma',
                        dests: [
                            { dest: 'Masvingo', price: '$3' }
                        ]
                    }
                ],
                parcels: [
                    { id: '#PCL-9101', desc: 'Hardware Fasteners & Bolts', origin: 'Harare Town', destination: 'Masvingo Central Depot', recipient: 'Great Zimbabwe Hardware (+263 77 112 9001)', weight: '14.0 kg', fee: '$12.00', status: 'In Transit' },
                    { id: '#PCL-9102', desc: 'School Curriculum Textbooks', origin: 'Harare Mbare', destination: 'Chivhu High School Point', recipient: 'Chivhu Book Centre (+263 71 884 1002)', weight: '8.5 kg', fee: '$9.00', status: 'In Transit' }
                ],
                passengers: [
                    { name: 'Tatenda Mutasa', age: 36, gender: 'Male', ticket: 'TW-82010', seat: '01', origin: 'Harare', dest: 'Masvingo', boarding: 'Town', status: 'Boarded' },
                    { name: 'Sipho Ndlovu', age: 29, gender: 'Female', ticket: 'TW-82011', seat: '02', origin: 'Harare', dest: 'Chivhu', boarding: 'Mbare', status: 'Boarded' },
                    { name: 'Gugulethu Moyo', age: 41, gender: 'Female', ticket: 'TW-82012', seat: '03', origin: 'Harare', dest: 'Masvingo', boarding: 'Boka', status: 'Boarded' }
                ]
            },
            'T2': {
                tripId: 'T2',
                tripLabel: 'Trip 2 (Afternoon Service)',
                route: 'Harare to Masvingo',
                via: 'Via Beatrice, Chivhu, Mvuma, Chaka',
                busId: 'IA-D001-CT',
                reg: 'AFG 1234',
                coach: 'Inter Africa',
                makeModel: 'Scania Marcopolo G7',
                capacity: 65,
                departureTime: '04:00 PM',
                arrivalTime: '08:00 PM',
                arrivalStation: 'Masvingo Rank',
                totalPassengers: 48,
                statement: 'The total number of passengers for this journey (Trip T2: Harare to Masvingo) is 48 passengers.',
                departPointsLog: [
                    {
                        departPoint: 'Harare',
                        terminals: [
                            { name: 'Boka', count: 30 }
                        ]
                    },
                    {
                        departPoint: 'Chivhu',
                        terminals: [
                            { name: 'Main Rank', count: 10 }
                        ]
                    },
                    {
                        departPoint: 'Mvuma',
                        terminals: [
                            { name: 'Junction', count: 8 }
                        ]
                    }
                ],
                dropPointsArrivals: [
                    {
                        arrivalPoint: 'Chivhu',
                        terminals: [
                            { name: 'Main Rank', count: 6 }
                        ]
                    },
                    {
                        arrivalPoint: 'Mvuma',
                        terminals: [
                            { name: 'Junction', count: 5 }
                        ]
                    },
                    {
                        arrivalPoint: 'Masvingo',
                        terminals: [
                            { name: 'Masvingo Rank', count: 37 }
                        ]
                    }
                ],
                passengerVolumeOD: [
                    { origin: 'Harare', dest: 'Chivhu', count: 6 },
                    { origin: 'Harare', dest: 'Mvuma', count: 5 },
                    { origin: 'Harare', dest: 'Masvingo', count: 19 },
                    { origin: 'Chivhu', dest: 'Masvingo', count: 10 },
                    { origin: 'Mvuma', dest: 'Masvingo', count: 8 }
                ],
                ticketPricesOD: [
                    {
                        origin: 'Harare',
                        dests: [
                            { dest: 'Chivhu', price: '$4' },
                            { dest: 'Mvuma', price: '$6' },
                            { dest: 'Masvingo', price: '$8' }
                        ]
                    },
                    {
                        origin: 'Chivhu',
                        dests: [
                            { dest: 'Mvuma', price: '$2' },
                            { dest: 'Masvingo', price: '$4' }
                        ]
                    },
                    {
                        origin: 'Mvuma',
                        dests: [
                            { dest: 'Masvingo', price: '$3' }
                        ]
                    }
                ],
                parcels: [
                    { id: '#PCL-9201', desc: 'Fresh Farm Produce Crates', origin: 'Harare Boka', destination: 'Masvingo Rank Depot', recipient: 'Masvingo Fresh Market (+263 77 334 1188)', weight: '35.0 kg', fee: '$20.00', status: 'In Transit' }
                ],
                passengers: [
                    { name: 'Munashe Gumbo', age: 27, gender: 'Male', ticket: 'TW-83020', seat: '01', origin: 'Harare', dest: 'Masvingo', boarding: 'Boka', status: 'Boarded' },
                    { name: 'Prudence Zvobgo', age: 32, gender: 'Female', ticket: 'TW-83021', seat: '02', origin: 'Harare', dest: 'Masvingo', boarding: 'Boka', status: 'Boarded' }
                ]
            }
        }
    },

    getSelectedTripData() {
        const r = this._selectedRoute || 'Harare to Bulawayo';
        const t = this._selectedTrip || 'T1';
        if (this.tripDatabase && this.tripDatabase[r] && this.tripDatabase[r][t]) {
            return this.tripDatabase[r][t];
        }
        return this.tripDatabase['Harare to Bulawayo']['T1'];
    },

    selectTrip(route, tripId, busId) {
        if (typeof app !== 'undefined' && app.triggerProgressBar) app.triggerProgressBar(260);
        // Driver and conductor operate exclusively on the Harare to Bulawayo corridor
        this._selectedRoute = 'Harare to Bulawayo';
        this._selectedTrip = tripId || 'T1';
        if (busId) this._selectedBusId = busId;
        this._operatorTripWindowOpen = true;

        // Hide left sidebar and top driver/conductor accreditation bar on the trip details window
        const sidebar = document.getElementById('operator-tablet-sidebar');
        if (sidebar) sidebar.style.display = 'none';
        const accredBar = document.getElementById('operator-accreditation-bar');
        if (accredBar) accredBar.style.display = 'none';

        // Re-render schedule table container to update active highlights
        const schedContainer = document.getElementById('operator-schedule-table-container');
        if (schedContainer) {
            schedContainer.innerHTML = this.renderScheduleTableHTML();
        }

        // Update active route & trip indicators on the Main Menu
        const routeValEl = document.getElementById('op-status-route-val');
        if (routeValEl) routeValEl.textContent = this._selectedRoute;
        const tripValEl = document.getElementById('op-status-trip-val');
        if (tripValEl) tripValEl.textContent = `Trip ${this._selectedTrip}`;
        const summaryEl = document.getElementById('op-schedule-active-summary');
        if (summaryEl) {
            summaryEl.innerHTML = ` Active Selection: <strong style="color:#fef08a;">Trip ${this._selectedTrip}</strong> &bull; <strong style="color:#ffffff;">${this._selectedRoute}</strong>`;
        }
        const mainStmtContainer = document.getElementById('op-main-menu-statement-container');
        if (mainStmtContainer) {
            mainStmtContainer.innerHTML = this.renderTripStatementCardHTML(this.getSelectedTripData(), 'op-main-menu-statement');
        }

        // Hide the Main Menu view and weekly schedule banner so the Trip Details open in a separate window
        const mainMenu = document.getElementById('operator-home-main-menu');
        if (mainMenu) {
            mainMenu.style.display = 'none';
            mainMenu.classList.remove('operator-window-slide-back');
        }
        const schedBtn = document.getElementById('operator-weekly-sched-btn');
        if (schedBtn) {
            schedBtn.style.display = 'none';
        }

        // Re-render trip details container and open separate window with Left-to-Right slide animation
        const detailsContainer = document.getElementById('operator-trip-details-container');
        if (detailsContainer) {
            detailsContainer.innerHTML = this.renderTripDetailsView();
        }

        const tripWin = document.getElementById('operator-trip-window-view');
        if (tripWin) {
            tripWin.style.display = 'block';
            tripWin.classList.remove('operator-window-slide-ltr');
            if (typeof tripWin.offsetWidth !== 'undefined') {
                void tripWin.offsetWidth;
            }
            tripWin.classList.add('operator-window-slide-ltr');
        }

        const mainView = document.getElementById('operator-main-view');
        if (mainView && typeof mainView.scrollTo === 'function') {
            mainView.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (detailsContainer && typeof detailsContainer.scrollIntoView === 'function') {
            detailsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        if (typeof app !== 'undefined' && app.showToast) {
            app.showToast(`Opened Trip ${this._selectedTrip} (${this._selectedRoute}) window`);
        }
    },

    closeTripWindow() {
        if (typeof app !== 'undefined' && app.triggerProgressBar) app.triggerProgressBar(260);
        this._operatorTripWindowOpen = false;

        // Restore left sidebar and top driver/conductor accreditation bar when returning to Main Menu
        const sidebar = document.getElementById('operator-tablet-sidebar');
        if (sidebar) sidebar.style.display = '';
        const accredBar = document.getElementById('operator-accreditation-bar');
        if (accredBar) accredBar.style.display = '';

        const tripWin = document.getElementById('operator-trip-window-view');
        if (tripWin) {
            tripWin.style.display = 'none';
            tripWin.classList.remove('operator-window-slide-ltr');
        }

        const schedBtn = document.getElementById('operator-weekly-sched-btn');
        if (schedBtn) {
            schedBtn.style.display = '';
        }

        const mainMenu = document.getElementById('operator-home-main-menu');
        if (mainMenu) {
            mainMenu.style.display = 'block';
            mainMenu.classList.remove('operator-window-slide-back');
            if (typeof mainMenu.offsetWidth !== 'undefined') {
                void mainMenu.offsetWidth;
            }
            mainMenu.classList.add('operator-window-slide-back');
        }

        const mainView = document.getElementById('operator-main-view');
        if (mainView && typeof mainView.scrollTo === 'function') {
            mainView.scrollTo({ top: 0, behavior: 'smooth' });
        }

        if (typeof app !== 'undefined' && app.showToast) {
            app.showToast('Returned to Operator Main Menu');
        }
    },

    switchTripDetailsTab(tab) {
        this._selectedTripTab = tab || 'all';
        const navBtns = document.querySelectorAll('.trip-logistics-tab');
        navBtns.forEach(btn => {
            if (btn.getAttribute('data-tab') === tab) btn.classList.add('active');
            else btn.classList.remove('active');
        });

        const sections = ['statement', 'depart', 'arrivals', 'volume', 'prices', 'parcels', 'passengers'];
        sections.forEach(sec => {
            const el = document.getElementById(`trip-sec-${sec}`);
            if (el) {
                if (tab === 'all' || tab === sec) {
                    el.style.display = 'block';
                } else {
                    el.style.display = 'none';
                }
            }
        });
    },

    filterBookedPassengers() {
        const query = (document.getElementById('op-passenger-filter-input')?.value || '').toLowerCase().trim();
        const rows = document.querySelectorAll('#op-passenger-manifest-tbody tr');
        let count = 0;
        rows.forEach(r => {
            const text = r.textContent.toLowerCase();
            const match = !query || text.includes(query);
            r.style.display = match ? '' : 'none';
            if (match) count++;
        });
        const countEl = document.getElementById('op-passenger-filter-count');
        if (countEl) countEl.innerText = `${count} passengers shown`;
    },

    printTripManifest() {
        const trip = this.getSelectedTripData();
        if (typeof window !== 'undefined' && window.print) {
            window.print();
        } else if (typeof app !== 'undefined' && app.showToast) {
            app.showToast(`Printing Trip ${trip.tripId} (${trip.route}) manifest...`);
        }
    },

    renderScheduleTableHTML() {
        const u = this.currentUser || {};
        const activeBusId = u.assignedBus || u.busId || 'IA-D038-CT';
        let bus = (typeof COMPANY_DB !== 'undefined' && COMPANY_DB.buses) ? COMPANY_DB.buses[activeBusId] : null;
        const plate = bus?.plate || 'AEZ 3838';
        const makeModel = (bus?.make && bus?.model) ? `${bus.make} ${bus.model}` : 'Scania Marcopolo G7';

        const isBulawayoT1 = this._selectedTrip === 'T1';
        const isBulawayoT2 = this._selectedTrip === 'T2';

        return `
            <table class="operator-table">
                <thead>
                    <tr>
                        <th rowspan="2" style="width:23%;">Route</th>
                        <th rowspan="2" style="width:17%;">Bus ID &amp; Reg</th>
                        <th rowspan="2" style="width:18%;">Departure Points</th>
                        <th colspan="2" style="width:21%;">Departure Times</th>
                        <th colspan="2" style="width:21%;">Arrival Time</th>
                    </tr>
                    <tr>
                        <th class="sub-th trip-col-header ${this._selectedTrip === 'T1' ? 'active-trip-th' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T1', '${activeBusId}')" title="Click to select Trip 1 (T1) logistics">
                            <span class="trip-pill-badge">${this._selectedTrip === 'T1' ? '● T1 ACTIVE' : 'T1 '}</span>
                        </th>
                        <th class="sub-th trip-col-header ${this._selectedTrip === 'T2' ? 'active-trip-th' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T2', '${activeBusId}')" title="Click to select Trip 2 (T2) logistics">
                            <span class="trip-pill-badge">${this._selectedTrip === 'T2' ? '● T2 ACTIVE' : 'T2 '}</span>
                        </th>
                        <th class="sub-th">T1</th>
                        <th class="sub-th">T2</th>
                    </tr>
                </thead>
                <tbody>
                    <!-- Harare to Bulawayo Route (Assigned Bus / Exclusive Route) -->
                    <tr style="background:rgba(2,132,199,0.08);">
                        <td rowspan="4" style="font-weight:600; text-align:center; padding:10px 6px; line-height:1.35;">
                            <strong style="font-size:13.5px; color:#06233d;">Harare to Bulawayo</strong><br>
                            <span style="font-size:11px; color:#334e68; font-weight:normal;">(Via Norton, Chegutu, Kadoma, Kwekwe, Gweru)</span><br>
                            <span style="font-size:11px; color:#007791; font-weight:bold;">(Terminus: Bulawayo Renkini Rank)</span>
                        </td>
                        <td rowspan="4" style="font-weight:bold; text-align:center; padding:8px 6px;">
                            <div style="color:#0a2540; font-size:13.5px;">Bus: ${activeBusId}</div>
                            <div style="color:#0284c7; font-size:12.5px; margin:2px 0;">${plate}</div>
                            <div style="font-size:10.5px; color:#546e7a; font-weight:normal;">(${makeModel})</div>
                        </td>
                        <td style="font-weight:600;">Town</td>
                        <td class="clickable-trip-cell ${isBulawayoT1 ? 'active-cell' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T1', '${activeBusId}')" title="Click to select T1 (07:30 AM)">
                            <strong>07:30 AM</strong> <span class="cell-trip-tag">T1</span>
                        </td>
                        <td class="clickable-trip-cell ${isBulawayoT2 ? 'active-cell' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T2', '${activeBusId}')" title="Click to select T2">
                            <span style="color:#94a3b8;">&mdash;</span>
                        </td>
                        <td rowspan="4" style="font-weight:bold; font-size:12.5px; color:#005c6e;">02:30 PM</td>
                        <td rowspan="4" style="font-weight:bold; font-size:12.5px; color:#005c6e;">07:00 PM</td>
                    </tr>
                    <tr style="background:rgba(2,132,199,0.08);">
                        <td style="font-weight:600;">Mbare</td>
                        <td class="clickable-trip-cell ${isBulawayoT1 ? 'active-cell' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T1', '${activeBusId}')" title="Click to select T1 (08:00 AM)">
                            <strong>08:00 AM</strong> <span class="cell-trip-tag">T1</span>
                        </td>
                        <td class="clickable-trip-cell ${isBulawayoT2 ? 'active-cell' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T2', '${activeBusId}')" title="Click to select T2 (01:00 PM)">
                            <strong>01:00 PM</strong> <span class="cell-trip-tag">T2</span>
                        </td>
                    </tr>
                    <tr style="background:rgba(2,132,199,0.08);">
                        <td style="font-weight:600;">Boka</td>
                        <td class="clickable-trip-cell ${isBulawayoT1 ? 'active-cell' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T1', '${activeBusId}')" title="Click to select T1 (08:30 AM)">
                            <strong>08:30 AM</strong> <span class="cell-trip-tag">T1</span>
                        </td>
                        <td class="clickable-trip-cell ${isBulawayoT2 ? 'active-cell' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T2', '${activeBusId}')" title="Click to select T2 (01:30 PM)">
                            <strong>01:30 PM</strong> <span class="cell-trip-tag">T2</span>
                        </td>
                    </tr>
                    <tr style="background:rgba(2,132,199,0.08);">
                        <td style="font-weight:600;">Market Square</td>
                        <td class="clickable-trip-cell ${isBulawayoT1 ? 'active-cell' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T1', '${activeBusId}')" title="Click to select T1 (09:00 AM)">
                            <strong>09:00 AM</strong> <span class="cell-trip-tag">T1</span>
                        </td>
                        <td class="clickable-trip-cell ${isBulawayoT2 ? 'active-cell' : ''}" onclick="authApp.selectTrip('Harare to Bulawayo', 'T2', '${activeBusId}')" title="Click to select T2 (02:00 PM)">
                            <strong>02:00 PM</strong> <span class="cell-trip-tag">T2</span>
                        </td>
                    </tr>
                </tbody>
            </table>
        `;
    },

    renderTripStatementCardHTML(trip, elementId = 'trip-sec-statement') {
        if (!trip) trip = this.getSelectedTripData();
        return `
            <div id="${elementId}" class="trip-statement-card">
                <div class="trip-statement-icon"></div>
                <div style="flex:1;">
                    <div class="trip-statement-title">Official Journey Passenger Statement &bull; Live Operations Roster</div>
                    <p class="trip-statement-quote"> The total number of passengers for this journey (<span style="color:#fef08a;">${trip.tripId}: ${trip.route}</span>) is 
                        <strong class="highlight-count">${trip.totalPassengers} Passengers</strong>.
                    </p>
                    <div class="trip-statement-meta">
                        <span><strong>Trip ID:</strong> ${trip.tripId} (${trip.tripLabel})</span>
                        <span><strong>Route:</strong> ${trip.route}</span>
                        <span><strong>Assigned Coach:</strong> ${trip.coach} &bull; ${trip.busId} (${trip.reg})</span>
                        <span><strong>Bus Capacity:</strong> ${trip.capacity} Seats</span>
                        <span><strong>Seat Occupancy:</strong> ${trip.totalPassengers}/${trip.capacity}</span>
                        <span><strong>Origin Terminals:</strong> ${trip.departPointsLog.length} Hubs</span>
                        <span><strong>Arrival Drop Points:</strong> ${trip.dropPointsArrivals.length} Cities</span>
                    </div>
                </div>
            </div>
        `;
    },

    renderTripDetailsView() {
        const trip = this.getSelectedTripData();
        const activeTab = this._selectedTripTab || 'all';

        return `
            <!-- Neat Android-Style Top Window Navigation Bar with Back Option -->
            <div class="operator-trip-window-topbar">
                <button class="operator-window-back-btn" id="operator-trip-back-btn" onclick="authApp.closeTripWindow()" title="Navigate back to Main Menu">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    <span>Back to Main Menu</span>
                </button>
                <div class="operator-window-breadcrumb">
                    <span style="opacity:0.8;">Main Menu</span>
                    <span style="margin:0 6px; color:#38bdf8;">&rsaquo;</span>
                    <strong style="color:#fef08a;">Trip ${trip.tripId} (${trip.route})</strong>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="background:rgba(56,189,248,0.18); color:#38bdf8; border:1px solid rgba(56,189,248,0.45); font-size:11px; font-weight:800; padding:4px 10px; border-radius:999px; letter-spacing:0.5px;">
                        ● TRIP ${trip.tripId} WINDOW
                    </span>
                </div>
            </div>

            <!-- Active Trip Control Header Banner -->
            <div style="background:#004d61; border-radius:14px; padding:14px 18px; margin-bottom:16px; color:#ffffff; box-shadow:0 4px 14px rgba(0,0,0,0.15); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                <div>
                    <div style="font-size:11px; text-transform:uppercase; letter-spacing:1px; color:#7dd3fc; font-weight:bold;"> ACTIVE TRIP INSPECTION CONSOLE
                    </div>
                    <h3 style="margin:2px 0 0 0; font-size:19px; color:#ffffff;"> Trip ${trip.tripId} &bull; <span style="color:#fef08a;">${trip.route}</span>
                        <span style="font-size:13px; font-weight:normal; color:#e0f2fe;">(${trip.via})</span>
                    </h3>
                    <div style="font-size:12px; color:#cbd5e1; margin-top:2px;"> Assigned Bus: <strong style="color:#4ade80;">${trip.busId}</strong> (${trip.reg} &bull; ${trip.makeModel}) &bull; Departure: <strong>${trip.departureTime}</strong> &bull; Arrival: <strong>${trip.arrivalTime}</strong>
                    </div>
                </div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <button class="btn-primary" style="width:auto; padding:7px 12px; font-size:12px; background:${this._selectedTrip === 'T1' ? '#0284c7' : 'rgba(255,255,255,0.15)'};" onclick="authApp.selectTrip('Harare to Bulawayo', 'T1')"> Bulawayo T1 (07:30 AM)
                    </button>
                    <button class="btn-primary" style="width:auto; padding:7px 12px; font-size:12px; background:${this._selectedTrip === 'T2' ? '#0284c7' : 'rgba(255,255,255,0.15)'};" onclick="authApp.selectTrip('Harare to Bulawayo', 'T2')"> Bulawayo T2 (01:00 PM)
                    </button>
                    <button class="btn-primary" style="width:auto; padding:7px 12px; font-size:12px; background:#0f766e;" onclick="authApp.printTripManifest()"> Print Manifest
                    </button>
                </div>
            </div>

            <!-- Requirement 1: Total Passengers Statement Banner (Seat Occupancy as Fraction) --> ${this.renderTripStatementCardHTML(trip, 'trip-sec-statement')}

            <!-- Quick Sub-Navigation Filter Tabs -->
            <div class="trip-logistics-nav">
                <button class="trip-logistics-tab ${activeTab === 'all' ? 'active' : ''}" data-tab="all" onclick="authApp.switchTripDetailsTab('all')"> All Trip Details
                </button>
                <button class="trip-logistics-tab ${activeTab === 'depart' ? 'active' : ''}" data-tab="depart" onclick="authApp.switchTripDetailsTab('depart')"> 1. Depart Points Log (Image 1)
                </button>
                <button class="trip-logistics-tab ${activeTab === 'arrivals' ? 'active' : ''}" data-tab="arrivals" onclick="authApp.switchTripDetailsTab('arrivals')"> 2. Drop Point Arrivals (Image 2)
                </button>
                <button class="trip-logistics-tab ${activeTab === 'volume' ? 'active' : ''}" data-tab="volume" onclick="authApp.switchTripDetailsTab('volume')">
                    ↔ 3. Passenger Volume O-D (Image 3)
                </button>
                <button class="trip-logistics-tab ${activeTab === 'prices' ? 'active' : ''}" data-tab="prices" onclick="authApp.switchTripDetailsTab('prices')"> 4. Ticket Prices O-D (Image 4)
                </button>
                <button class="trip-logistics-tab ${activeTab === 'parcels' ? 'active' : ''}" data-tab="parcels" onclick="authApp.switchTripDetailsTab('parcels')"> 5. Parcels (In Progress)
                </button>
                <button class="trip-logistics-tab ${activeTab === 'passengers' ? 'active' : ''}" data-tab="passengers" onclick="authApp.switchTripDetailsTab('passengers')"> 6. Booked Passengers List
                </button>
            </div>

            <!-- Requirement 2: Table 1 - Depart Point Log (Exact Image 1 format) -->
            <div id="trip-sec-depart" class="transit-logistics-card" style="${(activeTab === 'all' || activeTab === 'depart') ? '' : 'display:none;'}">
                <div class="transit-banner-header">
                    <div class="banner-sub">TRANSIT LOGISTICS &amp; PASSENGER DATA</div>
                    <div class="banner-main">TERMINAL POINT / DEPART POINT LOG</div>
                </div>
                <div class="transit-table-wrapper">
                    <table class="transit-table-image1">
                        <thead>
                            <tr>
                                <th style="width:34%;">Depart Point</th>
                                <th style="width:33%;">Terminal Points</th>
                                <th style="width:33%;">Passengers / Tickets</th>
                            </tr>
                        </thead>
                        <tbody> ${trip.departPointsLog.map(dp => {
                                return dp.terminals.map((t, idx) => `
                                    <tr> ${idx === 0 ? `<td rowspan="${dp.terminals.length}" class="group-city">${dp.departPoint}</td>` : ''}
                                        <td style="font-weight:500;">${t.name}</td>
                                        <td class="count-val">${t.count}</td>
                                    </tr>
                                `).join('');
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Requirement 3: Table 2 - Arrivals at Drop Points (Exact Image 2 format) -->
            <div id="trip-sec-arrivals" class="transit-logistics-card" style="${(activeTab === 'all' || activeTab === 'arrivals') ? '' : 'display:none;'}">
                <div class="transit-banner-header">
                    <div class="banner-sub">TRANSIT LOGISTICS: ARRIVALS AT DROP POINTS</div>
                    <div class="banner-main">TOTAL ARRIVALS AT EACH ARRIVAL / DROP POINT</div>
                </div>
                <div class="transit-table-wrapper">
                    <table class="transit-table-image234">
                        <thead>
                            <tr>
                                <th style="width:34%;">Arrival Point</th>
                                <th style="width:33%;">Terminal Point</th>
                                <th style="width:33%;">Passengers</th>
                            </tr>
                        </thead>
                        <tbody> ${trip.dropPointsArrivals.map(ap => {
                                return ap.terminals.map((t, idx) => `
                                    <tr> ${idx === 0 ? `<td rowspan="${ap.terminals.length}" class="group-city">${ap.arrivalPoint}</td>` : ''}
                                        <td style="font-weight:500;">${t.name}</td>
                                        <td style="font-weight:700;">${t.count}</td>
                                    </tr>
                                `).join('');
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Requirement 4: Table 3 - Passenger Volume O-D (Exact Image 3 format) -->
            <div id="trip-sec-volume" class="transit-logistics-card" style="${(activeTab === 'all' || activeTab === 'volume') ? '' : 'display:none;'}">
                <div class="transit-banner-header">
                    <div class="banner-sub">TRANSIT LOGISTICS: PASSENGER VOLUME (O-D)</div>
                    <div class="banner-main">NUMBER OF PASSENGERS FOR SPECIFIC DEPARTURE &amp; ARRIVAL PAIR</div>
                </div>
                <div class="transit-table-wrapper">
                    <table class="transit-table-image234">
                        <thead>
                            <tr>
                                <th style="width:34%;">Origin</th>
                                <th style="width:33%;">Destination</th>
                                <th style="width:33%;">No. of Passengers</th>
                            </tr>
                        </thead>
                        <tbody> ${trip.passengerVolumeOD.map(od => `
                                <tr>
                                    <td class="group-city">${od.origin}</td>
                                    <td style="font-weight:500;">${od.dest}</td>
                                    <td style="font-weight:700;">${od.count}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Requirement 5: Table 4 - Ticket Prices O-D (Exact Image 4 format) -->
            <div id="trip-sec-prices" class="transit-logistics-card" style="${(activeTab === 'all' || activeTab === 'prices') ? '' : 'display:none;'}">
                <div class="transit-banner-header">
                    <div class="banner-sub">TRANSIT LOGISTICS: TICKET PRICES (O-D)</div>
                    <div class="banner-main">TICKET PRICES FOR SPECIFIC ORIGIN &amp; DESTINATION PAIRS</div>
                </div>
                <div class="transit-table-wrapper">
                    <table class="transit-table-image234">
                        <thead>
                            <tr>
                                <th style="width:34%;">Origin</th>
                                <th style="width:33%;">Destination</th>
                                <th style="width:33%;">Ticket Price ($)</th>
                            </tr>
                        </thead>
                        <tbody> ${trip.ticketPricesOD.map(po => {
                                return po.dests.map((d, idx) => `
                                    <tr> ${idx === 0 ? `<td rowspan="${po.dests.length}" class="group-city">${po.origin}</td>` : ''}
                                        <td style="font-weight:500;">${d.dest}</td>
                                        <td style="font-weight:700;">${d.price}</td>
                                    </tr>
                                `).join('');
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Requirement 6: Parcel Section (Destinations & In Progress Notice) -->
            <div id="trip-sec-parcels" class="transit-logistics-card" style="${(activeTab === 'all' || activeTab === 'parcels') ? '' : 'display:none;'}">
                <div class="transit-banner-header">
                    <div class="banner-sub">TRANSIT LOGISTICS &amp; CARGO MANIFEST</div>
                    <div class="banner-main">PARCEL CONSIGNMENTS &amp; DESTINATION DISPATCHES</div>
                </div>
                <div style="padding:16px;">
                    <!-- Notice that Parcel Section is in progress / not fully developed -->
                    <div class="parcel-dev-notice">
                        <div class="parcel-dev-icon"></div>
                        <div style="flex:1;">
                            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
                                <strong style="font-size:15px; color:#b45309;">PARCEL SECTION IN PROGRESS (NOT FULLY DEVELOPED)</strong>
                                <span class="parcel-status-badge">Development Preview</span>
                            </div>
                            <div style="font-size:12.5px; line-height:1.45; color:#78350f;">
                                <strong>System Notice:</strong> The parcel logistics and automated consignment tracking module is still in progress and not fully developed. Barcode handheld scanner syncing, receiver OTP verification, and instant SMS waybill notifications will be available in the next release. Currently displaying registered consignments and their designated destination depots for Trip ${trip.tripId}.
                            </div>
                        </div>
                        <div>
                            <button class="btn-primary" style="background:#d97706; font-size:12px; padding:7px 12px; cursor:not-allowed; opacity:0.85;" title="Feature still in progress" onclick="app.showToast('ℹ Notice: Parcel intake module is under active development.')">
                                + Log Parcel (Coming Soon)
                            </button>
                        </div>
                    </div>

                    <!-- Parcel Consignments Table showing destinations for each parcel -->
                    <div class="transit-table-wrapper" style="border:1px solid #cbd5e1; border-radius:6px;">
                        <table class="passenger-manifest-table">
                            <thead>
                                <tr>
                                    <th style="width:13%;">Waybill #</th>
                                    <th style="width:20%;">Consignment Details</th>
                                    <th style="width:14%;">Origin Depot</th>
                                    <th style="width:18%;">Destination Depot</th>
                                    <th style="width:18%;">Consignee &amp; Contact</th>
                                    <th style="width:7%;">Weight</th>
                                    <th style="width:10%;">Section Status</th>
                                </tr>
                            </thead>
                            <tbody> ${trip.parcels.map(p => `
                                    <tr>
                                        <td><strong>${p.id}</strong></td>
                                        <td style="font-weight:600; color:#0f172a;">${p.desc}</td>
                                        <td><span style="font-size:12px; color:#475569;">${p.origin}</span></td>
                                        <td><strong style="color:#0284c7;"> ${p.destination}</strong></td>
                                        <td style="font-size:12px;">${p.recipient}</td>
                                        <td><span class="age-badge">${p.weight}</span></td>
                                        <td><span class="badge-in-progress">In Progress (Beta)</span></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Requirement 7: Passenger Details Table (Name, Age, Gender) -->
            <div id="trip-sec-passengers" class="transit-logistics-card" style="${(activeTab === 'all' || activeTab === 'passengers') ? '' : 'display:none;'}">
                <div class="transit-banner-header">
                    <div class="banner-sub">PASSENGER MANIFEST &amp; BOARDING LOG</div>
                    <div class="banner-main">BOOKED PASSENGERS LIST (${trip.passengers.length} RECORDED)</div>
                </div>
                <div style="padding:16px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
                        <div style="display:flex; align-items:center; gap:8px; flex:1; max-width:440px;">
                            <input type="text" id="op-passenger-filter-input" placeholder="Search passenger by Name, Age, Gender, Ticket #..." style="width:100%; padding:9px 14px; border-radius:8px; border:1px solid #cbd5e1; outline:none; font-size:13px;" onkeyup="authApp.filterBookedPassengers()">
                        </div>
                        <div style="display:flex; align-items:center; gap:12px; font-size:12.5px; color:#475569; flex-wrap:wrap;">
                            <span id="op-passenger-filter-count" style="font-weight:700; color:#0a2540;">${trip.passengers.length} passengers</span>
                            <span>&bull;</span>
                            <span><strong>Gender Breakdown:</strong> Male: <span style="color:#0284c7; font-weight:bold;">${trip.passengers.filter(p=>p.gender==='Male').length}</span> | Female: <span style="color:#be185d; font-weight:bold;">${trip.passengers.filter(p=>p.gender==='Female').length}</span></span>
                            <button class="btn-primary" style="width:auto; padding:6px 14px; font-size:12px; background:#004d61;" onclick="authApp.printTripManifest()"> Print Manifest
                            </button>
                        </div>
                    </div>

                    <div class="transit-table-wrapper" style="border:1px solid #cbd5e1; border-radius:6px; max-height:480px; overflow-y:auto;">
                        <table class="passenger-manifest-table" id="op-passenger-manifest-table">
                            <thead>
                                <tr>
                                    <th style="width:22%;">Name</th>
                                    <th style="width:10%;">Age</th>
                                    <th style="width:12%;">Gender</th>
                                    <th style="width:12%;">Seat No.</th>
                                    <th style="width:14%;">Ticket ID</th>
                                    <th style="width:18%;">Origin &rarr; Destination</th>
                                    <th style="width:12%;">Boarding Status</th>
                                </tr>
                            </thead>
                            <tbody id="op-passenger-manifest-tbody"> ${trip.passengers.map(p => `
                                    <tr>
                                        <td><strong style="color:#0f172a; font-size:13.5px;">${p.name}</strong></td>
                                        <td><span class="age-badge">${p.age} yrs</span></td>
                                        <td>
                                            <span class="${p.gender === 'Male' ? 'gender-badge-male' : 'gender-badge-female'}"> ${p.gender === 'Male' ? '♂ Male' : '♀ Female'}
                                            </span>
                                        </td>
                                        <td><strong style="color:#0284c7;">Seat ${p.seat}</strong></td>
                                        <td><code style="font-size:12px; background:#f1f5f9; padding:2px 6px; border-radius:4px;">${p.ticket}</code></td>
                                        <td><span style="font-weight:600; color:#334155;">${p.origin} &rarr; ${p.dest}</span></td>
                                        <td>
                                            <span style="background:${p.status === 'Boarded' ? '#27ae60' : (p.status === 'Checked-in' ? '#f39c12' : '#64748b')}; color:#fff; font-size:11px; padding:2px 8px; border-radius:10px; font-weight:bold;"> ${p.status}
                                            </span>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Neat Bottom Window Navigation Bar with Back Option -->
            <div class="operator-trip-window-bottombar">
                <button class="operator-window-back-btn" onclick="authApp.closeTripWindow()" title="Navigate back to Main Menu">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    <span>Back to Main Menu</span>
                </button>
                <span style="font-size:12px; color:#475569; font-weight:600;"> Viewing Trip <strong>${trip.tripId}</strong> &bull; ${trip.route}
                </span>
            </div>
        `;
    },

    renderOperatorHomeView() {
        const isTripWinOpen = !!this._operatorTripWindowOpen;
        const trip = this.getSelectedTripData();
        return `
            <!-- MAIN MENU VIEW (Default Window: Schedule for the Day + Map Preview + Passenger Statement + Journey Operational Status + Emergency Contact Services) -->
            <div id="operator-home-main-menu" class="operator-main-menu-window" style="display:${isTripWinOpen ? 'none' : 'block'};">
                <!-- Top Row Grid (Schedule for the Day + Map Preview) -->
                <div class="operator-dashboard-grid" style="margin-bottom:18px;">
                    <!-- Schedule for the Day Card -->
                    <div class="operator-card">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
                            <div>
                                <h3 class="operator-card-title" style="margin:0;">Schedule for the Day</h3>
                                <div style="font-size:11.5px; color:#e0f7fa; margin-top:2px;"> Click on <strong style="color:#fef08a;">T1</strong> or <strong style="color:#fef08a;">T2</strong> under Departure Times to inspect trip details
                                </div>
                            </div>
                            <span style="background:rgba(255,255,255,0.2); color:#fff; font-size:11px; font-weight:bold; padding:3px 10px; border-radius:8px; letter-spacing:0.5px;"> CURRENT ROSTER
                            </span>
                        </div>

                        <div class="operator-table-container" id="operator-schedule-table-container"> ${this.renderScheduleTableHTML()}
                        </div>

                        <div style="margin-top:10px; background:rgba(0,0,0,0.18); padding:8px 12px; border-radius:8px; font-size:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                            <span id="op-schedule-active-summary"> Active Selection: <strong style="color:#fef08a;">Trip ${this._selectedTrip || 'T1'}</strong> &bull; <strong style="color:#ffffff;">${this._selectedRoute || 'Harare to Bulawayo'}</strong></span>
                            <span style="font-size:11.5px; color:#bae6fd; font-weight:600;">Click any T1 or T2 departure time above to view logistics</span>
                        </div>
                    </div>

                    <!-- Map Preview Circular Radar Widget -->
                    <div class="operator-map-preview-wrap">
                        <div class="operator-map-preview-circle" onclick="app.showScreen('map-view-screen')" title="Click to open Full Interactive Map">
                            <div class="operator-map-preview-title">Map<br>Preview</div>
                            <!-- Schematic Transit Map Vector matching reference image -->
                            <svg viewBox="0 0 200 200" style="width:100%; height:100%; position:absolute; top:0; left:0; pointer-events:none;">
                                <!-- Soft water bodies / regional land forms -->
                                <rect width="200" height="200" fill="#f4fafb" />
                                <path d="M 0,160 Q 50,140 100,165 T 200,150 L 200,200 L 0,200 Z" fill="#e0f2f1" opacity="0.6" />
                                <path d="M 120,0 Q 150,40 170,90 T 200,120 L 200,0 Z" fill="#e0f2f1" opacity="0.5" />
                                
                                <!-- Soft transit gridlines -->
                                <line x1="20" y1="20" x2="180" y2="180" stroke="#e0e0e0" stroke-width="0.7" stroke-dasharray="2 3" />
                                <line x1="180" y1="20" x2="20" y2="180" stroke="#e0e0e0" stroke-width="0.7" stroke-dasharray="2 3" />
                                
                                <!-- Route Line 1: Orange / Yellow Corridor (Harare to Bulawayo Corridor) -->
                                <path d="M 35,58 L 70,75 L 115,75 L 140,105 L 158,150" fill="none" stroke="#f39c12" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
                                
                                <!-- Route Line 2: Red / Coral Corridor (Cross Border / Main Highway) -->
                                <path d="M 28,68 L 65,85 L 105,85 L 145,120 L 175,135" fill="none" stroke="#e74c3c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />

                                <!-- Route Line 3: Teal Regional Trunk (Central Hub Loop) -->
                                <path d="M 60,140 L 75,100 L 100,68 L 130,68 L 160,95 L 160,135" fill="none" stroke="#00828a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
                                
                                <!-- Route Line 4: Green Express Link -->
                                <path d="M 70,75 L 70,120 L 105,155 L 140,155" fill="none" stroke="#2ecc71" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />

                                <!-- Route Line 5: Purple Regional Link -->
                                <path d="M 100,68 L 100,120 L 125,145" fill="none" stroke="#9b59b6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />

                                <!-- Interchange Stations / Nodes -->
                                <circle cx="35" cy="58" r="3.5" fill="#ffffff" stroke="#f39c12" stroke-width="2" />
                                <circle cx="70" cy="75" r="4.5" fill="#ffffff" stroke="#09233f" stroke-width="2.5" />
                                <circle cx="100" cy="68" r="4" fill="#ffffff" stroke="#00828a" stroke-width="2" />
                                <circle cx="115" cy="75" r="4" fill="#ffffff" stroke="#e74c3c" stroke-width="2" />
                                <circle cx="140" cy="105" r="4.5" fill="#ffffff" stroke="#09233f" stroke-width="2.5" />
                                <circle cx="75" cy="100" r="3.5" fill="#ffffff" stroke="#00828a" stroke-width="2" />
                                <circle cx="70" cy="120" r="3.5" fill="#ffffff" stroke="#2ecc71" stroke-width="2" />
                                <circle cx="105" cy="155" r="4" fill="#ffffff" stroke="#2ecc71" stroke-width="2" />
                                <circle cx="158" cy="150" r="4" fill="#ffffff" stroke="#f39c12" stroke-width="2" />
                                <circle cx="175" cy="135" r="3.5" fill="#ffffff" stroke="#e74c3c" stroke-width="2" />
                            </svg>
                            <div style="position:absolute; bottom:12px; background:rgba(0,130,138,0.92); color:#ffffff; font-size:10px; font-weight:800; padding:2px 10px; border-radius:12px; letter-spacing:0.5px; z-index:3;"> LIVE RADAR
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Official Journey Passenger Statement Banner (Image 1 section displayed on Main Menu) -->
                <div id="op-main-menu-statement-container" style="margin-bottom:18px;"> ${this.renderTripStatementCardHTML(trip, 'op-main-menu-trip-statement')}
                </div>

                <!-- Bottom Row Grid (Emergency Contact Services + In-Transit Operations) -->
                <div class="operator-dashboard-grid">
                    <!-- In-Transit Operations Dispatch Card -->
                    <div class="operator-card">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                            <h3 class="operator-card-title" style="margin:0;">Journey Operational Status</h3>
                            <span style="background:rgba(46,204,113,0.25); color:#2ecc71; border:1px solid #2ecc71; font-size:11px; padding:2px 8px; border-radius:10px; font-weight:bold;">
                                ● ACTIVE VOYAGE
                            </span>
                        </div>
                        <div style="background:#ffffff; border-radius:8px; padding:14px; color:#0f172a; border:1px solid #7cb9cb; font-size:13px; line-height:1.5;">
                            <div style="display:flex; justify-content:space-between; border-bottom:1px solid #e2e8f0; padding-bottom:8px; margin-bottom:8px;">
                                <span>Active Route Corridor:</span>
                                <strong id="op-status-route-val" style="color:#006d77;">${this._selectedRoute || 'Harare to Bulawayo'}</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between;">
                                <span>Selected Trip Schedule:</span>
                                <strong id="op-status-trip-val" style="color:#0284c7;">Trip ${this._selectedTrip || 'T1'}</strong>
                            </div>
                        </div>
                    </div>

                    <!-- Emergency Contact Services Card -->
                    <div class="operator-emergency-card">
                        <div>
                            <h3 class="operator-emergency-title">Emergency<br>Contact<br>Services</h3>
                            <div class="operator-emergency-sub">Emergency Services Dial</div>
                            <div class="operator-emergency-text">Quick contact resources</div>
                        </div>

                        <div style="display:flex; flex-direction:column; gap:8px;">
                            <div class="operator-dial-btn" onclick="authApp.dialEmergency('s73')">
                                <span> s73 / Central Dispatch</span>
                                <span style="background:#e74c3c; font-size:10px; padding:2px 6px; border-radius:4px;">DIAL</span>
                            </div>
                            <div class="operator-dial-btn" onclick="authApp.dialEmergency('police')">
                                <span> Police Highway: 999</span>
                                <span style="background:#2980b9; font-size:10px; padding:2px 6px; border-radius:4px;">CALL</span>
                            </div>
                            <div class="operator-dial-btn" onclick="authApp.dialEmergency('ambulance')">
                                <span> Ambulance: 994</span>
                                <span style="background:#27ae60; font-size:10px; padding:2px 6px; border-radius:4px;">CALL</span>
                            </div>
                        </div>

                        <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:4px;">
                            <div style="font-size:11px; color:#e0f7fa;">
                                <div>Harare Time (CAT)</div>
                                <strong id="operator-digital-clock" style="font-size:13.5px; color:#ffffff;">--:-- CAT</strong>
                            </div>
                            <!-- Analog Speedometer / Clock Dial Widget -->
                            <div class="operator-clock-widget">
                                <svg id="operator-clock-svg" viewBox="0 0 100 100" style="width:100%; height:100%;">
                                    <circle cx="50" cy="50" r="46" fill="#072033" stroke="#4dd0e1" stroke-width="2"/>
                                    <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="1" stroke-dasharray="2 6"/>
                                    <!-- 12 dial ticks -->
                                    <line x1="50" y1="8" x2="50" y2="13" stroke="#80deea" stroke-width="2"/>
                                    <line x1="50" y1="87" x2="50" y2="92" stroke="#80deea" stroke-width="2"/>
                                    <line x1="8" y1="50" x2="13" y2="50" stroke="#80deea" stroke-width="2"/>
                                    <line x1="87" y1="50" x2="92" y2="50" stroke="#80deea" stroke-width="2"/>
                                    <!-- Hands -->
                                    <line id="op-clock-hour" x1="50" y1="50" x2="50" y2="28" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
                                    <line id="op-clock-min" x1="50" y1="50" x2="50" y2="18" stroke="#4dd0e1" stroke-width="2" stroke-linecap="round"/>
                                    <line id="op-clock-sec" x1="50" y1="50" x2="50" y2="14" stroke="#ff5252" stroke-width="1.5" stroke-linecap="round"/>
                                    <circle cx="50" cy="50" r="3.5" fill="#ffffff"/>
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- SEPARATE TRIP DETAILS WINDOW (Opens with Left-to-Right Slide when clicking T1 or T2) -->
            <div id="operator-trip-window-view" class="operator-trip-separate-window ${isTripWinOpen ? 'operator-window-slide-ltr' : ''}" style="display:${isTripWinOpen ? 'block' : 'none'};">
                <!-- Dynamic Trip Logistics & Manifest Details Container (Items 1 through 7) -->
                <div id="operator-trip-details-container" style="margin-bottom:20px;"> ${this.renderTripDetailsView()}
                </div>
            </div>
        `;
    },

    renderOperatorChatView() {
        const u = this.currentUser || {};
        const busId = u.assignedBus || u.busId || 'IA-D038-CT';
        const name = u.name || 'Joseph Mpofu';
        const selectedTrip = this._selectedTrip || 'T1';

        if (typeof socialApp !== 'undefined' && typeof socialApp.renderOperatorCommsConsole === 'function') {
            return socialApp.renderOperatorCommsConsole(busId, name, selectedTrip);
        }

        return `
            <div class="operator-card" style="min-height:480px;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.2); padding-bottom:12px; margin-bottom:14px;">
                    <div>
                        <h3 class="operator-card-title" style="margin:0;">In-Cab Comms & Dispatch Radio</h3>
                        <div style="font-size:12px; color:#e0f7fa; margin-top:2px;"> Active Channel: <strong>Inter Africa Dispatch &bull; Bus ${busId}</strong> &bull; Conductor: <strong>Tendai Hove</strong>
                        </div>
                    </div>
                    <span style="background:#27ae60; color:#fff; font-size:11px; padding:3px 8px; border-radius:12px; font-weight:bold;">
                        ● SECURE RADIO CONNECTED
                    </span>
                </div>

                <div style="background:#ffffff; border-radius:8px; padding:16px; flex:1; min-height:260px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; color:#0f172a; border:1px solid #7cb9cb;">
                    <div style="align-self:flex-start; background:#e2f1f5; border-radius:8px; padding:8px 12px; max-width:80%;">
                        <div style="font-size:11px; font-weight:bold; color:#006d77;">Central Dispatch (Harare Main Depot) &bull; 05:45 AM</div>
                        <div style="font-size:13px; margin-top:2px;">Bus ${busId} cleared for Harare departure on Masvingo corridor. Manifest confirmed at 65 passengers.</div>
                    </div>
                    <div style="align-self:flex-end; background:#dcfce7; border-radius:8px; padding:8px 12px; max-width:80%; text-align:right;">
                        <div style="font-size:11px; font-weight:bold; color:#15803d;">${name} (Driver) &bull; 05:50 AM</div>
                        <div style="font-size:13px; margin-top:2px;">Engine check completed. Boarding Town passengers now. Scheduled 06:00 AM pull-out.</div>
                    </div>
                    <div style="align-self:flex-start; background:#fef3c7; border-radius:8px; padding:8px 12px; max-width:80%;">
                        <div style="font-size:11px; font-weight:bold; color:#b45309;">Tendai Hove (Conductor) &bull; 05:55 AM</div>
                        <div style="font-size:13px; margin-top:2px;">Town boarding finished (20 tickets). Mbare Musika platform is ready for next pickup.</div>
                    </div>
                </div>

                <div style="display:flex; gap:10px; margin-top:14px;">
                    <input type="text" id="operator-chat-input" placeholder="Type transmission to dispatch / conductor..." style="flex:1; padding:10px 14px; border-radius:8px; border:none; outline:none; font-size:13px;">
                    <button class="btn-primary" style="width:auto; padding:10px 20px; font-weight:bold; background:#004d61;" onclick="app.showToast('Transmission sent to central dispatch and conductor.'); document.getElementById('operator-chat-input').value='';"> Broadcast
                    </button>
                </div>
            </div>
        `;
    },

    renderOperatorFoodView() {
        const u = this.currentUser || {};
        const busId = u.assignedBus || u.busId || 'IA-D038-CT';
        let liveFoodRows = '';
        let extraCount = 0;
        try {
            const raw = localStorage.getItem('travelwise_v3_food_orders');
            const foodOrders = raw ? JSON.parse(raw) : [];
            extraCount = foodOrders.length;
            liveFoodRows = foodOrders.map(fo => `
                <tr>
                    <td><strong>#${fo.orderId}</strong></td>
                    <td><strong>Seat ${fo.seat}</strong></td>
                    <td>${fo.passengerName}</td>
                    <td>${fo.itemsSummary} ($${Number(fo.total || 0).toFixed(2)})</td>
                    <td>${fo.deliveryStop}</td>
                    <td><span style="background:#2ecc71; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">${fo.status || 'Synced Live'}</span></td>
                </tr>
            `).join('');
        } catch (e) {}

        return `
            <div class="operator-card" style="min-height:480px;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.2); padding-bottom:12px; margin-bottom:14px;">
                    <div>
                        <h3 class="operator-card-title" style="margin:0;">Passenger Food & Refreshment Orders</h3>
                        <div style="font-size:12px; color:#e0f7fa; margin-top:2px;"> Pre-booked In-Transit Catering for <strong>${busId}</strong> &bull; Total Orders: <strong>${28 + extraCount} Meals</strong>
                        </div>
                    </div>
                    <button class="btn-primary" style="width:auto; font-size:12px; padding:6px 12px; background:#004d61;" onclick="app.showToast('Catering manifest printed & synced.')"> Print Manifest
                    </button>
                </div>

                <div class="operator-table-container">
                    <table class="operator-table">
                        <thead>
                            <tr>
                                <th>Order Ref</th>
                                <th>Seat No.</th>
                                <th>Passenger Name</th>
                                <th>Catering Item</th>
                                <th>Station Pickup / Drop</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody> ${liveFoodRows}
                            <tr>
                                <td><strong>#FD-1082</strong></td>
                                <td><strong>Seat 12A</strong></td>
                                <td>Farai Chiweshe</td>
                                <td>Chicken Inn 2-Piece Meal + Soda</td>
                                <td>Kadoma Halfway House</td>
                                <td><span style="background:#27ae60; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">Ready</span></td>
                            </tr>
                            <tr>
                                <td><strong>#FD-1083</strong></td>
                                <td><strong>Seat 14C</strong></td>
                                <td>Ruvimbo Moyo</td>
                                <td>Beef Burger & Chips Combo</td>
                                <td>Kadoma Halfway House</td>
                                <td><span style="background:#27ae60; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">Ready</span></td>
                            </tr>
                            <tr>
                                <td><strong>#FD-1084</strong></td>
                                <td><strong>Seat 22B</strong></td>
                                <td>Tafadzwa Sibanda</td>
                                <td>Fresh Roast Chicken Wrap + Juice</td>
                                <td>Kwekwe Junction</td>
                                <td><span style="background:#f39c12; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">Preparing</span></td>
                            </tr>
                            <tr>
                                <td><strong>#FD-1085</strong></td>
                                <td><strong>Seat 04A</strong></td>
                                <td>Grace Nyoni</td>
                                <td>Pure Still Mineral Water 500ml x 2</td>
                                <td>On-Board Delivery</td>
                                <td><span style="background:#3498db; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">Delivered</span></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    renderOperatorSearchView() {
        const u = this.currentUser || {};
        const busId = u.assignedBus || u.busId || 'IA-D038-CT';

        let liveBookingRows = '';
        try {
            const raw = localStorage.getItem('travelwise_v3_bookings');
            const bookings = raw ? JSON.parse(raw) : [];
            liveBookingRows = bookings.map(b => {
                let badgeBg = '#2ecc71';
                let badgeText = b.isCurrentActive ? 'BOARDED' : 'SCHEDULED';
                if (b.status === 'Cancelled') {
                    badgeBg = '#e74c3c';
                    badgeText = 'CANCELLED';
                } else if (b.status === 'Completed') {
                    badgeBg = '#3498db';
                    badgeText = 'COMPLETED';
                }
                return `
                    <tr>
                        <td><strong>${b.ticketId}</strong></td>
                        <td>${b.passengerName || 'Traveller'}</td>
                        <td>${b.passengerIdNumber && b.passengerIdNumber !== 'N/A' ? b.passengerIdNumber : 'TW-VERIFIED'}</td>
                        <td><strong>Seat ${b.seat || 'Open'}</strong></td>
                        <td>${b.departureStation || b.origin || 'Main'}</td>
                        <td>${b.arrivalStation || b.destination || 'Terminus'}</td>
                        <td><span style="background:${badgeBg}; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">${badgeText}</span></td>
                    </tr>
                `;
            }).join('');
        } catch (e) {}

        return `
            <div class="operator-card" style="min-height:480px;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.2); padding-bottom:12px; margin-bottom:14px;">
                    <div>
                        <h3 class="operator-card-title" style="margin:0;">Passenger Ticket & Manifest Search</h3>
                        <div style="font-size:12px; color:#e0f7fa; margin-top:2px;"> Live Boarding Verification for <strong>${busId}</strong> (Synced with Traveller Bookings)
                        </div>
                    </div>
                </div>

                <div style="display:flex; gap:10px; margin-bottom:16px;">
                    <input type="text" id="op-manifest-search" placeholder="Search passenger by Ticket #, National ID, or Name..." style="flex:1; padding:10px 14px; border-radius:8px; border:none; outline:none; font-size:13px;" onkeyup="authApp.filterOperatorManifest()">
                    <button class="btn-primary" style="width:auto; padding:10px 20px; font-weight:bold; background:#004d61;" onclick="authApp.filterOperatorManifest(); app.showToast('Searching active trip manifest...')"> Search
                    </button>
                </div>

                <div class="operator-table-container">
                    <table class="operator-table" id="op-manifest-table">
                        <thead>
                            <tr>
                                <th>Ticket ID</th>
                                <th>Passenger Name</th>
                                <th>National ID</th>
                                <th>Seat No.</th>
                                <th>Pickup Station</th>
                                <th>Destination</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody> ${liveBookingRows}
                            <tr>
                                <td><strong>TW-64719</strong></td>
                                <td>Kudakwashe Shumba</td>
                                <td>63219485K04</td>
                                <td><strong>Seat 01</strong></td>
                                <td>Town Main</td>
                                <td>Masvingo Rank</td>
                                <td><span style="background:#27ae60; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">BOARDED</span></td>
                            </tr>
                            <tr>
                                <td><strong>TW-64720</strong></td>
                                <td>Chipo Mutasa</td>
                                <td>48192837L18</td>
                                <td><strong>Seat 02</strong></td>
                                <td>Mbare Musika</td>
                                <td>Masvingo Rank</td>
                                <td><span style="background:#f39c12; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">CHECKED-IN</span></td>
                            </tr>
                            <tr>
                                <td><strong>TW-64721</strong></td>
                                <td>Blessing Ndlovu</td>
                                <td>22384910W21</td>
                                <td><strong>Seat 03</strong></td>
                                <td>Boka Express</td>
                                <td>Masvingo Rank</td>
                                <td><span style="background:#94a3b8; color:#fff; font-size:11px; padding:2px 6px; border-radius:4px;">PENDING</span></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    filterOperatorManifest() {
        const query = (document.getElementById('op-manifest-search')?.value || '').toLowerCase();
        const rows = document.querySelectorAll('#op-manifest-table tbody tr');
        rows.forEach(r => {
            const text = r.textContent.toLowerCase();
            r.style.display = text.includes(query) ? '' : 'none';
        });
    },

    toggleOperatorDuty() {
        this._operatorOnDuty = !this._operatorOnDuty;
        const pill = document.getElementById('op-duty-toggle');
        if (pill) {
            if (this._operatorOnDuty) {
                pill.style.background = 'rgba(46, 204, 113, 0.25)';
                pill.style.color = '#2ecc71';
                pill.style.borderColor = '#2ecc71';
                pill.innerText = '✓ ON DUTY';
                app.showToast('Duty active. Shift log synchronized.');
            } else {
                pill.style.background = 'rgba(243, 156, 18, 0.25)';
                pill.style.color = '#f39c12';
                pill.style.borderColor = '#f39c12';
                pill.innerText = 'STANDBY';
                app.showToast('Duty status set to Standby / Rest Break.');
            }
        }
    },

    dialEmergency(type) {
        if (type === 's73') {
            app.showToast(' Connecting to Inter Africa Fleet Dispatch (s73 / +263 77 212 3456)...');
        } else if (type === 'police') {
            app.showToast(' Contacting Zimbabwe Republic Police Traffic Control (999 / 0242-748836)...');
        } else if (type === 'ambulance') {
            app.showToast(' Contacting Emergency Medical Services & Ambulance (994 / 112)...');
        } else {
            app.showToast('Dialing Emergency Services...');
        }
    },

    toggleWeeklyScheduleModal() {
        const m = document.getElementById('operator-weekly-modal');
        if (!m) return;
        m.style.display = 'flex';
        m.classList.remove('hidden');
    },

    closeWeeklyScheduleModal() {
        const m = document.getElementById('operator-weekly-modal');
        if (!m) return;
        m.style.display = 'none';
        m.classList.add('hidden');
    },

    startOperatorClock() {
        if (this._operatorClockInterval && typeof clearInterval !== 'undefined') {
            clearInterval(this._operatorClockInterval);
            this._operatorClockInterval = null;
        }

        const updateClock = () => {
            const now = new Date();
            // Harare is UTC+2 (CAT)
            const digital = document.getElementById('operator-digital-clock');
            if (digital) {
                const hours = String(now.getHours()).padStart(2, '0');
                const mins = String(now.getMinutes()).padStart(2, '0');
                const secs = String(now.getSeconds()).padStart(2, '0');
                digital.innerText = `${hours}:${mins}:${secs} CAT`;
            }

            // Analog hands rotation
            const s = now.getSeconds();
            const m = now.getMinutes();
            const h = now.getHours() % 12;

            const secDeg = s * 6;
            const minDeg = m * 6 + s * 0.1;
            const hrDeg = h * 30 + m * 0.5;

            const secHand = document.getElementById('op-clock-sec');
            const minHand = document.getElementById('op-clock-min');
            const hrHand = document.getElementById('op-clock-hour');

            if (secHand && secHand.setAttribute) secHand.setAttribute('transform', `rotate(${secDeg} 50 50)`);
            if (minHand && minHand.setAttribute) minHand.setAttribute('transform', `rotate(${minDeg} 50 50)`);
            if (hrHand && hrHand.setAttribute) hrHand.setAttribute('transform', `rotate(${hrDeg} 50 50)`);
        };

        updateClock();
        if (typeof setInterval !== 'undefined') {
            this._operatorClockInterval = setInterval(updateClock, 1000);
            if (this._operatorClockInterval && typeof this._operatorClockInterval.unref === 'function') {
                this._operatorClockInterval.unref();
            }
        }
    }
};
