/**
 * TravelWise Live Deployment Configuration
 * ========================================
 * Centralizes cloud backend URL (Render.com) and Firebase / Cloud Firestore
 * configuration for production HTTPS hosting while preserving localhost
 * fallbacks for local development and automated Node.js test runs.
 */
(function (root) {
    const normalizeBaseUrl = (url) => String(url || '').trim().replace(/\/+$/, '');

    const config = {
        // Set this to your live Render.com service URL after deploying via render.yaml,
        // e.g. 'https://travelwise-api.onrender.com'
        backendBaseUrl: '',

        // Local development microservice defaults
        localCvBaseUrl: 'http://localhost:8002',
        localDocBaseUrl: 'http://localhost:8003',

        // Firebase Web App Config (travelwise-zw-2026 / TravelWise Web)
        firebase: {
            enabled: true,
            apiKey: 'AIzaSyCTOmcLPDBHzMGHR_Tv0g2ZLCOStbf5XYw',
            authDomain: 'travelwise-zw-2026.firebaseapp.com',
            projectId: 'travelwise-zw-2026',
            storageBucket: 'travelwise-zw-2026.firebasestorage.app',
            messagingSenderId: '583465171014',
            appId: '1:583465171014:web:e8565785e4ba2918143247',
            measurementId: 'G-5CYN6HGGSE'
        },

        // Cloud Firestore synchronization settings (10 whitelisted platform stores)
        firestore: {
            databaseId: '(default)',
            collectionName: 'travelwise_sync',
            maxDocBytes: 850000,
            syncKeys: [
                'travelwise_v3_bookings',
                'travelwise_v3_parcels',
                'travelwise_v3_private_hires',
                'travelwise_v3_companies',
                'travelwise_v3_timetables',
                'travelwise_v3_users',
                'travelwise_v3_notifications',
                'travelwise_v3_refunds',
                'travelwise_v3_resales',
                'travelwise_v3_social_posts'
            ]
        },

        isLocalHost() {
            if (typeof window === 'undefined' || !window.location) return true;
            const host = String(window.location.hostname || '').toLowerCase();
            return !host || host === 'localhost' || host === '127.0.0.1' || host === '::1';
        },

        resolveCvEndpoint() {
            const cloudBase = normalizeBaseUrl(this.backendBaseUrl);
            if (cloudBase) {
                return `${cloudBase}/v1/estimate-parcel`;
            }
            const localBase = normalizeBaseUrl(this.localCvBaseUrl) || 'http://localhost:8002';
            return `${localBase}/v1/estimate-parcel`;
        },

        resolveDocBaseUrl() {
            const cloudBase = normalizeBaseUrl(this.backendBaseUrl);
            if (cloudBase) {
                return cloudBase;
            }
            return normalizeBaseUrl(this.localDocBaseUrl) || 'http://localhost:8003';
        }
    };

    root.TRAVELWISE_CONFIG = config;
})(typeof window !== 'undefined' ? window : globalThis);
