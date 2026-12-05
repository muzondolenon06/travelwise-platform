/**
 * TravelWise Cloud Firestore Real-Time Sync Bridge
 * =================================================
 * Offline-first synchronization layer connecting browser localStorage stores
 * with Cloud Firestore (`travelwise_sync/{storeId}`) using the official
 * Firebase Modular Web SDK loaded lazily via dynamic import().
 *
 * When Firebase config is disabled/incomplete or in Node.js test environments,
 * operates cleanly in `local-only` mode with zero network requests or errors.
 */
(function (root) {
    const FIREBASE_SDK_VERSION = '11.1.0';

    const TravelWiseCloudSync = {
        _initialized: false,
        _connected: false,
        _mode: 'local-only',
        _lastError: null,
        _applyingRemote: false,
        _unsubscribers: [],
        _db: null,
        _fsMod: null,
        _collectionName: 'travelwise_sync',
        _maxDocBytes: 850000,
        _syncKeys: [],
        _originalSetItem: null,

        getConfig() {
            return (typeof root !== 'undefined' && root.TRAVELWISE_CONFIG) ? root.TRAVELWISE_CONFIG : null;
        },

        isConfigured() {
            const cfg = this.getConfig();
            return Boolean(
                typeof window !== 'undefined' &&
                cfg &&
                cfg.firebase &&
                cfg.firebase.enabled === true &&
                cfg.firebase.apiKey &&
                cfg.firebase.projectId
            );
        },

        keyToDocId(storageKey) {
            return String(storageKey || '').replace(/^travelwise_v3_/, '');
        },

        getStatus() {
            return {
                initialized: this._initialized,
                connected: this._connected,
                mode: this._mode,
                collection: this._collectionName,
                syncedKeyCount: this._syncKeys.length,
                lastError: this._lastError
            };
        },

        async init() {
            if (this._initialized) return this.getStatus();
            this._initialized = true;

            const cfg = this.getConfig();
            if (cfg && cfg.firestore) {
                this._collectionName = cfg.firestore.collectionName || 'travelwise_sync';
                this._maxDocBytes = Number(cfg.firestore.maxDocBytes) || 850000;
                this._syncKeys = Array.isArray(cfg.firestore.syncKeys) ? cfg.firestore.syncKeys.slice() : [];
            }

            if (!this.isConfigured()) {
                this._mode = 'local-only';
                this._connected = false;
                return this.getStatus();
            }

            try {
                const appUrl = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app.js`;
                const fsUrl = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-firestore.js`;

                const [appMod, fsMod] = await Promise.all([
                    import(/* webpackIgnore: true */ appUrl),
                    import(/* webpackIgnore: true */ fsUrl)
                ]);

                const firebaseApp = appMod.getApps && appMod.getApps().length > 0
                    ? appMod.getApp()
                    : appMod.initializeApp({
                        apiKey: cfg.firebase.apiKey,
                        authDomain: cfg.firebase.authDomain,
                        projectId: cfg.firebase.projectId,
                        storageBucket: cfg.firebase.storageBucket,
                        messagingSenderId: cfg.firebase.messagingSenderId,
                        appId: cfg.firebase.appId
                    });

                const dbId = (cfg.firestore && cfg.firestore.databaseId) || '(default)';
                const db = dbId && dbId !== '(default)'
                    ? fsMod.getFirestore(firebaseApp, dbId)
                    : fsMod.getFirestore(firebaseApp);

                this._db = db;
                this._fsMod = fsMod;
                this._wrapLocalStorageSetItem();
                this._attachRealtimeListeners();

                this._connected = true;
                this._mode = 'firestore-live';
                this._lastError = null;
            } catch (err) {
                this._connected = false;
                this._mode = 'local-only';
                this._lastError = err && err.message ? err.message : String(err);
                console.warn('[TravelWiseCloudSync] Falling back to local-only mode:', this._lastError);
            }

            return this.getStatus();
        },

        _wrapLocalStorageSetItem() {
            if (typeof window === 'undefined' || !window.localStorage || this._originalSetItem) return;
            const storageProto = Object.getPrototypeOf(window.localStorage) || window.localStorage;
            const origSet = window.localStorage.setItem.bind(window.localStorage);
            this._originalSetItem = origSet;

            const self = this;
            const interceptedSetItem = function (key, value) {
                origSet(key, value);
                if (!self._applyingRemote && self._connected && self._syncKeys.includes(key)) {
                    self.pushKey(key).catch(() => {});
                }
            };

            try {
                window.localStorage.setItem = interceptedSetItem;
            } catch (_e) {
                if (storageProto && storageProto.setItem) {
                    storageProto.setItem = function (key, value) {
                        origSet(key, value);
                        if (!self._applyingRemote && self._connected && self._syncKeys.includes(key)) {
                            self.pushKey(key).catch(() => {});
                        }
                    };
                }
            }
        },

        _attachRealtimeListeners() {
            if (!this._db || !this._fsMod) return;
            const { doc, onSnapshot } = this._fsMod;

            this._syncKeys.forEach((storageKey) => {
                const storeId = this.keyToDocId(storageKey);
                const docRef = doc(this._db, this._collectionName, storeId);

                const unsub = onSnapshot(docRef, (snap) => {
                    if (!snap.exists()) {
                        // Seed initial local data to Firestore on first connection if present locally
                        const existingLocal = window.localStorage ? window.localStorage.getItem(storageKey) : null;
                        if (existingLocal) {
                            this.pushKey(storageKey).catch(() => {});
                        }
                        return;
                    }

                    const data = snap.data();
                    if (!data || typeof data.payload !== 'string') return;
                    const currentLocal = window.localStorage ? window.localStorage.getItem(storageKey) : null;
                    if (currentLocal === data.payload) return;

                    try {
                        this._applyingRemote = true;
                        if (this._originalSetItem) {
                            this._originalSetItem(storageKey, data.payload);
                        } else if (window.localStorage) {
                            window.localStorage.setItem(storageKey, data.payload);
                        }
                    } finally {
                        this._applyingRemote = false;
                    }
                }, (err) => {
                    this._lastError = err && err.message ? err.message : String(err);
                });

                this._unsubscribers.push(unsub);
            });
        },

        async pushKey(storageKey) {
            if (!this._connected || !this._db || !this._fsMod) {
                return { pushed: false, reason: 'not-connected' };
            }
            if (!this._syncKeys.includes(storageKey)) {
                return { pushed: false, reason: 'key-not-whitelisted' };
            }
            const payload = typeof window !== 'undefined' && window.localStorage
                ? window.localStorage.getItem(storageKey)
                : null;
            if (typeof payload !== 'string') {
                return { pushed: false, reason: 'empty-local-payload' };
            }

            const byteLen = typeof TextEncoder !== 'undefined'
                ? new TextEncoder().encode(payload).length
                : payload.length;
            if (byteLen > this._maxDocBytes) {
                return { pushed: false, reason: 'payload-exceeds-max-bytes', byteLen };
            }

            const storeId = this.keyToDocId(storageKey);
            const { doc, setDoc } = this._fsMod;
            const docRef = doc(this._db, this._collectionName, storeId);
            await setDoc(docRef, {
                key: storageKey,
                payload,
                updatedAt: Date.now()
            }, { merge: true });

            return { pushed: true, storeId, byteLen };
        },

        async pushAll() {
            const results = [];
            for (const key of this._syncKeys) {
                // Sequential pushes keep free-tier write spikes gentle
                const res = await this.pushKey(key);
                results.push({ key, ...res });
            }
            return results;
        }
    };

    root.TravelWiseCloudSync = TravelWiseCloudSync;

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('DOMContentLoaded', () => {
            TravelWiseCloudSync.init().catch(() => {});
        });
    }
})(typeof window !== 'undefined' ? window : globalThis);
