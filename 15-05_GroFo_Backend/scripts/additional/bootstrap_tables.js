import {
  sequelize,
  User,
  Store,
  Category,
  Product,
  Restaurant,
  Order,
  Address,
  Cart,
} from "../../src/models/index.model.js";

async function bootstrapTables() {
  try {
    console.log("--- Bootstrapping Missing Tables ---");

    // We'll run sync with { alter: true } but we'll try to do it in a way that ignores FK errors temporarily if possible.
    // Actually, let's just create the basic tables that are missing.

    const tables = [
      {
        name: "Stores",
        query:
          'CREATE TABLE IF NOT EXISTS "Stores" (id UUID PRIMARY KEY, name VARCHAR(255), created_at TIMESTAMP, updated_at TIMESTAMP)',
      },
      {
        name: "Categories",
        query:
          'CREATE TABLE IF NOT EXISTS "Categories" (id UUID PRIMARY KEY, name VARCHAR(255), created_at TIMESTAMP, updated_at TIMESTAMP)',
      },
      {
        name: "Products",
        query:
          'CREATE TABLE IF NOT EXISTS "Products" (id UUID PRIMARY KEY, name VARCHAR(255), created_at TIMESTAMP, updated_at TIMESTAMP)',
      },
      {
        name: "Carts",
        query:
          'CREATE TABLE IF NOT EXISTS "Carts" (id UUID PRIMARY KEY, created_at TIMESTAMP, updated_at TIMESTAMP)',
      },
    ];

    for (const t of tables) {
      await sequelize.query(t.query);
      console.log(`Ensured table exists: ${t.name}`);
    }

    console.log("Bootstrapping complete.");
  } catch (err) {
    console.error("Error during bootstrap:", err.message);
  } finally {
    process.exit();
  }
}

bootstrapTables();
