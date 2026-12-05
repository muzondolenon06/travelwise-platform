// ============================================================================
// TRAVELWISE SOCIAL & IN-TRANSIT COMMS ENGINE (social.js)
// Implements:
//  1. Instagram-Style Transport Service Provider Feed & 24h Stories ("Pulse")
//  2. Journey-Specific Live Group Chats ("Coach Lounge")
//  3. Direct Passenger <-> Bus Operator Messaging & Complaint / Issue Desk
//  4. Real-Time Sync via LocalStorage + BroadcastChannel + PocketBase Adapter
// ============================================================================

const SOCIAL_POSTS_KEY = 'travelwise_v3_social_posts';
const SOCIAL_STORIES_KEY = 'travelwise_v3_social_stories';
const SOCIAL_ROOMS_KEY = 'travelwise_v3_journey_rooms';
const SOCIAL_COMPLAINTS_KEY = 'travelwise_v3_operator_complaints';
const SOCIAL_RADIO_KEY = 'travelwise_v3_dispatch_radio';
const SOCIAL_PB_CONFIG_KEY = 'travelwise_v3_pb_config';

const socialApp = {
    activeTravelerTab: 'feed',       // 'feed' | 'group' | 'operator' activeOperatorTab: 'complaints', // 'complaints' | 'group' | 'radio' activeCompanyTab: 'publish',     // 'publish' | 'complaints' feedCompanyFilter: 'ALL',
    feedSearchQuery: '',
    feedSavedOnly: false,
    selectedRoomId: null,
    selectedComplaintId: null,
    operatorSelectedComplaintId: null,
    activeStoryModal: null,          // { company, stories, index, timer }
    syncChannel: null,

    // Brand visual metadata for Zimbabwe & Regional Coach Operators
    providerBranding: {
        'Inter Africa': {
            abbr: 'IA',
            handle: '@interafricacoaches',
            gradient: 'linear-gradient(135deg, #004d61 0%, #00828a 50%, #00e5ff 100%)',
            accent: '#00e5ff',
            badge: 'Verified Fleet Operator',
            hq: 'Harare Main Depot'
        },
        'Eagle Liner': {
            abbr: 'EL',
            handle: '@eagleliner_zw',
            gradient: 'linear-gradient(135deg, #7c2d12 0%, #ea580c 55%, #facc15 100%)',
            accent: '#f59e0b',
            badge: 'Verified Cross-Border & Local',
            hq: 'Roadport Harare / JHB'
        },
        'CAG Tours': {
            abbr: 'CAG',
            handle: '@cagtours_official',
            gradient: 'linear-gradient(135deg, #065f46 0%, #10b981 60%, #34d399 100%)',
            accent: '#10b981',
            badge: 'Verified Luxury Coach',
            hq: 'Harare Showgrounds Terminal'
        },
        'City Link': {
            abbr: 'CL',
            handle: '@citylink_luxury',
            gradient: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 55%, #60a5fa 100%)',
            accent: '#3b82f6',
            badge: 'Verified Executive Coach',
            hq: 'Meikles / Rainbow Towers'
        },
        'Intercape': {
            abbr: 'IC',
            handle: '@intercape_africa',
            gradient: 'linear-gradient(135deg, #4c1d95 0%, #7c3aed 55%, #c084fc 100%)',
            accent: '#a855f7',
            badge: 'Verified Regional Sleeperliner',
            hq: 'Roadport International'
        },
        'Mukumba Brothers': {
            abbr: 'MB',
            handle: '@mukumbabrothers',
            gradient: 'linear-gradient(135deg, #831843 0%, #db2777 60%, #f472b6 100%)',
            accent: '#ec4899',
            badge: 'Verified Highway Express',
            hq: 'Mbare Musika / Mutare'
        },
        'ZUPCO': {
            abbr: 'ZP',
            handle: '@zupco_national',
            gradient: 'linear-gradient(135deg, #14532d 0%, #16a34a 55%, #86efac 100%)',
            accent: '#22c55e',
            badge: 'National Public Carrier',
            hq: 'Belvedere Depot Harare'
        },
        'Stallion Cruise': {
            abbr: 'SC',
            handle: '@stallioncruise_zw',
            gradient: 'linear-gradient(135deg, #312e81 0%, #4f46e5 55%, #818cf8 100%)',
            accent: '#6366f1',
            badge: 'Verified Highway Carrier',
            hq: 'Harare / Victoria Falls'
        }
    },

    init() {
        this.ensureSeedData();
        this.setupRealtimeSync();
    },

    getBrand(companyName) {
        return this.providerBranding[companyName] || {
            abbr: (companyName || 'TW').slice(0, 2).toUpperCase(),
            handle: '@' + String(companyName || 'travelwise').toLowerCase().replace(/[^a-z0-9]/g, '') + '_zw',
            gradient: 'linear-gradient(135deg, #08283d 0%, #00828a 100%)',
            accent: '#00e5ff',
            badge: 'Verified Transport Provider',
            hq: 'Zimbabwe Network'
        };
    },

    loadJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed !== null && parsed !== undefined ? parsed : fallback;
        } catch (e) {
            return fallback;
        }
    },

    saveJSON(key, value, broadcastEvent = null) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            if (broadcastEvent && this.syncChannel) {
                this.syncChannel.postMessage({
                    type: broadcastEvent,
                    key,
                    timestamp: Date.now()
                });
            }
        } catch (e) {
            console.warn('socialApp.saveJSON error:', e);
        }
    },

    setupRealtimeSync() {
        if (typeof window === 'undefined') return;
        try {
            if (typeof BroadcastChannel !== 'undefined' && !this.syncChannel) {
                this.syncChannel = new BroadcastChannel('travelwise_social_sync');
                this.syncChannel.onmessage = () => {
                    this.refreshVisibleViews();
                };
            }
            window.addEventListener('storage', (evt) => {
                if (evt && evt.key && evt.key.startsWith('travelwise_v3_')) {
                    this.refreshVisibleViews();
                }
            });
        } catch (e) {
            // Ignore in restricted environments
        }
    },

    refreshVisibleViews() {
        if (typeof document === 'undefined') return;
        const chatScreen = document.getElementById('traveler-chat-screen');
        if (chatScreen && chatScreen.classList.contains('active')) {
            this.renderTravelerSocialHub();
        }
        const opScreen = document.getElementById('operator-dashboard-screen');
        if (opScreen && opScreen.classList.contains('active') && typeof authApp !== 'undefined' && authApp._operatorActiveTab === 'chat') {
            authApp.renderOperatorDashboard();
        }
        const coScreen = document.getElementById('company-dashboard-screen');
        if (coScreen && coScreen.classList.contains('active') && this._companySectionActive) {
            this.renderCompanySocialManager();
        }
    },

    // =========================================================================
    // SEED DATA (PROVIDER FEED, 24H STORIES, JOURNEY GROUP CHATS, COMPLAINTS)
    // =========================================================================
    ensureSeedData() {
        const existingPosts = this.loadJSON(SOCIAL_POSTS_KEY, null);
        if (!Array.isArray(existingPosts) || existingPosts.length === 0) {
            this.saveJSON(SOCIAL_POSTS_KEY, this.getDefaultPosts());
        }

        const existingStories = this.loadJSON(SOCIAL_STORIES_KEY, null);
        if (!Array.isArray(existingStories) || existingStories.length === 0) {
            this.saveJSON(SOCIAL_STORIES_KEY, this.getDefaultStories());
        }

        const existingRooms = this.loadJSON(SOCIAL_ROOMS_KEY, null);
        if (!Array.isArray(existingRooms) || existingRooms.length === 0) {
            this.saveJSON(SOCIAL_ROOMS_KEY, this.getDefaultJourneyRooms());
        }

        const existingComplaints = this.loadJSON(SOCIAL_COMPLAINTS_KEY, null);
        if (!Array.isArray(existingComplaints) || existingComplaints.length === 0) {
            this.saveJSON(SOCIAL_COMPLAINTS_KEY, this.getDefaultComplaints());
        }

        const existingRadio = this.loadJSON(SOCIAL_RADIO_KEY, null);
        if (!Array.isArray(existingRadio) || existingRadio.length === 0) {
            this.saveJSON(SOCIAL_RADIO_KEY, this.getDefaultDispatchRadio());
        }
    },

    getDefaultStories() {
        const now = Date.now();
        return [
            {
                id: 'STORY-IA-1',
                company: 'Inter Africa',
                routeTag: 'Harare ➔ Bulawayo (T1)',
                badgeText: ' LIVE BOARDING CALL',
                headline: 'Coach IA-D038-CT Boarding at Mbare Musika Bay 4',
                caption: 'Captain Joseph Mpofu & Conductor Tendai Hove are on deck. Free 5G Wi-Fi & USB-C fast charging active at all seats.',
                bgGradient: 'linear-gradient(145deg, #041c2c 0%, #004d61 50%, #00828a 100%)',
                createdAt: now - 25 * 60 * 1000,
                expiresAt: now + 23 * 3600 * 1000,
                viewedByMe: false
            },
            {
                id: 'STORY-EL-1',
                company: 'Eagle Liner',
                routeTag: 'Harare ➔ Johannesburg',
                badgeText: ' BORDER CLEARANCE UPDATE',
                headline: 'Beitbridge Fast-Track Coach Lane Moving Smoothly (22 Mins)',
                caption: 'All Eagle Liner Cross-Border coaches today have pre-cleared electronic passenger manifests for rapid customs processing.',
                bgGradient: 'linear-gradient(145deg, #431407 0%, #9a3412 50%, #ea580c 100%)',
                createdAt: now - 55 * 60 * 1000,
                expiresAt: now + 22 * 3600 * 1000,
                viewedByMe: false
            },
            {
                id: 'STORY-CAG-1',
                company: 'CAG Tours',
                routeTag: 'Harare ➔ Victoria Falls',
                badgeText: ' NEW SCANIA IRIZAR FLEET',
                headline: 'Introducing 3 New Recliner Coaches on the HRE–VFA Corridor',
                caption: 'Extra legroom, onboard hot meal pre-ordering, and quiet night-cabin lighting now live on all morning & evening departures.',
                bgGradient: 'linear-gradient(145deg, #022c22 0%, #065f46 55%, #10b981 100%)',
                createdAt: now - 110 * 60 * 1000,
                expiresAt: now + 21 * 3600 * 1000,
                viewedByMe: false
            },
            {
                id: 'STORY-CL-1',
                company: 'City Link',
                routeTag: 'Harare ➔ Bulawayo Executive',
                badgeText: ' EXECUTIVE LOUNGE',
                headline: 'Complimentary Barista Coffee & Pastries Before 06:00 AM Departure',
                caption: 'Show your TravelWise QR Boarding Pass at Rainbow Towers Executive Bay for complimentary pre-boarding refreshments.',
                bgGradient: 'linear-gradient(145deg, #172554 0%, #1d4ed8 55%, #3b82f6 100%)',
                createdAt: now - 180 * 60 * 1000,
                expiresAt: now + 20 * 3600 * 1000,
                viewedByMe: false
            },
            {
                id: 'STORY-IC-1',
                company: 'Intercape',
                routeTag: 'Bulawayo ➔ Gaborone / JHB',
                badgeText: ' WEEKEND PROMO',
                headline: '15% Off Early-Bird Return Tickets Booked on TravelWise',
                caption: 'Book your cross-border return seat at least 48 hours ahead and unlock priority luggage allowance (up to 40kg).',
                bgGradient: 'linear-gradient(145deg, #2e1065 0%, #6d28d9 55%, #9333ea 100%)',
                createdAt: now - 240 * 60 * 1000,
                expiresAt: now + 18 * 3600 * 1000,
                viewedByMe: false
            }
        ];
    },

    getDefaultPosts() {
        const now = Date.now();
        return [
            {
                id: 'POST-1001',
                company: 'Inter Africa',
                verified: true,
                routeTag: 'Harare ➔ Bulawayo • Via Norton, Kadoma, Kwekwe, Gweru',
                alertType: ' LIVE SCHEDULE & FLEET UPDATE',
                mediaBannerTitle: 'IA-D038-CT & IA-D001-CT ON-TIME DEPARTURE ASSURANCE',
                mediaBannerSubtitle: 'Starlink On-Board Wi-Fi • Climate-Controlled Cabin • Live GPS Telemetry Active',
                mediaBannerGradient: 'linear-gradient(135deg, #041c2c 0%, #004d61 50%, #00828a 100%)',
                mediaIcon: '',
                imageUrl: '',
                caption: 'Good morning travelers! 🇿🇼 Our flagship Harare ➔ Bulawayo (Coach IA-D038-CT) and Harare ➔ Masvingo (Coach IA-D001-CT) services are running 100% on schedule today. Remember you can pre-order hot meals directly from your "View Current Journey" screen for delivery to your seat at the Kadoma & Chivhu highway plazas!',
                likes: 148,
                likedByMe: false,
                savedByMe: false,
                createdAt: now - 45 * 60 * 1000,
                timestampLabel: '45 mins ago',
                comments: [
                    {
                        id: 'CMT-1',
                        author: 'Rudo Ndlovu',
                        role: 'Passenger • Seat 2B',
                        text: 'Currently on board IA-D038-CT! The AC and Wi-Fi are working great this morning ',
                        time: '32m ago'
                    },
                    {
                        id: 'CMT-2',
                        author: 'Inter Africa',
                        role: 'Official Provider ✓',
                        text: 'Thank you for riding with us Rudo! Wishing you a pleasant journey to Bulawayo.',
                        time: '28m ago'
                    }
                ]
            },
            {
                id: 'POST-1002',
                company: 'Eagle Liner',
                verified: true,
                routeTag: 'Harare ➔ Masvingo ➔ Beitbridge ➔ Johannesburg',
                alertType: ' CROSS-BORDER ADVISORY',
                mediaBannerTitle: 'EXPRESS BEITBRIDGE BORDER PRE-CLEARANCE NOW LIVE',
                mediaBannerSubtitle: 'Zero Paper Manifest Delays • Dedicated Coach Customs Lane • 2x Daily Departures',
                mediaBannerGradient: 'linear-gradient(135deg, #431407 0%, #9a3412 52%, #ea580c 100%)',
                mediaIcon: '',
                imageUrl: '',
                caption: 'Traveling between Zimbabwe and South Africa this week? All Eagle Liner bookings made on TravelWise automatically sync with our Border Pre-Clearance Manifest, cutting average coach customs wait times at Beitbridge by over 45 minutes.',
                likes: 219,
                likedByMe: true,
                savedByMe: false,
                createdAt: now - 3 * 3600 * 1000,
                timestampLabel: '3 hours ago',
                comments: [
                    {
                        id: 'CMT-3',
                        author: 'Tafadzwa Moyo',
                        role: 'Verified Traveler',
                        text: 'Used the 18:00 coach on Tuesday — crossed the bridge in 25 mins flat. Huge improvement!',
                        time: '2h ago'
                    }
                ]
            },
            {
                id: 'POST-1003',
                company: 'CAG Tours',
                verified: true,
                routeTag: 'Harare ➔ Mutare • Eastern Highlands Express',
                alertType: ' FLEET EXPANSION',
                mediaBannerTitle: 'NEW 2026 EXECUTIVE RECLINER COACHES DEPLOYED',
                mediaBannerSubtitle: '2x2 Luxury Leather Seating • Individual Reading Lamps • Parcel QR Tracking',
                mediaBannerGradient: 'linear-gradient(135deg, #022c22 0%, #065f46 52%, #10b981 100%)',
                mediaIcon: '',
                imageUrl: '',
                caption: 'We have officially added two new 65-seater executive coaches to our Harare – Rusape – Mutare and Harare – Victoria Falls routes! Every courier parcel loaded in the under-floor bay is now tracked with live QR handoff alerts.',
                likes: 184,
                likedByMe: false,
                savedByMe: true,
                createdAt: now - 6 * 3600 * 1000,
                timestampLabel: '6 hours ago',
                comments: [
                    {
                        id: 'CMT-4',
                        author: 'Farai Chikwanda',
                        role: 'Verified Traveler',
                        text: 'Love the parcel scanner updates. My package to Mutare arrived right on time.',
                        time: '4h ago'
                    }
                ]
            },
            {
                id: 'POST-1004',
                company: 'City Link',
                verified: true,
                routeTag: 'Harare ➔ Gweru ➔ Bulawayo (Executive Non-Stop)',
                alertType: ' HIGHWAY TRAFFIC NOTICE',
                mediaBannerTitle: 'SMOOTH TRAFFIC ON R2 HARARE–BULAWAYO CORRIDOR',
                mediaBannerSubtitle: 'Norton Tollgate & Shangani Roadworks Cleared • Estimated Travel Time: 4h 30m',
                mediaBannerGradient: 'linear-gradient(135deg, #172554 0%, #1e40af 52%, #3b82f6 100%)',
                mediaIcon: '',
                imageUrl: '',
                caption: 'Highway telemetry update from our morning captains: All roadwork diversions near Shangani have been cleared to two-lane flow. Afternoon departures from Rainbow Towers (14:00) and Bulawayo City Hall (14:00) are boarding on time.',
                likes: 96,
                likedByMe: false,
                savedByMe: false,
                createdAt: now - 9 * 3600 * 1000,
                timestampLabel: '9 hours ago',
                comments: []
            }
        ];
    },

    getDefaultJourneyRooms() {
        return [
            {
                roomId: 'ROOM-IA-D038-CT-T1',
                busId: 'IA-D038-CT',
                busPlate: 'AGZ-4412',
                tripId: 'T1',
                coach: 'Inter Africa',
                route: 'Harare ➔ Bulawayo',
                via: 'Norton, Kadoma, Kwekwe, Gweru',
                departureTime: '08:00',
                arrivalTime: '13:00',
                travelDate: '2026-11-10',
                driverName: 'Joseph Mpofu',
                conductorName: 'Tendai Hove',
                activePassengersCount: 44,
                pinnedAnnouncement: ' Conductor Tendai Hove: Welcome aboard IA-D038-CT (Trip T1)! Next 15-minute restroom & hot food pickup stop is at Kadoma Highway Plaza (ETA 25 mins). Keep your QR ticket handy.',
                messages: [
                    {
                        id: 'JMSG-1',
                        sender: 'Tendai Hove (Conductor)',
                        role: 'conductor',
                        seat: 'CREW',
                        text: 'Good morning everyone on Trip T1 to Bulawayo! On-board Wi-Fi is "InterAfrica_5G" (Pass: travel2026). Let us know if you need assistance.',
                        time: '08:05',
                        isPinned: false
                    },
                    {
                        id: 'JMSG-2',
                        sender: 'Rudo Ndlovu',
                        role: 'passenger',
                        seat: 'Seat 2B',
                        text: 'Morning! We just passed Norton Tollgate smoothly. Is the Kadoma food pre-order still open?',
                        time: '08:42',
                        isPinned: false
                    },
                    {
                        id: 'JMSG-3',
                        sender: 'Joseph Mpofu (Driver)',
                        role: 'driver',
                        seat: 'CAPTAIN',
                        text: 'Yes Rudo! Orders placed in the Current Journey screen in the next 15 mins will be hot and ready when we pull into Kadoma Plaza.',
                        time: '08:45',
                        isPinned: false
                    },
                    {
                        id: 'JMSG-4',
                        sender: 'Blessing Moyo',
                        role: 'passenger',
                        seat: 'Seat 7A',
                        text: 'Anyone heading toward Hillside once we arrive at Bulawayo City Hall? Happy to split a cab!',
                        time: '09:02',
                        isPinned: false
                    }
                ]
            },
            {
                roomId: 'ROOM-IA-D038-CT-T2',
                busId: 'IA-D038-CT',
                busPlate: 'AGZ-4412',
                tripId: 'T2',
                coach: 'Inter Africa',
                route: 'Bulawayo ➔ Harare',
                via: 'Gweru, Kwekwe, Kadoma, Norton',
                departureTime: '14:00',
                arrivalTime: '19:30',
                travelDate: '2026-11-10',
                driverName: 'Joseph Mpofu',
                conductorName: 'Tendai Hove',
                activePassengersCount: 38,
                pinnedAnnouncement: ' Afternoon Return Service T2 (Bulawayo ➔ Harare): Pre-boarding luggage check opens at 13:20 at Bulawayo Terminus.',
                messages: [
                    {
                        id: 'JMSG-201',
                        sender: 'Tendai Hove (Conductor)',
                        role: 'conductor',
                        seat: 'CREW',
                        text: 'Welcome to the Trip T2 group lounge for the 14:00 Bulawayo ➔ Harare return coach. Boarding starts at 13:30 sharp.',
                        time: '12:15',
                        isPinned: false
                    },
                    {
                        id: 'JMSG-202',
                        sender: 'Nqobile Dube',
                        role: 'passenger',
                        seat: 'Seat 4A',
                        text: 'Thanks! Will we also pick up booked passengers at Gweru Clonsilla?',
                        time: '12:22',
                        isPinned: false
                    },
                    {
                        id: 'JMSG-203',
                        sender: 'Tendai Hove (Conductor)',
                        role: 'conductor',
                        seat: 'CREW',
                        text: 'Yes Nqobile, we have 12 scheduled pickups at Gweru Clonsilla at 16:05.',
                        time: '12:25',
                        isPinned: false
                    }
                ]
            },
            {
                roomId: 'ROOM-IA-D001-CT-T1',
                busId: 'IA-D001-CT',
                busPlate: 'AGZ-4412',
                tripId: 'T1',
                coach: 'Inter Africa',
                route: 'Harare ➔ Masvingo',
                via: 'Beatrice, Chivhu, Mvuma',
                departureTime: '06:00',
                arrivalTime: '10:30',
                travelDate: '2026-11-10',
                driverName: 'Joseph Mpofu',
                conductorName: 'Tendai Hove',
                activePassengersCount: 65,
                pinnedAnnouncement: ' Masvingo Highway Corridor T1: Approaching Chivhu Stopover in 10 minutes.',
                messages: [
                    {
                        id: 'JMSG-301',
                        sender: 'Tendai Hove (Conductor)',
                        role: 'conductor',
                        seat: 'CREW',
                        text: 'All 65 passengers verified on board from Town, Mbare Musika, and Boka Tobacco Floors.',
                        time: '06:50',
                        isPinned: false
                    }
                ]
            }
        ];
    },

    getDefaultComplaints() {
        return [
            {
                issueId: 'ISS-901',
                ticketId: 'TW-TK-1001',
                busId: 'IA-D038-CT',
                tripId: 'T1',
                coach: 'Inter Africa',
                route: 'Harare ➔ Bulawayo',
                passengerName: 'Rudo Ndlovu',
                seat: '2B',
                category: ' AC / Cabin Comfort',
                priority: 'Normal',
                subject: 'Overhead AC vent above Row 2 is blowing too cold',
                status: 'In Progress',
                createdAt: '08:30',
                updatedAt: '08:34',
                messages: [
                    {
                        id: 'CMSG-1',
                        sender: 'Rudo Ndlovu (Seat 2B)',
                        role: 'passenger',
                        text: 'Hi crew, the AC vent right above Seat 2B is stuck fully open and getting quite chilly. Could you adjust the cabin temperature slightly?',
                        time: '08:30'
                    },
                    {
                        id: 'CMSG-2',
                        sender: 'Joseph Mpofu (Driver • IA-D038-CT)',
                        role: 'operator',
                        text: 'Received Rudo! I have raised the forward cabin thermostat from 19°C to 22°C, and Conductor Tendai is coming to adjust your overhead louver now.',
                        time: '08:34'
                    }
                ]
            },
            {
                issueId: 'ISS-902',
                ticketId: 'TW-TK-1044',
                busId: 'IA-D038-CT',
                tripId: 'T1',
                coach: 'Inter Africa',
                route: 'Harare ➔ Bulawayo',
                passengerName: 'Blessing Moyo',
                seat: '7A',
                category: ' Luggage / Parcel Issue',
                priority: 'High Priority',
                subject: 'Fragile laptop bag in Bay 2 needs top-shelf placement at Kadoma pickup',
                status: 'Open',
                createdAt: '08:55',
                updatedAt: '08:55',
                messages: [
                    {
                        id: 'CMSG-3',
                        sender: 'Blessing Moyo (Seat 7A)',
                        role: 'passenger',
                        text: 'Hello Conductor Tendai, when loading new bags at Kadoma stopover, please make sure heavy trunks are not stacked on the black fragile case tagged Seat 7A in Bay 2.',
                        time: '08:55'
                    }
                ]
            }
        ];
    },

    getDefaultDispatchRadio() {
        return [
            {
                id: 'RAD-1',
                sender: 'Central Dispatch (Harare Main Depot)',
                role: 'dispatch',
                busId: 'IA-D038-CT',
                text: 'Bus IA-D038-CT cleared for Harare departure. Manifest confirmed and live telemetry locked.',
                time: '05:45 AM'
            },
            {
                id: 'RAD-2',
                sender: 'Joseph Mpofu (Driver)',
                role: 'driver',
                busId: 'IA-D038-CT',
                text: 'Engine check completed. Boarding Town passengers now. Scheduled pull-out on time.',
                time: '05:50 AM'
            },
            {
                id: 'RAD-3',
                sender: 'Tendai Hove (Conductor)',
                role: 'conductor',
                busId: 'IA-D038-CT',
                text: 'Town boarding finished (20 tickets). Mbare Musika platform is ready for next pickup.',
                time: '05:55 AM'
            }
        ];
    },

    // =========================================================================
    // GOAL 1: INSTAGRAM-STYLE PROVIDER FEED & 24-HOUR STORIES METHODS
    // =========================================================================
    getPosts() {
        this.ensureSeedData();
        return this.loadJSON(SOCIAL_POSTS_KEY, []);
    },

    getStories() {
        this.ensureSeedData();
        const now = Date.now();
        // Filter stories within 24h window (or keep seed stories fresh)
        const stories = this.loadJSON(SOCIAL_STORIES_KEY, []);
        return stories.filter(s => !s.expiresAt || s.expiresAt > now - 86400000);
    },

    toggleLike(postId, forceLike = null) {
        const posts = this.getPosts();
        const post = posts.find(p => p.id === postId);
        if (!post) return null;

        if (forceLike === true) {
            if (!post.likedByMe) {
                post.likedByMe = true;
                post.likes = (Number(post.likes) || 0) + 1;
            }
        } else {
            post.likedByMe = !post.likedByMe;
            post.likes = Math.max(0, (Number(post.likes) || 0) + (post.likedByMe ? 1 : -1));
        }

        this.saveJSON(SOCIAL_POSTS_KEY, posts, 'social_posts_updated');
        this.refreshVisibleViews();
        return post;
    },

    handleDoubleTapLike(postId, event) {
        if (event) {
            const mediaEl = event.currentTarget;
            if (mediaEl) {
                const heart = document.createElement('div');
                heart.className = 'tw-ig-doubletap-heart';
                heart.innerText = '';
                mediaEl.appendChild(heart);
                setTimeout(() => heart.remove(), 850);
            }
        }
        this.toggleLike(postId, true);
    },

    toggleSave(postId) {
        const posts = this.getPosts();
        const post = posts.find(p => p.id === postId);
        if (!post) return null;

        post.savedByMe = !post.savedByMe;
        this.saveJSON(SOCIAL_POSTS_KEY, posts, 'social_posts_updated');
        if (typeof app !== 'undefined' && app.showToast) {
            app.showToast(post.savedByMe ? ' Update saved to your Bookmarks' : 'Removed from Saved Updates');
        }
        this.refreshVisibleViews();
        return post;
    },

    addComment(postId, textOverride = null, authorOverride = null, roleOverride = null) {
        const inputEl = typeof document !== 'undefined' ? document.getElementById(`tw-ig-comment-input-${postId}`) : null;
        const text = (textOverride !== null ? textOverride : (inputEl ? inputEl.value : '')).trim();
        if (!text) return null;

        const posts = this.getPosts();
        const post = posts.find(p => p.id === postId);
        if (!post) return null;

        const activeJourney = (typeof travelerApp !== 'undefined' && travelerApp.getCurrentActiveJourney)
            ? travelerApp.getCurrentActiveJourney()
            : null;
        const defaultName = (typeof travelerApp !== 'undefined' && travelerApp.getCurrentDisplayName)
            ? travelerApp.getCurrentDisplayName()
            : 'Traveler';
        const defaultRole = activeJourney
            ? `Passenger • Seat ${activeJourney.seat || '2B'}`
            : 'Verified Traveler';

        const newComment = {
            id: 'CMT-' + Date.now(),
            author: authorOverride || defaultName,
            role: roleOverride || defaultRole,
            text,
            time: 'Just now'
        };

        if (!Array.isArray(post.comments)) post.comments = [];
        post.comments.push(newComment);
        this.saveJSON(SOCIAL_POSTS_KEY, posts, 'social_posts_updated');

        if (inputEl) inputEl.value = '';
        this.refreshVisibleViews();
        return newComment;
    },

    createProviderPost(payload = {}) {
        const company = (payload.company || 'Inter Africa').trim();
        const caption = (payload.caption || '').trim();
        if (!caption) return null;

        const brand = this.getBrand(company);
        const posts = this.getPosts();
        const newPost = {
            id: 'POST-' + Date.now(),
            company,
            verified: true,
            routeTag: payload.routeTag || 'All Zimbabwe Corridors',
            alertType: payload.alertType || ' LIVE SERVICE UPDATE',
            mediaBannerTitle: (payload.mediaBannerTitle || `${company.toUpperCase()} OFFICIAL DISPATCH`).toUpperCase(),
            mediaBannerSubtitle: payload.mediaBannerSubtitle || `${ payload.routeTag || 'Network Update' } • Verified Transport Provider`,
            mediaBannerGradient: payload.mediaBannerGradient || brand.gradient,
            mediaIcon: payload.mediaIcon || '',
            imageUrl: (payload.imageUrl || '').trim(),
            caption,
            likes: 1,
            likedByMe: false,
            savedByMe: false,
            createdAt: Date.now(),
            timestampLabel: 'Just now',
            comments: []
        };

        posts.unshift(newPost);
        this.saveJSON(SOCIAL_POSTS_KEY, posts, 'social_posts_updated');
        this.refreshVisibleViews();
        return newPost;
    },

    deleteProviderPost(postId) {
        const posts = this.getPosts().filter(p => p.id !== postId);
        this.saveJSON(SOCIAL_POSTS_KEY, posts, 'social_posts_updated');
        this.refreshVisibleViews();
        return true;
    },

    createProviderStory(payload = {}) {
        const company = (payload.company || 'Inter Africa').trim();
        const headline = (payload.headline || '').trim();
        if (!headline) return null;

        const brand = this.getBrand(company);
        const stories = this.getStories();
        const now = Date.now();
        const newStory = {
            id: 'STORY-' + now,
            company,
            routeTag: payload.routeTag || 'All Operating Routes',
            badgeText: payload.badgeText || ' LIVE 24H STORY',
            headline,
            caption: payload.caption || `Official 24-hour status update from ${company}.`,
            bgGradient: payload.bgGradient || brand.gradient,
            createdAt: now,
            expiresAt: now + 24 * 3600 * 1000,
            viewedByMe: false
        };

        stories.unshift(newStory);
        this.saveJSON(SOCIAL_STORIES_KEY, stories, 'social_stories_updated');
        this.refreshVisibleViews();
        return newStory;
    },

    openStoryModal(companyName) {
        const allStories = this.getStories();
        const companyStories = allStories.filter(s => s.company === companyName);
        if (companyStories.length === 0) return;

        // Mark as viewed
        allStories.forEach(s => {
            if (s.company === companyName) s.viewedByMe = true;
        });
        this.saveJSON(SOCIAL_STORIES_KEY, allStories);

        this.activeStoryModal = {
            company: companyName,
            stories: companyStories,
            index: 0
        };
        this.renderStoryModalDOM();
    },

    closeStoryModal() {
        this.activeStoryModal = null;
        if (typeof document !== 'undefined') {
            const modal = document.getElementById('tw-ig-story-modal-overlay');
            if (modal) modal.remove();
        }
        this.refreshVisibleViews();
    },

    stepStory(delta) {
        if (!this.activeStoryModal) return;
        const nextIdx = this.activeStoryModal.index + delta;
        if (nextIdx < 0) {
            this.activeStoryModal.index = 0;
        } else if (nextIdx >= this.activeStoryModal.stories.length) {
            this.closeStoryModal();
            return;
        } else {
            this.activeStoryModal.index = nextIdx;
        }
        this.renderStoryModalDOM();
    },

    renderStoryModalDOM() {
        if (typeof document === 'undefined' || !this.activeStoryModal) return;
        let overlay = document.getElementById('tw-ig-story-modal-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'tw-ig-story-modal-overlay';
            overlay.className = 'tw-ig-story-overlay';
            document.body.appendChild(overlay);
        }

        const { company, stories, index } = this.activeStoryModal;
        const story = stories[index];
        const brand = this.getBrand(company);

        overlay.innerHTML = `
            <div class="tw-ig-story-card" style="background:${story.bgGradient || brand.gradient};">
                <div class="tw-ig-story-progress-row"> ${stories.map((_, i) => `
                        <div class="tw-ig-story-progress-seg">
                            <div class="tw-ig-story-progress-fill" style="width:${i <= index ? '100%' : '0%'};"></div>
                        </div>
                    `).join('')}
                </div>

                <div class="tw-ig-story-header">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div class="tw-ig-avatar-sm" style="background:${brand.gradient}; border:2px solid #fff;">${brand.abbr}</div>
                        <div>
                            <div style="font-weight:900; font-size:14px; color:#fff; display:flex; align-items:center; gap:5px;">
                                <span>${company}</span>
                                <span class="tw-ig-verified-badge" title="Verified Transport Provider">✓</span>
                                <span style="font-size:11px; color:rgba(255,255,255,0.8); font-weight:600;">• 24h Story</span>
                            </div>
                            <div style="font-size:11px; color:#bae6fd; font-weight:700;"> ${story.routeTag}</div>
                        </div>
                    </div>
                    <button type="button" class="tw-ig-story-close" onclick="socialApp.closeStoryModal()">✕</button>
                </div>

                <div class="tw-ig-story-body">
                    <div class="tw-ig-story-badge">${story.badgeText}</div>
                    <h2 class="tw-ig-story-headline">${story.headline}</h2>
                    <p class="tw-ig-story-caption">${story.caption}</p>
                </div>

                <div class="tw-ig-story-footer">
                    <button type="button" class="tw-ig-story-nav-btn" onclick="socialApp.stepStory(-1)">◀ Prev</button>
                    <button type="button" class="tw-ig-story-action-btn" onclick="socialApp.closeStoryModal(); socialApp.switchTravelerTab('operator');"> Message ${company} Crew
                    </button>
                    <button type="button" class="tw-ig-story-nav-btn" onclick="socialApp.stepStory(1)">Next ▶</button>
                </div>
            </div>
        `;
    },

    // =========================================================================
    // GOAL 2: JOURNEY-SPECIFIC GROUP CHATS ("COACH LOUNGE")
    // =========================================================================
    getJourneyRooms() {
        this.ensureSeedData();
        const rooms = this.loadJSON(SOCIAL_ROOMS_KEY, []);

        // Ensure the traveler's currently active journey (if any) always has a matching live room
        if (typeof travelerApp !== 'undefined' && travelerApp.getCurrentActiveJourney) {
            const active = travelerApp.getCurrentActiveJourney();
            if (active) {
                const busId = active.busId || 'IA-D038-CT';
                const tripId = active.tripId || 'T1';
                const roomId = `ROOM-${busId}-${tripId}`;
                let found = rooms.find(r => r.roomId === roomId || (r.busId === busId && r.tripId === tripId));
                if (!found) {
                    found = {
                        roomId,
                        busId,
                        busPlate: active.busPlate || 'AGZ-4412',
                        tripId,
                        coach: active.coach || 'Inter Africa',
                        route: `${active.origin || 'Harare'} ➔ ${active.destination || 'Bulawayo'}`,
                        via: active.via || 'Norton, Kadoma, Kwekwe, Gweru',
                        departureTime: active.departureTime || '08:00',
                        arrivalTime: active.arrivalTime || '13:00',
                        travelDate: active.travelDate || '2026-11-10',
                        driverName: 'Joseph Mpofu',
                        conductorName: 'Tendai Hove',
                        activePassengersCount: 42,
                        pinnedAnnouncement: ` Welcome aboard ${active.coach || 'Inter Africa'} (${busId}) from ${active.origin} to ${active.destination}!`,
                        messages: [
                            {
                                id: 'JMSG-AUTO-1',
                                sender: 'Tendai Hove (Conductor)',
                                role: 'conductor',
                                seat: 'CREW',
                                text: `Welcome to the live journey group chat for ${active.origin} ➔ ${active.destination} (${busId})!`,
                                time: '08:00',
                                isPinned: false
                            }
                        ]
                    };
                    rooms.unshift(found);
                    this.saveJSON(SOCIAL_ROOMS_KEY, rooms);
                }
            }
        }
        return rooms;
    },

    getActiveJourneyRoom(preferredBusId = null, preferredTripId = null) {
        const rooms = this.getJourneyRooms();
        if (preferredBusId) {
            const match = rooms.find(r => r.busId === preferredBusId && (!preferredTripId || r.tripId === preferredTripId)
            ) || rooms.find(r => r.busId === preferredBusId);
            if (match) return match;
        }
        if (this.selectedRoomId) {
            const selected = rooms.find(r => r.roomId === this.selectedRoomId);
            if (selected) return selected;
        }
        if (typeof travelerApp !== 'undefined' && travelerApp.getCurrentActiveJourney) {
            const active = travelerApp.getCurrentActiveJourney();
            if (active) {
                const match = rooms.find(r => r.busId === (active.busId || 'IA-D038-CT'));
                if (match) {
                    this.selectedRoomId = match.roomId;
                    return match;
                }
            }
        }
        return rooms[0] || null;
    },

    sendJourneyRoomMessage(roomId, textOverride = null, senderMeta = null) {
        const inputEl = typeof document !== 'undefined'
            ? (document.getElementById('tw-journey-group-input') || document.getElementById('op-journey-group-input'))
            : null;
        const text = (textOverride !== null ? textOverride : (inputEl ? inputEl.value : '')).trim();
        if (!text) return null;

        const rooms = this.getJourneyRooms();
        const room = rooms.find(r => r.roomId === roomId) || rooms[0];
        if (!room) return null;

        const activeJourney = (typeof travelerApp !== 'undefined' && travelerApp.getCurrentActiveJourney)
            ? travelerApp.getCurrentActiveJourney()
            : null;
        const defaultName = (typeof travelerApp !== 'undefined' && travelerApp.getCurrentDisplayName)
            ? travelerApp.getCurrentDisplayName()
            : 'Rudo Ndlovu';

        const role = (senderMeta && senderMeta.role) || 'passenger';
        const sender = (senderMeta && senderMeta.sender) || defaultName;
        const seat = (senderMeta && senderMeta.seat) || (activeJourney && activeJourney.seat ? `Seat ${activeJourney.seat}` : 'Seat 2B');
        const isPinned = Boolean(senderMeta && senderMeta.isPinned);

        const msg = {
            id: 'JMSG-' + Date.now(),
            sender,
            role,
            seat,
            text,
            time: new Date().toTimeString().slice(0, 5),
            isPinned
        };

        if (!Array.isArray(room.messages)) room.messages = [];
        room.messages.push(msg);

        if (isPinned) {
            room.pinnedAnnouncement = ` ${sender}: ${text}`;
        }

        this.saveJSON(SOCIAL_ROOMS_KEY, rooms, 'social_rooms_updated');
        if (inputEl) inputEl.value = '';
        this.refreshVisibleViews();
        return msg;
    },

    // =========================================================================
    // GOAL 3: DIRECT BUS OPERATOR MESSAGING & COMPLAINTS / ISSUE DESK
    // =========================================================================
    getComplaints(filter = {}) {
        this.ensureSeedData();
        let list = this.loadJSON(SOCIAL_COMPLAINTS_KEY, []);
        if (filter.busId) {
            list = list.filter(c => c.busId === filter.busId);
        }
        if (filter.coach) {
            list = list.filter(c => c.coach === filter.coach);
        }
        if (filter.status && filter.status !== 'ALL') {
            list = list.filter(c => c.status === filter.status);
        }
        return list;
    },

    createComplaint(payload = {}) {
        const activeJourney = (typeof travelerApp !== 'undefined' && travelerApp.getCurrentActiveJourney)
            ? travelerApp.getCurrentActiveJourney()
            : null;
        const defaultName = (typeof travelerApp !== 'undefined' && travelerApp.getCurrentDisplayName)
            ? travelerApp.getCurrentDisplayName()
            : 'Rudo Ndlovu';

        const subject = (payload.subject || '').trim();
        const messageText = (payload.message || subject).trim();
        if (!subject && !messageText) return null;

        const nowTime = new Date().toTimeString().slice(0, 5);
        const passengerName = payload.passengerName || (activeJourney && activeJourney.passengerName) || defaultName;
        const seat = payload.seat || (activeJourney && activeJourney.seat) || '2B';
        const busId = payload.busId || (activeJourney && activeJourney.busId) || 'IA-D038-CT';
        const tripId = payload.tripId || (activeJourney && activeJourney.tripId) || 'T1';
        const coach = payload.coach || (activeJourney && activeJourney.coach) || 'Inter Africa';
        const ticketId = payload.ticketId || (activeJourney && activeJourney.ticketId) || 'TW-TK-1001';
        const route = payload.route || (activeJourney ? `${activeJourney.origin} ➔ ${activeJourney.destination}` : 'Harare ➔ Bulawayo');

        const newIssue = {
            issueId: 'ISS-' + Math.floor(1000 + Math.random() * 9000),
            ticketId,
            busId,
            tripId,
            coach,
            route,
            passengerName,
            seat,
            category: payload.category || ' AC / Cabin Comfort',
            priority: payload.priority || 'Normal',
            subject: subject || messageText.slice(0, 60),
            status: 'Open',
            createdAt: nowTime,
            updatedAt: nowTime,
            messages: [
                {
                    id: 'CMSG-' + Date.now(),
                    sender: `${passengerName} (Seat ${seat})`,
                    role: 'passenger',
                    text: messageText,
                    time: nowTime
                }
            ]
        };

        const list = this.loadJSON(SOCIAL_COMPLAINTS_KEY, []);
        list.unshift(newIssue);
        this.selectedComplaintId = newIssue.issueId;
        this.operatorSelectedComplaintId = newIssue.issueId;
        this.saveJSON(SOCIAL_COMPLAINTS_KEY, list, 'social_complaints_updated');

        if (typeof app !== 'undefined' && app.showToast) {
            app.showToast(` Issue ${newIssue.issueId} sent directly to Bus ${busId} Crew!`);
        }
        this.refreshVisibleViews();
        return newIssue;
    },

    sendComplaintMessage(issueId, textOverride = null, senderRole = 'passenger', senderNameOverride = null) {
        const inputId = senderRole === 'passenger'
            ? `tw-complaint-reply-${issueId}`
            : `op-complaint-reply-${issueId}`;
        const inputEl = typeof document !== 'undefined' ? document.getElementById(inputId) : null;
        const text = (textOverride !== null ? textOverride : (inputEl ? inputEl.value : '')).trim();
        if (!text) return null;

        const list = this.loadJSON(SOCIAL_COMPLAINTS_KEY, []);
        const issue = list.find(i => i.issueId === issueId);
        if (!issue) return null;

        const nowTime = new Date().toTimeString().slice(0, 5);
        let defaultSender = `${issue.passengerName} (Seat ${issue.seat})`;
        if (senderRole === 'operator') {
            const opName = (typeof authApp !== 'undefined' && authApp.currentUser && authApp.currentUser.name)
                ? authApp.currentUser.name
                : 'Joseph Mpofu';
            defaultSender = `${opName} (Driver/Crew • ${issue.busId})`;
            if (issue.status === 'Open') issue.status = 'In Progress';
        } else if (senderRole === 'company') {
            defaultSender = `${issue.coach} Operations Desk`;
            if (issue.status === 'Open') issue.status = 'In Progress';
        }

        const msg = {
            id: 'CMSG-' + Date.now(),
            sender: senderNameOverride || defaultSender,
            role: senderRole,
            text,
            time: nowTime
        };

        if (!Array.isArray(issue.messages)) issue.messages = [];
        issue.messages.push(msg);
        issue.updatedAt = nowTime;

        this.saveJSON(SOCIAL_COMPLAINTS_KEY, list, 'social_complaints_updated');
        if (inputEl) inputEl.value = '';
        this.refreshVisibleViews();
        return msg;
    },

    updateComplaintStatus(issueId, newStatus) {
        const list = this.loadJSON(SOCIAL_COMPLAINTS_KEY, []);
        const issue = list.find(i => i.issueId === issueId);
        if (!issue) return null;

        issue.status = newStatus;
        issue.updatedAt = new Date().toTimeString().slice(0, 5);
        this.saveJSON(SOCIAL_COMPLAINTS_KEY, list, 'social_complaints_updated');

        if (typeof app !== 'undefined' && app.showToast) {
            app.showToast(`Issue ${issueId} marked as ${newStatus}`);
        }
        this.refreshVisibleViews();
        return issue;
    },

    sendDispatchRadioMessage(busId, textOverride = null) {
        const inputEl = typeof document !== 'undefined' ? document.getElementById('operator-chat-input') : null;
        const text = (textOverride !== null ? textOverride : (inputEl ? inputEl.value : '')).trim();
        if (!text) return null;

        const radio = this.loadJSON(SOCIAL_RADIO_KEY, []);
        const opName = (typeof authApp !== 'undefined' && authApp.currentUser && authApp.currentUser.name)
            ? authApp.currentUser.name
            : 'Joseph Mpofu';

        const msg = {
            id: 'RAD-' + Date.now(),
            sender: `${opName} (Driver)`,
            role: 'driver',
            busId: busId || 'IA-D038-CT',
            text,
            time: new Date().toTimeString().slice(0, 5)
        };
        radio.push(msg);
        this.saveJSON(SOCIAL_RADIO_KEY, radio, 'social_radio_updated');
        if (inputEl) inputEl.value = '';
        if (typeof app !== 'undefined' && app.showToast) {
            app.showToast(' Transmission broadcast to Central Dispatch & Conductor');
        }
        this.refreshVisibleViews();
        return msg;
    },

    // =========================================================================
    // NAVIGATION HELPERS FROM CURRENT JOURNEY & TRAVELER HOME
    // =========================================================================
    openTravelerSocialTab(tabName = 'feed', roomId = null) {
        this.activeTravelerTab = tabName;
        if (roomId) this.selectedRoomId = roomId;
        if (typeof app !== 'undefined' && app.showScreen) {
            app.showScreen('traveler-chat-screen');
        }
        if (typeof travelerApp !== 'undefined' && travelerApp.updateHexButtonsActiveState) {
            travelerApp.updateHexButtonsActiveState('chat');
        }
        this.renderTravelerSocialHub();
    },

    switchTravelerTab(tabName) {
        this.activeTravelerTab = tabName;
        this.renderTravelerSocialHub();
    },

    // =========================================================================
    // UI RENDERER 1: TRAVELER SOCIAL & COMMS HUB (#traveler-chat-container)
    // =========================================================================
    renderTravelerSocialHub() {
        if (typeof document === 'undefined') return;
        const container = document.getElementById('traveler-chat-container');
        if (!container) return;

        this.ensureSeedData();
        const activeJourney = (typeof travelerApp !== 'undefined' && travelerApp.getCurrentActiveJourney)
            ? travelerApp.getCurrentActiveJourney()
            : null;
        const complaints = this.getComplaints();
        const openComplaintsCount = complaints.filter(c => c.status !== 'Resolved').length;
        const activeRoom = this.getActiveJourneyRoom();

        container.innerHTML = `
            <div class="traveler-subpage-header">
                <div class="traveler-subpage-title">
                    
                    <div>
                        <div>TravelWise Pulse — Social Feed, Journey Lounge & Operator Direct</div>
                        <div style="font-size:11px; color:#bae6fd; font-weight:600;"> Instagram-Style Provider Updates • Live Journey Group Chat • Direct Bus Operator Issue Desk
                        </div>
                    </div>
                </div>
                <div style="display:flex; gap:8px; align-items:center;">
                    <span class="tw-live-sync-pill" title="Synced via Real-Time BroadcastChannel & Local/PocketBase Store">
                        ● LIVE SYNC
                    </span>
                    <button class="traveler-subpage-back" onclick="travelerApp.navigateBottomTab('home')">← Home</button>
                </div>
            </div>

            <!-- 3-Way Navigation Tabs -->
            <div class="tw-social-nav-tabs">
                <button type="button" id="tw-tab-btn-feed" class="tw-social-nav-tab ${this.activeTravelerTab === 'feed' ? 'active' : ''}" onclick="socialApp.switchTravelerTab('feed')">
                    <span class="tw-tab-icon"></span>
                    <div>
                        <div class="tw-tab-title">Provider Pulse Feed</div>
                        <div class="tw-tab-sub">24h Stories & Updates</div>
                    </div>
                </button>

                <button type="button" id="tw-tab-btn-group" class="tw-social-nav-tab ${this.activeTravelerTab === 'group' ? 'active' : ''}" onclick="socialApp.switchTravelerTab('group')">
                    <span class="tw-tab-icon"></span>
                    <div>
                        <div class="tw-tab-title">Journey Group Chat</div>
                        <div class="tw-tab-sub">${activeRoom ? `${activeRoom.busId} (${activeRoom.tripId})` : 'Active Trip Lounge'}</div>
                    </div>
                </button>

                <button type="button" id="tw-tab-btn-operator" class="tw-social-nav-tab ${this.activeTravelerTab === 'operator' ? 'active' : ''}" onclick="socialApp.switchTravelerTab('operator')">
                    <span class="tw-tab-icon"></span>
                    <div>
                        <div class="tw-tab-title">Talk to Bus Operator</div>
                        <div class="tw-tab-sub">Complaints & Issues (${openComplaintsCount})</div>
                    </div>
                </button>
            </div>

            <!-- Tab Content Body -->
            <div id="tw-social-tab-body"> ${this.activeTravelerTab === 'feed' ? this.renderPulseFeedTabHTML() : ''}
                ${this.activeTravelerTab === 'group' ? this.renderJourneyGroupChatTabHTML(activeJourney) : ''}
                ${this.activeTravelerTab === 'operator' ? this.renderOperatorDirectTabHTML(activeJourney) : ''}
            </div>
        `;
    },

    renderPulseFeedTabHTML() {
        const stories = this.getStories();
        const allPosts = this.getPosts();

        // Unique companies with stories
        const storyCompanies = [];
        stories.forEach(s => {
            if (!storyCompanies.find(c => c.company === s.company)) {
                storyCompanies.push({
                    company: s.company,
                    hasUnviewed: stories.some(st => st.company === s.company && !st.viewedByMe),
                    routeTag: s.routeTag
                });
            }
        });

        const companiesFilterList = ['ALL', 'Inter Africa', 'Eagle Liner', 'CAG Tours', 'City Link', 'Intercape'];

        const filteredPosts = allPosts.filter(p => {
            if (this.feedSavedOnly && !p.savedByMe) return false;
            if (this.feedCompanyFilter !== 'ALL' && p.company !== this.feedCompanyFilter) return false;
            if (this.feedSearchQuery) {
                const q = this.feedSearchQuery.toLowerCase();
                const hay = `${p.company} ${p.routeTag} ${p.caption} ${p.mediaBannerTitle}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        return `
            <!-- Instagram 24h Stories Tray -->
            <div class="tw-ig-stories-bar">
                <div class="tw-ig-stories-label-col">
                    <div style="font-size:11px; font-weight:900; color:#004d61; text-transform:uppercase; letter-spacing:0.5px;">24h Fleet Stories</div>
                    <div style="font-size:10px; color:#64748b;">Tap ring to view live status</div>
                </div>
                <div class="tw-ig-stories-scroll"> ${storyCompanies.map(sc => {
                        const brand = this.getBrand(sc.company);
                        return `
                            <div class="tw-ig-story-item" onclick="socialApp.openStoryModal('${sc.company}')">
                                <div class="tw-ig-story-ring ${sc.hasUnviewed ? 'unviewed' : 'viewed'}">
                                    <div class="tw-ig-story-avatar" style="background:${brand.gradient};"> ${brand.abbr}
                                    </div>
                                </div>
                                <div class="tw-ig-story-name">${sc.company}</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- Provider Filter Pills & Search Bar -->
            <div class="tw-ig-filter-bar">
                <div class="tw-ig-company-pills"> ${companiesFilterList.map(co => `
                        <button type="button" class="tw-ig-filter-pill ${this.feedCompanyFilter === co ? 'active' : ''}" onclick="socialApp.feedCompanyFilter='${co}'; socialApp.renderTravelerSocialHub();"> ${co === 'ALL' ? ' All Providers' : co}
                        </button>
                    `).join('')}
                    <button type="button" class="tw-ig-filter-pill ${this.feedSavedOnly ? 'active' : ''}" onclick="socialApp.feedSavedOnly=!socialApp.feedSavedOnly; socialApp.renderTravelerSocialHub();"> Saved (${allPosts.filter(p => p.savedByMe).length})
                    </button>
                </div>
                <input type="text" class="tw-ig-search-input" placeholder="Search updates by route (e.g. Bulawayo, Masvingo, Beitbridge)..." value="${this.feedSearchQuery}" oninput="socialApp.feedSearchQuery=this.value; socialApp.renderTravelerSocialHub();">
            </div>

            <!-- Instagram-Style Feed Cards -->
            <div class="tw-ig-feed-list"> ${filteredPosts.length === 0 ? `
                    <div class="traveler-form-card" style="text-align:center; padding:32px; color:#64748b;"> No transport provider updates match your current filter.
                    </div>
                ` : filteredPosts.map(post => {
                    const brand = this.getBrand(post.company);
                    return `
                        <article class="tw-ig-post-card" id="tw-post-${post.id}">
                            <!-- Post Header -->
                            <div class="tw-ig-post-header">
                                <div style="display:flex; align-items:center; gap:10px;">
                                    <div class="tw-ig-avatar-sm" style="background:${brand.gradient}; cursor:pointer;" onclick="socialApp.openStoryModal('${post.company}')"> ${brand.abbr}
                                    </div>
                                    <div>
                                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                            <strong style="color:#08283d; font-size:14px;">${post.company}</strong>
                                            <span class="tw-ig-verified-badge" title="Verified Transport Service Provider">✓</span>
                                            <span style="font-size:11px; color:#64748b;">${brand.handle}</span>
                                        </div>
                                        <div style="font-size:11.5px; color:#0284c7; font-weight:700; margin-top:1px;"> ${post.routeTag}
                                        </div>
                                    </div>
                                </div>
                                <div style="text-align:right;">
                                    <span class="tw-ig-alert-pill">${post.alertType}</span>
                                    <div style="font-size:10.5px; color:#64748b; margin-top:3px;">${post.timestampLabel || 'Today'}</div>
                                </div>
                            </div>

                            <!-- Post Visual Canvas (Supports Double-Tap to Like) -->
                            <div class="tw-ig-post-media" style="background:${post.mediaBannerGradient || brand.gradient};" ondblclick="socialApp.handleDoubleTapLike('${post.id}', event)" title="Double-tap to Like "> ${post.imageUrl ? `
                                    <img src="${post.imageUrl}" alt="${post.mediaBannerTitle}" class="tw-ig-post-img" onerror="this.style.display='none'">
                                ` : ''}
                                <div class="tw-ig-media-overlay">
                                    <div class="tw-ig-media-icon">${post.mediaIcon || ''}</div>
                                    <div class="tw-ig-media-title">${post.mediaBannerTitle}</div>
                                    <div class="tw-ig-media-sub">${post.mediaBannerSubtitle}</div>
                                    <div class="tw-ig-media-hint"> Double-tap card to Like</div>
                                </div>
                            </div>

                            <!-- Post Action Bar -->
                            <div class="tw-ig-action-bar">
                                <div style="display:flex; align-items:center; gap:14px;">
                                    <button type="button" class="tw-ig-icon-btn ${post.likedByMe ? 'liked' : ''}" onclick="socialApp.toggleLike('${post.id}')">
                                        <span>${post.likedByMe ? '' : ''}</span>
                                        <span>${post.likes || 0}</span>
                                    </button>
                                    <button type="button" class="tw-ig-icon-btn" onclick="const el=document.getElementById('tw-ig-comment-input-${post.id}'); if(el) el.focus();">
                                        
                                        <span>${(post.comments || []).length}</span>
                                    </button>
                                    <button type="button" class="tw-ig-icon-btn" onclick="socialApp.switchTravelerTab('group'); if(typeof app!=='undefined') app.showToast('Switched to Journey Group Chat');">
                                        
                                        <span>Discuss in Trip Chat</span>
                                    </button>
                                </div>
                                <button type="button" class="tw-ig-icon-btn ${post.savedByMe ? 'saved' : ''}" onclick="socialApp.toggleSave('${post.id}')">
                                    <span>${post.savedByMe ? ' Saved' : ' Save'}</span>
                                </button>
                            </div>

                            <!-- Post Caption -->
                            <div class="tw-ig-caption-box">
                                <span style="font-weight:800; color:#08283d; margin-right:6px;">${post.company}</span>
                                <span style="color:#1e293b; font-size:13px; line-height:1.45;">${post.caption}</span>
                            </div>

                            <!-- Comments List -->
                            <div class="tw-ig-comments-box"> ${(post.comments || []).map(c => `
                                    <div class="tw-ig-comment-row">
                                        <div>
                                            <strong style="color:#08283d; font-size:12px;">${c.author}</strong>
                                            <span class="tw-ig-comment-role">${c.role}</span>
                                            <span style="color:#334155; font-size:12.5px; margin-left:4px;">${c.text}</span>
                                        </div>
                                        <span style="font-size:10.5px; color:#94a3b8; white-space:nowrap;">${c.time}</span>
                                    </div>
                                `).join('')}

                                <div class="tw-ig-comment-input-row">
                                    <input type="text" id="tw-ig-comment-input-${post.id}" placeholder="Add a comment or ask ${post.company} a question..." onkeydown="if(event.key==='Enter') socialApp.addComment('${post.id}')">
                                    <button type="button" onclick="socialApp.addComment('${post.id}')">Post</button>
                                </div>
                            </div>
                        </article>
                    `;
                }).join('')}
            </div>
        `;
    },

    renderJourneyGroupChatTabHTML(activeJourney) {
        const rooms = this.getJourneyRooms();
        const activeRoom = this.getActiveJourneyRoom();
        if (!activeRoom) return `<div class="traveler-form-card">No active journey rooms available.</div>`;

        return `
            <div class="traveler-form-card" style="border:2px solid #00828a;">
                <!-- Active Journey Room Header & Selector -->
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-bottom:12px; border-bottom:1px solid #cbd5e1; margin-bottom:12px;">
                    <div>
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <span style="background:#004d61; color:#00e5ff; font-size:11px; font-weight:900; padding:3px 10px; border-radius:999px;"> LIVE JOURNEY GROUP CHAT
                            </span>
                            <span style="background:#dcfce7; color:#166534; font-size:11px; font-weight:800; padding:3px 10px; border-radius:999px;"> ${activeRoom.activePassengersCount || 44} Boarded Passengers + 2 Crew
                            </span>
                        </div>
                        <h3 style="margin:6px 0 2px 0; color:#08283d; font-size:17px; font-weight:900;"> ${activeRoom.coach} • ${activeRoom.route} (${activeRoom.busId} • Trip ${activeRoom.tripId})
                        </h3>
                        <div style="font-size:12px; color:#475569; font-weight:600;"> Captain: <strong>${activeRoom.driverName}</strong> &bull;  Conductor: <strong>${activeRoom.conductorName}</strong> &bull; Departure: <strong>${activeRoom.departureTime}</strong>
                        </div>
                    </div>

                    <div style="min-width:250px;">
                        <label style="display:block; font-size:10.5px; font-weight:800; color:#004d61; text-transform:uppercase; margin-bottom:4px;"> Switch Active Journey Room:
                        </label>
                        <select class="tw-room-select" onchange="socialApp.selectedRoomId=this.value; socialApp.renderTravelerSocialHub();"> ${rooms.map(r => `
                                <option value="${r.roomId}" ${r.roomId === activeRoom.roomId ? 'selected' : ''}> ${r.busId} (${r.tripId}) — ${r.route} (${r.departureTime})
                                </option>
                            `).join('')}
                        </select>
                    </div>
                </div>

                <!-- Pinned Crew Broadcast Banner -->
                <div class="tw-group-pinned-banner">
                    
                    <div>
                        <div style="font-size:10px; font-weight:900; text-transform:uppercase; color:#0369a1; letter-spacing:0.4px;">Pinned Crew Broadcast</div>
                        <div style="font-size:12.5px; color:#0c4a6e; font-weight:700;">${activeRoom.pinnedAnnouncement}</div>
                    </div>
                </div>

                <!-- Quick Passenger Conversation Starters -->
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
                    <button type="button" class="tw-quick-chip" onclick="socialApp.sendJourneyRoomMessage('${activeRoom.roomId}', 'What is our ETA to the next highway stopover plaza?')"> Next Stopover ETA?
                    </button>
                    <button type="button" class="tw-quick-chip" onclick="socialApp.sendJourneyRoomMessage('${activeRoom.roomId}', 'Anyone sharing a taxi from the arrival terminus?')"> Share Terminus Taxi?
                    </button>
                    <button type="button" class="tw-quick-chip" onclick="socialApp.sendJourneyRoomMessage('${activeRoom.roomId}', 'Reminder: Pre-order hot meals in View Current Journey before we reach the plaza!')"> Food Stop Reminder
                    </button>
                </div>

                <!-- Group Chat Messages Stream -->
                <div class="tw-group-messages-box" id="tw-group-messages-stream"> ${(activeRoom.messages || []).map(m => {
                        const isCrew = m.role === 'driver' || m.role === 'conductor';
                        const isMe = m.role === 'passenger' && m.sender === ((typeof travelerApp !== 'undefined' && travelerApp.getCurrentDisplayName) ? travelerApp.getCurrentDisplayName() : 'Rudo Ndlovu');
                        return `
                            <div class="tw-chat-bubble ${isCrew ? 'crew' : (isMe ? 'me' : 'other')}">
                                <div class="tw-chat-meta">
                                    <strong>${m.sender}</strong>
                                    <span class="tw-seat-badge ${isCrew ? 'crew' : ''}">${isCrew ? ' VERIFIED CREW' : m.seat}</span>
                                    <span>• ${m.time}</span>
                                </div>
                                <div class="tw-chat-text">${m.text}</div>
                            </div>
                        `;
                    }).join('')}
                </div>

                <!-- Message Composer -->
                <div style="display:flex; gap:10px; margin-top:12px;">
                    <input type="text" id="tw-journey-group-input" style="flex:1; padding:11px 14px; border-radius:10px; border:1.5px solid #00828a; font-size:13px;" placeholder="Message fellow passengers & crew on ${activeRoom.busId} (${activeRoom.route})..." onkeydown="if(event.key==='Enter') socialApp.sendJourneyRoomMessage('${activeRoom.roomId}')">
                    <button type="button" class="traveler-btn-primary" onclick="socialApp.sendJourneyRoomMessage('${activeRoom.roomId}')"> Send to Coach ➔
                    </button>
                </div>
            </div>
        `;
    },

    renderOperatorDirectTabHTML(activeJourney) {
        const complaints = this.getComplaints();
        const selectedIssue = complaints.find(c => c.issueId === this.selectedComplaintId) || complaints[0] || null;
        const busId = (activeJourney && activeJourney.busId) || 'IA-D038-CT';
        const coach = (activeJourney && activeJourney.coach) || 'Inter Africa';
        const seat = (activeJourney && activeJourney.seat) || '2B';
        const ticketId = (activeJourney && activeJourney.ticketId) || 'TW-TK-1001';

        return `
            <div class="tw-operator-direct-grid">
                <!-- Left Column: File New Issue / Complaint to Bus Operator -->
                <div class="traveler-form-card" style="border:2px solid #0284c7;">
                    <div class="traveler-form-section-title" style="margin-bottom:8px;">
                        <span> Talk Directly to Bus Operator / Raise In-Transit Issue</span>
                    </div>
                    <p style="font-size:12px; color:#475569; margin:0 0 12px 0;"> Connected directly to <strong>${coach} (${busId})</strong> Crew Console (Capt. Joseph Mpofu & Cond. Tendai Hove). Your Seat <strong>${seat}</strong> and Ticket <strong>${ticketId}</strong> are attached automatically.
                    </p>

                    <div class="traveler-field-group" style="margin-bottom:10px;">
                        <label>Issue / Inquiry Category</label>
                        <select id="tw-issue-category">
                            <option value=" AC / Cabin Comfort"> AC / Cabin Comfort</option>
                            <option value=" Driving / Safety Concern"> Driving / Safety Concern</option>
                            <option value=" Luggage / Parcel Issue"> Luggage / Parcel Issue</option>
                            <option value=" Delay / Schedule Inquiry"> Delay / Schedule Inquiry</option>
                            <option value=" In-Transit Food / Seat Service"> In-Transit Food / Seat Service</option>
                            <option value=" General Operator Inquiry"> General Operator Inquiry</option>
                        </select>
                    </div>

                    <div class="traveler-field-group" style="margin-bottom:10px;">
                        <label>Urgency Level</label>
                        <select id="tw-issue-priority">
                            <option value="Normal">Normal — Standard Crew Attention</option>
                            <option value="High Priority">High Priority — Next Stopover Action</option>
                            <option value="Urgent On-Board Alert"> Urgent On-Board Alert — Immediate Crew Attention</option>
                        </select>
                    </div>

                    <div class="traveler-field-group" style="margin-bottom:10px;">
                        <label>Short Subject</label>
                        <input type="text" id="tw-issue-subject" placeholder="e.g. AC above Seat ${seat}, Restroom request, Luggage check...">
                    </div>

                    <div class="traveler-field-group" style="margin-bottom:12px;">
                        <label>Message to Bus Driver / Conductor</label>
                        <textarea id="tw-issue-message" rows="3" placeholder="Describe your complaint, request, or question for the bus operator..."></textarea>
                    </div>

                    <button type="button" class="traveler-btn-primary" style="width:100%;" onclick="socialApp.submitTravelerComplaintForm()"> Send Directly to Bus Operator (${busId})
                    </button>
                </div>

                <!-- Right Column: Active 1-to-1 Operator Threads -->
                <div class="traveler-form-card" style="border:2px solid #004d61;">
                    <div class="traveler-form-section-title" style="margin-bottom:10px;">
                        <span> Your Direct Operator Threads & Complaint Status (${complaints.length})</span>
                    </div>

                    <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;"> ${complaints.map(c => `
                            <button type="button" class="tw-issue-pill ${selectedIssue && selectedIssue.issueId === c.issueId ? 'active' : ''}" onclick="socialApp.selectedComplaintId='${c.issueId}'; socialApp.renderTravelerSocialHub();">
                                <span>${c.issueId}: ${c.category.split(' ')[0]} ${c.subject.slice(0, 22)}...</span>
                                <span class="tw-status-dot ${c.status === 'Resolved' ? 'resolved' : (c.status === 'In Progress' ? 'progress' : 'open')}">${c.status}</span>
                            </button>
                        `).join('')}
                    </div> ${selectedIssue ? `
                        <div class="tw-issue-detail-box">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; border-bottom:1px solid #cbd5e1; padding-bottom:8px; margin-bottom:10px;">
                                <div>
                                    <div style="font-size:11px; color:#0284c7; font-weight:800;"> ${selectedIssue.issueId} • ${selectedIssue.category} • Bus ${selectedIssue.busId} (Seat ${selectedIssue.seat})
                                    </div>
                                    <h4 style="margin:2px 0 0 0; color:#08283d; font-size:14.5px;">${selectedIssue.subject}</h4>
                                </div>
                                <span class="tw-status-badge ${selectedIssue.status === 'Resolved' ? 'resolved' : (selectedIssue.status === 'In Progress' ? 'progress' : 'open')}"> ${selectedIssue.status}
                                </span>
                            </div>

                            <div class="tw-group-messages-box" style="max-height:220px;"> ${(selectedIssue.messages || []).map(m => `
                                    <div class="tw-chat-bubble ${m.role === 'passenger' ? 'me' : 'crew'}">
                                        <div class="tw-chat-meta">
                                            <strong>${m.sender}</strong>
                                            <span>• ${m.time}</span>
                                        </div>
                                        <div class="tw-chat-text">${m.text}</div>
                                    </div>
                                `).join('')}
                            </div>

                            <div style="display:flex; gap:8px; margin-top:10px;">
                                <input type="text" id="tw-complaint-reply-${selectedIssue.issueId}" style="flex:1; padding:9px 12px; border-radius:8px; border:1.5px solid #94a3b8; font-size:12.5px;" placeholder="Reply directly to Bus ${selectedIssue.busId} operator..." onkeydown="if(event.key==='Enter') socialApp.sendComplaintMessage('${selectedIssue.issueId}', null, 'passenger')">
                                <button type="button" class="traveler-btn-primary" style="padding:8px 14px; font-size:12px;" onclick="socialApp.sendComplaintMessage('${selectedIssue.issueId}', null, 'passenger')"> Reply ➔
                                </button>
                            </div>
                        </div>
                    ` : `
                        <div style="padding:20px; text-align:center; color:#64748b;">No active operator threads yet.</div>
                    `}
                </div>
            </div>
        `;
    },

    submitTravelerComplaintForm() {
        const catEl = document.getElementById('tw-issue-category');
        const prioEl = document.getElementById('tw-issue-priority');
        const subjEl = document.getElementById('tw-issue-subject');
        const msgEl = document.getElementById('tw-issue-message');

        const category = catEl ? catEl.value : ' AC / Cabin Comfort';
        const priority = prioEl ? prioEl.value : 'Normal';
        const subject = subjEl ? subjEl.value.trim() : '';
        const message = msgEl ? msgEl.value.trim() : '';

        if (!subject && !message) {
            if (typeof app !== 'undefined' && app.showToast) {
                app.showToast('Please enter a subject or message for the bus operator.', true);
            }
            return null;
        }

        const created = this.createComplaint({
            category,
            priority,
            subject: subject || message.slice(0, 50),
            message: message || subject
        });

        if (subjEl) subjEl.value = '';
        if (msgEl) msgEl.value = '';
        return created;
    },

    // =========================================================================
    // UI RENDERER 2: OPERATOR PORTAL COMMS CONSOLE (authApp.renderOperatorChatView)
    // =========================================================================
    renderOperatorCommsConsole(busId = 'IA-D038-CT', driverName = 'Joseph Mpofu', selectedTripId = 'T1') {
        this.ensureSeedData();
        const busComplaints = this.getComplaints({ busId });
        const allComplaints = busComplaints.length > 0 ? busComplaints : this.getComplaints();
        const openCount = allComplaints.filter(c => c.status !== 'Resolved').length;
        const activeIssue = allComplaints.find(c => c.issueId === this.operatorSelectedComplaintId) || allComplaints[0] || null;
        const activeRoom = this.getActiveJourneyRoom(busId, selectedTripId);
        const radioLogs = this.loadJSON(SOCIAL_RADIO_KEY, []);

        return `
            <div class="operator-card" style="min-height:520px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; border-bottom:1px solid rgba(255,255,255,0.2); padding-bottom:12px; margin-bottom:14px;">
                    <div>
                        <h3 class="operator-card-title" style="margin:0;">In-Cab Comms, Journey Group Chat & Passenger Issues Console</h3>
                        <div style="font-size:12px; color:#e0f7fa; margin-top:2px;"> Active Channel: <strong>Inter Africa Dispatch &bull; Bus ${busId} (${selectedTripId})</strong> &bull; Driver: <strong>${driverName}</strong> &bull; Conductor: <strong>Tendai Hove</strong>
                        </div>
                    </div>
                    <span style="background:#27ae60; color:#fff; font-size:11px; padding:4px 10px; border-radius:12px; font-weight:bold;">
                        ● SECURE RADIO & PASSENGER LINK CONNECTED
                    </span>
                </div>

                <!-- Operator Comms Sub-Tabs -->
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
                    <button type="button" style="padding:8px 14px; border-radius:8px; border:1px solid ${this.activeOperatorTab === 'complaints' ? '#00e5ff' : 'rgba(255,255,255,0.25)'}; background:${this.activeOperatorTab === 'complaints' ? '#08283d' : 'rgba(8,40,61,0.45)'}; color:#fff; font-weight:800; font-size:12px; cursor:pointer;" onclick="socialApp.activeOperatorTab='complaints'; authApp.renderOperatorDashboard();"> Passenger Issues & Complaints (${openCount} Open)
                    </button>
                    <button type="button" style="padding:8px 14px; border-radius:8px; border:1px solid ${this.activeOperatorTab === 'group' ? '#00e5ff' : 'rgba(255,255,255,0.25)'}; background:${this.activeOperatorTab === 'group' ? '#08283d' : 'rgba(8,40,61,0.45)'}; color:#fff; font-weight:800; font-size:12px; cursor:pointer;" onclick="socialApp.activeOperatorTab='group'; authApp.renderOperatorDashboard();"> Journey Group Chat (${activeRoom ? `${activeRoom.busId} • ${activeRoom.tripId}` : selectedTripId})
                    </button>
                    <button type="button" style="padding:8px 14px; border-radius:8px; border:1px solid ${this.activeOperatorTab === 'radio' ? '#00e5ff' : 'rgba(255,255,255,0.25)'}; background:${this.activeOperatorTab === 'radio' ? '#08283d' : 'rgba(8,40,61,0.45)'}; color:#fff; font-weight:800; font-size:12px; cursor:pointer;" onclick="socialApp.activeOperatorTab='radio'; authApp.renderOperatorDashboard();"> Central Dispatch Radio (${radioLogs.length})
                    </button>
                </div> ${this.activeOperatorTab === 'complaints' ? `
                    <!-- TAB 1: PASSENGER COMPLAINTS & ISSUES INBOX -->
                    <div style="display:grid; grid-template-columns: minmax(240px, 1fr) 2fr; gap:12px; background:#f8fafc; border-radius:10px; padding:12px; color:#0f172a; border:1px solid #7cb9cb;">
                        <div style="border-right:1px solid #cbd5e1; padding-right:10px; max-height:340px; overflow-y:auto;">
                            <div style="font-size:11px; font-weight:900; color:#004d61; text-transform:uppercase; margin-bottom:8px;"> Passenger Issues on ${busId}
                            </div> ${allComplaints.map(c => `
                                <div style="padding:9px 10px; border-radius:8px; margin-bottom:8px; cursor:pointer; border:1.5px solid ${activeIssue && activeIssue.issueId === c.issueId ? '#0284c7' : '#cbd5e1'}; background:${activeIssue && activeIssue.issueId === c.issueId ? '#e0f2fe' : '#fff'};" onclick="socialApp.operatorSelectedComplaintId='${c.issueId}'; authApp.renderOperatorDashboard();">
                                    <div style="display:flex; justify-content:space-between; font-size:10.5px; font-weight:800; color:#0369a1;">
                                        <span>Seat ${c.seat} • ${c.passengerName}</span>
                                        <span>${c.status}</span>
                                    </div>
                                    <div style="font-size:12px; font-weight:800; color:#0f172a; margin-top:2px;">${c.category}</div>
                                    <div style="font-size:11px; color:#475569; margin-top:2px;">${c.subject}</div>
                                </div>
                            `).join('')}
                        </div>

                        <div style="display:flex; flex-direction:column; justify-content:space-between;"> ${activeIssue ? `
                                <div>
                                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; border-bottom:1px solid #cbd5e1; padding-bottom:8px; margin-bottom:10px;">
                                        <div>
                                            <div style="font-size:11px; font-weight:800; color:#0284c7;"> ${activeIssue.issueId} • Ticket ${activeIssue.ticketId} • Seat ${activeIssue.seat} (${activeIssue.passengerName})
                                            </div>
                                            <div style="font-size:14px; font-weight:900; color:#08283d;">${activeIssue.subject}</div>
                                        </div>
                                        <div style="display:flex; gap:6px;">
                                            <button type="button" style="padding:4px 9px; font-size:11px; border-radius:6px; border:1px solid #f59e0b; background:#fef3c7; color:#b45309; font-weight:800; cursor:pointer;" onclick="socialApp.updateComplaintStatus('${activeIssue.issueId}', 'In Progress')"> In Progress
                                            </button>
                                            <button type="button" style="padding:4px 9px; font-size:11px; border-radius:6px; border:1px solid #16a34a; background:#dcfce7; color:#15803d; font-weight:800; cursor:pointer;" onclick="socialApp.updateComplaintStatus('${activeIssue.issueId}', 'Resolved')">
                                                ✓ Mark Resolved
                                            </button>
                                        </div>
                                    </div>

                                    <div style="max-height:200px; overflow-y:auto; display:flex; flex-direction:column; gap:8px; padding:4px;"> ${(activeIssue.messages || []).map(m => `
                                            <div style="align-self:${m.role === 'passenger' ? 'flex-start' : 'flex-end'}; background:${m.role === 'passenger' ? '#e2f1f5' : '#dcfce7'}; padding:8px 12px; border-radius:8px; max-width:85%;">
                                                <div style="font-size:10.5px; font-weight:800; color:${m.role === 'passenger' ? '#006d77' : '#15803d'};">${m.sender} • ${m.time}</div>
                                                <div style="font-size:12.5px; margin-top:2px;">${m.text}</div>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>

                                <div style="display:flex; gap:8px; margin-top:10px;">
                                    <input type="text" id="op-complaint-reply-${activeIssue.issueId}" placeholder="Reply directly to ${activeIssue.passengerName} (Seat ${activeIssue.seat})..." style="flex:1; padding:9px 12px; border-radius:8px; border:1px solid #94a3b8; font-size:12.5px;" onkeydown="if(event.key==='Enter') socialApp.sendComplaintMessage('${activeIssue.issueId}', null, 'operator')">
                                    <button type="button" class="btn-primary" style="width:auto; padding:8px 16px; background:#004d61; font-size:12px;" onclick="socialApp.sendComplaintMessage('${activeIssue.issueId}', null, 'operator')"> Send Reply
                                    </button>
                                </div>
                            ` : `<div style="padding:20px; color:#64748b;">No passenger issues reported.</div>`}
                        </div>
                    </div>
                ` : ''}

                ${this.activeOperatorTab === 'group' && activeRoom ? `
                    <!-- TAB 2: JOURNEY GROUP CHAT WITH BOARDED PASSENGERS -->
                    <div style="background:#ffffff; border-radius:8px; padding:14px; color:#0f172a; border:1px solid #7cb9cb;">
                        <div style="background:#e0f2fe; border-left:4px solid #0284c7; padding:8px 12px; border-radius:6px; margin-bottom:10px; font-size:12px; color:#0c4a6e; font-weight:700;"> ${activeRoom.pinnedAnnouncement}
                        </div>

                        <div style="max-height:230px; overflow-y:auto; display:flex; flex-direction:column; gap:8px; margin-bottom:10px;"> ${(activeRoom.messages || []).map(m => {
                                const isCrew = m.role === 'driver' || m.role === 'conductor';
                                return `
                                    <div style="align-self:${isCrew ? 'flex-end' : 'flex-start'}; background:${isCrew ? '#dcfce7' : '#f1f5f9'}; padding:8px 12px; border-radius:8px; max-width:82%;">
                                        <div style="font-size:10.5px; font-weight:800; color:${isCrew ? '#15803d' : '#0369a1'};"> ${m.sender} (${m.seat}) • ${m.time}
                                        </div>
                                        <div style="font-size:12.5px; margin-top:2px;">${m.text}</div>
                                    </div>
                                `;
                            }).join('')}
                        </div>

                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <input type="text" id="op-journey-group-input" placeholder="Broadcast message to all passengers on ${activeRoom.busId} (${activeRoom.tripId})..." style="flex:1; min-width:220px; padding:9px 12px; border-radius:8px; border:1px solid #94a3b8; font-size:12.5px;">
                            <button type="button" class="btn-primary" style="width:auto; padding:8px 14px; background:#004d61; font-size:12px;" onclick="socialApp.sendJourneyRoomMessage('${activeRoom.roomId}', null, { sender: '${driverName} (Driver)', role: 'driver', seat: 'CAPTAIN', isPinned: false }); authApp.renderOperatorDashboard();"> Send to Group
                            </button>
                            <button type="button" class="btn-primary" style="width:auto; padding:8px 14px; background:#d97706; font-size:12px;" onclick="socialApp.sendJourneyRoomMessage('${activeRoom.roomId}', null, { sender: '${driverName} (Driver)', role: 'driver', seat: 'CAPTAIN', isPinned: true }); authApp.renderOperatorDashboard();"> Pin Announcement
                            </button>
                        </div>
                    </div>
                ` : ''}

                ${this.activeOperatorTab === 'radio' ? `
                    <!-- TAB 3: IN-CAB DISPATCH RADIO (Preserves original messages + live input) -->
                    <div style="background:#ffffff; border-radius:8px; padding:16px; flex:1; min-height:240px; max-height:280px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; color:#0f172a; border:1px solid #7cb9cb;">
                        <div style="align-self:flex-start; background:#e2f1f5; border-radius:8px; padding:8px 12px; max-width:80%;">
                            <div style="font-size:11px; font-weight:bold; color:#006d77;">Central Dispatch (Harare Main Depot) &bull; 05:45 AM</div>
                            <div style="font-size:13px; margin-top:2px;">Bus ${busId} cleared for Harare departure on Masvingo corridor. Manifest confirmed at 65 passengers.</div>
                        </div>
                        <div style="align-self:flex-end; background:#dcfce7; border-radius:8px; padding:8px 12px; max-width:80%; text-align:right;">
                            <div style="font-size:11px; font-weight:bold; color:#15803d;">${driverName} (Driver) &bull; 05:50 AM</div>
                            <div style="font-size:13px; margin-top:2px;">Engine check completed. Boarding Town passengers now. Scheduled 06:00 AM pull-out.</div>
                        </div>
                        <div style="align-self:flex-start; background:#fef3c7; border-radius:8px; padding:8px 12px; max-width:80%;">
                            <div style="font-size:11px; font-weight:bold; color:#b45309;">Tendai Hove (Conductor) &bull; 05:55 AM</div>
                            <div style="font-size:13px; margin-top:2px;">Town boarding finished (20 tickets). Mbare Musika platform is ready for next pickup.</div>
                        </div> ${radioLogs.slice(3).map(r => `
                            <div style="align-self:flex-end; background:#dcfce7; border-radius:8px; padding:8px 12px; max-width:80%; text-align:right;">
                                <div style="font-size:11px; font-weight:bold; color:#15803d;">${r.sender} &bull; ${r.time}</div>
                                <div style="font-size:13px; margin-top:2px;">${r.text}</div>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}

                <!-- Always-present operator quick broadcast bar for backward compatibility -->
                <div style="display:flex; gap:10px; margin-top:14px;">
                    <input type="text" id="operator-chat-input" placeholder="Type transmission to central dispatch / conductor..." style="flex:1; padding:10px 14px; border-radius:8px; border:none; outline:none; font-size:13px;">
                    <button class="btn-primary" style="width:auto; padding:10px 20px; font-weight:bold; background:#004d61;" onclick="socialApp.sendDispatchRadioMessage('${busId}'); if(typeof authApp!=='undefined') authApp.renderOperatorDashboard();"> Broadcast
                    </button>
                </div>
            </div>
        `;
    },

    // =========================================================================
    // UI RENDERER 3: BUS COMPANY SOCIAL STUDIO & COMPLAINT MONITOR
    // =========================================================================
    renderCompanySocialManager() {
        if (typeof document === 'undefined') return '';
        const area = document.getElementById('company-content-area');
        const activeCo = (typeof companyApp !== 'undefined' && companyApp.getActiveCompany)
            ? companyApp.getActiveCompany()
            : 'Inter Africa';
        const allCompanies = (typeof companyApp !== 'undefined' && companyApp.getAllCompaniesList)
            ? companyApp.getAllCompaniesList()
            : ['Inter Africa', 'Eagle Liner', 'CAG Tours', 'City Link', 'Intercape'];

        const companyPosts = this.getPosts().filter(p => p.company === activeCo);
        const companyComplaints = this.getComplaints({ coach: activeCo });

        const html = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; flex-wrap:wrap; gap:12px;">
                <div>
                    <h3 style="color:#00e5ff; margin:0; font-size:22px;"> Provider Social Feed Studio & Passenger Comms</h3>
                    <p style="color:#8da2c0; font-size:13px; margin:4px 0 0 0;"> Publish Instagram-style update posts, 24-hour fleet stories, and respond to in-transit passenger issues for <strong style="color:#d4af37;">${activeCo}</strong>
                    </p>
                </div>
                <div style="display:flex; gap:10px; align-items:center;"> ${(typeof companyApp !== 'undefined' && companyApp.renderCompanySelectorControl)
                        ? companyApp.renderCompanySelectorControl(activeCo, allCompanies, 'social', 'company-social-selector')
                        : ''}
                </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:18px; margin-bottom:24px;">
                <!-- Card 1: Publish New Instagram-Style Feed Post -->
                <div class="glass-card" style="padding:18px; border:1px solid #00e5ff;">
                    <h4 style="color:#00e5ff; margin:0 0 12px 0;"> Publish New Update Post to Traveler Feed</h4>
                    <div style="display:flex; flex-direction:column; gap:10px;">
                        <input type="text" id="co-social-route" class="custom-select" placeholder="Route Tag (e.g. Harare ➔ Bulawayo • Via Kadoma)" value="Harare ➔ Bulawayo">
                        <select id="co-social-alert" class="custom-select">
                            <option value=" LIVE SCHEDULE & FLEET UPDATE"> LIVE SCHEDULE & FLEET UPDATE</option>
                            <option value=" HIGHWAY TRAFFIC NOTICE"> HIGHWAY TRAFFIC NOTICE</option>
                            <option value=" CROSS-BORDER ADVISORY"> CROSS-BORDER ADVISORY</option>
                            <option value=" FLEET EXPANSION & PROMO"> FLEET EXPANSION & PROMO</option>
                        </select>
                        <input type="text" id="co-social-banner-title" class="custom-select" placeholder="Headline Banner Text (e.g. ON-TIME DEPARTURE FROM MBARE BAY 4)">
                        <input type="text" id="co-social-image-url" class="custom-select" placeholder="Optional Photo URL (or leave blank for branded coach card)">
                        <textarea id="co-social-caption" class="custom-select" rows="3" placeholder="Write your update caption for passengers..."></textarea>
                        <button type="button" class="btn-primary" style="background:#00828a; font-weight:800;" onclick="socialApp.handleCompanyPublishPost('${activeCo}')"> Publish Post to TravelWise Pulse
                        </button>
                    </div>
                </div>

                <!-- Card 2: Publish 24h Ephemeral Story -->
                <div class="glass-card" style="padding:18px; border:1px solid #f59e0b;">
                    <h4 style="color:#f59e0b; margin:0 0 12px 0;"> Post 24-Hour Ephemeral Fleet Story</h4>
                    <div style="display:flex; flex-direction:column; gap:10px;">
                        <input type="text" id="co-story-route" class="custom-select" placeholder="Route / Coach Tag (e.g. Harare ➔ Masvingo T1)" value="Harare ➔ Bulawayo (T1)">
                        <input type="text" id="co-story-badge" class="custom-select" placeholder="Story Badge" value=" LIVE BOARDING CALL">
                        <input type="text" id="co-story-headline" class="custom-select" placeholder="Story Headline (e.g. Boarding Now at Roadport Bay 2)">
                        <textarea id="co-story-caption" class="custom-select" rows="3" placeholder="Story details visible for 24 hours..."></textarea>
                        <button type="button" class="btn-primary" style="background:#d97706; font-weight:800;" onclick="socialApp.handleCompanyPublishStory('${activeCo}')"> Publish 24h Story Ring
                        </button>
                    </div>
                </div>
            </div>

            <!-- Published Posts & Passenger Complaints Overview -->
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap:18px;">
                <div class="glass-card" style="padding:16px;">
                    <h4 style="color:#2ecc71; margin:0 0 12px 0;">Published Posts by ${activeCo} (${companyPosts.length})</h4> ${companyPosts.map(p => `
                        <div style="background:rgba(8,40,61,0.75); border:1px solid #1e3a5f; border-radius:10px; padding:12px; margin-bottom:10px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <strong style="color:#00e5ff; font-size:13px;">${p.mediaBannerTitle}</strong>
                                <button type="button" style="background:#e74c3c; color:#fff; border:none; border-radius:6px; padding:3px 8px; font-size:11px; cursor:pointer;" onclick="socialApp.deleteProviderPost('${p.id}')">Delete</button>
                            </div>
                            <div style="font-size:11.5px; color:#cbd5e1; margin-top:4px;">${p.caption}</div>
                            <div style="font-size:11px; color:#f59e0b; margin-top:6px;"> ${p.likes} Likes •  ${(p.comments || []).length} Comments</div>
                        </div>
                    `).join('')}
                </div>

                <div class="glass-card" style="padding:16px;">
                    <h4 style="color:#f39c12; margin:0 0 12px 0;">Passenger Issues & Complaints for ${activeCo} (${companyComplaints.length})</h4> ${companyComplaints.map(c => `
                        <div style="background:rgba(8,40,61,0.75); border:1px solid #1e3a5f; border-radius:10px; padding:12px; margin-bottom:10px;">
                            <div style="display:flex; justify-content:space-between; font-size:11.5px; color:#00e5ff; font-weight:800;">
                                <span>${c.issueId} • Bus ${c.busId} (Seat ${c.seat})</span>
                                <span>${c.status}</span>
                            </div>
                            <div style="color:#fff; font-weight:800; font-size:13px; margin-top:3px;">${c.category}: ${c.subject}</div>
                            <div style="display:flex; gap:6px; margin-top:8px;">
                                <button type="button" class="btn-primary" style="width:auto; padding:4px 10px; font-size:11px; background:#16a34a;" onclick="socialApp.updateComplaintStatus('${c.issueId}', 'Resolved')">
                                    ✓ Mark Resolved
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        if (area) area.innerHTML = html;
        return html;
    },

    handleCompanyPublishPost(companyName) {
        const routeTag = document.getElementById('co-social-route')?.value || 'All Zimbabwe Corridors';
        const alertType = document.getElementById('co-social-alert')?.value || ' LIVE SERVICE UPDATE';
        const mediaBannerTitle = document.getElementById('co-social-banner-title')?.value || `${companyName} Fleet Update`;
        const imageUrl = document.getElementById('co-social-image-url')?.value || '';
        const caption = document.getElementById('co-social-caption')?.value || '';

        if (!caption.trim()) {
            if (typeof app !== 'undefined' && app.showToast) {
                app.showToast('Please enter a post caption before publishing.', true);
            }
            return null;
        }

        const post = this.createProviderPost({
            company: companyName,
            routeTag,
            alertType,
            mediaBannerTitle,
            imageUrl,
            caption
        });
        if (typeof app !== 'undefined' && app.showToast) {
            app.showToast(` Published new ${companyName} update post to Traveler Feed!`);
        }
        this.renderCompanySocialManager();
        return post;
    },

    handleCompanyPublishStory(companyName) {
        const routeTag = document.getElementById('co-story-route')?.value || 'All Routes';
        const badgeText = document.getElementById('co-story-badge')?.value || ' LIVE 24H STORY';
        const headline = document.getElementById('co-story-headline')?.value || '';
        const caption = document.getElementById('co-story-caption')?.value || '';

        if (!headline.trim()) {
            if (typeof app !== 'undefined' && app.showToast) {
                app.showToast('Please enter a story headline.', true);
            }
            return null;
        }

        const story = this.createProviderStory({
            company: companyName,
            routeTag,
            badgeText,
            headline,
            caption
        });
        if (typeof app !== 'undefined' && app.showToast) {
            app.showToast(` Published 24-hour story for ${companyName}!`);
        }
        this.renderCompanySocialManager();
        return story;
    }
};

if (typeof window !== 'undefined') {
    window.socialApp = socialApp;
    document.addEventListener('DOMContentLoaded', () => socialApp.init());
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { socialApp };
}
