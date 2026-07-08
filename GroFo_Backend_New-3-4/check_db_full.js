import { sequelize } from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function check() {
  try {
    const [results, metadata] = await sequelize.query(
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'Products'"
    );
    console.log('Columns in Products:', results.map(r => r.column_name).join(', '));
  } catch (err) {
    console.error('Error checking columns:', err);
  } finally {
    await sequelize.close();
  }
}

check();
