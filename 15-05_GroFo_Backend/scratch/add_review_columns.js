import { sequelize } from '../src/config/database.js';

async function addColumns() {
  try {
    await sequelize.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS "driverComment" TEXT;');
    await sequelize.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS "restaurantRating" INTEGER;');
    await sequelize.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS "restaurantComment" TEXT;');
    await sequelize.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS "restaurantReply" TEXT;');
    await sequelize.query('ALTER TABLE reviews ADD COLUMN IF NOT EXISTS "restaurantRepliedAt" TIMESTAMP;');
    console.log('Columns added to reviews table');
  } catch (error) {
    console.error('Error adding columns:', error);
  } finally {
    process.exit();
  }
}

addColumns();
