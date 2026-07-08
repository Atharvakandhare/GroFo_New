import { sequelize } from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function patchSchema() {
  try {
    console.log('--- Starting Manual Schema Patch ---');

    // 1. Orders Table
    console.log('Patching Orders table...');
    const orderQueries = [
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "gst" DECIMAL(10, 2) DEFAULT 0',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "handlingFee" DECIMAL(10, 2) DEFAULT 0',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "marginalCharges" DECIMAL(10, 2) DEFAULT 0',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "commission" DECIMAL(10, 2) DEFAULT 0',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "otherCharges" DECIMAL(10, 2) DEFAULT 0',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "scheduledDate" DATE',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "scheduledSlotId" UUID',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "deliveryDropType" "public"."enum_Orders_deliveryDropType" DEFAULT \'HOME_DOOR\'',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "pickupPointId" UUID',
      'ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "deliveryInstructions" VARCHAR(255)'
    ];

    // Ensure the ENUM type for deliveryDropType exists first
    try {
      await sequelize.query(`
        DO $$ BEGIN
          CREATE TYPE "public"."enum_Orders_deliveryDropType" AS ENUM('HOME_DOOR', 'LEAVE_AT_GATE', 'LEAVE_WITH_SECURITY', 'PICKUP_POINT');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
    } catch (e) {
      console.log('Requirement: enum_Orders_deliveryDropType already exists or failed to create.');
    }

    for (const query of orderQueries) {
      try {
        await sequelize.query(query);
        console.log(`Executed: ${query}`);
      } catch (e) {
        console.warn(`Skipped/Failed query: ${query} - ${e.message}`);
      }
    }

    // 2. OrderItems Table
    console.log('\nPatching OrderItems table...');
    const orderItemQueries = [
      'ALTER TABLE "OrderItems" ADD COLUMN IF NOT EXISTS "variantId" UUID',
      'ALTER TABLE "OrderItems" ADD COLUMN IF NOT EXISTS "variantName" VARCHAR(255)'
    ];
    for (const query of orderItemQueries) {
      try {
        await sequelize.query(query);
        console.log(`Executed: ${query}`);
      } catch (e) {
        console.warn(`Skipped/Failed query: ${query} - ${e.message}`);
      }
    }

    // 3. CartItems Table
    console.log('\nPatching CartItems table...');
    try {
      await sequelize.query('ALTER TABLE "CartItems" ADD COLUMN IF NOT EXISTS "variantId" UUID');
      console.log('Executed: ALTER TABLE "CartItems" ADD COLUMN IF NOT EXISTS "variantId" UUID');
    } catch (e) {
      console.warn(`Skipped/Failed query for CartItems - ${e.message}`);
    }

    console.log('\n--- Manual Schema Patch Completed ---');
  } catch (err) {
    console.error('Fatal Migration Error:', err);
  } finally {
    await sequelize.close();
  }
}

patchSchema();
