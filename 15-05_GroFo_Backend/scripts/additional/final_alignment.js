import { sequelize } from '../../src/models/index.model.js';

async function finalAlignment() {
  try {
    console.log('--- Realigning to Lowercase Snake Case ---');

    // Rename tables to lowercase plural as expected by underscored: true
    const renames = [
      { from: 'Users', to: 'users' },
      { from: 'Addresses', to: 'addresses' },
      { from: 'Orders', to: 'orders' },
      { from: 'OrderItems', to: 'order_items' }
    ];

    for (const r of renames) {
      try {
        await sequelize.query(`ALTER TABLE "${r.from}" RENAME TO "${r.to}"`);
        console.log(`Renamed: ${r.from} -> ${r.to}`);
      } catch (e) { }
    }

    // Cleanup orphan driver profiles
    try {
      await sequelize.query('DELETE FROM "driver_profiles" WHERE "user_id" NOT IN (SELECT id FROM "users")');
      console.log('Cleaned orphaned driver profiles');
    } catch (e) { }

    console.log('Alignment complete.');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

finalAlignment();
