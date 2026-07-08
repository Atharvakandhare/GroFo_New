import { sequelize } from '../src/config/database.js';

async function check() {
  try {
    // Check actual column names on orders table
    const [cols] = await sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'orders'
      ORDER BY ordinal_position
    `);
    console.log('=== orders columns ===');
    cols.forEach(c => console.log(' -', c.column_name));

    // Check actual column names on order_items table
    const [itemCols] = await sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'order_items'
      ORDER BY ordinal_position
    `);
    console.log('\n=== order_items columns ===');
    itemCols.forEach(c => console.log(' -', c.column_name));

    // Try the failing analytics query directly
    console.log('\n=== Testing analytics query ===');
    const [result] = await sequelize.query(`
      SELECT COUNT(*) AS "totalOrders"
      FROM orders
      WHERE "restaurantId" IS NOT NULL
    `);
    console.log('Query result:', result);

  } catch (err) {
    console.error('ERROR:', err.message);
    if (err.original) console.error('ORIGINAL:', err.original.message);
  } finally {
    process.exit();
  }
}

check();
