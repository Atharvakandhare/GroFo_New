import { sequelize } from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function checkSchema() {
  try {
    const [results] = await sequelize.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'Products'
    `);
    console.log('--- Products Table Columns ---');
    results.forEach(c => console.log(`${c.column_name}: ${c.data_type}`));

    const [userResults] = await sequelize.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'Users'
    `);
    console.log('\n--- Users Table Columns ---');
    userResults.forEach(c => console.log(`${c.column_name}: ${c.data_type}`));

  } catch (err) {
    console.error(err);
  } finally {
    await sequelize.close();
  }
}

checkSchema();
