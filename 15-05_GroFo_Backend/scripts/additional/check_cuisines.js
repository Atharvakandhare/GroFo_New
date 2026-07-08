import { sequelize } from '../../src/config/database.js';

async function run() {
    try {
        const [results] = await sequelize.query('SELECT DISTINCT unnest("cuisineTypes") as type FROM restaurants');
        console.log(results.map(r => r.type));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

run();
