import { sequelize } from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function check() {
  try {
    const [results, metadata] = await sequelize.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );
    console.log('Tables in DB:', results.map(r => r.table_name).join(', '));
  } catch (err) {
    console.error('Error checking tables:', err);
  } finally {
    await sequelize.close();
  }
}

check();
