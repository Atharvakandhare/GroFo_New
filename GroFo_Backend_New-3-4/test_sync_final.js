import { syncDatabase } from './src/models/index.model.js';
import dotenv from 'dotenv';
dotenv.config();

console.log('Starting final database sync validation...');

syncDatabase()
  .then(() => {
    console.log('✅ Final Validation Success: Schema is fully up-to-date and consistent.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Final Validation Failed:', err);
    process.exit(1);
  });
