const DB_NAME = 'CoupleAppDB';
const DB_VERSION = 1;

class Database {
    constructor() {
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => {
                console.error('Database open error:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                console.log('Database opened successfully');
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                if (!db.objectStoreNames.contains('transactions')) {
                    const transactionStore = db.createObjectStore('transactions', { 
                        keyPath: 'id', 
                        autoIncrement: true 
                    });
                    transactionStore.createIndex('date', 'date');
                    transactionStore.createIndex('type', 'type');
                    transactionStore.createIndex('user', 'user');
                }

                if (!db.objectStoreNames.contains('alarms')) {
                    const alarmStore = db.createObjectStore('alarms', { 
                        keyPath: 'id', 
                        autoIncrement: true 
                    });
                    alarmStore.createIndex('date', 'date');
                    alarmStore.createIndex('forUser', 'forUser');
                }

                if (!db.objectStoreNames.contains('wishes')) {
                    const wishStore = db.createObjectStore('wishes', { 
                        keyPath: 'id', 
                        autoIncrement: true 
                    });
                    wishStore.createIndex('date', 'date');
                    wishStore.createIndex('user', 'user');
                }

                if (!db.objectStoreNames.contains('opinions')) {
                    const opinionStore = db.createObjectStore('opinions', { 
                        keyPath: 'id', 
                        autoIncrement: true 
                    });
                    opinionStore.createIndex('date', 'date');
                    opinionStore.createIndex('user', 'user');
                }

                if (!db.objectStoreNames.contains('pets')) {
                    const petStore = db.createObjectStore('pets', { 
                        keyPath: 'id', 
                        autoIncrement: true 
                    });
                }

                console.log('Database upgrade complete');
            };
        });
    }

    async getDB() {
        if (!this.db) {
            await this.init();
        }
        return this.db;
    }

    async create(storeName, data) {
        return new Promise(async (resolve, reject) => {
            try {
                const db = await this.getDB();
                const transaction = db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                
                data.createdAt = new Date().toISOString();
                data.updatedAt = new Date().toISOString();
                
                const request = store.add(data);

                request.onsuccess = () => {
                    resolve(request.result);
                };

                request.onerror = () => {
                    reject(request.error);
                };
            } catch (error) {
                reject(error);
            }
        });
    }

    async read(storeName, id) {
        return new Promise(async (resolve, reject) => {
            try {
                const db = await this.getDB();
                const transaction = db.transaction([storeName], 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.get(id);

                request.onsuccess = () => {
                    resolve(request.result);
                };

                request.onerror = () => {
                    reject(request.error);
                };
            } catch (error) {
                reject(error);
            }
        });
    }

    async readAll(storeName) {
        return new Promise(async (resolve, reject) => {
            try {
                const db = await this.getDB();
                const transaction = db.transaction([storeName], 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.getAll();

                request.onsuccess = () => {
                    resolve(request.result);
                };

                request.onerror = () => {
                    reject(request.error);
                };
            } catch (error) {
                reject(error);
            }
        });
    }

    async update(storeName, id, data) {
        return new Promise(async (resolve, reject) => {
            try {
                const db = await this.getDB();
                const transaction = db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                
                const getRequest = store.get(id);
                
                getRequest.onsuccess = () => {
                    const existingData = getRequest.result;
                    if (existingData) {
                        const updatedData = { ...existingData, ...data };
                        updatedData.updatedAt = new Date().toISOString();
                        
                        const updateRequest = store.put(updatedData);
                        
                        updateRequest.onsuccess = () => {
                            resolve(updateRequest.result);
                        };
                        
                        updateRequest.onerror = () => {
                            reject(updateRequest.error);
                        };
                    } else {
                        reject(new Error('Record not found'));
                    }
                };
                
                getRequest.onerror = () => {
                    reject(getRequest.error);
                };
            } catch (error) {
                reject(error);
            }
        });
    }

    async delete(storeName, id) {
        return new Promise(async (resolve, reject) => {
            try {
                const db = await this.getDB();
                const transaction = db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.delete(id);

                request.onsuccess = () => {
                    resolve();
                };

                request.onerror = () => {
                    reject(request.error);
                };
            } catch (error) {
                reject(error);
            }
        });
    }

    async getByIndex(storeName, indexName, value) {
        return new Promise(async (resolve, reject) => {
            try {
                const db = await this.getDB();
                const transaction = db.transaction([storeName], 'readonly');
                const store = transaction.objectStore(storeName);
                const index = store.index(indexName);
                const request = index.getAll(value);

                request.onsuccess = () => {
                    resolve(request.result);
                };

                request.onerror = () => {
                    reject(request.error);
                };
            } catch (error) {
                reject(error);
            }
        });
    }
}

const db = new Database();
export default db;
