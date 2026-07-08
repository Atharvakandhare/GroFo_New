import { sequelize } from '../../src/models/index.model.js';

async function auditData() {
  const tables = [
    'Users', 'users', 'User',
    'Addresses', 'addresses', 'Address',
    'Orders', 'orders',
    'Restaurants', 'restaurants',
    'OrderItems', 'order_items',
    'Categories', 'categories',
    'Products', 'products',
    'Stores', 'stores',
    'Reviews', 'reviews'
  ];

  console.log('--- Database Audit ---');
  for (const t of tables) {
    try {
      const [res] = await sequelize.query(`SELECT count(*) FROM "${t}"`);
      console.log(`${t}: ${res[0].count} rows`);
    } catch (e) {
      // Table doesn't exist
    }
  }
  process.exit();
}

auditData();
