import { sequelize } from '../src/config/database.js';

async function checkRatings() {
  const restaurantId = 'eea49916-1e5a-4bf1-927b-fc0089581928';
  try {
    const [results] = await sequelize.query(`
      SELECT 
        COUNT(*) as "count", 
        AVG(rating) as "avg" 
      FROM reviews 
      WHERE "restaurantId" = :restaurantId
    `, {
      replacements: { restaurantId }
    });
    console.log('Real Reviews:', results[0]);

    const [restaurant] = await sequelize.query(`
      SELECT rating, "ratingCount" 
      FROM restaurants 
      WHERE id = :restaurantId
    `, {
      replacements: { restaurantId }
    });
    console.log('Cached in Restaurant Table:', restaurant[0]);

  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
}

checkRatings();
