import { sequelize } from '../../src/models/index.model.js';

async function listAll() {
  try {
    const tables = await sequelize.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'", { type: sequelize.QueryTypes.SELECT });
    console.log('Tables:', tables.map(t => t.table_name || t.TABLE_NAME || Object.values(t)[0]));
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

listAll();
