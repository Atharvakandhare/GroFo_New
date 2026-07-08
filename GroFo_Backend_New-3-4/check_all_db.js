import { sequelize } from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function checkAllTables() {
  try {
    const tables = ['Orders', 'Products', 'Stores', 'Users', 'CartItems'];
    for (const table of tables) {
      const [results] = await sequelize.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = '${table}'
      `);
      console.log(`\n--- ${table} Table Columns ---`);
      results.forEach(c => console.log(`${c.column_name}: ${c.data_type}`));
    }
  } catch (err) {
    console.error(err);
  } finally {
    await sequelize.close();
  }
}

checkAllTables();
