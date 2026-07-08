import { Store } from './src/models/index.model.js';

async function checkStores() {
    try {
        const stores = await Store.findAll();
        console.log('--- STORES ---');
        stores.forEach(s => {
            console.log(`ID: ${s.id}, Name: ${s.name}, Category: ${s.storeCategory}`);
        });
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkStores();
