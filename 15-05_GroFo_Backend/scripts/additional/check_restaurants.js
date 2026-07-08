import { sequelize } from '../../src/models/index.model.js';

async function checkRestaurants() {
  try {
    const cols = await sequelize.query("SELECT column_name FROM information_schema.columns WHERE table_name='restaurants'", { type: sequelize.QueryTypes.SELECT });
    console.log('Columns for restaurants:', cols.map(c => c.column_name));
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

checkRestaurants();
