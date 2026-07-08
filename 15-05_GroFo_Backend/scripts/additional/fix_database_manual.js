import { sequelize } from '../../src/models/index.model.js';
import bcrypt from 'bcrypt';

async function fixDatabase() {
  const hash = await bcrypt.hash('password123', 10);

  try {
    console.log('--- Starting Database Fix ---');

    // 1. Drop duplicate empty tables to prevent collision
    const tablesToDrop = [
      'Users', 'User',
      'Addresses', 'Address',
      'Orders',
      'OrderItems',
      'Categories', 'Products', 'Stores', 'Reviews'
    ];

    for (const t of tablesToDrop) {
      try {
        await sequelize.query(`DROP TABLE IF EXISTS "${t}" CASCADE`);
        console.log(`Dropped table: ${t}`);
      } catch (e) {
        console.warn(`Failed to drop ${t}: ${e.message}`);
      }
    }

    // 2. Fix 'users' table
    console.log('Patching "users" table...');

    // Rename phone_number to phone if exists
    try {
      await sequelize.query('ALTER TABLE "users" RENAME COLUMN "phone_number" TO "phone"');
      console.log('Renamed users.phone_number to phone');
    } catch (e) {
      console.log('users.phone_number already renamed or missing');
    }

    // Add password column
    try {
      await sequelize.query(`ALTER TABLE "users" ADD COLUMN "password" VARCHAR(255)`);
      await sequelize.query(`UPDATE "users" SET "password" = '${hash}' WHERE "password" IS NULL`);
      await sequelize.query(`ALTER TABLE "users" ALTER COLUMN "password" SET NOT NULL`);
      console.log('Added password column to users');
    } catch (e) {
      console.log('users.password already exists');
    }

    // Add is_verified column
    try {
      await sequelize.query('ALTER TABLE "users" ADD COLUMN "is_verified" BOOLEAN DEFAULT true');
      console.log('Added users.is_verified');
    } catch (e) {
      console.log('users.is_verified already exists');
    }

    // Ensure email is unique
    try {
      await sequelize.query('ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE ("email")');
    } catch (e) {
      console.log('users.email unique constraint already exists');
    }

    console.log('--- Database Fix Complete ---');
    console.log('Now you can run "node app.js" to sync remaining changes.');
  } catch (err) {
    console.error('CRITICAL ERROR during database fix:', err.message);
  } finally {
    process.exit();
  }
}

fixDatabase();
