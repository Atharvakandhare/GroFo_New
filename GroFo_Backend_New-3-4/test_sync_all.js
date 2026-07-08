import { syncDatabase } from './src/models/index.model.js';
import dotenv from 'dotenv';
dotenv.config();

async function test() {
  try {
    await syncDatabase();
    console.log('SYNC ALL SUCCESS');
  } catch (err) {
    console.error('SYNC ALL ERROR:', err);
  }
}

test();
