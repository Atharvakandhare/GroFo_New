import { sequelize } from '../../src/models/index.model.js';

async function fixOrphans() {
  try {
    console.log('Cleaning up orphaned restaurants...');
    const query = `
      UPDATE "restaurants" 
      SET "owner_id" = NULL 
      WHERE "owner_id" NOT IN (SELECT id FROM "Users")
    `;

    await sequelize.query(query);
    console.log('Cleanup complete.');
  } catch (err) {
    console.error('Error during cleanup:', err.message);
  } finally {
    process.exit();
  }
}

fixOrphans();
