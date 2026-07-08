import { sequelize } from '../../src/models/index.model.js';

async function listAll() {
  try {
    const tables = await sequelize.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'", { type: sequelize.QueryTypes.SELECT });
    console.log('Sample Table:', tables[0]);

    for (const t of tables) {
      const name = t.table_name || t.TABLE_NAME || Object.values(t)[0];
      console.log('Found table:', name);
      if (name.toLowerCase().includes('restaurant')) {
        const cols = await sequelize.query(`SELECT column_name FROM information_schema.columns WHERE table_name='${name}'`, { type: sequelize.QueryTypes.SELECT });
        console.log(`Columns for ${name}:`, cols.map(c => c.column_name || c.COLUMN_NAME || Object.values(c)[0]));
      }
    }
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

listAll();
