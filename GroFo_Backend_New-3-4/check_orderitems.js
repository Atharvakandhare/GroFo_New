import { sequelize } from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function checkOrderItems() {
  try {
    const [results] = await sequelize.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'OrderItems'
    `);
    console.log('--- OrderItems Table Columns ---');
    results.forEach(c => console.log(`${c.column_name}: ${c.data_type}`));
  } catch (err) {
    console.error(err);
  } finally {
    await sequelize.close();
  }
}

checkOrderItems();
