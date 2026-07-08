import { sequelize } from '../../src/config/database.js';

async function cleanup() {
    console.log("🚀 Cleaning up duplicate tables...");

    const duplicates = [
        'Restaurant', 'OrderItems', 'Carts', 'Users', 'Orders', 'Dishes'
    ];

    for (const table of duplicates) {
        try {
            const [rows] = await sequelize.query(`
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_name = '${table}'
            `);
            if (rows && rows.length > 0) {
                console.log(`  - Dropping duplicate table: ${table}`);
                await sequelize.query(`DROP TABLE "${table}" CASCADE;`);
            }
        } catch (err) {
            console.error(`  - Failed to process ${table}:`, err.message);
        }
    }

    console.log("\n✅ Cleanup complete.");
    process.exit(0);
}

cleanup();
