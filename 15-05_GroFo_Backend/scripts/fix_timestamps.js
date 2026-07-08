
import { sequelize } from '../src/config/database.js';

async function fixTimestamps() {
    try {
        await sequelize.query('ALTER TABLE menu_categories RENAME COLUMN created_at TO "createdAt";');
        await sequelize.query('ALTER TABLE menu_categories RENAME COLUMN updated_at TO "updatedAt";');
        console.log("Renamed timestamps for menu_categories");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

fixTimestamps();
