const admin = require('firebase-admin');

let db = null;
let storage = null;

function initFirebase() {
  if (admin.apps.length === 0) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      });
      db = admin.firestore();
      storage = admin.storage().bucket();
      console.log('✅ Firebase initialized');
    } catch (error) {
      console.warn('⚠️  Firebase not configured, using local storage fallback');
      db = createLocalDb();
      storage = null;
    }
  }
  return { db, storage };
}

// Local fallback when Firebase is not configured
function createLocalDb() {
  const store = {};
  return {
    collection: (name) => {
      if (!store[name]) store[name] = {};
      return {
        doc: (id) => ({
          set: async (data) => { store[name][id] = { ...data, id }; },
          get: async () => ({
            exists: !!store[name][id],
            data: () => store[name][id],
            id
          }),
          update: async (data) => { store[name][id] = { ...store[name][id], ...data }; },
          delete: async () => { delete store[name][id]; }
        }),
        add: async (data) => {
          const id = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          store[name][id] = { ...data, id };
          return { id };
        },
        where: () => ({
          orderBy: () => ({
            limit: () => ({
              get: async () => ({
                docs: Object.entries(store[name] || {}).map(([id, data]) => ({
                  id, data: () => data
                }))
              })
            }),
            get: async () => ({
              docs: Object.entries(store[name] || {}).map(([id, data]) => ({
                id, data: () => data
              }))
            })
          }),
          get: async () => ({
            docs: Object.entries(store[name] || {}).map(([id, data]) => ({
              id, data: () => data
            }))
          })
        }),
        orderBy: () => ({
          limit: () => ({
            get: async () => ({
              docs: Object.entries(store[name] || {}).map(([id, data]) => ({
                id, data: () => data
              }))
            })
          }),
          get: async () => ({
            docs: Object.entries(store[name] || {}).map(([id, data]) => ({
              id, data: () => data
            }))
          })
        }),
        get: async () => ({
          docs: Object.entries(store[name] || {}).map(([id, data]) => ({
            id, data: () => data
          }))
        })
      };
    }
  };
}

module.exports = { initFirebase };
