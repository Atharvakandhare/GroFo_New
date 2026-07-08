import { Store } from './src/models/index.model.js';
import { sequelize } from './src/config/database.js';

async function check() {
  try {
    await sequelize.authenticate();
    const stores = await Store.findAll();
    console.log('--- DATABASE CHECK ---');
    console.log('Total Stores Found:', stores.length);
    stores.forEach((s, i) => {
      console.log(`STORE #${i+1}:`);
      console.log(`  ID: ${s.id}`);
      console.log(`  Name: "${s.name}"`);
      console.log(`  Category: "${s.storeCategory}"`);
      console.log(`  City: "${s.city}"`);
      console.log(`  Approved: ${s.isApproved}`);
      console.log(`  Active: ${s.isActive}`);
    });
    console.log('----------------------');
  } catch (err) {
    console.error('DB ERROR:', err);
  } finally {
    process.exit();
  }
}

check();
