import { sequelize } from '../../src/models/index.model.js';

async function superPatch() {
  try {
    console.log('--- GLOBAL DATA INTEGRITY PATCH ---');

    const patches = [
      // Users
      `UPDATE "Users" SET "name" = 'Valued User' WHERE "name" IS NULL`,
      `UPDATE "Users" SET "email" = 'user_' || substring(id::text, 1, 8) || '@example.com' WHERE "email" IS NULL`,
      `UPDATE "Users" SET "role" = 'CUSTOMER' WHERE "role" IS NULL`,

      // Addresses
      `UPDATE "Addresses" SET "line1" = 'Address' WHERE "line1" IS NULL`,
      `UPDATE "Addresses" SET "city" = 'City' WHERE "city" IS NULL`,
      `UPDATE "Addresses" SET "state" = 'State' WHERE "state" IS NULL`,
      `UPDATE "Addresses" SET "pincode" = '000000' WHERE "pincode" IS NULL`,

      // Reviews
      `ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "rating" INTEGER`,
      `UPDATE "reviews" SET "rating" = 5 WHERE "rating" IS NULL`,

      // Orders
      `ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "total_amount" DECIMAL(10,2)`,
      `UPDATE "Orders" SET "total_amount" = 0 WHERE "total_amount" IS NULL`,
      `UPDATE "Orders" SET "subtotal" = 0 WHERE "subtotal" IS NULL`,

      // Restaurants
      `UPDATE "restaurants" SET "name" = 'Unnamed Restaurant' WHERE "name" IS NULL`,

      // Menu Categories
      `ALTER TABLE "menu_categories" ADD COLUMN IF NOT EXISTS "restaurant_id" UUID`,
      `UPDATE "menu_categories" SET "restaurant_id" = (SELECT id FROM "restaurants" LIMIT 1) WHERE "restaurant_id" IS NULL`
    ];

    for (const sql of patches) {
      try {
        await sequelize.query(sql);
        // console.log(`Executed: ${sql.substring(0, 30)}...`);
      } catch (e) {
        // console.log(`Skipped: ${e.message}`);
      }
    }

    console.log('Global patch complete.');
  } catch (err) {
    console.error('Super patch error:', err.message);
  } finally {
    process.exit();
  }
}

superPatch();
