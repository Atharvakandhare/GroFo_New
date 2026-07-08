import { sequelize } from '../../src/models/index.model.js';

async function check() {
  try {
    const tables = await sequelize.getQueryInterface().showAllTables();
    for (const table of tables) {
      try {
        const [rows] = await sequelize.query(`SELECT count(*) FROM "${table}"`);
        const count = parseInt(rows[0].count);
        if (count > 0) {
          console.log(`[DATA FOUND] Table: ${table}, Count: ${count}`);
        } else {
          console.log(`[EMPTY] Table: ${table}`);
        }
      } catch (e) { }
    }
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit();
  }
}

check();
