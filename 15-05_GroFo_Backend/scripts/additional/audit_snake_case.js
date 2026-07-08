import { sequelize } from '../../src/config/database.js';

async function audit() {
    try {
        const [tableRows] = await sequelize.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
              AND table_type = 'BASE TABLE'
        `);

        for (const { table_name } of tableRows) {
            const [columns] = await sequelize.query(`
                SELECT column_name FROM information_schema.columns 
                WHERE table_name = '${table_name}'
            `);

            const snakeColumns = columns
                .map(c => c.column_name)
                .filter(c => c.includes('_'));

            if (snakeColumns.length > 0) {
                console.log(`Table: ${table_name}`);
                console.log(`  Snake Columns: ${snakeColumns.join(', ')}`);
            }
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

audit();
