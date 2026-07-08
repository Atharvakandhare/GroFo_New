import { sequelize } from '../src/config/database.js';

async function patch() {
  try {
    await sequelize.query(`
      UPDATE reviews 
      SET "restaurantId" = 'eea49916-1e5a-4bf1-927b-fc0089581928' 
      WHERE id = '0300122e-1728-4d1b-8a72-60bf90c99b90'
    `);
    console.log('Review patched successfully');
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
}

patch();
