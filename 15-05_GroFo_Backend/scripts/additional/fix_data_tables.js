import { sequelize } from '../../src/models/index.model.js';

async function fix() {
  try {
    console.log('--- RECONCILING DATA TO LOWERCASE TABLES ---');

    const tables = [
      { data: 'Users', target: 'users' },
      { data: 'Addresses', target: 'addresses' }
    ];

    for (const t of tables) {
      try {
        // Drop the empty target if it exists
        await sequelize.query(`DROP TABLE IF EXISTS "${t.target}" CASCADE`);
        // Rename data table to target
        await sequelize.query(`ALTER TABLE "${t.data}" RENAME TO "${t.target}"`);
        console.log(`Successfully moved data from ${t.data} to ${t.target}`);
      } catch (e) {
        console.log(`Failed for ${t.data}: ${e.message}`);
      }
    }

    console.log('Cleanup complete.');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

fix();
