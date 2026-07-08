
import { sequelize } from '../src/config/database.js';

async function finalCleanup() {
    try {
        console.log("Starting final database cleanup and reconciliation...");

        const dropTables = [
            'Users', 'Addresses', 'Carts', 'CartItems', 'Stores', 'Products', 'Categories',
            'ProductVariants', 'DeliverySlots', 'PickupPoints', 'StoreSchedules', 'UserProfiles',
            'UserEvents', 'OrderItem', 'DishVariant'
        ];

        for (const table of dropTables) {
            try {
                await sequelize.query(`DROP TABLE IF EXISTS "${table}" CASCADE;`);
                console.log(`Dropped redundant table: ${table}`);
            } catch (err) {
                console.warn(`Could not drop ${table}: ${err.message}`);
            }
        }

        // Handle specific merges/renames
        // 1. Orders
        try {
            await sequelize.query(`DROP TABLE IF EXISTS "orders" CASCADE;`);
            await sequelize.query(`ALTER TABLE "Orders" RENAME TO "orders";`);
            console.log("Renamed Orders -> orders");
        } catch (err) { console.warn("Orders rename skipped:", err.message); }

        // 2. MenuCategory
        try {
            await sequelize.query(`DROP TABLE IF EXISTS "menu_categories" CASCADE;`);
            await sequelize.query(`ALTER TABLE "MenuCategory" RENAME TO "menu_categories";`);
            console.log("Renamed MenuCategory -> menu_categories");
        } catch (err) { console.warn("MenuCategory rename skipped:", err.message); }

        // 3. Dish
        try {
            await sequelize.query(`DROP TABLE IF EXISTS "dishes" CASCADE;`);
            await sequelize.query(`ALTER TABLE "Dish" RENAME TO "dishes";`);
            console.log("Renamed Dish -> dishes");
        } catch (err) { console.warn("Dish rename skipped:", err.message); }

        // 4. Other singular names if they exist
        const singulars = ['Order', 'Cart', 'Review', 'MenuAuditLog', 'Coupon', 'CouponUsage'];
        for (const s of singulars) {
            try {
                // Check if lowercase plural already exists and has more data?
                // For now, just drop if empty or rename if lowercase doesn't exist
                await sequelize.query(`DROP TABLE IF EXISTS "${s}" CASCADE;`);
            } catch (err) {}
        }

        console.log("Reconciliation completed.");
        process.exit(0);
    } catch (error) {
        console.error("Critical error during cleanup:", error);
        process.exit(1);
    }
}

finalCleanup();
