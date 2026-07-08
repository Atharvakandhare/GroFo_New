import { sequelize } from '../src/config/database.js';

async function checkSchema() {
    try {
        const [results] = await sequelize.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'dishes'");
        console.log("Columns in dishes:");
        console.log(results.map(r => r.column_name));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkSchema();
