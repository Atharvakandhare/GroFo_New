
import { sequelize } from '../src/config/database.js';

async function auditTables() {
    try {
        const tableNames = await sequelize.getQueryInterface().showAllTables();
        console.log("All tables:", tableNames);
        
        console.log("Table Audit:");
        for (const name of tableNames) {
            if (!name) continue;
            const lower = name.toLowerCase();
            const capital = name.charAt(0).toUpperCase() + name.slice(1);
            
            if (name === lower && tableNames.includes(capital) && lower !== capital) {
                const [r1] = await sequelize.query(`SELECT count(*) FROM "${lower}"`);
                const [r2] = await sequelize.query(`SELECT count(*) FROM "${capital}"`);
                console.log(`Pair found: ${lower} (${r1[0].count}) vs ${capital} (${r2[0].count})`);
            }
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

auditTables();
