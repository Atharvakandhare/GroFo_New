import { sequelize } from '../../src/models/index.model.js';

async function cleanupIndexes() {
  try {
    console.log('--- GLOBAL INDEX CLEANUP ---');

    // We will drop all indexes that might conflict with Sequelize's auto-generated ones
    const indexes = [
      'user_events_user_id', 'user_events_event_type', 'user_events_product_id', 'user_events_created_at',
      'store_schedule_unique_day', 'products_store_sku_unique', 'restaurants_slug', 'restaurants_status',
      'coupon_code_unique', 'dish_slug_unique'
    ];

    for (const idx of indexes) {
      try {
        await sequelize.query(`DROP INDEX IF EXISTS "${idx}"`);
        console.log(`Dropped index: ${idx}`);
      } catch (e) {
        // console.log(`Error dropping ${idx}: ${e.message}`);
      }
    }

    console.log('Index cleanup complete.');
  } catch (err) {
    console.error('Index cleanup error:', err.message);
  } finally {
    process.exit();
  }
}

cleanupIndexes();
