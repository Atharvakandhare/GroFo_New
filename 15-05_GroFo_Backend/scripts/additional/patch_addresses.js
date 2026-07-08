import { sequelize } from '../../src/models/index.model.js';

async function patch() {
  try {
    console.log('--- REPAIRING ADDRESSES TABLE ---');

    // Drop default on label to allow ENUM conversion
    try {
      await sequelize.query('ALTER TABLE "addresses" ALTER COLUMN "label" DROP DEFAULT');
      console.log('Dropped default on addresses.label');
    } catch (e) { }

    // Ensure label values match ENUM
    try {
      await sequelize.query("UPDATE \"addresses\" SET \"label\" = 'HOME' WHERE \"label\" NOT IN ('HOME', 'WORK', 'OTHER') OR \"label\" IS NULL");
      console.log('Normalized addresses.label values');
    } catch (e) { }

    console.log('Patch complete.');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

patch();
