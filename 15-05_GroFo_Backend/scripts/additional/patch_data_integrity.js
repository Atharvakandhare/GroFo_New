import { sequelize } from '../../src/models/index.model.js';

async function fixDataIntegrity() {
  try {
    console.log('--- Patching Database Data Integrity ---');

    // 1. Fix 'users'
    console.log('Patching "users"...');
    await sequelize.query(`UPDATE "users" SET "name" = 'Valued User' WHERE "name" IS NULL`);
    await sequelize.query(`UPDATE "users" SET "email" = 'user_' || substring(id::text, 1, 8) || '@example.com' WHERE "email" IS NULL`);

    // 2. Fix 'addresses'
    console.log('Patching "addresses"...');
    // Ensure columns exist before updating
    await sequelize.query('ALTER TABLE "addresses" ADD COLUMN IF NOT EXISTS "line1" VARCHAR(255)');
    await sequelize.query('ALTER TABLE "addresses" ADD COLUMN IF NOT EXISTS "city" VARCHAR(255)');
    await sequelize.query('ALTER TABLE "addresses" ADD COLUMN IF NOT EXISTS "state" VARCHAR(255)');
    await sequelize.query('ALTER TABLE "addresses" ADD COLUMN IF NOT EXISTS "pincode" VARCHAR(255)');

    // Sync legacy names
    try { await sequelize.query('UPDATE "addresses" SET "line1" = "address_line_1" WHERE "line1" IS NULL AND "address_line_1" IS NOT NULL'); } catch (e) { }

    // Fill NULLs
    await sequelize.query(`UPDATE "addresses" SET "line1" = 'Street Address' WHERE "line1" IS NULL`);
    await sequelize.query(`UPDATE "addresses" SET "city" = 'Unknown' WHERE "city" IS NULL`);
    await sequelize.query(`UPDATE "addresses" SET "state" = 'Unknown' WHERE "state" IS NULL`);
    await sequelize.query(`UPDATE "addresses" SET "pincode" = '000000' WHERE "pincode" IS NULL`);

    // 3. Fix 'orders'
    console.log('Patching "orders"...');
    await sequelize.query('ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "total_amount" DECIMAL(10,2) DEFAULT 0');
    await sequelize.query('ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "status" VARCHAR(50)');
    await sequelize.query(`UPDATE "orders" SET "status" = 'PENDING' WHERE "status" IS NULL`);

    // 4. Cleaning orphans
    console.log('Cleaning orphans...');
    await sequelize.query('DELETE FROM "addresses" WHERE "user_id" NOT IN (SELECT id FROM "users")');
    await sequelize.query('DELETE FROM "orders" WHERE "user_id" NOT IN (SELECT id FROM "users")');

    console.log('--- Data Integrity Patch Complete ---');
  } catch (err) {
    console.error('Error during data patch:', err.message);
  } finally {
    process.exit();
  }
}

fixDataIntegrity();
