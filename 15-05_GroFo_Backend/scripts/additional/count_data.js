import { sequelize } from '../../src/models/index.model.js';

async function countRows() {
  try {
    const tables = ['Users', 'users', 'User', 'Orders', 'orders', 'Restaurants', 'restaurants'];
    for (const t of tables) {
      try {
        const [res] = await sequelize.query(`SELECT count(*) FROM "${t}"`);
        console.log(`Count for ${t}:`, res[0].count);
      } catch (e) {
        // console.log(`${t} not found or failed`);
      }
    }
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

countRows();
